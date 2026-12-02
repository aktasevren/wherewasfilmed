'use client';

import { useState } from 'react';
import { posterUrl, titleHue } from '@/lib/images';

type Props = {
  path: string | null | undefined;
  title: string;
  sub?: string | number | null;
  size?: 'w185' | 'w342' | 'w500';
  priority?: boolean;
};

/**
 * Pirinç çerçeveli ışıklı afiş kutusu. Görsel yoksa, kapalıysa ya da yüklenemezse
 * filmin adıyla tipografik bir sinema afişi çizilir.
 */
export default function Poster({ path, title, sub, size = 'w342', priority }: Props) {
  const [broken, setBroken] = useState(false);
  const src = posterUrl(path, size);
  return (
    <div className="lb-frame">
      <div className="lb-glass">
        <div className="typo-poster" style={{ '--h': titleHue(title) } as React.CSSProperties} aria-hidden={!!src && !broken}>
          <span className="tp-top">Now showing</span>
          <span className="tp-title">{title}</span>
          <span className="tp-foot">
            <span>Admit one</span>
            {sub ? <b>{sub}</b> : null}
          </span>
        </div>
        {src && !broken && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={src}
            alt={`${title} poster`}
            loading={priority ? 'eager' : 'lazy'}
            fetchPriority={priority ? 'high' : undefined}
            decoding="async"
            onError={() => setBroken(true)}
          />
        )}
      </div>
    </div>
  );
}
