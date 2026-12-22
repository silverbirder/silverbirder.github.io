import { html, parseFragment, type DefaultTreeAdapterTypes as Html } from 'parse5';

const siteHostname = 'silverbirder.dev';
export const externalLinkIconPath = 'M5.5 2.5h-4v8h8v-4M7.5 1.5h3v3m0-3L5 7';
const externalMark = `<span class="external-link-tail" aria-hidden="true"><svg class="external-link-mark" viewBox="0 0 12 12" width="12" height="12" fill="none" stroke="currentColor" stroke-width="0.5" stroke-linecap="round" stroke-linejoin="round"><path vector-effect="non-scaling-stroke" d="${externalLinkIconPath}"/></svg></span>`;

function attribute(element: Html.Element, name: string) {
  return element.attrs.find((attr) => attr.name === name)?.value;
}

function* elements(parent: Html.ParentNode): Generator<Html.Element> {
  for (const child of parent.childNodes) {
    if (!('tagName' in child) || child.namespaceURI !== html.NS.HTML) continue;
    yield child;
    yield* elements(child);
  }
}

function externalHostname(link: Html.Element, page: URL) {
  const href = attribute(link, 'href');
  if (!href) return;
  const url = URL.parse(href, page);
  if (!url || !['http:', 'https:'].includes(url.protocol)) return;
  if (url.hostname === page.hostname || url.hostname === siteHostname) return;
  return url.hostname;
}

function isSameSiteArticleLink(link: Html.Element) {
  const url = URL.parse(attribute(link, 'href') ?? '');
  if (url?.hostname !== siteHostname || !['http:', 'https:'].includes(url.protocol)) return false;
  for (
    let ancestor = link.parentNode;
    ancestor && 'tagName' in ancestor;
    ancestor = ancestor.parentNode
  ) {
    if (attribute(ancestor, 'class')?.split(/\s+/u).includes('notebook-body')) return true;
  }
  return false;
}

function labelLocation(link: Html.Element) {
  const descendants = [...elements(link)];
  const label = descendants.find(
    (element) =>
      attribute(element, 'data-link-label') !== undefined ||
      attribute(element, 'class')?.split(/\s+/u).includes('notebook-photo-caption'),
  );
  if (!label && descendants.some((element) => element.tagName === 'img')) return;
  return (label ?? link).sourceCodeLocation;
}

function iconMarkup(link: Html.Element, favicon: string, tail: string) {
  const [label] = link.childNodes;
  const bareUrl =
    link.childNodes.length === 1 &&
    label?.nodeName === '#text' &&
    'value' in label &&
    label.value === attribute(link, 'href');
  return bareUrl
    ? {
        start: `<span class="external-link-url"><span class="external-link-head" aria-hidden="true">${favicon}</span>`,
        end: `${tail}</span>`,
      }
    : { start: favicon, end: tail };
}

function faviconMarkup(link: Html.Element, hostname: string, local?: string) {
  const preferred = URL.parse(attribute(link, 'data-link-favicon') ?? '');
  const src =
    local ??
    (preferred?.protocol === 'https:'
      ? preferred.href.replaceAll('&', '&amp;').replaceAll('"', '&quot;')
      : `https://icons.duckduckgo.com/ip3/${encodeURIComponent(hostname)}.ico`);
  return `<img class="external-link-favicon" src="${src}" alt="" width="16" height="16" loading="lazy" decoding="async" referrerpolicy="no-referrer">`;
}

type Edit = { from: number; to: number; content: string };

function attributeEdit(link: Html.Element, name: string, value: string): Edit[] {
  const start = link.sourceCodeLocation?.startTag;
  if (!start || attribute(link, name) === value) return [];
  const existing = link.sourceCodeLocation?.attrs?.[name];
  const content = name + '="' + value.replaceAll('&', '&amp;').replaceAll('"', '&quot;') + '"';
  if (existing) return [{ from: existing.startOffset, to: existing.endOffset, content }];
  const offset = start.endOffset - 1;
  return [{ from: offset, to: offset, content: ' ' + content }];
}

function externalTabEdits(link: Html.Element) {
  const rel = (attribute(link, 'rel') ?? '').split(/\s+/u).filter(Boolean);
  const tokens = new Map(rel.map((token) => [token.toLowerCase(), token]));
  tokens.delete('opener');
  tokens.set('noopener', 'noopener');
  tokens.set('noreferrer', 'noreferrer');
  return [
    ...attributeEdit(link, 'target', '_blank'),
    ...attributeEdit(link, 'rel', [...tokens.values()].join(' ')),
  ];
}

function faviconOffset(link: Html.Element) {
  for (const child of link.childNodes) {
    if ('tagName' in child && attribute(child, 'data-link-favicon-slot') !== undefined)
      return child.sourceCodeLocation?.startTag?.endOffset;
  }
  return undefined;
}

function iconEdits(link: Html.Element, hostname?: string, local?: string): Edit[] {
  if (link.childNodes.length === 0 || (!hostname && !local)) return [];
  const location = labelLocation(link);
  if (!location?.startTag || !location.endTag) return [];
  const favicon = faviconMarkup(link, hostname ?? siteHostname, local);
  const icons = iconMarkup(link, favicon, hostname ? externalMark : '');
  const start = faviconOffset(link) ?? location.startTag.endOffset;
  return [
    { from: start, to: start, content: icons.start },
    { from: location.endTag.startOffset, to: location.endTag.startOffset, content: icons.end },
  ];
}

export function addExternalLinkIcons(markup: string, page: URL, articleFavicon?: string) {
  markup = markup.replace(
    /(<a\b[^>]*?\shref=["'])https:\/\/silverbirder\.github\.io(?=\/|["'?#])/giu,
    '$1https://silverbirder.dev',
  );
  const edits: Edit[] = [];
  const fragment = parseFragment(markup, { sourceCodeLocationInfo: true });
  for (const link of elements(fragment)) {
    if (link.tagName !== 'a') continue;
    const hostname = externalHostname(link, page);
    if (hostname) edits.push(...externalTabEdits(link));
    const local = articleFavicon && isSameSiteArticleLink(link) ? articleFavicon : undefined;
    edits.push(...iconEdits(link, hostname, local));
  }

  // Keep rendered markup intact, including scripts and whitespace around inline links.
  let position = 0;
  let result = '';
  for (const { from, to, content } of edits.toSorted((a, b) => a.from - b.from)) {
    result += markup.slice(position, from) + content;
    position = to;
  }
  return result + markup.slice(position);
}
