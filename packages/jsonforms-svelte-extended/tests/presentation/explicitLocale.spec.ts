import { expect, it } from 'vite-plus/test';
import {
  buildNamespaceScope,
  buildTextScope,
  splitTemplate,
} from '../../src/lib/presentation/interpolate';
import { renderTemplate, resolveTextParams } from '../../src/lib/presentation/celTemplate';

it.each(['en', 'bg'])(
  'requires explicit locale parameters with the data gate closed (%s)',
  (locale) => {
    const namespace = buildNamespaceScope({ locale, dynamicAllowed: false });
    const resolved = resolveTextParams(
      { language: '{locale}', locale: '{locale}' },
      namespace,
      locale,
    );
    expect(resolved.failures).toEqual([]);
    const result = renderTemplate(
      splitTemplate('{language} / {locale}'),
      buildTextScope(resolved.params),
      undefined,
      locale,
    );
    expect(result.text).toBe(`${locale} / ${locale}`);
    expect(result.failures).toEqual([]);
    const undeclared = renderTemplate(
      splitTemplate('Language: {locale}'),
      buildTextScope({}),
      undefined,
      locale,
    );
    expect(undeclared.text).toBe('Language: ');
    expect(undeclared.failures.join('; ')).toContain('Unknown variable: locale');
  },
);

it('keeps a declared locale value instead of replacing it with the host locale', () => {
  const namespace = buildNamespaceScope({ locale: 'bg', dynamicAllowed: false });
  const resolved = resolveTextParams({ locale: 'author supplied' }, namespace, 'bg');
  const result = renderTemplate(
    splitTemplate('{locale}'),
    buildTextScope(resolved.params),
    undefined,
    'bg',
  );
  expect(result.text).toBe('author supplied');
  expect(result.failures).toEqual([]);
});
