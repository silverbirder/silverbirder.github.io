import type { APIRoute, GetStaticPaths } from 'astro';
import sharp from 'sharp';
import { meToolIcons, meToolIconSize } from '../../lib/me-tool-icons';

export const getStaticPaths = (() =>
  Array.from(new Map(meToolIcons.map(({ hash, bytes }) => [hash, bytes])), ([hash, bytes]) => ({
    params: { hash },
    props: { bytes },
  }))) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ props }) => {
  const image = await sharp(props.bytes)
    .resize(meToolIconSize, meToolIconSize, { fit: 'inside' })
    .webp({ lossless: true })
    .toBuffer();
  return new Response(new Uint8Array(image), { headers: { 'Content-Type': 'image/webp' } });
};
