'use client';

import { useEffect, useState } from 'react';

/** Yükleniyor ekranında dönen durum satırları. */
export default function LoadingStatus({ title }: { title: string }) {
  const lines = [
    `Finding the filming locations of ${title}…`,
    'Checking the studio call sheets…',
    'Pinning every place on the map…',
    'Tearing the ticket stubs…',
  ];
  const [i, setI] = useState(0);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = setInterval(() => setI((x) => (x + 1) % 4), 2600);
    return () => clearInterval(t);
  }, []);
  return <p className="status">{lines[i]}</p>;
}
