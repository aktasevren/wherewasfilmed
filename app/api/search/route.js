/** Arama kutusu önerileri: GET /api/search?q=... */
import { NextResponse } from 'next/server';
import { searchMovies } from '@/lib/movies/search';

export async function GET(request) {
  const q = new URL(request.url).searchParams.get('q')?.trim() ?? '';
  if (q.length < 2) return NextResponse.json({ results: [] });
  try {
    const results = await searchMovies(q, 8);
    return NextResponse.json(
      { results },
      { headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400' } }
    );
  } catch (err) {
    console.warn('[search] failed:', err.message);
    return NextResponse.json({ results: [], error: 'unavailable' }, { status: 503 });
  }
}
