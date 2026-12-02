'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';

type Result = { id: string; href: string; title: string; year: number | null; description: string };

type Props = {
  variant?: 'boxoffice' | 'sm';
  autoFocus?: boolean;
  defaultValue?: string;
};

/** Film arama kutusu: yazdıkça öneri getirir, Enter ile arama sayfasına gider. */
export default function SearchBox({ variant = 'boxoffice', autoFocus, defaultValue = '' }: Props) {
  const router = useRouter();
  const uid = useId();
  const [q, setQ] = useState(defaultValue);
  const [results, setResults] = useState<Result[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [active, setActive] = useState(-1);
  const boxRef = useRef<HTMLDivElement>(null);
  const reqRef = useRef(0);

  useEffect(() => {
    const term = q.trim();
    const n = ++reqRef.current;
    if (term.length < 2) {
      setResults([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(term)}`);
        const data = await res.json();
        if (n !== reqRef.current) return; // daha yeni bir arama başladı
        setResults(data.results ?? []);
        setFailed(!res.ok);
        setActive(-1);
      } catch {
        if (n === reqRef.current) setFailed(true);
      } finally {
        if (n === reqRef.current) setLoading(false);
      }
    }, 250);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (!boxRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  const go = (href: string) => {
    setOpen(false);
    router.push(href);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (active >= 0 && results[active]) return go(results[active].href);
    const term = q.trim();
    if (term.length >= 2) go(`/search/${encodeURIComponent(term)}`);
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (!open || !results.length) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((a) => (a + 1) % results.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => (a <= 0 ? results.length - 1 : a - 1));
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  const listId = `${uid}-list`;
  const showList = open && q.trim().length >= 2;
  const input = (
    <input
      id={`${uid}-q`}
      type="search"
      value={q}
      autoFocus={autoFocus}
      onChange={(e) => {
        setQ(e.target.value);
        setOpen(true);
      }}
      onFocus={() => setOpen(true)}
      onKeyDown={onKey}
      placeholder="Search a movie or TV show…"
      role="combobox"
      aria-expanded={showList}
      aria-controls={listId}
      aria-autocomplete="list"
      aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
      autoComplete="off"
      enterKeyHint="search"
      {...(variant === 'sm' && { 'aria-label': 'Search a movie or TV show' })}
    />
  );

  const list = showList && (
    <div id={listId} role="listbox" className="bo-suggest">
      {loading && !results.length ? (
        <p>Checking the programme…</p>
      ) : failed && !results.length ? (
        <p>The box office is closed for a moment. Please try again.</p>
      ) : !results.length ? (
        <p>No titles found for “{q.trim()}”.</p>
      ) : (
        <ul>
          {results.map((r, i) => (
            <li key={r.id}>
              <button
                type="button"
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === active}
                onMouseEnter={() => setActive(i)}
                onClick={() => go(r.href)}
              >
                <span style={{ minWidth: 0 }}>
                  <span className="t">{r.title}</span>
                  {r.description && <span className="d">{r.description}</span>}
                </span>
                {r.year && <span className="y">{r.year}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );

  if (variant === 'sm') {
    return (
      <div ref={boxRef} className="hs">
        <form role="search" onSubmit={submit} className="hs-form">
          {input}
        </form>
        {list}
      </div>
    );
  }

  return (
    <div ref={boxRef} style={{ position: 'relative' }}>
      <form className="counter" role="search" onSubmit={submit}>
        <label htmlFor={`${uid}-q`}>
          Admit one <b>—</b> which film or show?
        </label>
        <div className="slot">
          {input}
          <button className="btn-red" type="submit">
            Find locations
            <svg viewBox="0 0 18 18" aria-hidden>
              <path d="M2 9h12M9 4l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="2.2" />
            </svg>
          </button>
        </div>
      </form>
      {list}
    </div>
  );
}
