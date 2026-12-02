import Link from 'next/link';

export default function SiteFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="sitefoot">
      <div className="wrap foot-grid">
        <div>
          <p className="foot-brand">
            <span className="brand-mark" aria-hidden /> Where Was It <small>Filmed</small>
          </p>
          <p className="foot-text">Every filming location of your favorite movies and TV shows, pinned on the map.</p>
        </div>
        <nav aria-label="Footer" className="foot-links">
          <Link href="/">Search a title</Link>
          <Link href="/#now-showing">Now showing</Link>
          <Link href="/blog">Blog &amp; guides</Link>
          <a href="https://github.com/aktasevren" rel="noopener">Made by Evren Aktaş</a>
        </nav>
      </div>
      <p className="wrap foot-legal">
        © {year} Where Was It Filmed. Film data and images: <a href="https://www.themoviedb.org" rel="noopener">TMDB</a>{' '}
        and <a href="https://www.wikidata.org" rel="noopener">Wikidata</a>. This product uses the TMDB API but is not
        endorsed or certified by TMDB. Map © <a href="https://www.openstreetmap.org/copyright" rel="noopener">OpenStreetMap</a>{' '}
        contributors.
      </p>
    </footer>
  );
}
