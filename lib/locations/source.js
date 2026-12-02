/**
 * Server-only: çekim yerlerini kaynaktan alır ve koordinatlarını sunucuda çözer.
 * Tarayıcı yalnızca /api/locations/:id cevabındaki sade listeyi görür; kaynak servis
 * ve geocoding sağlayıcısı network sekmesinde görünmez.
 */
import 'server-only';
import { connect } from '@/lib/db/mongo';
import GeocodeCache from '@/lib/db/GeocodeCache';

const LOCATIONS_SERVICE_BASE_URL = process.env.LOCATIONS_SERVICE_BASE_URL;
const GEOAPIFY_API_KEY = process.env.GEOAPIFY_API_KEY;

const QUERY_HASH = '9f2ac963d99baf72b7a108de141901f4caa8c03af2e1a08dfade64db843eff7b';
const PAGE_SIZE = 50;
const MAX_PAGES = 6;
const GEOCODE_CONCURRENCY = 5; // Geoapify ücretsiz plan: 5 istek/sn
const GEOCODE_CACHE_MAX = 5000;

const SOURCE_HEADERS = {
  Accept: 'application/graphql+json, application/json',
  'x-imdb-client-name': 'imdb-web-next-localized',
  'User-Agent':
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
};

export class SourceError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function isSourceConfigured() {
  return Boolean(LOCATIONS_SERVICE_BASE_URL);
}

function buildUrl(titleRef, after) {
  const variables = {
    const: titleRef,
    first: PAGE_SIZE,
    isAutoTranslationEnabled: false,
    locale: 'en-US',
    originalTitleText: false,
    ...(after && { after }),
  };
  const params = new URLSearchParams({
    operationName: 'TitleFilmingLocationsPaginated',
    variables: JSON.stringify(variables),
    extensions: JSON.stringify({ persistedQuery: { sha256Hash: QUERY_HASH, version: 1 } }),
  });
  return `${LOCATIONS_SERVICE_BASE_URL}/?${params.toString()}`;
}

function edgeToPlace(edge) {
  const node = edge?.node;
  const name = typeof node?.location === 'string' ? node.location.trim() : '';
  if (!name) return null;
  const qualifiers = node?.displayableProperty?.qualifiersInMarkdownList;
  const scene =
    Array.isArray(qualifiers) && qualifiers[0]?.markdown ? String(qualifiers[0].markdown).trim() : null;
  return { name, scene: scene || null };
}

/**
 * @returns {Promise<{ title: string|null, places: Array<{ name: string, scene: string|null }> } | null>}
 *   Kaynakta film yoksa null.
 */
export async function fetchFilmingPlaces(titleRef) {
  if (!LOCATIONS_SERVICE_BASE_URL) throw new SourceError(503, 'Locations service not configured');

  const places = [];
  let title = null;
  let after = null;

  for (let page = 0; page < MAX_PAGES; page++) {
    const res = await fetch(buildUrl(titleRef, after), {
      headers: SOURCE_HEADERS,
      signal: AbortSignal.timeout(12000),
      next: { revalidate: 60 * 60 * 24 },
    });
    if (res.status === 404) return page === 0 ? null : { title, places };
    if (res.status === 429) throw new SourceError(429, 'Too many requests');
    if (!res.ok) throw new SourceError(502, `Upstream responded ${res.status}`);

    const json = await res.json().catch(() => null);
    const titleObj = json?.data?.title;
    const conn = titleObj?.filmingLocations;
    if (!conn) return page === 0 ? null : { title, places };

    title = title || titleObj.titleText?.text || titleObj.originalTitleText?.text || null;
    for (const edge of conn.edges || []) {
      const p = edgeToPlace(edge);
      if (p) places.push(p);
    }
    if (!conn.pageInfo?.hasNextPage || !conn.pageInfo?.endCursor) break;
    after = conn.pageInfo.endCursor;
  }

  return { title, places };
}

// --- Geocoding (sunucu tarafı) ---

// Anahtar sürümü: çözme mantığı değişince eski önbellek kayıtları kullanılmasın.
const cacheKey = (name) => `v4|${name.toLowerCase()}`;
// Önbellek iki katmanlı: süreç içi Map (hızlı) + MongoDB (kalıcı, tüm sunucu örnekleri paylaşır).

const memCache = new Map();

function memGet(key) {
  if (!memCache.has(key)) return undefined;
  const v = memCache.get(key);
  memCache.delete(key);
  memCache.set(key, v);
  return v;
}

function memSet(key, value) {
  memCache.set(key, value);
  if (memCache.size > GEOCODE_CACHE_MAX) memCache.delete(memCache.keys().next().value);
}

async function getCacheModel() {
  try {
    const conn = await connect();
    return conn ? GeocodeCache : null;
  } catch {
    return null;
  }
}

function fromDoc(d) {
  return d.f ? { lat: d.la, lng: d.ln, bbox: d.b?.length >= 4 ? d.b : null, kind: d.t || null } : null;
}

function toDoc(key, geo) {
  return geo
    ? { k: key, f: true, la: geo.lat, ln: geo.lng, ...(geo.bbox && { b: geo.bbox }), ...(geo.kind && { t: geo.kind }) }
    : { k: key, f: false };
}

