import type { APIRoute, GetStaticPaths, InferGetStaticPropsType } from 'astro';
import { homePlantImage, plantSeasons } from '../../lib/seasonal-plant-art';

export const getStaticPaths = (() =>
  plantSeasons.map((season) => ({
    params: { theme: season },
    props: { season },
  }))) satisfies GetStaticPaths;

export const GET: APIRoute<InferGetStaticPropsType<typeof getStaticPaths>> = ({ props }) =>
  new Response(homePlantImage(props.season), { headers: { 'Content-Type': 'image/svg+xml' } });
