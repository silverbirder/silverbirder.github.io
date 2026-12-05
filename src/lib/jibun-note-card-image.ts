import { articleOpenGraphPath, siteOpenGraphPages } from './site-open-graph.ts';

export function jibunNoteCardImage(
  url: string,
  articlePaths: ReadonlySet<string>,
  siteOrigin: string,
) {
  const target = URL.parse(url);
  if (target?.origin !== siteOrigin) return;
  const path = target.pathname
    .replace(/^\/(?:silverbirder\.github\.io-new-2\/)?/u, '')
    .replace(/\/?$/u, '/');
  if (articlePaths.has(path)) return articleOpenGraphPath(path);
  if (path === '/') return `${siteOpenGraphPages.home.imagePath}.png`;
  if (path === 'blog/') return `${siteOpenGraphPages.blog.imagePath}.png`;
  if (path === 'me/') return `${siteOpenGraphPages.me.imagePath}.png`;
}
