import type { MarkdownIt as MarkdownItInstance } from 'markdown-it';
import type { TextParamSubstitution } from './textParamSpans';

type Tokens = ReturnType<MarkdownItInstance['parse']>;
type Token = Tokens[number];
const textTypes = new Set(['text', 'code_inline', 'code_block', 'fence', 'softbreak']);
const contentOf = (token: Token) => (token.type === 'softbreak' ? ' ' : token.content);
const leaves = (tokens: Tokens): Token[] =>
  tokens.flatMap((token) =>
    token.children ? leaves(token.children) : textTypes.has(token.type) ? [token] : [],
  );

type Boundary = { index: number; name: string; open: boolean };
function readTrackedLeaf(
  content: string,
  boundaries: RegExp,
  markers: Map<string, Boundary>,
  initial: Boundary | undefined,
) {
  const spans: TextParamSubstitution[] = [];
  let cursor = 0;
  let text = '';
  let active = initial;
  const append = (fragment: string) => {
    if (active && fragment)
      spans.push({ name: active.name, start: text.length, end: text.length + fragment.length });
    text += fragment;
  };
  for (const match of content.matchAll(boundaries)) {
    append(content.slice(cursor, match.index));
    const boundary = markers.get(match[0])!;
    if (boundary.open) {
      if (active) return undefined;
      active = boundary;
    } else {
      if (active?.index !== boundary.index) return undefined;
      active = undefined;
    }
    cursor = match.index + match[0].length;
  }
  append(content.slice(cursor));
  return { text, spans, active };
}
const matchingLeaf = (target: Token | undefined, token: Token, text: string): target is Token =>
  target !== undefined && target.type === token.type && contentOf(target) === text;
function annotateTokens(tokens: Tokens, candidate: Tokens, markers: Map<string, Boundary>) {
  const baseline = leaves(tokens).filter((token) => contentOf(token) !== '');
  const annotations = new WeakMap<Token, TextParamSubstitution[]>();
  const boundaries = new RegExp([...markers.keys()].join('|'), 'g');
  let active: Boundary | undefined;
  let index = 0;
  for (const token of leaves(candidate)) {
    const leaf = readTrackedLeaf(contentOf(token), boundaries, markers, active);
    if (!leaf) return undefined;
    active = leaf.active;
    if (!leaf.text) continue;
    const target = baseline[index++];
    if (!matchingLeaf(target, token, leaf.text)) return undefined;
    if (leaf.spans.length) annotations.set(target, leaf.spans);
  }
  return active || index !== baseline.length ? undefined : annotations;
}
/** Derive annotations using a second parse, but render only the original tokens.
 * Any structural or attribute difference rejects tracking for the entire Label.
 * In particular, no tracking URL is ever passed to the URL policy or renderer. */
export function markdownTextParams(
  source: string,
  tokens: Tokens,
  parser: MarkdownItInstance,
  substitutions: readonly TextParamSubstitution[],
): WeakMap<Token, TextParamSubstitution[]> | undefined {
  const original = source + JSON.stringify(tokens);
  let prefix = '\uE000jsonforms';
  while (original.includes(prefix) || original.includes(encodeURIComponent(prefix))) prefix += 'x';
  const markers = new Map<string, { index: number; name: string; open: boolean }>();
  const pieces: string[] = [];
  let offset = 0;
  substitutions.forEach(({ name, start, end }, index) => {
    const open = `${prefix}${index}s\uE001`;
    const close = `${prefix}${index}e\uE001`;
    markers.set(open, { index, name, open: true });
    markers.set(close, { index, name, open: false });
    pieces.push(source.slice(offset, start), open, source.slice(start, end), close);
    offset = end;
  });
  pieces.push(source.slice(offset));
  const candidate = parser.parse(pieces.join(''), {});
  const rawMarkers = [...markers.keys()];
  const removal = new RegExp([...rawMarkers, ...rawMarkers.map(encodeURIComponent)].join('|'), 'g');
  const strip = (value: string) => value.replace(removal, '');
  const clean = (value: unknown): unknown => {
    if (typeof value === 'string') return strip(value);
    if (Array.isArray(value)) return value.map(clean);
    if (value && typeof value === 'object')
      return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, clean(child)]));
    return value;
  };
  // Compare fields consumed by the renderer. Parser-only escape metadata may
  // differ when a text token starts at a substitution boundary.
  const comparable = (input: Tokens): unknown[] =>
    input
      .filter((token) => token.type !== 'text' || strip(token.content) !== '')
      .map((token) => ({
        type: token.type,
        tag: token.tag,
        nesting: token.nesting,
        hidden: token.hidden,
        attrs: clean(token.attrs),
        content: strip(token.content),
        children: token.children ? comparable(token.children) : null,
      }));
  if (JSON.stringify(comparable(tokens)) !== JSON.stringify(comparable(candidate)))
    return undefined;

  return annotateTokens(tokens, candidate, markers);
}
