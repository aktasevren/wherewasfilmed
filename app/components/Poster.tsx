import { titleHue } from '@/lib/images';

type Props = {
  title: string;
  sub?: string | number | null;
};

/**
 * Pirinç çerçeveli ışıklı afiş kutusu: filmin adıyla tipografik sinema afişi.
 * (Lisanslı afiş görselleri kullanılmıyor.)
 */
export default function Poster({ title, sub }: Props) {
  // En uzun kelimeye göre yazı boyu: kelimeler bölünmesin.
  const longest = Math.max(...title.split(/\s+/).map((w) => w.length));
  const fit = longest > 10 || title.length > 34 ? 'xs' : longest > 7 || title.length > 22 ? 'sm' : 'md';
  return (
    <div className="lb-frame">
      <div className="lb-glass">
        <div className="typo-poster" style={{ '--h': titleHue(title) } as React.CSSProperties} role="img" aria-label={`${title} poster`}>
          <span className="tp-top" aria-hidden>Now showing</span>
          <span className={`tp-title tp-${fit}`} aria-hidden>{title}</span>
          <span className="tp-foot" aria-hidden>
            <span>Admit one</span>
            {sub ? <b>{sub}</b> : null}
          </span>
        </div>
      </div>
    </div>
  );
}
