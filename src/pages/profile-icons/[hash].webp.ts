import type { APIRoute, GetStaticPaths } from 'astro';
import sharp from 'sharp';
import {
  meFeaturedIcons,
  meRibbonColumns,
  meRibbonHash,
  meRibbonIconPosition,
  meRibbonIcons,
  meRibbonQuality,
  meRibbonRows,
  meRibbonTileSize,
  meToolIconSize,
} from '../../lib/me-tool-icons';

export const getStaticPaths = (() => [
  ...Array.from(
    new Map(meFeaturedIcons.map(({ hash, bytes }) => [hash, bytes])),
    ([hash, bytes]) => ({
      params: { hash },
      props: { bytes },
    }),
  ),
  { params: { hash: meRibbonHash } },
]) satisfies GetStaticPaths;

const transparent = { r: 0, g: 0, b: 0, alpha: 0 };

async function ribbonImage() {
  const tiles = await Promise.all(
    meRibbonIcons.map(async ({ bytes }, index) => {
      const { column, row } = meRibbonIconPosition(index);
      const input = await sharp(bytes)
        .resize(meRibbonTileSize, meRibbonTileSize, { fit: 'contain', background: transparent })
        .png()
        .toBuffer();
      return { input, left: column * meRibbonTileSize, top: row * meRibbonTileSize };
    }),
  );
  return sharp({
    create: {
      width: meRibbonColumns * meRibbonTileSize,
      height: meRibbonRows * meRibbonTileSize,
      channels: 4,
      background: transparent,
    },
  })
    .composite(tiles)
    .webp({ quality: meRibbonQuality })
    .toBuffer();
}

export const GET: APIRoute = async ({ props }) => {
  const image = props.bytes
    ? await sharp(props.bytes)
        .resize(meToolIconSize, meToolIconSize, { fit: 'inside' })
        .webp({ lossless: true })
        .toBuffer()
    : await ribbonImage();
  return new Response(new Uint8Array(image), { headers: { 'Content-Type': 'image/webp' } });
};
