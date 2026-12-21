import { articleModifiedAt } from '../lib/article-modified-at';
import { getBlogArticles } from '../lib/blog-articles';
import { articlePath, siteUrl } from '../lib/site';
import { xmlResponse, xmlText } from '../lib/xml';

function sitemapEntry(path: string, modifiedAt?: string) {
  const lastmod = modifiedAt ? `<lastmod>${xmlText(modifiedAt)}</lastmod>` : '';
  return `  <url><loc>${xmlText(siteUrl(path))}</loc>${lastmod}</url>`;
}

export async function GET() {
  const articles = await getBlogArticles();
  const articleEntries = articles
    .filter(({ noindex }) => !noindex)
    .map(({ article }) =>
      sitemapEntry(
        articlePath(article.id),
        articleModifiedAt(article.data.publishedAt, article.data.modifiedAt),
      ),
    );
  const entries = [
    ...['', 'me/', 'blog/', 'reading/'].map((path) => sitemapEntry(path)),
    ...articleEntries,
  ];
  return xmlResponse(`<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.join('\n')}
</urlset>`);
}
