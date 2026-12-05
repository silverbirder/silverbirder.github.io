import { siteDescription, siteName } from '../lib/site';
import { primitive } from '../styles/design-tokens.json';

const pageBackground = `hsl(${primitive['palette-neutral-0-hue'].value}, ${primitive['palette-neutral-0-saturation'].value}, ${primitive['palette-neutral-0-lightness'].value})`;

export function GET() {
  const base = import.meta.env.BASE_URL;
  const iconSizes = [32, 48, 72, 96, 144, 192, 512];
  return new Response(
    JSON.stringify({
      name: siteName,
      short_name: 'ノート',
      description: siteDescription,
      id: base,
      lang: 'ja',
      display: 'standalone',
      start_url: base,
      scope: base,
      background_color: pageBackground,
      theme_color: pageBackground,
      icons: iconSizes.map((size) => ({
        src: `${base}icon/${size}`,
        sizes: `${size}x${size}`,
        type: 'image/png',
      })),
    }),
    { headers: { 'Content-Type': 'application/manifest+json; charset=utf-8' } },
  );
}
