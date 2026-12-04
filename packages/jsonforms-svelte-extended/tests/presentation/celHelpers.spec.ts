import { describe, expect, it } from 'vite-plus/test';
import vectors from '../fixtures/spec-conformance/cel-helpers.json';
import { evaluateWith } from '../../src/lib/presentation/celEnvironment';
import { renderTemplate } from '../../src/lib/presentation/celTemplate';
import { buildTextScope, splitTemplate } from '../../src/lib/presentation/interpolate';
import { escapeMarkdown } from '../../src/lib/presentation/markdownEscape';
import { parseMarkdown, type MarkdownNode } from '../../src/lib/presentation/markdown';
// Snapshot of the spec's conformance/cel-helpers.json, pending its next release.
// These tests execute the proposed inputs against this renderer's evaluator.

describe('portable CEL component encoding', () => {
  it.each(vectors.cases)('$id', (vector) => {
    const scope = vector.utf16CodeUnits
      ? { ...vector.scope, value: String.fromCharCode(...vector.utf16CodeUnits) }
      : vector.scope;
    for (const locale of ['en', 'bg']) {
      if (vector.expectError) {
        expect(() => evaluateWith(vector.expression, scope, locale)).toThrow();
      } else {
        expect(evaluateWith(vector.expression, scope, locale)).toBe(vector.expected);
      }
    }
  });
});

describe('portable CEL date-time formatting', () => {
  it.each(['UTC', 'America/New_York'])('uses the active locale in viewer zone %s', (timeZone) => {
    const previous = process.env.TZ;
    process.env.TZ = timeZone;
    try {
      for (const locale of ['en', 'bg']) {
        const expected = new Intl.DateTimeFormat(locale, {
          dateStyle: 'medium',
          timeStyle: 'short',
          timeZone,
        }).format(new Date('2026-10-01T12:30:00Z'));
        for (const value of ['2026-10-01T14:30:00+02:00', '2026-10-01T12:30:00Z']) {
          expect(evaluateWith('dateTime(value)', { value }, locale)).toBe(expected);
        }
      }
    } finally {
      if (previous === undefined) delete process.env.TZ;
      else process.env.TZ = previous;
    }
  });

  it.each([
    { expression: 'encodeUriComponent(value)', value: '\ud800' },
    { expression: 'dateTime(value)', value: 'not-a-date' },
  ])(
    'contains failures from $expression without losing surrounding text',
    ({ expression, value }) => {
      const result = renderTemplate(
        splitTemplate(`before {${expression}} after`),
        buildTextScope({ value }),
        undefined,
        'en',
      );
      expect(result.text).toBe('before  after');
      expect(result.failures).toHaveLength(1);
    },
  );
});

const flatten = (nodes: MarkdownNode[]): MarkdownNode[] =>
  nodes.flatMap((node) => (node.type === 'text' ? [node] : [node, ...flatten(node.children)]));
it.each(
  vectors.cases.filter((vector) => !vector.expectError && typeof vector.scope.value === 'string'),
)('keeps $id in one Markdown link component', (vector) => {
  const name = 'A **literal** [link](javascript:alert(1))';
  const { text, failures } = renderTemplate(
    splitTemplate('[{name}](#/users/{encodeUriComponent(id)})'),
    buildTextScope({ name, id: vector.scope.value }),
    escapeMarkdown,
    'en',
  );
  expect(failures).toEqual([]);
  for (const profile of ['basic', 'extended'] as const) {
    const nodes = flatten(parseMarkdown(text, profile).nodes);
    const links = nodes.filter((node) => node.type === 'element' && node.tag === 'a');
    expect(links).toHaveLength(1);
    expect(links[0]).toMatchObject({ attributes: { href: `#/users/${vector.expected}` } });
    expect(
      nodes
        .filter((node) => node.type === 'text')
        .map((node) => (node.type === 'text' ? node.text : ''))
        .join(''),
    ).toBe(name);
    expect(nodes.some((node) => node.type === 'element' && node.tag === 'strong')).toBe(false);
  }
});

it.each(['basic', 'extended'] as const)(
  'retains URL policy after component encoding in %s',
  (profile) => {
    const { text, failures } = renderTemplate(
      splitTemplate('[Go](javascript:{encodeUriComponent(id)})'),
      buildTextScope({ id: 'alert(1)' }),
      escapeMarkdown,
      'en',
    );
    expect(failures).toEqual([]);
    const result = parseMarkdown(text, profile);
    expect(result.refusedUrls).toHaveLength(1);
    expect(flatten(result.nodes).some((node) => node.type === 'element' && node.tag === 'a')).toBe(
      false,
    );
  },
);
