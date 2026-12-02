import { marqueeImage, OG_SIZE } from '@/lib/og';

export const alt = 'Where Was It Filmed — movie filming locations on a map';
export const size = OG_SIZE;
export const contentType = 'image/png';

export default function Image() {
  return marqueeImage({
    kicker: 'Every film · Every series · Every location',
    lines: ['Where was it', 'filmed?'],
    footer: 'wherewasfilmed.com',
  });
}
