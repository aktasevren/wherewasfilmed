import { marqueeImage, OG_SIZE } from '@/lib/og';
import { getAllBlogPosts } from '@/app/blog/posts';

export const alt = 'Where Was It Filmed — blog';
export const size = OG_SIZE;
export const contentType = 'image/png';

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = getAllBlogPosts().find((p) => p.slug === slug);
  const title = post?.title ?? 'From the blog';
  // Başlığı tabelaya sığacak 2–3 satıra böl.
  const words = title.replace(/\s*\(.*\)\s*$/, '').split(/\s+/);
  const lines: string[] = [];
  for (const w of words) {
    const last = lines[lines.length - 1];
    if (last && (last + ' ' + w).length <= 20) lines[lines.length - 1] = last + ' ' + w;
    else lines.push(w);
  }
  return marqueeImage({ kicker: 'Reviews · From the blog', lines: lines.slice(0, 3), footer: 'wherewasfilmed.com' });
}
