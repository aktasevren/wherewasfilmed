/**
 * Film bilgisi (başlık, yıl, özet, afiş, arka plan, süre, tür, yönetmen).
 * Sıra: MongoDB önbelleği → TMDB (varsa anahtar) + Wikidata → önbelleğe yaz.
 */
import 'server-only';
import { cache } from 'react';
import { connect } from '@/lib/db/mongo';
import Movie from '@/lib/db/Movie';
import { WIKIMEDIA_HEADERS, pickFirstClaimValue, parseWikidataYear, commonsImageUrl } from '@/lib/wikidata';
import { isImdbId, isQid } from './ids';

const TMDB_KEY = process.env.TMDB_API_KEY;
const TMDB_IMG = 'https://image.tmdb.org/t/p';
const CACHE_DAYS = 14;
const DAY = 24 * 60 * 60 * 1000;

async function getJson(url, opts = {}) {
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(8000),
      next: { revalidate: 60 * 60 * 24 },
      ...opts,
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

async function db() {
  try {
    return await connect();
  } catch {
    return null;
  }
}

// --- Wikidata ---

async function wikidataEntity(qid) {
  const data = await getJson(
    `https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&ids=${qid}&props=claims|labels|descriptions&languages=en`,
    { headers: WIKIMEDIA_HEADERS }
  );
  return data?.entities?.[qid] ?? null;
}

async function qidForImdb(imdbId) {
  const data = await getJson(
    `https://www.wikidata.org/w/api.php?action=query&list=search&format=json&srlimit=1&srsearch=haswbstatement:P345=${imdbId}`,
    { headers: WIKIMEDIA_HEADERS }
  );
  const t = data?.query?.search?.[0]?.title;
  return isQid(t) ? t : null;
}

function fromEntity(entity) {
  if (!entity) return null;
  const imdb = pickFirstClaimValue(entity, 'P345');
  const durationRaw = pickFirstClaimValue(entity, 'P2047');
  const minutes = durationRaw?.amount ? Math.round(Number(String(durationRaw.amount).replace('+', ''))) : null;
  return {
    imdbId: isImdbId(imdb) ? imdb : null,
    title: entity.labels?.en?.value ?? null,
    description: entity.descriptions?.en?.value ?? null,
    year: parseWikidataYear(pickFirstClaimValue(entity, 'P577')),
    runtime: Number.isFinite(minutes) && minutes > 0 ? minutes : null,
    image: commonsImageUrl(pickFirstClaimValue(entity, 'P18'), 500),
  };
}

// --- TMDB ---

async function tmdbForImdb(imdbId) {
  if (!TMDB_KEY) return null;
  const found = await getJson(
    `https://api.themoviedb.org/3/find/${imdbId}?external_source=imdb_id&api_key=${TMDB_KEY}`
  );
  const hit = found?.movie_results?.[0] || found?.tv_results?.[0];
  if (!hit) return null;
  const kind = found?.movie_results?.[0] ? 'movie' : 'tv';
  const details = await getJson(
    `https://api.themoviedb.org/3/${kind}/${hit.id}?append_to_response=credits&api_key=${TMDB_KEY}`
  );
  const director =
    details?.credits?.crew?.find((c) => c.job === 'Director')?.name ||
    details?.created_by?.[0]?.name ||
    null;
  const date = hit.release_date || hit.first_air_date || '';
  return {
    title: hit.title || hit.name || null,
    overview: hit.overview || null,
    year: date ? Number(date.slice(0, 4)) : null,
    poster: hit.poster_path || null,
    backdrop: hit.backdrop_path || null,
    runtime: details?.runtime || details?.episode_run_time?.[0] || null,
    genres: (details?.genres || []).map((g) => g.name).slice(0, 3),
    director,
  };
}

export function tmdbImage(path, size) {
  if (!path) return null;
  if (path.startsWith('http')) return path;
  return `${TMDB_IMG}/${size}${path}`;
}

function toMovie(doc) {
  return {
    imdbId: doc._id,
    qid: doc.q || null,
    title: doc.t,
    year: doc.y || null,
    overview: doc.d || null,
    poster: doc.p || null,
    backdrop: doc.b || null,
    runtime: doc.r || null,
    genres: doc.g || [],
    director: doc.dir || null,
    locationCount: doc.lc ?? null,
  };
}

/**
 * Ham kimlikten (tt... / Q...) film bilgisini döner. Film bulunamazsa ya da IMDb
 * kimliği yoksa null (o filmin çekim yeri verisi olamaz).
 */
export const getMovie = cache(async function getMovie(raw) {
  const conn = await db();
  if (conn) {
    try {
      const doc = await Movie.findOne(isQid(raw) ? { q: raw } : { _id: raw }).lean();
      if (doc && Date.now() - new Date(doc.u).getTime() < CACHE_DAYS * DAY) return toMovie(doc);
    } catch (err) {
      console.warn('[movie] cache read failed:', err.message);
    }
  }

  let qid = isQid(raw) ? raw : null;
  let imdbId = isImdbId(raw) ? raw : null;
  let wd = null;

  if (qid) {
    wd = fromEntity(await wikidataEntity(qid));
    imdbId = wd?.imdbId || null;
  }
  if (!imdbId) return null;

  // Kanonik adres Wikidata kimliğiyle kurulur; tt ile gelindiyse Q'yu da bul.
  const [tm, foundQid] = await Promise.all([tmdbForImdb(imdbId), qid ? qid : qidForImdb(imdbId)]);
  qid = foundQid || null;
  if (!wd && !tm && qid) wd = fromEntity(await wikidataEntity(qid));
  const title = tm?.title || wd?.title;
  if (!title) return null;

  const doc = {
    _id: imdbId,
    ...(qid && { q: qid }),
    t: title,
    y: tm?.year || wd?.year || undefined,
    d: tm?.overview || wd?.description || undefined,
    p: tm?.poster || wd?.image || undefined,
    b: tm?.backdrop || undefined,
    r: tm?.runtime || wd?.runtime || undefined,
    g: tm?.genres?.length ? tm.genres : undefined,
    dir: tm?.director || undefined,
    u: new Date(),
  };

  if (conn) {
    Movie.updateOne({ _id: imdbId }, { $set: doc }, { upsert: true }).catch((err) =>
      console.warn('[movie] cache write failed:', err.message)
    );
  }
  return toMovie(doc);
});

/** Çekim yeri sayısını film kaydına yazar (liste kartlarında göstermek için). */
export async function saveLocationCount(imdbId, count) {
  if (!(await db())) return;
  Movie.updateOne({ _id: imdbId }, { $set: { lc: count } }).catch(() => {});
}

/** Birden çok filmi önbellekten getirir (popüler liste, sitemap). */
export async function getCachedMovies(ids) {
  if (!ids.length || !(await db())) return new Map();
  try {
    const imdb = ids.filter(isImdbId);
    const q = ids.filter(isQid);
    const docs = await Movie.find({ $or: [{ _id: { $in: imdb } }, { q: { $in: q } }] }).lean();
    const map = new Map();
    for (const d of docs) {
      const m = toMovie(d);
      map.set(d._id, m);
      if (d.q) map.set(d.q, m);
    }
    return map;
  } catch {
    return new Map();
  }
}
