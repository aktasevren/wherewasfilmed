import Link from 'next/link';
import Marquee from '@/app/components/Marquee';
import BoxOffice from '@/app/components/BoxOffice';

export const metadata = { title: 'Page not found', robots: { index: false } };

export default function NotFound() {
  return (
    <section className="facade" aria-labelledby="nf-title">
      <div className="wrap">
        <p className="eyebrow">Error 404</p>
        <h1 id="nf-title" className="sr-only">This scene was cut</h1>
        <Marquee size="hero" lines={['This scene', 'was cut!']} tagline="We couldn’t find that page or title" />
        <div className="canopy" aria-hidden />
        <div className="light-spill" aria-hidden />
      </div>
      <BoxOffice picks={false} />
      <p className="wrap" style={{ textAlign: 'center', paddingBottom: 48 }}>
        <Link className="textlink" href="/">← Back to the lobby</Link>
      </p>
    </section>
  );
}
