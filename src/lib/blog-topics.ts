import type { BlogArchiveEntry } from './blog-articles';

const topics = [
  {
    tag: 'フロントエンド',
    title: 'Webフロントエンドの実装とレビュー',
    description:
      'Web画面のコードレビュー、CSSによる配色、Storybookの見た目を画像で比べるテストを紹介します。',
    recommendations: [
      { id: '20260312', note: 'Webフロントエンドのコードレビューで確認する観点を整理する。' },
      { id: '20251127', note: 'CSSで基準色から背景色と文字色を決める方法を学ぶ。' },
      { id: '20251203', note: 'Storybookの画面を画像で比較し、見た目の変化を検出する。' },
    ],
  },
  {
    tag: 'テスト',
    title: 'Webアプリのテスト設計と自動化',
    description:
      'Webアプリのテストをどこに書くか、UIの見た目をどう検証するか、PRごとにE2Eテストをどう動かすかを紹介します。',
    recommendations: [
      { id: '20260605', note: 'アプリの構成に合わせて、どのテストをどこに書くか考える。' },
      { id: '20251203', note: 'VitestとPlaywrightを使い、Storybookの画面を画像で比較する。' },
      { id: '20260907', note: 'TestcontainersでPRごとにテスト環境を用意し、E2Eテストを動かす。' },
    ],
  },
];

export function getBlogTopics(entries: readonly BlogArchiveEntry[]) {
  return topics.flatMap(({ tag, title, description, recommendations }) => {
    const articles = recommendations.flatMap(({ id, note }) => {
      const entry = entries.find(
        (candidate) => candidate.id === id && !candidate.noindex && candidate.tags.includes(tag),
      );
      return entry ? [{ title: entry.title, href: entry.url, note }] : [];
    });
    return articles.length ? [{ tag, title, description, articles }] : [];
  });
}
