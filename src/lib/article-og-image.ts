import { articlePlantArtwork } from './seasonal-plant-art';
import type { Season } from './seasonal-calendar';
import { wrapOgTitle } from './og-title-lines';
import { centerOgText, ogImageSize, ogTitleFits, renderOpenGraphImage } from './open-graph-image';

export async function articleOgImage(title: string, season: Season | null) {
  const titleInset = 88;
  const titleSize = 68;
  const titleWidth = ogImageSize.width - 2 * titleInset;
  const titleRowHeight = 84;
  const avatarDiameter = 104;
  const avatarGap = 48;

  const titleLines = await wrapOgTitle(title, (line) => ogTitleFits(line, titleSize, titleWidth));
  const titleBlockHeight = titleLines.length * titleRowHeight;
  const groupHeight = titleBlockHeight + avatarGap + avatarDiameter;
  const titleTop = (ogImageSize.height - groupHeight) / 2;
  const avatarTop = titleTop + titleBlockHeight + avatarGap;
  const text = await Promise.all(
    titleLines.map((line, index) =>
      centerOgText(line, titleSize, titleTop + (index + 0.5) * titleRowHeight),
    ),
  );

  const titleBottom = Math.max(...text.map((line) => line.top + line.height));
  const decoration = season ? await articlePlantArtwork(season, titleBottom) : undefined;
  return renderOpenGraphImage(
    text,
    { top: avatarTop, diameter: avatarDiameter, padding: 15, border: 4 },
    decoration,
  );
}
