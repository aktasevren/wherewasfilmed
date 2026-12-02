export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.wherewasfilmed.com').replace(/\/$/, '');
export const SITE_NAME = 'Where Was It Filmed';
export const SITE_TAGLINE = 'Movie filming locations on a map';
export const SITE_DESCRIPTION =
  'Discover where your favorite movies and TV shows were filmed. Search any title and see every filming location on an interactive map.';

/** JSON-LD'yi <script> içine güvenle gömmek için. */
export function jsonLd(obj: object) {
  return { __html: JSON.stringify(obj).replace(/</g, '\\u003c').replace(/>/g, '\\u003e') };
}
