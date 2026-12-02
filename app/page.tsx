import Link from 'next/link';
import Marquee from '@/app/components/Marquee';
import BoxOffice from '@/app/components/BoxOffice';
import Poster from '@/app/components/Poster';
import { getPopularMovies } from '@/lib/movies/popular';
import { getAllBlogPosts } from '@/app/blog/posts';

export const revalidate = 3600;
export const metadata = { alternates: { canonical: '/' } };

export default async function HomePage() {
  const popular = await getPopularMovies(12);
  const posts = getAllBlogPosts().slice(0, 3);

  return (
    <>
      <section className="facade" aria-labelledby="home-title">
        <div className="wrap">
          <p className="eyebrow">Every film · Every series · Every location</p>
          <h1 id="home-title" className="sr-only">
            Where was it filmed? Movie and TV filming locations on a map
          </h1>
          <Marquee size="hero" lines={['Where was it', 'filmed?']} tagline="Every filming location · pinned on the map" />
          <div className="canopy" aria-hidden />
          <div className="light-spill" aria-hidden />
        </div>
        <BoxOffice lede="Name a title and see every street, castle and rooftop it was shot on — all on one map." />
      </section>

      {popular.length > 0 && (
        <section className="wall" id="now-showing" aria-labelledby="wall-title">
          <div className="wrap">
            <div className="wall-head">
              <h2 id="wall-title">
                <span className="neon-script">Now Showing</span>
                <span className="sub">Popular this month</span>
              </h2>
            </div>
            <ol className="posters">
              {popular.map((m, i) => (
                <li key={m.id}>
                  <Link className="lightbox" href={m.href}>
                    <span className="rank">{String(i + 1).padStart(2, '0')}</span>
                    <Poster path={m.poster} title={m.title} sub={m.year} />
                    <div className="plaque">
                      <b>{m.title}</b>
                      <span>
                        {[m.year, m.locationCount ? `${m.locationCount} locations` : null].filter(Boolean).join(' · ')}
                      </span>
                    </div>
                  </Link>
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}

      <section className="program" aria-labelledby="how-title">
        <div className="wrap">
          <div className="wall-head">
            <h2 id="how-title">
              <span className="sub" style={{ color: 'var(--bulb)' }}>Tonight’s programme</span>
            </h2>
          </div>
          <ol className="steps">
            <li>
              <span className="step-n">Act I</span>
              <h3>Buy a ticket</h3>
              <p>Type any movie or TV show at the box office — classics, blockbusters, this year’s series.</p>
            </li>
            <li>
              <span className="step-n">Act II</span>
              <h3>Lights down</h3>
              <p>Every known filming location is pinned on the map, with the scene that was shot there.</p>
            </li>
            <li>
              <span className="step-n">Act III</span>
              <h3>Go there</h3>
              <p>Zoom into a city, find spots close to each other and turn your favorite film into a trip.</p>
            </li>
          </ol>
        </div>
      </section>

      {posts.length > 0 && (
        <section className="program" aria-labelledby="blog-title">
          <div className="wrap">
            <div className="wall-head">
              <h2 id="blog-title">
                <span className="neon-script">Reviews</span>
                <span className="sub">From the blog</span>
              </h2>
              <Link className="textlink" href="/blog">
                All articles →
              </Link>
            </div>
            <ul className="bills">
              {posts.map((p) => (
                <li key={p.slug}>
                  <Link href={`/blog/${p.slug}`} className="bill">
                    <span className="bill-meta">{p.readingTime}</span>
                    <span className="bill-title">{p.title}</span>
                    <span className="bill-desc">{p.description}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </>
  );
}
