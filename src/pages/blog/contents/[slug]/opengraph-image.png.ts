import type { APIRoute, GetStaticPaths, InferGetStaticPropsType } from 'astro';
import { articleSlug } from '../../../../lib/article-slug';
import { getBlogArticles } from '../../../../lib/blog-articles';
import { articleOgImage } from '../../../../lib/article-og-image';
import { seasonForDate } from '../../../../lib/seasonal-calendar';

export const getStaticPaths = (async () => {
  const articles = await getBlogArticles();
  return articles.map(({ article }) => ({
    params: { slug: articleSlug(article.id) },
    props: {
      title: article.data.title,
      season: seasonForDate(new Date(article.data.publishedAt)) ?? null,
    },
  }));
}) satisfies GetStaticPaths;

export const GET: APIRoute<InferGetStaticPropsType<typeof getStaticPaths>> = async ({ props }) =>
  articleOgImage(props.title, props.season);
