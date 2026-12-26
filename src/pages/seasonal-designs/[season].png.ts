import type { APIRoute, GetStaticPaths } from 'astro';
import { articleOgImage } from '../../lib/article-og-image';
import type { Season } from '../../lib/seasonal-calendar';
import { plantSeasons } from '../../lib/seasonal-plant-art';

export const getStaticPaths = (() =>
  plantSeasons.map((season) => ({
    params: { season },
    props: { season },
  }))) satisfies GetStaticPaths;

export const GET: APIRoute<{ season: Season }> = ({ props }) =>
  articleOgImage('季節のデザイン', props.season);
