import { parseFragment, type DefaultTreeAdapterTypes } from 'parse5';

const legacySummaryLimit = 120;
const descriptionTarget = 160;
const sentences = new Intl.Segmenter('ja', { granularity: 'sentence' });
const sentenceEnd = /[。！？.!?][」』）)]*$/u;

function nodeText(node: DefaultTreeAdapterTypes.ChildNode): string {
  if ('value' in node) return node.value;
  if (!('tagName' in node) || ['pre', 'script', 'style'].includes(node.tagName)) return '';
  if (node.tagName === 'br') return ' ';
  if (node.tagName === 'img') return node.attrs.find(({ name }) => name === 'alt')?.value ?? '';
  if (node.tagName === 'figure') {
    const caption = node.childNodes.find(
      (child) => 'tagName' in child && child.tagName === 'figcaption',
    );
    if (caption) return nodeText(caption);
  }
  return node.childNodes.map(nodeText).join('');
}

function stripUrls(text: string) {
  return text.replace(/https?:\/\/[^\s<>"'）)、。！？]+/gu, '');
}

function normalized(text: string) {
  return stripUrls(text)
    .normalize('NFKC')
    .replace(/[^\p{L}\p{N}]/gu, '');
}

function describeProse(blocks: DefaultTreeAdapterTypes.ChildNode[]) {
  const paragraphs = blocks
    .filter((node) => 'tagName' in node && node.tagName === 'p')
    .map(nodeText)
    .join(' ');
  const prose = stripUrls(paragraphs).replace(/\s+/gu, ' ').trim();
  let description = '';
  for (const { segment } of sentences.segment(prose)) {
    const candidate = description ? `${description} ${segment.trim()}` : segment.trim();
    if (description && Array.from(candidate).length > descriptionTarget) break;
    description = candidate;
  }
  return description;
}

export function articleDescription(summary: string | null | undefined, html: string) {
  const saved = summary?.trim();
  const possiblyCut =
    saved && Array.from(saved).length === legacySummaryLimit && !sentenceEnd.test(saved);
  if (saved && !possiblyCut) return saved;

  const blocks = parseFragment(html).childNodes;
  if (saved && !isLegacyPrefix(saved, blocks)) {
    const complete = Array.from(
      sentences.segment(stripUrls(saved).replace(/\s+/gu, ' ').trim()),
      ({ segment }) => segment.trim(),
    ).filter((sentence) => sentenceEnd.test(sentence));
    if (complete.length) return complete.join(' ');
  }
  return describeProse(blocks) || saved;
}

function isLegacyPrefix(saved: string, blocks: DefaultTreeAdapterTypes.ChildNode[]) {
  const start = normalized(blocks.map(nodeText).join(' '));
  const prefix = normalized(saved);
  // The old editor saved the first 120 characters as a summary.
  return prefix.length > 0 && start.startsWith(prefix) && start.length > prefix.length;
}
