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
  return text.replace(/\[([^\][\n]+)\]\(<?https?:\/\/[^\s<>)]+>?\)/gu, '$1');
}

function stripUrls(text: string) {
  return stripLinkTargets(text).replace(/https?:\/\/[^\s<>"'）)、。！？]+/gu, '');
}

function readableText(text: string) {
  const cleaned = stripUrls(text)
    .replace(/\s+/gu, ' ')
    .replace(/ ([、。！？])/gu, '$1')
    .trim();
  return /[\p{L}\p{N}]/u.test(cleaned) ? cleaned : '';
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

function completeSentences(text: string) {
  return Array.from(sentences.segment(text), ({ segment }) => segment.trim()).filter((sentence) =>
    sentenceEnd.test(sentence),
  );
}

function describeSavedSummary(saved: string, html: string) {
  const labels = stripLinkTargets(saved);
  const rawUrl = /https?:\/\//u;
  if (!rawUrl.test(labels)) return labels;
  const intact = completeSentences(labels).filter((sentence) => !rawUrl.test(sentence));
  return intact.join(' ') || describeProse(parseFragment(html).childNodes) || undefined;
}

export function articleDescription(summary: string | null | undefined, html: string) {
  const saved = (summary ?? '').trim();
  const possiblyCut = Array.from(saved).length === legacySummaryLimit && !sentenceEnd.test(saved);
  if (saved && !possiblyCut) return describeSavedSummary(saved, html);
  const blocks = parseFragment(html).childNodes;
  const cleaned = readableText(saved);
  const complete =
    cleaned && !isLegacyPrefix(saved, blocks) ? completeSentences(cleaned).join(' ') : '';
  return complete || describeProse(blocks) || cleaned || undefined;
}

function isLegacyPrefix(saved: string, blocks: DefaultTreeAdapterTypes.ChildNode[]) {
  const start = normalized(blocks.map(nodeText).join(' '));
  const prefix = normalized(saved);
  // The old editor saved the first 120 characters as a summary.
  return prefix.length > 0 && start.startsWith(prefix) && start.length > prefix.length;
}
