import { describe, expect, it } from 'vite-plus/test';
import vectors from '../fixtures/spec-conformance/cel-helpers.json';
import { buildEnvironment, evaluateWith } from '../../src/lib/presentation/celEnvironment';
import { renderTemplate } from '../../src/lib/presentation/celTemplate';
import { buildTextScope, splitTemplate } from '../../src/lib/presentation/interpolate';
// Snapshot of conformance/cel-helpers.json from the spec source, pending release.
describe('numeric formatter overloads', () => {
  it.each(vectors.numericCases)('$id', (vector) => {
    const value =
      vector.numericType === 'int' ? BigInt(vector.referenceValue) : Number(vector.referenceValue);
    const options: Intl.NumberFormatOptions =
      vector.format === 'percent'
        ? { style: 'percent' }
        : vector.format === 'currency'
          ? { style: 'currency', currency: vector.currency }
          : { minimumFractionDigits: vector.precision, maximumFractionDigits: vector.precision };
    for (const locale of ['en', 'de', 'bg']) {
      expect(evaluateWith(vector.expression, vector.scope, locale)).toBe(
        new Intl.NumberFormat(locale, options).format(value),
      );
    }
  });
});

describe('native CEL timestamp overloads', () => {
  it.each(['UTC', 'America/New_York'])(
    'formats host Dates and timestamp() values in %s',
    (timeZone) => {
      const previous = process.env.TZ;
      process.env.TZ = timeZone;
      const iso = '2026-10-01T00:30:00Z';
      try {
        for (const locale of ['en', 'bg']) {
          for (const { function: name, style } of vectors.timestampCases) {
            const expected = new Intl.DateTimeFormat(locale, {
              ...style,
              timeZone,
            } as Intl.DateTimeFormatOptions).format(new Date(iso));
            expect(evaluateWith(`${name}(value)`, { value: new Date(iso) }, locale)).toBe(expected);
            expect(evaluateWith(`${name}(timestamp(value))`, { value: iso }, locale)).toBe(
              expected,
            );
            expect(evaluateWith(`${name}(value)`, { value: iso }, locale)).toBe(expected);
          }
        }
      } finally {
        if (previous === undefined) delete process.env.TZ;
        else process.env.TZ = previous;
      }
    },
  );

  it('uses expression failure handling for an invalid host Date', () => {
    const result = renderTemplate(
      splitTemplate('Before {dateTime(value)} after'),
      buildTextScope({ value: new Date(NaN) }),
      undefined,
      'en',
    );
    expect(result.text).toBe('Before  after');
    expect(result.failures).toHaveLength(1);
  });

  it.each(['date(0)', 'time(0.0)', 'dateTime(0)', 'encodeUriComponent(42)'])(
    'keeps implicit numeric conversion outside the profile: %s',
    (expression) => {
      expect(() => evaluateWith(expression, {}, 'en')).toThrow();
    },
  );
});

describe('fresh text environment factory', () => {
  it('honors caller limits and options while registering the formatting profile', () => {
    const limited = buildEnvironment('en', { limits: { maxAstNodes: 2 } });
    expect(() => limited.evaluate('1 + 2 * 3')).toThrow(/maxAstNodes/);
    const strict = buildEnvironment('en', { unlistedVariablesAreDyn: false });
    expect(() => strict.evaluate('value', { value: 'Ada' })).toThrow();
    const dynamic = buildEnvironment('en', { unlistedVariablesAreDyn: true });
    expect(dynamic.evaluate('number(value, 2)', { value: 12 })).toBe('12.00');
    expect(dynamic.evaluate('dateTime(timestamp("2026-10-01T12:30:00Z"))')).toBe(
      evaluateWith('dateTime("2026-10-01T12:30:00Z")', {}, 'en'),
    );
  });

  it('isolates host registrations from fresh environments and cached form evaluators', () => {
    const first = buildEnvironment('en');
    first.registerFunction('hostOnly(): string', () => 'private');
    expect(first.evaluate('hostOnly()')).toBe('private');
    expect(() => buildEnvironment('en').evaluate('hostOnly()')).toThrow();
    expect(() => evaluateWith('hostOnly()', {}, 'en')).toThrow();
    expect(buildEnvironment('bg').evaluate('number(1234, 2)')).toBe(
      new Intl.NumberFormat('bg', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(
        1234,
      ),
    );
  });
});

it('supports list labels through the existing string-list methods', () => {
  expect(evaluateWith('roles.join(", ")', { roles: ['Admin', 'Editor'] }, 'en')).toBe(
    'Admin, Editor',
  );
  expect(
    evaluateWith(
      'roles.map(role, role.name).join(", ")',
      { roles: [{ name: 'Admin' }, { name: 'Editor' }] },
      'en',
    ),
  ).toBe('Admin, Editor');
  expect(() => evaluateWith('[[1, 2]].join(", ")', {}, 'en')).toThrow();
});
