import { copyFile, mkdir } from 'node:fs/promises';
import { copyPublishedSnapshot, removeStaleArticles } from './cms-snapshot.mjs';

const cache = new URL('../.cache/', import.meta.url);
const directory = new URL('cms-published/', cache);
await mkdir(directory, { recursive: true });

const snapshot = process.env.BLOG_PUBLISHED_SNAPSHOT;
if (snapshot) {
  await copyPublishedSnapshot(snapshot, directory);
} else {
  if (process.env.VERCEL_ENV === 'production')
    throw new Error('BLOG_PUBLISHED_SNAPSHOT is required');
  const fixtures = ['20261101.md'];
  if (process.env.ASTRO_NOTEBOOK_TEST === '1') {
    fixtures.push('20251203.md', 'sitemap-noindex.md', 'snippet-markdown.md');
  }
  await Promise.all(
    fixtures.map((name) =>
      copyFile(new URL(`../tests/fixtures/${name}`, import.meta.url), new URL(name, directory)),
    ),
  );
  await removeStaleArticles(directory, new Set(fixtures));
}
