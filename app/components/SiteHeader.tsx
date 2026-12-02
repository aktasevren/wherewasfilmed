import Link from 'next/link';
import HeaderSearch from './HeaderSearch';

export default function SiteHeader() {
  return (
    <header className="sitebar">
      <div className="wrap">
        <Link className="brand" href="/" aria-label="Where Was It Filmed — home">
          <span className="brand-mark" aria-hidden />
          Where Was It <small>Filmed</small>
        </Link>
        <nav className="sitenav-wrap" aria-label="Main">
          <HeaderSearch />
          <Link href="/#now-showing" className="navlink hide-sm">
            Now showing
          </Link>
          <Link href="/blog" className="navlink">
            Blog
          </Link>
        </nav>
      </div>
    </header>
  );
}
