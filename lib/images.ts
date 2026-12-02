const TMDB = 'https://image.tmdb.org/t/p';

/**
 * Film afişi/arka plan görselleri açık mı? TMDB görselleri ticari olmayan kullanımda
 * atıfla serbest; site reklam/ortaklık geliri almaya başlarsa TMDB ile ticari anlaşma
 * gerekir. O durumda NEXT_PUBLIC_SHOW_POSTERS=false yapılır ve site tipografik
 * afişlere geçer (görsel hiç yüklenmez).
 */
export const SHOW_POSTERS = process.env.NEXT_PUBLIC_SHOW_POSTERS !== 'false';

/** TMDB yolu (/abc.jpg) ya da tam URL alır. Görseller kapalıysa null. */
export function posterUrl(path: string | null | undefined, size: 'w185' | 'w342' | 'w500' | 'w780' | 'w1280' = 'w342') {
  if (!path || !SHOW_POSTERS) return null;
  return path.startsWith('http') ? path : `${TMDB}/${size}${path}`;
}

/** Başlıktan sabit bir renk tonu (tipografik afişlerde her film farklı renkte görünsün). */
export function titleHue(title: string) {
  let h = 0;
  for (const ch of title) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h % 360;
}
