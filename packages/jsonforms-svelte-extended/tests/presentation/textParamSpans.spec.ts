import { expect, it, vi } from 'vite-plus/test';
import vectors from '@chobantonov/jsonforms-extended-spec/conformance/behavior.json';
import { renderTemplate } from '../../src/lib/presentation/celTemplate';
import { splitTemplate } from '../../src/lib/presentation/interpolate';
import { escapeMarkdownSubstitution } from '../../src/lib/presentation/markdownEscape';
import {
  markdownParser,
  parseMarkdown,
  type MarkdownNode,
} from '../../src/lib/presentation/markdown';
import { splitTextParamSpans } from '../../src/lib/presentation/textParamSpans';

const stripNode = (node: MarkdownNode): MarkdownNode[] => {
  if (node.type === 'text') return [node];
  const children = unmark(node.children);
  return Object.hasOwn(node.attributes, 'data-text-param') ? children : [{ ...node, children }];
};
// Strip only generated wrappers and normalize adjacent text nodes, as the DOM does.
const unmark = (nodes: MarkdownNode[]): MarkdownNode[] => {
  const result: MarkdownNode[] = [];
  for (const child of nodes.flatMap(stripNode)) {
    const prior = result.at(-1);
    if (prior?.type === 'text' && child.type === 'text') prior.text += child.text;
    else result.push({ ...child });
  }
  return result;
};
it('tracks only nonempty bare declared names without changing default results', () => {
  const segments = splitTemplate(
    '{count}/{active}/{empty}/{missing}/{count + 1}/{locale}/{{count}}',
  );
  const params = { count: 0, active: false, empty: '', missing: null, locale: 'en' };
  const off = renderTemplate(segments, params);
  const on = renderTemplate(segments, params, undefined, undefined, undefined, true);
  expect(off).not.toHaveProperty('substitutions');
  expect(on.text).toBe(off.text);
  expect(on.failures).toEqual(off.failures);
  expect(splitTextParamSpans(on.text, on.substitutions).filter((p) => p.name)).toEqual([
    { name: 'count', text: '0' },
    { name: 'active', text: 'false' },
  ]);
});
const equivalence = vectors.find((v) => v.id === 'styling-markdown-equivalence')!;
it.each(['basic', 'extended'] as const)(
  'preserves Markdown semantics for every published %s vector',
  (profile) => {
    const input = equivalence.input as { templates: string[]; params: Record<string, unknown> };
    for (const text of input.templates) {
      const result = renderTemplate(
        splitTemplate(text),
        input.params,
        escapeMarkdownSubstitution,
        undefined,
        undefined,
        true,
      );
      const off = parseMarkdown(result.text, profile);
      const on = parseMarkdown(result.text, profile, undefined, result.substitutions);
      expect(unmark(on.nodes), text).toEqual(unmark(off.nodes));
      expect(on.refusedUrls).toEqual(off.refusedUrls);
    }
  },
);
it.each(['https://example.com/a?q=1', 'javascript:alert(1)'])(
  'keeps URL policy inputs and attributes unchanged: %s',
  (url) => {
    const result = renderTemplate(
      splitTemplate('[{name}]({url})'),
      { name: 'Ana', url },
      escapeMarkdownSubstitution,
      undefined,
      undefined,
      true,
    );
    const off = parseMarkdown(result.text);
    const on = parseMarkdown(result.text, 'basic', undefined, result.substitutions);
    expect(unmark(on.nodes)).toEqual(unmark(off.nodes));
    expect(on.refusedUrls).toEqual(off.refusedUrls);
  },
);
it('avoids a tracking parse when disabled or when no named parameters contribute', () => {
  const parse = vi.spyOn(markdownParser(), 'parse');
  try {
    parseMarkdown('**Ana**');
    expect(parse).toHaveBeenCalledTimes(1);
    parse.mockClear();
    parseMarkdown('**Ana**', 'basic', undefined, []);
    expect(parse).toHaveBeenCalledTimes(1);
    parse.mockClear();
    parseMarkdown('**Ana**', 'basic', undefined, [{ name: 'name', start: 2, end: 5 }]);
    expect(parse).toHaveBeenCalledTimes(2);
  } finally {
    parse.mockRestore();
  }
});
it('preserves original private-use and marker-like content', () => {
  const result = renderTemplate(
    splitTemplate('\uE000jsonforms0s\uE001 & # `literal` {name}'),
    { name: 'Ana\uE000\uE100\uE001' },
    escapeMarkdownSubstitution,
    undefined,
    undefined,
    true,
  );
  expect(
    unmark(parseMarkdown(result.text, 'basic', undefined, result.substitutions).nodes),
  ).toEqual(unmark(parseMarkdown(result.text).nodes));
});
