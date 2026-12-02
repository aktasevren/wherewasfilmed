import { redirect } from 'next/navigation';

/** /search?q=... → /search/<q> (eski bağlantılar ve Google site araması için). */
export default async function SearchIndex({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const term = (q ?? '').trim();
  redirect(term ? `/search/${encodeURIComponent(term)}` : '/');
}
