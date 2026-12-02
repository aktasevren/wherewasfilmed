/**
 * Popüler ve son bakılan filmler (SearchRecord kayıtlarından).
 * Yalnızca geçerli kimlikler (tt... / Q...) sayılır; bozuk eski kayıtlar atlanır.
 */
import 'server-only';
import { connect } from '@/lib/db/mongo';
import SearchRecord from '@/lib/db/SearchRecord';
import { getCachedMovies } from './meta';
import { moviePath } from './ids';

const VALID = /^(tt\d{5,10}|Q\d{1,12})$/;

async function db() {
  try {
    return await connect();
  } catch {
    return null;
  }
}

function shape(id, movie, fallbackTitle) {
  const title = movie?.title || fallbackTitle;
  if (!title || VALID.test(title)) return null; // başlığı bilinmeyenleri gösterme
  return {
    id,
    href: moviePath(movie?.qid || id),
    title,
    year: movie?.year ?? null,
    poster: movie?.poster ?? null,
    locationCount: movie?.locationCount ?? null,
  };
}

/** @param {number} limit @param {number} days son kaç günün kayıtları */
export async function getPopularMovies(limit = 12, days = 30) {
  if (!(await db())) return [];
  try {
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    const rows = await SearchRecord.aggregate([
      { $match: { m: { $regex: VALID.source }, at: { $gte: since } } },
      { $group: { _id: '$m', count: { $sum: 1 }, t: { $last: '$t' } } },
      { $sort: { count: -1 } },
      { $limit: limit * 2 },
    ]);
    const movies = await getCachedMovies(rows.map((r) => r._id));
    const seen = new Set();
    const out = [];
    for (const r of rows) {
      const item = shape(r._id, movies.get(r._id), r.t);
      if (!item || seen.has(item.href)) continue;
      seen.add(item.href);
      out.push(item);
      if (out.length >= limit) break;
    }
    return out;
  } catch (err) {
    console.warn('[popular] failed:', err.message);
    return [];
  }
}

/** Sitemap için: tüm zamanların en çok bakılan geçerli film kimlikleri. */
export async function getTopMovieIds(limit = 1000) {
  if (!(await db())) return [];
  try {
    const rows = await SearchRecord.aggregate([
      { $match: { m: { $regex: VALID.source } } },
      { $group: { _id: '$m', count: { $sum: 1 }, last: { $max: '$at' } } },
      { $sort: { count: -1 } },
      { $limit: limit },
    ]);
    return rows.map((r) => ({ id: r._id, lastModified: r.last }));
  } catch {
    return [];
  }
}
