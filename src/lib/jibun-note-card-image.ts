import { articleOpenGraphPath, siteOpenGraphPages } from './site-open-graph.ts';

export function jibunNoteCardPath(url: string, siteOrigin: string) {
  const target = URL.parse(url);
  if (target?.origin !== siteOrigin) return;
  return target.pathname
    .replace(/^\/(?:silverbirder\.github\.io-new-2\/)?/u, '')
    .replace(/\/?$/u, '/');
}

export function jibunNoteCardImage(
  url: string,
  articlePaths: ReadonlySet<string>,
  siteOrigin: string,
) {
  const path = jibunNoteCardPath(url, siteOrigin);
  if (!path) return;
  if (articlePaths.has(path)) return articleOpenGraphPath(path);
  if (path === '/') return `${siteOpenGraphPages.home.imagePath}.png`;
  if (path === 'blog/') return `${siteOpenGraphPages.blog.imagePath}.png`;
  if (path === 'me/') return `${siteOpenGraphPages.me.imagePath}.png`;
}
