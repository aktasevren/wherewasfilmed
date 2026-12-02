import type { Metadata, Viewport } from 'next';
import { Archivo, Big_Shoulders, Courier_Prime, Yellowtail } from 'next/font/google';
import './globals.css';
import SiteHeader from '@/app/components/SiteHeader';
import SiteFooter from '@/app/components/SiteFooter';
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL, jsonLd } from '@/lib/site';

const marq = Big_Shoulders({ subsets: ['latin', 'latin-ext'], weight: ['700', '800', '900'], variable: '--font-marq', display: 'swap' });
const type = Courier_Prime({ subsets: ['latin', 'latin-ext'], weight: ['400', '700'], style: ['normal', 'italic'], variable: '--font-type', display: 'swap' });
const text = Archivo({ subsets: ['latin', 'latin-ext'], variable: '--font-text', display: 'swap' });
const neon = Yellowtail({ subsets: ['latin'], weight: '400', variable: '--font-neon', display: 'swap' });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} — Movie Filming Locations on a Map`,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  authors: [{ name: 'Evren Aktaş', url: 'https://github.com/aktasevren' }],
  creator: 'Evren Aktaş',
  formatDetection: { email: false, address: false, telephone: false },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    siteName: SITE_NAME,
    url: SITE_URL,
    title: `${SITE_NAME} — Movie Filming Locations on a Map`,
    description: SITE_DESCRIPTION,
  },
  twitter: { card: 'summary_large_image', creator: '@aktasevren' },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 },
  },
  category: 'Entertainment',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0A0D16',
};

const webSiteLd = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: SITE_NAME,
  url: SITE_URL,
  description: SITE_DESCRIPTION,
  potentialAction: {
    '@type': 'SearchAction',
    target: { '@type': 'EntryPoint', urlTemplate: `${SITE_URL}/search/{search_term_string}` },
    'query-input': 'required name=search_term_string',
  },
};

const organizationLd = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: SITE_NAME,
  url: SITE_URL,
  logo: `${SITE_URL}/assets/film.png`,
  sameAs: ['https://github.com/aktasevren'],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${marq.variable} ${type.variable} ${text.variable} ${neon.variable}`}>
      <body className="flex min-h-dvh flex-col">
        <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(webSiteLd)} />
        <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(organizationLd)} />
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:bg-glow focus:px-3 focus:py-2 focus:text-ink"
        >
          Skip to content
        </a>
        <SiteHeader />
        <main id="main" className="flex-1">
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
