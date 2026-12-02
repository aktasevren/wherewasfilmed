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
        © {year} Where Was It Filmed. Film data: <a href="https://www.wikidata.org" rel="noopener">Wikidata</a> (CC0).
        Film summaries: <a href="https://en.wikipedia.org" rel="noopener">Wikipedia</a> (
        <a href="https://creativecommons.org/licenses/by-sa/4.0/" rel="noopener license">CC BY-SA 4.0</a>). Map ©{' '}
        <a href="https://www.openstreetmap.org/copyright" rel="noopener">OpenStreetMap</a> contributors.
      </p>
    </footer>
  );
}
