/**
 * Film kimlikleri. URL'de base64url ile kodlanmış ham kimlik taşınır (/movie/<kod>).
 * Geçerli ham kimlikler: IMDb (tt123...) veya Wikidata (Q123...).
 */
import { decodeMovieId, encodeMovieId } from '@/lib/movieId';

const IMDB_RE = /^tt\d{5,10}$/;
const WIKIDATA_RE = /^Q\d{1,12}$/;

export function isValidRawId(raw) {
  return typeof raw === 'string' && (IMDB_RE.test(raw) || WIKIDATA_RE.test(raw));
}

export function isImdbId(raw) {
  return typeof raw === 'string' && IMDB_RE.test(raw);
}

export function isQid(raw) {
  return typeof raw === 'string' && WIKIDATA_RE.test(raw);
}

/** URL parçasından ham kimliği çözer; geçersizse null. */
export function parseMovieParam(param) {
  if (typeof param !== 'string' || param.length > 40) return null;
  let s = param;
  try {
    s = decodeURIComponent(param);
  } catch {
    return null;
  }
  const raw = decodeMovieId(s);
  return isValidRawId(raw) ? raw : null;
}

export function moviePath(raw) {
  return `/movie/${encodeMovieId(raw)}`;
}

export { encodeMovieId };
