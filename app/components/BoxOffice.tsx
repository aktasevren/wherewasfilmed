import Link from 'next/link';
import SearchBox from './SearchBox';

const PICKS = ['Inception', 'The Lord of the Rings', 'Game of Thrones', 'Harry Potter', 'Dune'];

/** Gişe penceresi: neon tabela, pirinç kemer, konuşma ızgarası ve arama. */
export default function BoxOffice({ lede, picks = true, defaultValue }: { lede?: string; picks?: boolean; defaultValue?: string }) {
  return (
    <div className="boxoffice wrap">
      <p className="bo-sign" aria-hidden>
        Box Office
      </p>
      <div className="bo-window">
        <div className="bo-glass">
          <div className="grille" aria-hidden />
          <p className="bo-hours">Open every night · Films &amp; TV series</p>
          {lede && <p className="bo-lede">{lede}</p>}
          <SearchBox variant="boxoffice" defaultValue={defaultValue} />
        </div>
        <div className="ledge" aria-hidden />
      </div>
      {picks && (
        <div className="picks">
          <span className="picks-label">Tonight:</span>
          {PICKS.map((t) => (
            <Link key={t} className="tchip" href={`/search/${encodeURIComponent(t)}`}>
              {t}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
