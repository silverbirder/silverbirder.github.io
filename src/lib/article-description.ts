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

function stripLinkTargets(text: string) {
  return text.replace(/\[([^\]\n]+)\]\(<?https?:\/\/[^\s<>)]+>?\)/gu, '$1');
}

function stripUrls(text: string) {
  return stripLinkTargets(text).replace(/https?:\/\/[^\s<>"'）)、。！？]+/gu, '');
}

function readableText(text: string) {
  return stripUrls(text)
    .replace(/\s+/gu, ' ')
    .replace(/ +([、。！？])/gu, '$1')
    .trim();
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
  const prose = readableText(paragraphs);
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
  const cleaned = saved && readableText(saved);
  const possiblyCut =
    saved && Array.from(saved).length === legacySummaryLimit && !sentenceEnd.test(saved);
  if (saved && !possiblyCut) {
    const labels = stripLinkTargets(saved);
    if (!/https?:\/\//u.test(labels)) return labels;
    const intact = Array.from(sentences.segment(labels), ({ segment }) => segment.trim()).filter(
      (sentence) => sentenceEnd.test(sentence) && !/https?:\/\//u.test(sentence),
    );
    if (intact.length) return intact.join(' ');
    return describeProse(parseFragment(html).childNodes) || undefined;
  }

  const blocks = parseFragment(html).childNodes;
  if (saved && cleaned && !isLegacyPrefix(saved, blocks)) {
    const complete = Array.from(sentences.segment(cleaned), ({ segment }) => segment.trim()).filter(
      (sentence) => sentenceEnd.test(sentence),
    );
    if (complete.length) return complete.join(' ');
  }
  return describeProse(blocks) || (cleaned && /[\p{L}\p{N}]/u.test(cleaned) ? cleaned : undefined);
}

function isLegacyPrefix(saved: string, blocks: DefaultTreeAdapterTypes.ChildNode[]) {
  const start = normalized(blocks.map(nodeText).join(' '));
  const prefix = normalized(saved);
  // The old editor saved the first 120 characters as a summary.
  return prefix.length > 0 && start.startsWith(prefix) && start.length > prefix.length;
}
