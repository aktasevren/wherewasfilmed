import Link from 'next/link';
import { getLocations, countCountries } from '@/lib/movies/locations';
import { posterUrl } from '@/lib/images';
import { SITE_URL, jsonLd } from '@/lib/site';
import Marquee from '@/app/components/Marquee';
import LocationsExplorer, { type Place } from './LocationsExplorer';
import LoadingStatus from './LoadingStatus';

type Movie = {
  imdbId: string;
  qid: string | null;
  title: string;
  year: number | null;
  overview: string | null;
  poster: string | null;
  director: string | null;
};

/** İlk açılış: harfler panoya düşer, gişe yazıcısı bilet basar, ampuller ilerlemeyi gösterir. */
export function LocationsLoading({ title, year }: { title: string; year: number | null }) {
  const word = title.length <= 14 ? title : 'Now showing';
  return (
    <section className="loading" aria-live="polite" aria-busy="true">
      <div className="wrap">
        <Marquee lines={[word]} drop className="load-marquee" />
        <div className="printer" aria-hidden>
          <div className="printer-body">
            <span className="printer-led" />
            <span className="printer-name">BOX OFFICE · TICKET PRINTER</span>
            <span className="printer-led" style={{ animationDelay: '.5s' }} />
          </div>
          <div className="print-slot">
            <div className="print-ticket">
              <div className="pt-top">
                <span>ADMIT ONE</span>
                <span>
                  {title.toUpperCase().slice(0, 22)}
                  {year ? ` · ${year}` : ''}
                </span>
              </div>
              <p className="msg">Finding the filming locations of {title}…</p>
              <div className="perf" />
              <div className="pt-foot">
                <span>ROW ?? · SEAT ??</span>
                <span>Nº {year ?? '0000'}</span>
              </div>
            </div>
          </div>
        </div>
        <LoadingStatus title={title} />
        <div className="bulb-progress" role="progressbar" aria-label="Loading filming locations" aria-valuetext="In progress" />
        <p className="load-note">
          The first showing of a title takes a few seconds while we pin every location. After that it opens instantly.
        </p>
      </div>
      <div className="seats" aria-hidden />
    </section>
  );
}

function summary(title: string, places: Place[], countries: number) {
  const names = [...new Set(places.map((p) => p.name.split(',')[0].trim()))].slice(0, 4);
  const list = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0];
  const where = countries > 1 ? `${countries} countries` : 'one country';
  return `${title} was filmed at ${places.length} known location${places.length === 1 ? '' : 's'} across ${where}, including ${list}.`;
}

function Notice({ title, text, href, cta }: { title: string; text: string; href: string; cta: string }) {
  return (
    <section className="locations">
      <div className="wrap notice">
        <p className="notice-title">{title}</p>
        <p className="notice-text">{text}</p>
        <Link href={href} className="btn-red notice-btn">
          {cta}
        </Link>
      </div>
    </section>
  );
}

export default async function LocationsSection({ movie, canonical }: { movie: Movie; canonical: string }) {
  let places: Place[];
  try {
    places = await getLocations(movie.imdbId);
  } catch (err) {
    console.error('[movie] locations failed:', (err as Error).message);
    return (
      <Notice
        title="The projector jammed."
        text="We couldn’t load the locations right now. This is usually temporary — please try again in a minute."
        href={canonical}
        cta="Try again"
      />
    );
  }

  if (!places.length) {
    return (
      <Notice
        title={`No locations listed for ${movie.title} yet.`}
        text="Try another title — most well-known movies and series have their filming locations listed."
        href="/"
        cta="Search another title"
      />
    );
  }

  const countries = countCountries(places);
  const countryWord = countries === 1 ? 'country' : 'countries';

  const movieLd = {
    '@context': 'https://schema.org',
    '@type': 'Movie',
    name: movie.title,
    url: `${SITE_URL}${canonical}`,
    sameAs: [`https://www.imdb.com/title/${movie.imdbId}/`, ...(movie.qid ? [`https://www.wikidata.org/wiki/${movie.qid}`] : [])],
    ...(movie.overview && { description: movie.overview }),
    ...(movie.poster && { image: posterUrl(movie.poster, 'w500') }),
    ...(movie.year && { datePublished: String(movie.year) }),
    ...(movie.director && { director: { '@type': 'Person', name: movie.director } }),
    contentLocation: places.slice(0, 50).map((p) => ({
      '@type': 'Place',
      name: p.name,
      ...(p.scene && { description: p.scene }),
      geo: { '@type': 'GeoCoordinates', latitude: p.lat, longitude: p.lng },
    })),
  };

  return (
    <section className="locations-stage" aria-labelledby="loc-title">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(movieLd)} />
      <h2 id="loc-title" className="sr-only">
        {places.length} filming locations of {movie.title}
      </h2>
      <LocationsExplorer
        places={places}
        sign={
          <Marquee
            lines={[`${places.length} locations · ${countries} ${countryWord}`]}
            redDigits
            label={`${places.length} filming locations in ${countries} ${countryWord}`}
          />
        }
      />
      <div className="wrap">
        <p className="loc-summary">{summary(movie.title, places, countries)}</p>
      </div>
    </section>
  );
}
