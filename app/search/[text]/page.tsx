import type { Metadata } from 'next';
import Link from 'next/link';
import BoxOffice from '@/app/components/BoxOffice';
import { searchMovies } from '@/lib/movies/search';

type Props = { params: Promise<{ text: string }> };

function term(raw: string) {
  try {
    return decodeURIComponent(raw).trim().slice(0, 100);
  } catch {
    return raw.trim().slice(0, 100);
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const q = term((await params).text);
  return {
    title: `“${q}” — search filming locations`,
    description: `Movies and TV shows matching “${q}”. Pick a title to see where it was filmed on a map.`,
    // Arama sonuç sayfaları dizine eklenmez; filmlerin kendi sayfaları eklenir.
    robots: { index: false, follow: true },
  };
}

export default async function SearchPage({ params }: Props) {
  const q = term((await params).text);
  let results: Awaited<ReturnType<typeof searchMovies>> = [];
  let failed = false;
  try {
    results = await searchMovies(q, 20);
  } catch {
    failed = true;
  }

  return (
    <>
      <section className="facade search-facade">
        <BoxOffice picks={false} defaultValue={q} />
      </section>
      <section className="program" aria-labelledby="res-title">
        <div className="wrap">
          <div className="wall-head">
            <h1 id="res-title" className="res-title">
              Showing for <em>“{q}”</em>
            </h1>
          </div>
          {failed ? (
            <p className="notice-text">The box office is closed for a moment. Please try again shortly.</p>
          ) : results.length === 0 ? (
            <p className="notice-text">No movies or shows found. Check the spelling or try the original title.</p>
          ) : (
            <ol className="results">
              {results.map((r, i) => (
                <li key={r.id}>
                  <Link href={r.href} className="result">
                    <span className="result-n">{String(i + 1).padStart(2, '0')}</span>
                    <span className="result-main">
                      <span className="result-title">{r.title}</span>
                      {r.description && <span className="result-desc">{r.description}</span>}
                    </span>
                    <span className="result-year">{r.year ?? '—'}</span>
                  </Link>
                </li>
              ))}
            </ol>
          )}
        </div>
      </section>
    </>
  );
}
