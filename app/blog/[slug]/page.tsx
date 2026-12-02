import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getAllBlogPosts, getBlogPostBySlug } from '../posts';
import { SITE_NAME, SITE_URL, jsonLd } from '@/lib/site';

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return getAllBlogPosts().map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = getBlogPostBySlug((await params).slug);
  if (!post) return {};
  const url = `/blog/${post.slug}`;
  return {
    title: post.title,
    description: post.description.slice(0, 160),
    alternates: { canonical: url },
    openGraph: { type: 'article', url, title: post.title, description: post.description, publishedTime: post.date },
  };
}

export default async function BlogPostPage({ params }: Props) {
  const post = getBlogPostBySlug((await params).slug);
  if (!post) notFound();
  const url = `${SITE_URL}/blog/${post.slug}`;
  const others = getAllBlogPosts().filter((p) => p.slug !== post.slug).slice(0, 3);

  const articleLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.description,
    datePublished: post.date,
    dateModified: post.date,
    author: { '@type': 'Person', name: 'Evren Aktaş', url: 'https://github.com/aktasevren' },
    publisher: { '@type': 'Organization', name: SITE_NAME, url: SITE_URL },
    mainEntityOfPage: url,
    keywords: post.tags.join(', '),
  };

  return (
    <article className="page max-w-3xl py-12 sm:py-16">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(articleLd)} />
      <nav aria-label="Breadcrumb" className="text-sm text-muted">
        <Link href="/" className="hover:text-bulb">Home</Link>
        <span className="mx-2" aria-hidden>/</span>
        <Link href="/blog" className="hover:text-bulb">Blog</Link>
      </nav>
      <p className="kicker mt-8">
        {new Date(post.date).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })} ·{' '}
        {post.readingTime}
      </p>
      <h1 className="mt-3 font-marq uppercase text-3xl font-semibold leading-tight sm:text-5xl">{post.title}</h1>
      <p className="mt-4 text-lg leading-relaxed text-muted">{post.description}</p>
      <div className="mt-10 space-y-6 text-[17px] leading-[1.8] text-bulb/85">
        {post.body.map((para, i) => (
          <p key={i}>{para}</p>
        ))}
      </div>
      <div className="card mt-12 p-6">
        <p className="font-marq uppercase text-xl">Find a movie’s filming locations</p>
        <p className="mt-1 text-sm text-muted">Search any title and see every location on a map.</p>
        <Link href="/" className="btn-red mt-4 h-12 no-underline">
          Start searching
        </Link>
      </div>
      {others.length > 0 && (
        <aside className="mt-14">
          <p className="kicker">Keep reading</p>
          <ul className="mt-4 space-y-3">
            {others.map((o) => (
              <li key={o.slug}>
                <Link href={`/blog/${o.slug}`} className="font-marq uppercase text-lg text-bulb hover:text-glow">
                  {o.title}
                </Link>
              </li>
            ))}
          </ul>
        </aside>
      )}
    </article>
  );
}
