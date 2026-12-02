/**
 * Film bilgisi (başlık, yıl, özet, süre, tür, yönetmen) — yalnızca açık kaynaklar.
 * Sıra: MongoDB önbelleği → Wikidata (+ Wikipedia özeti) → önbelleğe yaz.
 * Afiş/arka plan görseli kullanılmaz (lisanslı); sayfalar tipografik afiş gösterir.
 */
import 'server-only';
import { cache } from 'react';
import { connect } from '@/lib/db/mongo';
import Movie from '@/lib/db/Movie';
import { WIKIMEDIA_HEADERS, pickFirstClaimValue, parseWikidataYear } from '@/lib/wikidata';
import { isImdbId, isQid } from './ids';

const CACHE_DAYS = 14;
const DAY = 24 * 60 * 60 * 1000;
/** Önbellek kaydı biçimi; eski (TMDB'li) kayıtlar yenilenir. */
const DOC_VERSION = 3;
const OPTIONAL = ['y', 'd', 'wp', 'r', 'g', 'dir', 'p', 'b'];
/** Yeni kayıtta olmayan alanlar silinir (eski TMDB değerleri karışmasın). */
const unsetMissing = (doc) => Object.fromEntries(OPTIONAL.filter((k) => doc[k] === undefined).map((k) => [k, 1]));

async function getJson(url, opts = {}) {
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(8000),
      next: { revalidate: 60 * 60 * 24 },
      headers: WIKIMEDIA_HEADERS,
      ...opts,
    });
    if (!res.ok) {
      console.warn('[movie] fetch', res.status, url.slice(0, 90));
      return null;
    }
    return await res.json();
  } catch (err) {
    console.warn('[movie] fetch failed', err.message, url.slice(0, 90));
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
    `https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&ids=${qid}&props=claims|labels|descriptions|sitelinks&sitefilter=enwiki&languages=en|mul`
  );
  return data?.entities?.[qid] ?? null;
}

/** İngilizce ad; yoksa Wikidata'nın çok dilli ("mul") varsayılan adı. */
const label = (e) => e?.labels?.en?.value ?? e?.labels?.mul?.value ?? null;

async function wikidataLabels(ids) {
  if (!ids.length) return {};
  const data = await getJson(
    `https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&ids=${ids.join('|')}&props=labels&languages=en|mul`
  );
  const out = {};
  for (const [id, e] of Object.entries(data?.entities ?? {})) out[id] = label(e);
  return out;
}

async function qidForImdb(imdbId) {
  const data = await getJson(
    `https://www.wikidata.org/w/api.php?action=query&list=search&format=json&srlimit=1&srsearch=haswbstatement:P345=${imdbId}`
  );
  const t = data?.query?.search?.[0]?.title;
  return isQid(t) ? t : null;
}

/** İngilizce Wikipedia maddesinin giriş paragrafı (CC BY-SA, sayfada kaynak gösterilir). */
async function wikipediaSummary(title) {
  if (!title) return null;
  const data = await getJson(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, '_'))}`);
  const text = data?.type === 'standard' ? data.extract?.trim() : null;
  return text && text.length > 40 ? text : null;
}

const claimIds = (entity, prop, n) =>
  (entity?.claims?.[prop] ?? []).map((c) => c?.mainsnak?.datavalue?.value?.id).filter(Boolean).slice(0, n);

/** "science fiction film" → "Science fiction" */
function genreName(label) {
  if (!label) return null;
  const s = label.replace(/\s+(film|movie|television series|TV series|television program)$/i, '').trim();
  return s ? s[0].toUpperCase() + s.slice(1) : null;
}

async function fromEntity(entity) {
  if (!entity) return null;
  const imdb = pickFirstClaimValue(entity, 'P345');
  const durationRaw = pickFirstClaimValue(entity, 'P2047');
  const minutes = durationRaw?.amount ? Math.round(Number(String(durationRaw.amount).replace('+', ''))) : null;
  const genreIds = claimIds(entity, 'P136', 3);
  const directorIds = claimIds(entity, 'P57', 1);
  const wikiTitle = entity.sitelinks?.enwiki?.title ?? null;
  const [labels, summary] = await Promise.all([wikidataLabels([...genreIds, ...directorIds]), wikipediaSummary(wikiTitle)]);
  return {
    imdbId: isImdbId(imdb) ? imdb : null,
    title: label(entity),
    overview: summary,
    wikiTitle: summary ? wikiTitle : null,
    year: parseWikidataYear(pickFirstClaimValue(entity, 'P577') ?? pickFirstClaimValue(entity, 'P580')),
    runtime: Number.isFinite(minutes) && minutes > 0 ? minutes : null,
    genres: [...new Set(genreIds.map((id) => genreName(labels[id])).filter(Boolean))],
    director: directorIds.length ? labels[directorIds[0]] ?? null : null,
  };
}

function toMovie(doc) {
  return {
    imdbId: doc._id,
    qid: doc.q || null,
    title: doc.t,
    year: doc.y || null,
    overview: doc.d || null,
    wikiTitle: doc.wp || null,
    // Afiş/arka plan artık kullanılmıyor (eski kayıtlardaki yollar yok sayılır).
    poster: null,
    backdrop: null,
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
  let stale = null;
  if (conn) {
    try {
      const doc = await Movie.findOne(isQid(raw) ? { q: raw } : { _id: raw }).lean();
      if (doc && doc.v === DOC_VERSION && Date.now() - new Date(doc.u).getTime() < CACHE_DAYS * DAY) return toMovie(doc);
      stale = doc;
    } catch (err) {
      console.warn('[movie] cache read failed:', err.message);
    }
  }

  let qid = isQid(raw) ? raw : null;
  let imdbId = isImdbId(raw) ? raw : null;

  // Kanonik adres Wikidata kimliğiyle kurulur; tt ile gelindiyse Q'yu bul.
  if (!qid && imdbId) qid = await qidForImdb(imdbId);
  const ent = qid ? await wikidataEntity(qid) : null;
  const wd = ent ? await fromEntity(ent) : null;
  if (!wd?.title) {
    // Wikidata'da yoksa ya da ulaşılamadıysa eski önbellek kaydının başlığıyla devam et.
    return stale ? { ...toMovie(stale), overview: null, wikiTitle: null } : null;
  }
  if (!imdbId) imdbId = wd.imdbId;
  if (!imdbId) return null;

  const doc = {
    _id: imdbId,
    q: qid,
    t: wd.title,
    y: wd.year || undefined,
    d: wd.overview || undefined,
    wp: wd.wikiTitle || undefined,
    r: wd.runtime || undefined,
    g: wd.genres.length ? wd.genres : undefined,
    dir: wd.director || undefined,
    v: DOC_VERSION,
    u: new Date(),
  };

  if (conn) {
    Movie.updateOne({ _id: imdbId }, { $set: doc, $unset: unsetMissing(doc) }, { upsert: true }).catch((err) =>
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
