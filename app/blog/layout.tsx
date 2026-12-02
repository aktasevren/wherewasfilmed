import type { Metadata } from 'next';
import { SITE_NAME } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Blog — Film Locations & Movie Travel Guides',
  description:
    'Articles about movie filming locations, set-jetting and film tourism: how to find where your favorite movies were shot.',
  alternates: { canonical: '/blog' },
  openGraph: { url: '/blog', title: `Blog | ${SITE_NAME}`, type: 'website' },
};

export default function BlogLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
