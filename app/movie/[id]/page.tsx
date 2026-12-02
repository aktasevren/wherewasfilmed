import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, permanentRedirect } from 'next/navigation';
import Poster from '@/app/components/Poster';
import { getMovie } from '@/lib/movies/meta';
import { getCachedLocations } from '@/lib/movies/locations';
import { getPopularMovies } from '@/lib/movies/popular';
import { moviePath, parseMovieParam } from '@/lib/movies/ids';
import { SITE_URL, jsonLd } from '@/lib/site';
import LocationsSection, { LocationsLoading } from './LocationsSection';
import ViewTracker from './ViewTracker';

type Props = { params: Promise<{ id: string }> };

async function load(params: Props['params']) {
  const { id } = await params;
  const raw = parseMovieParam(id);
  if (!raw) notFound();
  const movie = await getMovie(raw);
  if (!movie) notFound();
  return { id, movie, canonical: moviePath(movie.qid || movie.imdbId) };
}

function formatRuntime(min: number | null) {
  if (!min) return null;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h ? `${h}h ${m ? `${m}m` : ''}`.trim() : `${m}m`;
}

function listNames(names: string[]) {
  return names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { movie, canonical } = await load(params);
  const name = movie.year ? `${movie.title} (${movie.year})` : movie.title;
  // Önbellekteki yerler varsa açıklamaya ilk birkaç yer adı yazılır (beklemeden).
  const cached = (await getCachedLocations(movie.imdbId)) as { name: string }[] | null;
  const count = cached?.length ?? movie.locationCount ?? null;
  const top = cached ? [...new Set(cached.map((p) => p.name.split(',')[0].trim()))].slice(0, 3) : [];
  const title = `Where Was ${name} Filmed? ${count ? `All ${count} ` : ''}Filming Locations`;
  const description = top.length
    ? `${movie.title} was filmed at ${count} locations, including ${listNames(top)}. See every filming location of ${name} on an interactive map, with the scene shot at each place.`
    : `Where was ${movie.title} filmed? See all filming locations of ${name} on an interactive map, with the scenes shot at each place.`;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical },
    // Hiç çekim yeri olmayan sayfalar ince içerik: dizine eklenmez, bağlantıları izlenir.
    ...(count === 0 && { robots: { index: false, follow: true } }),
    openGraph: { type: 'video.movie', url: canonical, title, description },
    twitter: { card: 'summary_large_image', title, description },
  };
}

export default async function MoviePage({ params }: Props) {
  const { id, movie, canonical } = await load(params);
  if (`/movie/${id}` !== canonical) permanentRedirect(canonical);

  const more = (await getPopularMovies(13)).filter((m) => m.href !== canonical).slice(0, 12);

  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: `${movie.title} filming locations`, item: `${SITE_URL}${canonical}` },
    ],
  };

  const factsLine = [
    movie.year ? <b key="y">{movie.year}</b> : null,
    formatRuntime(movie.runtime),
    movie.genres.join(', ') || null,
    movie.director ? (
      <span key="d">
        Directed by <b>{movie.director}</b>
      </span>
    ) : null,
  ].filter(Boolean);

  return (
    <article>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(breadcrumbLd)} />
      <ViewTracker id={canonical.split('/').pop()!} />

      {/* İnce başlık şeridi: dikkat haritada kalsın */}
      <section className="film-bar">
        <div className="wrap film-bar-inner">
          <div className="film-bar-poster">
            <Poster title={movie.title} sub={movie.year} />
          </div>
          <div className="film-bar-info">
            <nav className="crumb" aria-label="Breadcrumb">
              <Link href="/">Home</Link> / {movie.title}
            </nav>
            <h1>
              Where was <span className="ttl">{movie.title}</span> filmed?
            </h1>
            {factsLine.length > 0 && (
              <p className="facts">
                {factsLine.map((f, i) => (
                  <span key={i}>
                    {i > 0 && (
                      <span className="dot" aria-hidden>
                        ·
                      </span>
                    )}
                    {f}
                  </span>
                ))}
              </p>
            )}
          </div>
        </div>
      </section>

      <Suspense fallback={<LocationsLoading title={movie.title} year={movie.year} />}>
        <LocationsSection movie={movie} canonical={canonical} />
      </Suspense>

      {movie.overview && (
        <section className="film-about" aria-labelledby="about-title">
          <div className="wrap">
            <h2 id="about-title" className="kicker">
              About the film
            </h2>
            <p className="overview">{movie.overview}</p>
            {movie.wikiTitle && (
              <p className="source-note">
                From{' '}
                <a href={`https://en.wikipedia.org/wiki/${encodeURIComponent(movie.wikiTitle.replace(/ /g, '_'))}`} rel="noopener" target="_blank">
                  Wikipedia
                </a>
                , licensed under{' '}
                <a href="https://creativecommons.org/licenses/by-sa/4.0/" rel="noopener license" target="_blank">
                  CC BY-SA 4.0
                </a>
                .
              </p>
            )}
          </div>
        </section>
      )}

      {more.length > 0 && (
        <section className="wall more-films" aria-labelledby="more-title">
          <div className="wrap">
            <div className="wall-head">
              <h2 id="more-title">
                <span className="neon-script">Also showing</span>
                <span className="sub">More filming locations</span>
              </h2>
            </div>
            <ul className="more-list">
              {more.map((m) => (
                <li key={m.id}>
                  <Link href={m.href} className="tchip more-chip">
                    Where was {m.title} filmed?
                    {m.year ? <span className="n">{m.year}</span> : null}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </article>
  );
}
