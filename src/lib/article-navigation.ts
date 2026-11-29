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
  const newest = entries.toReversed();
  return new Map<string, ArticleNavigation>(
    entries.map((entry, index) => {
      const previous = entries[index - 1];
      const next = entries[index + 1];
      const related = newest
        .filter((candidate) => candidate !== entry && candidate !== previous && candidate !== next)
        .filter((candidate) => candidate.tags.some((tag) => entry.tags.includes(tag)))
        .slice(0, 3);
      return [entry.id, { previous, next, related }];
    }),
  );
}
