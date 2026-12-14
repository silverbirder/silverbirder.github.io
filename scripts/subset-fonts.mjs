import { readdir, readFile, writeFile } from 'node:fs/promises';
import { sep } from 'node:path';
import { create } from 'fontkit';
import { parse } from 'parse5';
import postcss from 'postcss';
import subsetFont from 'subset-font';

const output = new URL('../dist/', import.meta.url);
const fonts = new URL('fonts/', output);
const captionClass = 'notebook-photo-caption';
const ignoredTags = new Set(['script', 'style', 'svg', 'template']);

function textContent(node) {
  if (node.nodeName === '#text') return node.value;
  if (ignoredTags.has(node.tagName)) return '';
  const placeholder = node.attrs?.find(({ name }) => name === 'placeholder')?.value ?? '';
  return placeholder + (node.childNodes?.map(textContent).join('') ?? '');
}

function collectText(node, matches, collected) {
  if (matches(node)) collected.push(textContent(node));
  else node.childNodes?.forEach((child) => collectText(child, matches, collected));
}

function isCaption(node) {
  return node.attrs
    ?.find(({ name }) => name === 'class')
    ?.value.split(/\s+/u)
    .includes(captionClass);
}

function formatRange(start, end) {
  const prefix = `U+${start.toString(16).toUpperCase()}`;
  return start === end ? prefix : `${prefix}-${end.toString(16).toUpperCase()}`;
}

function unicodeRange(codePoints) {
  const ranges = [];
  for (const codePoint of codePoints) {
    const last = ranges.at(-1);
    if (last && codePoint === last.end + 1) last.end = codePoint;
    else ranges.push({ start: codePoint, end: codePoint });
  }
  return ranges.map(({ start, end }) => formatRange(start, end)).join(',');
}

function fontSource(filename) {
  return `url("./${filename}.woff2") format("woff2")`;
}

async function writeSubset(css, source, target, text, { replaceSource = false } = {}) {
  const full = await readFile(new URL(`${source}.woff2`, fonts));
  const characters = new Set(
    Array.from(text + text.normalize('NFC') + text.normalize('NFD'), (char) => char.codePointAt(0)),
  );
  const coverage = create(full).characterSet.toSorted((a, b) => a - b);
  const codePoints = coverage.filter((codePoint) => characters.has(codePoint));

  const originals = [];
  css.walkDecls('src', (decl) => {
    if (decl.value === fontSource(source) || (replaceSource && decl.value === fontSource(target))) {
      originals.push(decl.parent);
    } else if (decl.value === fontSource(target)) decl.parent.remove();
  });
  if (!originals.length) throw new Error(`Missing font face for ${source}`);
  if (!codePoints.length) return;

  const subset = await subsetFont(
    full,
    codePoints.map((point) => String.fromCodePoint(point)).join(''),
    {
      targetFormat: 'woff2',
      preserveNameIds: [0, 13, 14],
    },
  );
  await writeFile(new URL(`${target}.woff2`, fonts), subset);

  for (const original of originals) {
    const face = original.clone();
    face.walkDecls('src', (decl) => {
      decl.value = fontSource(target);
    });
    face.walkDecls('unicode-range', (decl) => decl.remove());
    if (replaceSource) original.replaceWith(face);
    else {
      face.append({ prop: 'unicode-range', value: unicodeRange(codePoints) });
      css.append(face);
    }
  }
}

const archive = [];
const site = [];
const captions = [];
const htmlFiles = (await readdir(output, { recursive: true })).filter((name) =>
  name.endsWith('.html'),
);
const pages = await Promise.all(
  htmlFiles.map((name) =>
    readFile(new URL(name.split(sep).map(encodeURIComponent).join('/'), output), 'utf8'),
  ),
);
for (const [index, html] of pages.entries()) {
  const filename = htmlFiles[index];
  const isArchive =
    filename === ['blog', 'index.html'].join(sep) ||
    filename.startsWith(['blog', 'tags', ''].join(sep));
  const isSite = html.includes('/fonts/site.css');
  if (isArchive || isSite || html.includes(captionClass)) {
    const document = parse(html);
    if (isArchive || isSite)
      collectText(document, (node) => node.tagName === 'body', isArchive ? archive : site);
    collectText(document, isCaption, captions);
  }
}

const archiveCss = new URL('archive.css', fonts);
const archiveStyles = postcss.parse(await readFile(archiveCss, 'utf8'));
async function addExtendedSubsets(styles, target, text) {
  const regular = 'rounded-x-mplus-1c-regular';
  const bold = 'rounded-x-mplus-1c-bold';
  await writeSubset(styles, `${regular}-extended`, `${regular}-${target}`, text);
  await writeSubset(styles, `${bold}-extended`, `${bold}-${target}`, text);
}

await addExtendedSubsets(archiveStyles, 'archive', archive.join('\n'));
await writeFile(archiveCss, archiveStyles.toString());

const siteCss = new URL('site.css', fonts);
const siteStyles = postcss.parse(await readFile(siteCss, 'utf8'));
await addExtendedSubsets(siteStyles, 'site', site.join('\n'));
// Only rendered captions use Yomogi. Archive controls can display additional text,
// so the archive keeps its original faces available alongside the subsets.
await writeSubset(siteStyles, 'yomogi-regular', 'yomogi-captions', captions.join('\n'), {
  replaceSource: true,
});
await writeFile(siteCss, siteStyles.toString());
