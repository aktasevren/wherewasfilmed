'use client';

import { useState } from 'react';
import { usePathname } from 'next/navigation';
import SearchBox from './SearchBox';

/** Üst menüdeki arama. Ana sayfada gizli (orada gişe penceresi var). */
export default function HeaderSearch() {
  const pathname = usePathname();
  // Açık olduğu sayfanın yolunu tutar; sayfa değişince kendiliğinden kapanır.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;

  if (pathname === '/') return null;

  return (
    <>
      <div className="hs-desktop">
        <SearchBox variant="sm" />
      </div>
      <button
        type="button"
        onClick={() => setOpenOn(open ? null : pathname)}
        className="hs-toggle"
        aria-label={open ? 'Close search' : 'Open search'}
        aria-expanded={open}
      >
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
          {open ? <path d="M6 6l12 12M18 6 6 18" /> : <><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>}
        </svg>
      </button>
      {open && (
        <div className="hs-mobile">
          <SearchBox variant="sm" autoFocus />
        </div>
      )}
    </>
  );
}
