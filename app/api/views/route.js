/**
 * Film görüntüleme kaydı (popüler liste ve sitemap için): POST { id: <URL'deki kod> }
 * - Yalnızca geçerli kimlikler (tt... / Q...) kaydedilir.
 * - Aynı IP aynı filmi 6 saatte bir sayılır; IP başına saatte en çok 30 kayıt.
 */
import { NextResponse } from 'next/server';
import { connect } from '@/lib/db/mongo';
import SearchRecord from '@/lib/db/SearchRecord';
import { parseMovieParam } from '@/lib/movies/ids';
import { getCachedMovies } from '@/lib/movies/meta';

const SAME_MOVIE_MS = 6 * 60 * 60 * 1000;
const WINDOW_MS = 60 * 60 * 1000;
const MAX_PER_WINDOW = 30;
const seen = new Map(); // `${ip}|${id}` -> zaman
const perIp = new Map(); // ip -> { start, count }

function clientIp(request) {
  return (
    request.headers.get('x-forwarded-for')?.split(',')[0].trim() ||
    request.headers.get('x-real-ip') ||
    'local'
  );
}

function allow(ip, id) {
  const now = Date.now();
  if (seen.size > 50000) seen.clear();
  if (perIp.size > 50000) perIp.clear();

  const key = `${ip}|${id}`;
  if (now - (seen.get(key) ?? 0) < SAME_MOVIE_MS) return false;

  const w = perIp.get(ip);
  if (!w || now - w.start > WINDOW_MS) perIp.set(ip, { start: now, count: 1 });
  else if (w.count >= MAX_PER_WINDOW) return false;
  else w.count++;

  seen.set(key, now);
  return true;
}

export async function POST(request) {
  const body = await request.json().catch(() => null);
  const raw = parseMovieParam(typeof body?.id === 'string' ? body.id : '');
  if (!raw) return NextResponse.json({ ok: false }, { status: 400 });

  if (!allow(clientIp(request), raw)) return NextResponse.json({ ok: true, counted: false });

  try {
    if (!(await connect())) return NextResponse.json({ ok: false }, { status: 503 });
    const movie = (await getCachedMovies([raw])).get(raw);
    await SearchRecord.create({ m: raw, t: movie?.title?.slice(0, 80) || '', at: new Date() });
    return NextResponse.json({ ok: true, counted: true });
  } catch (err) {
    console.warn('[views] failed:', err.message);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
