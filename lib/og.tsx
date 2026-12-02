import { ImageResponse } from 'next/og';

export const OG_SIZE = { width: 1200, height: 630 };

/** Google Fonts'tan yalnızca gereken harfleri TTF olarak indirir; olmazsa varsayılan yazı tipi. */
async function font(family: string, weight: number, text: string) {
  try {
    const css = await (
      await fetch(`https://fonts.googleapis.com/css2?family=${family}:wght@${weight}&text=${encodeURIComponent(text)}`, {
        signal: AbortSignal.timeout(4000),
      })
    ).text();
    const url = css.match(/src: url\((.+?)\) format\('(opentype|truetype)'\)/)?.[1];
    if (!url) return null;
    return await (await fetch(url, { signal: AbortSignal.timeout(4000) })).arrayBuffer();
  } catch {
    return null;
  }
}

const BULB = { width: 14, height: 14, borderRadius: 7, background: '#FFE7A8', boxShadow: '0 0 14px 4px rgba(255,199,101,.8)' };

function Bulbs({ n }: { n: number }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%' }}>
      {Array.from({ length: n }, (_, i) => (
        <div key={i} style={BULB} />
      ))}
    </div>
  );
}

/** Işıklı sinema tabelası biçiminde paylaşım görseli. */
export async function marqueeImage({ kicker, lines, footer }: { kicker: string; lines: string[]; footer: string }) {
  const upper = lines.map((l) => l.toUpperCase());
  const longest = Math.max(...upper.map((l) => l.length));
  const size = Math.min(longest > 24 ? 58 : longest > 16 ? 74 : longest > 11 ? 92 : 112, upper.length >= 3 ? 84 : 112);
  const all = `${kicker}${upper.join('')}${footer}`.toUpperCase() + '0123456789·?';
  const data = await font('Big+Shoulders', 900, all);

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'radial-gradient(ellipse at 50% 30%, #1C2540 0%, #0A0D16 70%)',
          fontFamily: data ? 'Marq' : 'sans-serif',
          padding: 48,
        }}
      >
        <div style={{ display: 'flex', color: '#E0B25A', fontSize: 30, letterSpacing: 8, marginBottom: 22 }}>{kicker.toUpperCase()}</div>
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            width: 1000,
            padding: '22px 26px',
            background: '#B3141C',
            borderRadius: 10,
            border: '6px solid #6E0B10',
            boxShadow: '0 30px 80px rgba(0,0,0,.6)',
          }}
        >
          <Bulbs n={30} />
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              margin: '14px 0',
              padding: '14px 30px',
              background: '#FBEFD3',
              border: '4px solid #6E0B10',
            }}
          >
            {upper.map((l, i) => (
              <div
                key={i}
                style={{ display: 'flex', fontSize: size, lineHeight: 1, color: '#1E1712', letterSpacing: 2, textAlign: 'center', padding: '2px 0' }}
              >
                {l}
              </div>
            ))}
          </div>
          <Bulbs n={30} />
        </div>
        <div style={{ display: 'flex', marginTop: 28, color: '#FFF3D6', fontSize: 36, letterSpacing: 4 }}>{footer.toUpperCase()}</div>
      </div>
    ),
    { ...OG_SIZE, ...(data && { fonts: [{ name: 'Marq', data, weight: 900 as const, style: 'normal' as const }] }) }
  );
}
