'use client';

import { useMemo, useState } from 'react';
import dynamic from 'next/dynamic';

export type Place = { name: string; scene: string | null; lat: number; lng: number; kind: string | null };

const LocationsMap = dynamic(() => import('./LocationsMap'), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse bg-navy-2" />,
});

function countryOf(name: string) {
  return name.split(',').pop()!.trim();
}

export default function LocationsExplorer({ places, sign }: { places: Place[]; sign?: React.ReactNode }) {
  const [active, setActive] = useState<number | null>(null);
  const [country, setCountry] = useState<string | null>(null);

  const countries = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of places) counts.set(countryOf(p.name), (counts.get(countryOf(p.name)) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [places]);

  // Haritada ve listede aynı numaralar kullanılsın diye orijinal sırayı koruyoruz.
  const visible = useMemo(
    () => places.map((p, i) => ({ ...p, i })).filter((p) => !country || countryOf(p.name) === country),
    [places, country]
  );

  return (
    <>
      <div className="wrap stage-top">
        {countries.length > 1 ? (
          <div className="filters" role="group" aria-label="Filter locations by country">
            <button
              type="button"
              className="tchip"
              aria-pressed={!country}
              onClick={() => {
                setCountry(null);
                setActive(null);
              }}
            >
              All <span className="n">{places.length}</span>
            </button>
            {countries.map(([c, n]) => (
              <button
                key={c}
                type="button"
                className="tchip"
                aria-pressed={country === c}
                onClick={() => {
                  setCountry(c);
                  setActive(null);
                }}
              >
                {c} <span className="n">{n}</span>
              </button>
            ))}
          </div>
        ) : (
          <span />
        )}
        {sign}
      </div>

      {/* Harita sinema perdesinde: iki yanda perde, altta koltuklar */}
      <div className="auditorium map-auditorium">
        <div className="valance" aria-hidden />
        <div className="stage">
          <div className="curtain l" aria-hidden />
          <div className="screen map-screen">
            <LocationsMap places={visible} active={active} onSelect={setActive} />
          </div>
          <div className="curtain r" aria-hidden />
        </div>
        <div className="seats" aria-hidden />
      </div>
    </>
  );
}
