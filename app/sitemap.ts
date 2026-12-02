import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/site';
import { getTopMovieIds } from '@/lib/movies/popular';
import { getCachedMovies } from '@/lib/movies/meta';
import { isQid, moviePath } from '@/lib/movies/ids';
import { getAllBlogPosts } from '@/app/blog/posts';

export const revalidate = 86400;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const pages: MetadataRoute.Sitemap = [
    { url: SITE_URL, lastModified: now, changeFrequency: 'daily', priority: 1 },
    { url: `${SITE_URL}/blog`, lastModified: now, changeFrequency: 'weekly', priority: 0.6 },
    ...getAllBlogPosts().map((p) => ({
      url: `${SITE_URL}/blog/${p.slug}`,
      lastModified: new Date(p.date),
      changeFrequency: 'monthly' as const,
      priority: 0.5,
    })),
  ];

  const top = await getTopMovieIds(2000);
  const movies = await getCachedMovies(top.map((t) => t.id));
  const seen = new Set<string>();
  for (const t of top) {
    const m = movies.get(t.id);
    // Kanonik adres Wikidata kimliğiyle kurulur. Önbellekte olmayan tt kimlikleri
    // Q adresine yönleneceği için atlanır (sayfası bir kez açılınca eklenir).
    const canonicalId = m ? m.qid || m.imdbId : isQid(t.id) ? t.id : null;
    if (!canonicalId) continue;
    if (m?.locationCount === 0) continue; // çekim yeri olmayan (noindex) sayfalar
    const url = `${SITE_URL}${moviePath(canonicalId)}`;
    if (seen.has(url)) continue;
    seen.add(url);
    pages.push({ url, lastModified: t.lastModified ?? now, changeFrequency: 'weekly', priority: 0.8 });
  }
  return pages;
}
