import type { BlogArchiveEntry } from './blog-articles';

const indexableTags = [
  { tag: 'フロントエンド', articleIds: ['20260312', '20251127', '20251203'] },
  { tag: 'テスト', articleIds: ['20260605', '20251203', '20260907'] },
];

export function getIndexableBlogTags(entries: readonly BlogArchiveEntry[]) {
  return indexableTags
    .filter(({ tag, articleIds }) =>
      entries.some(
        ({ id, noindex, tags }) => !noindex && articleIds.includes(id) && tags.includes(tag),
      ),
    )
    .map(({ tag }) => tag);
}
