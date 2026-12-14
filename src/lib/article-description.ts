import { parseFragment, type DefaultTreeAdapterTypes } from 'parse5';

// The old editor's 120-code-unit excerpt could shrink when whitespace was trimmed.
const legacySummaryLength = 119;
const descriptionTarget = 160;
const sentences = new Intl.Segmenter('ja', { granularity: 'sentence' });
const sentenceEnd = /[。！？.!?][」』）)]*$/u;

function nodeText(node: DefaultTreeAdapterTypes.ChildNode): string {
  if ('value' in node) return node.value;
  if (!('tagName' in node) || ['figure', 'img', 'pre', 'script', 'style'].includes(node.tagName)) {
    return '';
  }
  if (node.tagName === 'br') return ' ';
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
  return describeSentences(readableText(paragraphs));
}

function describeSentences(prose: string) {
  let description = '';
  let start = 0;
  for (const sentence of completeSentences(prose)) {
    if (!description) start = sentence.start;
    const candidate = prose.slice(start, sentence.end);
    if (Array.from(candidate).length <= descriptionTarget) {
      description = candidate;
    } else if (description) {
      break;
    }
  }
  return description;
}

function completeSentences(text: string) {
  // Keep punctuation such as （？） from splitting a sentence in the middle.
  const boundaries = text.replace(/[（(][^()（）]*[）)]/gu, (aside) =>
    aside.replace(/[。！？.!?]/gu, '、'),
  );
  return Array.from(sentences.segment(boundaries), ({ segment, index }) => {
    const original = text
      .slice(index, index + segment.length)
      .trimEnd()
      .replace(/[（(]$/u, '')
      .trimEnd();
    const value = original.trimStart();
    const end = index + original.length;
    return { text: value, start: end - value.length, end };
  }).filter((sentence) => sentenceEnd.test(sentence.text));
}

function describeSavedSummary(saved: string, html: string) {
  const labels = stripLinkTargets(saved);
  const rawUrl = /https?:\/\//u;
  if (!rawUrl.test(labels)) return labels;
  const intact = completeSentences(labels)
    .map(({ text }) => text)
    .filter((sentence) => !rawUrl.test(sentence));
  return intact.join(' ') || describeProse(parseFragment(html).childNodes) || undefined;
}

export function articleDescription(summary: string | null | undefined, html: string) {
  const saved = (summary ?? '').trim();
  if (!saved) return describeProse(parseFragment(html).childNodes) || undefined;
  const possiblyCut = saved.length >= legacySummaryLength && !sentenceEnd.test(saved);
  if (possiblyCut) {
    const blocks = parseFragment(html).childNodes;
    if (isBodyPrefix(saved, blocks)) {
      return describeProse(blocks) || describeSentences(readableText(saved)) || undefined;
    }
  }
  return describeSavedSummary(saved, html);
}

function isBodyPrefix(saved: string, blocks: DefaultTreeAdapterTypes.ChildNode[]) {
  const body = normalized(blocks.map(nodeText).join(' '));
  const prefix = normalized(saved);
  return prefix.length > 0 && body.startsWith(prefix) && body.length > prefix.length;
}
