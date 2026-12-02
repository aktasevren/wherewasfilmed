/** Başlıktan sabit bir renk tonu (tipografik afişlerde her film farklı renkte görünsün). */
export function titleHue(title: string) {
  let h = 0;
  for (const ch of title) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h % 360;
}
