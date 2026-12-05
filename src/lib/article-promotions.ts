import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { z } from 'astro/zod';

const externalUrl = z
  .string()
  .trim()
  .refine(
    (value) => value === '' || ['https:', 'http:'].includes(URL.parse(value)?.protocol ?? ''),
  );

const promotions = z.array(
  z.object({
    title: z.string().trim().min(1),
    thumbnailUrl: externalUrl.optional(),
    description: z.string().trim().optional(),
    href: externalUrl.optional(),
  }),
);

function loadArticlePromotions() {
  const snapshot = process.env.BLOG_PUBLISHED_SNAPSHOT;
  if (!snapshot) return [];

  try {
    const source = readFileSync(resolve(snapshot, '..', 'article-promotions.json'), 'utf8');
    return promotions.parse(JSON.parse(source));
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') return [];
    throw error;
  }
}

export const articlePromotions = loadArticlePromotions();
