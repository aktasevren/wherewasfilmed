/**
 * Film arama (Wikidata). Yalnızca IMDb kimliği olan filmler döner.
 */
import 'server-only';
import { getMovieTitlesByQuery } from '@/lib/db/pg';
import {
  WIKIMEDIA_HEADERS,
  pickFirstClaimValue,
  hasInstanceOf,
  parseWikidataYear,
} from '@/lib/wikidata';
import { encodeMovieId } from './ids';

const API = 'https://www.wikidata.org/w/api.php';
const FILM_CLASSES = ['Q11424', 'Q506240', 'Q5398426', 'Q202866', 'Q229390', 'Q1259759'];

async function getJson(params) {
  const url = `${API}?${new URLSearchParams({ format: 'json', ...params })}`;
  const res = await fetch(url, {
    headers: WIKIMEDIA_HEADERS,
    signal: AbortSignal.timeout(8000),
    next: { revalidate: 60 * 60 },
  });
  if (!res.ok) throw new Error(`Wikidata ${res.status}`);
  return res.json();
}

/**
 * @returns {Promise<Array<{ id: string, href: string, title: string, year: number|null, description: string }>>}
 */
export async function searchMovies(query, limit = 10) {
  const q = String(query || '').trim().slice(0, 100);
  if (q.length < 2) return [];

  const rows = await getMovieTitlesByQuery(q, limit);
  if (rows?.length) {
    return rows.map((r) => ({
      id: r.tconst,
      href: `/movie/${encodeMovieId(r.tconst)}`,
      title: r.primary_title ?? '',
      year: r.start_year ?? null,
      description: '',
    }));
  }

  const found = await getJson({
    action: 'wbsearchentities',
    limit: String(Math.min(20, limit * 2)),
    language: 'en',
    uselang: 'en',
    type: 'item',
    search: q,
  });
  const hits = found?.search ?? [];
  if (!hits.length) return [];

  const ents = await getJson({
    action: 'wbgetentities',
    ids: hits.map((h) => h.id).join('|'),
    props: 'claims',
  });
  const entities = ents?.entities ?? {};

  const out = [];
  for (const h of hits) {
    const e = entities[h.id];
    if (!e || !FILM_CLASSES.some((c) => hasInstanceOf(e, c))) continue;
    const imdb = pickFirstClaimValue(e, 'P345');
    if (typeof imdb !== 'string' || !/^tt\d+$/.test(imdb)) continue;
    out.push({
      id: h.id,
      href: `/movie/${encodeMovieId(h.id)}`,
      title: h.label ?? '',
      year: parseWikidataYear(pickFirstClaimValue(e, 'P577')),
      description: h.description ?? '',
    });
    if (out.length >= limit) break;
  }
  return out;
}
