import { articleTags, type getBlogArticles } from './blog-articles';
import { articlePath } from './site';

type ArticleLink = { title: string; href: string };

export type ArticleNavigation = {
  previous?: ArticleLink;
  next?: ArticleLink;
  related: ArticleLink[];
};

type Articles = Awaited<ReturnType<typeof getBlogArticles>>;

export function getArticleRelated(articles: Articles) {
  const entries = articles
    .filter(({ noindex }) => !noindex)
    .map(({ article }) => ({
      id: article.id,
      title: article.data.title,
      href: `${import.meta.env.BASE_URL}${articlePath(article.id)}`,
      tags: articleTags(article.data.tags),
    }));
  return new Map<string, ArticleNavigation>(
    entries.map((entry, index) => {
      const previous = entries[index - 1];
      const next = entries[index + 1];
      const sharesTag = (candidate: typeof entry) =>
        candidate.tags.some((tag) => entry.tags.includes(tag));
      const older = entries.slice(0, index).filter(sharesTag).toReversed();
      const newer = entries.slice(index + 1).filter(sharesTag);
      const latestRelated = newer.pop() ?? older.shift();
      const related = [latestRelated, older[0], newer[0], ...older.slice(1), ...newer.slice(1)]
        .filter((candidate) => candidate !== undefined)
        .slice(0, 3);
      return [entry.id, { previous, next, related }];
    }),
  );
}
