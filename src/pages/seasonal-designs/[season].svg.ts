import type { APIRoute, GetStaticPaths } from 'astro';
import type { Season } from '../../lib/seasonal-calendar';
import { plantSeasons, previewPlantImage } from '../../lib/seasonal-plant-art';

export const getStaticPaths = (() =>
  plantSeasons.map((season) => ({
    params: { season },
    props: { season },
  }))) satisfies GetStaticPaths;

export const GET: APIRoute<{ season: Season }> = async ({ props }) =>
  new Response(await previewPlantImage(props.season), {
    headers: { 'Content-Type': 'image/svg+xml' },
  });
