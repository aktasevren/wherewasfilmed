/**
 * Ampullü harf panosu. Metin harf harf "pano harflerine" çevrilir.
 * Satırlar `lines` ile verilir; `red` içindeki karakterler kırmızı basılır (ör. "?" ya da sayılar).
 */
type Props = {
  lines: string[];
  size?: 'hero' | 'sm';
  tagline?: string;
  redDigits?: boolean;
  drop?: boolean; // harfler tek tek panoya düşer (yükleniyor ekranı)
  className?: string;
  label?: string; // ekran okuyucu metni
};

const TILTS = ['1deg', '-1.5deg', '0deg', '1.2deg', '-.8deg', '.6deg', '-1.2deg'];

export default function Marquee({ lines, size = 'sm', tagline, redDigits, drop, className = '', label }: Props) {
  let n = 0;
  const board = lines.map((line, r) => (
    <span key={r} className="lb-row">
      {[...line.toUpperCase()].map((ch, i) => {
        if (ch === ' ') return <span key={i} className="sp" />;
        const idx = n++;
        const red = ch === '?' || ch === '!' || (redDigits && /\d/.test(ch));
        return (
          <span
            key={i}
            className={`lt${red ? ' red' : ''}${drop ? ' drop' : ''}`}
            style={drop ? ({ '--i': idx, '--r': TILTS[idx % TILTS.length] } as React.CSSProperties) : undefined}
          >
            {ch}
          </span>
        );
      })}
    </span>
  ));

  return (
    <div
      className={`marquee ${size === 'hero' ? 'marquee-hero' : 'marquee-sm'} ${className}`}
      {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}
    >
      <div className="marquee-inner">
        <div className="bulbs-x" aria-hidden style={{ gridColumn: '1/-1' }} />
        <div className="bulbs-y" aria-hidden />
        <div className="board">{board}</div>
        <div className="bulbs-y" aria-hidden />
        {tagline && (
          <p className="tagline" style={{ gridColumn: 2, margin: 0 }}>
            {tagline}
          </p>
        )}
        <div className="bulbs-x" aria-hidden style={{ gridColumn: '1/-1' }} />
      </div>
    </div>
  );
}