/** @returns {Promise<{ geo: object|null, definitive: boolean }>} definitive=false ise geçici hata (önbelleğe alınmaz). */
// Ülke adı → ISO kodu (Geoapify aramasını o ülkeyle sınırlamak için).
const COUNTRY_ALIASES = {
  usa: 'us', 'u.s.a.': 'us', us: 'us', 'united states': 'us', uk: 'gb', 'u.k.': 'gb', england: 'gb',
  scotland: 'gb', wales: 'gb', 'northern ireland': 'gb', 'great britain': 'gb', 'czech republic': 'cz',
  'west germany': 'de', 'east germany': 'de', 'soviet union': 'ru', ussr: 'ru', 'south korea': 'kr',
  'republic of ireland': 'ie', 'the netherlands': 'nl', turkey: 'tr', 'türkiye': 'tr', uae: 'ae',
};
let countryCodes = null;
function countryCode(name) {
  if (!countryCodes) {
    countryCodes = new Map(Object.entries(COUNTRY_ALIASES));
    const dn = new Intl.DisplayNames(['en'], { type: 'region' });
    for (let a = 65; a <= 90; a++) {
      for (let b = 65; b <= 90; b++) {
        const code = String.fromCharCode(a, b);
        try {
          const label = dn.of(code);
          // İlk gelen kazanır: FR, FX'ten ("Metropolitan France" da "France" görünüyor); GB, UK'den önce gelir.
          if (label && label !== code && !countryCodes.has(label.toLowerCase())) countryCodes.set(label.toLowerCase(), code.toLowerCase());
        } catch {}
      }
    }
  }
  const last = name.split(',').pop().trim().toLowerCase();
  return countryCodes.get(last) || null;
}

function featureToGeo(f) {
  const c = f?.geometry?.coordinates;
  if (!Array.isArray(c) || c.length < 2) return null;
  return {
    lat: c[1],
    lng: c[0],
    bbox: Array.isArray(f.bbox) && f.bbox.length >= 4 ? f.bbox : null,
    kind: f.properties?.result_type || f.properties?.type || null,
  };
}

/** @returns {Promise<object[]|null>} null = geçici hata */
async function geoapify(text, cc, type) {
  const url =
    `https://api.geoapify.com/v1/geocode/search?text=${encodeURIComponent(text)}&limit=1&lang=en` +
    (cc ? `&filter=countrycode:${cc}` : '') +
    (type ? `&type=${type}` : '') +
    `&apiKey=${GEOAPIFY_API_KEY}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
  if (!res.ok) return null;
  const data = await res.json();
  return data?.features ?? [];
}

async function geocodeRemote(name) {
  if (!GEOAPIFY_API_KEY) return { geo: null, definitive: false };
  try {
    const cc = countryCode(name);
    const parts = name.split(',').map((x) => x.trim()).filter(Boolean);

    // "California, USA" gibi iki parçalı adlar çoğunlukla eyalet/bölge: önce bölge olarak dene,
    // yoksa aynı adlı küçük bir kasabaya (California, Missouri gibi) düşer.
    if (parts.length === 2 && cc) {
      const states = await geoapify(parts[0], cc, 'state');
      const hit = states?.find((f) => {
        const st = String(f.properties?.state || f.properties?.name || '').toLowerCase();
        return st === parts[0].toLowerCase();
      });
      if (hit) return { geo: featureToGeo(hit), definitive: true };
    }

    const features = await geoapify(name, cc);
    if (features === null) return { geo: null, definitive: false };
    return { geo: featureToGeo(features[0]), definitive: true };
  } catch {
    return { geo: null, definitive: false };
  }
}

/** Yerlerin koordinatlarını çözer; bulunamayanlar listeden çıkar. Sıra korunur. */
export async function geocodePlaces(places) {
  const keys = places.map((p) => cacheKey(p.name));
  const resolved = new Map();

  for (const k of keys) {
    const v = memGet(k);
    if (v !== undefined) resolved.set(k, v);
  }

  const Model = await getCacheModel();
  let missing = [...new Set(keys.filter((k) => !resolved.has(k)))];
  if (Model && missing.length) {
    try {
      const docs = await Model.find({ k: { $in: missing } }).lean();
      for (const d of docs) {
        const v = fromDoc(d);
        resolved.set(d.k, v);
        memSet(d.k, v);
      }
    } catch (err) {
      console.warn('[geocode] cache read failed:', err.message);
    }
    missing = missing.filter((k) => !resolved.has(k));
  }

  if (missing.length) {
    const nameByKey = new Map(places.map((p) => [cacheKey(p.name), p.name]));
    const fresh = [];
    let next = 0;
    async function worker() {
      while (next < missing.length) {
        const k = missing[next++];
        const { geo, definitive } = await geocodeRemote(nameByKey.get(k));
        resolved.set(k, geo);
        if (definitive) {
          memSet(k, geo);
          fresh.push(toDoc(k, geo));
        }
      }
    }
    await Promise.all(Array.from({ length: Math.min(GEOCODE_CONCURRENCY, missing.length) }, worker));

    if (Model && fresh.length) {
      Model.bulkWrite(
        fresh.map((doc) => ({ updateOne: { filter: { k: doc.k }, update: { $set: doc }, upsert: true } })),
        { ordered: false }
      ).catch((err) => console.warn('[geocode] cache write failed:', err.message));
    }
  }

  return places
    .map((p, i) => {
      const geo = resolved.get(keys[i]);
      return geo ? { ...p, ...geo } : null;
    })
    .filter(Boolean);
}
