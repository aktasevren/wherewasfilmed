import { marqueeImage, OG_SIZE } from '@/lib/og';
import { getMovie } from '@/lib/movies/meta';
import { parseMovieParam } from '@/lib/movies/ids';

export const alt = 'Filming locations on a map';
export const size = OG_SIZE;
export const contentType = 'image/png';

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const raw = parseMovieParam((await params).id);
  const movie = raw ? await getMovie(raw) : null;
  const title = movie?.title ?? 'This film';
  const count = movie?.locationCount;
  return marqueeImage({
    kicker: movie?.year ? `Now showing · ${movie.year}` : 'Now showing',
    lines: ['Where was', title.length > 34 ? `${title.slice(0, 32)}…` : title, 'filmed?'],
    footer: count ? `${count} filming locations · on the map` : 'Every filming location · on the map',
  });
}
