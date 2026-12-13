import { blogTagPath, getBlogArchive, getBlogArticles } from '../lib/blog-articles';
import { getBlogTopics } from '../lib/blog-topics';
import { articlePath, siteUrl } from '../lib/site';
import { xmlResponse, xmlText } from '../lib/xml';

export async function GET() {
  const articles = await getBlogArticles();
  const articlePaths = articles
    .filter(({ noindex }) => !noindex)
    .map(({ article }) => articlePath(article.id));
  const topicPaths = getBlogTopics(await getBlogArchive(articles)).map(({ tag }) =>
    blogTagPath(tag),
  );
  const paths = ['', 'me/', 'blog/', ...topicPaths, ...articlePaths];
  const entries = paths.map((path) => `  <url><loc>${xmlText(siteUrl(path))}</loc></url>`);
  return xmlResponse(`<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.join('\n')}
</urlset>`);
}
