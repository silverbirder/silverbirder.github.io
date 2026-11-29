import { jaModel, Parser } from 'budoux';

const parser = new Parser(jaModel);
const graphemes = new Intl.Segmenter('ja', { granularity: 'grapheme' });
const ellipsis = '…';

type Fits = (text: string) => Promise<boolean>;

function characters(text: string) {
  return Array.from(graphemes.segment(text), ({ segment }) => segment);
}

async function fittingPrefix(parts: string[], fits: Fits, index = 0, prefix = ''): Promise<string> {
  const part = parts[index];
  if (part === undefined) return prefix;
  const next = prefix + part;
  if (!(await fits(next.trimEnd()))) return prefix;
  return fittingPrefix(parts, fits, index + 1, next);
}

export async function wrapOgTitle(title: string, fits: Fits) {
  const content = title.trim();
  if (!content) return [];
  if (await fits(content)) return [content];

  const firstLine =
    (await fittingPrefix(parser.parse(content), fits)) ||
    (await fittingPrefix(characters(content), fits));
  if (!firstLine) return [ellipsis];

  const rest = content.slice(firstLine.length).trimStart();
  if (await fits(rest)) return [firstLine.trimEnd(), rest];

  const secondLine = await fittingPrefix(characters(rest), (part) => fits(part + ellipsis));
  return [firstLine.trimEnd(), secondLine.trimEnd() + ellipsis];
}
