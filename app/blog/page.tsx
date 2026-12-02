import Link from 'next/link';
import { getAllBlogPosts } from './posts';

export default function BlogIndexPage() {
  const posts = getAllBlogPosts();
  return (
    <div className="page py-12 sm:py-16">
      <p className="kicker">Blog</p>
      <h1 className="mt-2 max-w-3xl font-marq uppercase text-4xl font-semibold leading-tight sm:text-5xl">
        Film locations &amp; movie travel guides
      </h1>
      <p className="mt-4 max-w-2xl text-muted">
        Iconic filming locations, set-jetting tips and the stories behind where movies were made.
      </p>
      <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {posts.map((p) => (
          <li key={p.slug}>
            <Link href={`/blog/${p.slug}`} className="card group flex h-full flex-col p-6 transition hover:border-brass">
              <p className="text-xs text-muted">
                {new Date(p.date).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })} ·{' '}
                {p.readingTime}
              </p>
              <h2 className="mt-3 font-marq uppercase text-xl leading-snug text-bulb group-hover:text-glow">{p.title}</h2>
              <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-muted">{p.description}</p>
              <span className="mt-4 text-sm text-glow">Read →</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
