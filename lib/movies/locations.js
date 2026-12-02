/**
 * Bir filmin çekim yerleri (koordinatlı). Sıra:
 *   1) Postgres geocoded_locations (varsa)
 *   2) MongoDB sonuç önbelleği (LocationSet, 30 gün)
 *   3) Kaynak + sunucu tarafı geocoding → önbelleğe yaz
 * Aynı film için aynı anda gelen istekler tek bir işte birleştirilir.
 */
import 'server-only';
import { connect } from '@/lib/db/mongo';
import LocationSet from '@/lib/db/LocationSet';
import { getGeocodedLocations } from '@/lib/db/pg';
import { fetchFilmingPlaces, geocodePlaces, isSourceConfigured } from '@/lib/locations/source';
import { isImdbId } from './ids';
import { saveLocationCount } from './meta';

const CACHE_DAYS = 30;
const DAY = 24 * 60 * 60 * 1000;
const inflight = new Map();

/** @typedef {{ name: string, scene: string|null, lat: number, lng: number, kind: string|null }} Place */

function fromDoc(l) {
  return { name: l.n, scene: l.s || null, lat: l.la, lng: l.ln, kind: l.k || null };
}

function toDoc(p) {
  return { n: p.name, ...(p.scene && { s: p.scene }), la: p.lat, ln: p.lng, ...(p.kind && { k: p.kind }) };
}

async function db() {
  try {
    return await connect();
  } catch {
    return null;
  }
}

/** Önbellekte hazır sonuç varsa hemen döner, yoksa null (beklemeden). */
export async function getCachedLocations(imdbId) {
  if (!isImdbId(imdbId) || !(await db())) return null;
  try {
    const doc = await LocationSet.findById(imdbId).lean();
    if (doc && Date.now() - new Date(doc.u).getTime() < CACHE_DAYS * DAY) return doc.l.map(fromDoc);
  } catch (err) {
    console.warn('[locations] cache read failed:', err.message);
  }
  return null;
}

async function resolve(imdbId) {
  const rows = await getGeocodedLocations(imdbId);
  if (rows?.length) {
    return rows.map((r) => ({
      name: r.place,
      scene: r.desc && r.desc !== 'No description available' ? r.desc : null,
      lat: r.Ycoor,
      lng: r.Xcoor,
      kind: r.placeType || null,
    }));
  }

  const cached = await getCachedLocations(imdbId);
  if (cached) return cached;

  if (!isSourceConfigured()) throw new Error('Locations source not configured');
  const result = await fetchFilmingPlaces(imdbId);
  const places = result?.places?.length ? await geocodePlaces(result.places) : [];
  const list = places.map(({ name, scene, lat, lng, kind }) => ({ name, scene, lat, lng, kind }));

  // Yer bulundu ama hiçbirinin koordinatı çözülemediyse büyük ihtimalle geçici bir hata: önbelleğe yazma.
  const looksTransient = (result?.places?.length ?? 0) > 0 && list.length === 0;
  if (!looksTransient && (await db())) {
    LocationSet.updateOne({ _id: imdbId }, { $set: { l: list.map(toDoc), u: new Date() } }, { upsert: true }).catch(
      (err) => console.warn('[locations] cache write failed:', err.message)
    );
    saveLocationCount(imdbId, list.length);
  }
  return list;
}

/** @returns {Promise<Place[]>} */
export function getLocations(imdbId) {
  if (!isImdbId(imdbId)) return Promise.resolve([]);
  if (inflight.has(imdbId)) return inflight.get(imdbId);
  const p = resolve(imdbId).finally(() => inflight.delete(imdbId));
  inflight.set(imdbId, p);
  return p;
}

/** Ülke sayısı: yer adının son parçasından (ör. "Paris, France" → France). */
export function countCountries(places) {
  return new Set(places.map((p) => p.name.split(',').pop().trim()).filter(Boolean)).size;
}
