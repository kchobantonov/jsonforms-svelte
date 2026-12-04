import { JsonForms } from '@chobantonov/jsonforms-svelte-renderer-common';
import { createTranslator, type UISchemaElement } from '@jsonforms/core';
import { afterEach, expect, it, vi } from 'vite-plus/test';
import { cleanup, render } from 'vitest-browser-svelte';
import { markupLabelRendererEntry } from '../../src/lib/layouts';

afterEach(cleanup);
const dynamic = { jsonformsExtended: { dynamicValues: { enabled: true } } };
const mount = async (
  text: string,
  textParams = {},
  config = {},
  data = {},
  markdown = false,
  ondiagnostic?: (diagnostic: { code: string }) => void,
) =>
  await render(JsonForms, {
    props: {
      schema: { type: 'object' },
      data,
      config,
      uischema: {
        type: 'Label',
        text,
        options: { interpolate: true, textParams, markup: markdown ? 'markdown' : 'plain' },
      } as UISchemaElement,
      renderers: [markupLabelRendererEntry],
      ondiagnostic,
    },
  });

it('uses static parameters and expressions with dynamic resolution disabled', async () => {
  const view = await mount('Hello {name}, {seats == 1 ? "seat" : "seats"}', {
    name: 'Ana',
    seats: 2,
  });
  await expect.poll(() => view.container.textContent?.trim()).toBe('Hello Ana, seats');
  expect(view.container.querySelector('[role="alert"]')).toBeNull();
});
it('unescapes literal braces without evaluating their contents', async () => {
  const view = await mount('{{data.secret}}');
  expect(view.container.textContent?.trim()).toBe('{data.secret}');
  expect(view.container.querySelector('[role="status"]')).toBeNull();
});
it('withholds dynamic namespaces until enabled', async () => {
  const ondiagnostic = vi.fn();
  const view = await mount(
    'Hello {name}',
    { name: '{data.secret}' },
    {},
    { secret: 'Hidden' },
    false,
    ondiagnostic,
  );
  await expect.poll(() => view.container.querySelector('[data-markup-diagnostic]')).not.toBeNull();
  await vi.waitFor(() =>
    expect(ondiagnostic).toHaveBeenCalledWith(
      expect.objectContaining({ code: 'markup.interpolationFailed', severity: 'warning' }),
    ),
  );
  expect(view.container.textContent?.trim()).not.toContain('Hidden');
  await view.rerender({ config: dynamic });
  await expect.poll(() => view.container.textContent?.trim()).toBe('Hello Hidden');
  await view.rerender({ config: {} });
  await vi.waitFor(() =>
    expect(
      ondiagnostic.mock.calls.filter(
        ([diagnostic]) => diagnostic.code === 'markup.interpolationFailed',
      ),
    ).toHaveLength(2),
  );
});
it('keeps data paths out of text even with the dynamic gate open', async () => {
  const view = await mount('Value {data.secret}', {}, dynamic, { secret: 'Hidden' });
  await expect.poll(() => view.container.querySelector('[data-markup-diagnostic]')).not.toBeNull();
  expect(view.container.textContent?.trim()).not.toContain('Hidden');
  expect(view.container.textContent?.trim()).not.toContain('{data.secret}');
});
it('reacts to replacement data and silently renders missing optional data as empty', async () => {
  const view = await mount('Hello {name}', { name: '{data.name}' }, dynamic, { name: 'Ana' });
  await expect.poll(() => view.container.textContent?.trim()).toBe('Hello Ana');
  await view.rerender({ data: {} });
  await expect.poll(() => view.container.textContent?.trim()).toBe('Hello');
  expect(view.container.querySelector('[role="alert"]')).toBeNull();
});
it('escapes substitutions while retaining author Markdown', async () => {
  const view = await mount(
    '**Author** {value}',
    { value: '[Click](https://example.com) **value** <img src=x>' },
    {},
    {},
    true,
  );
  await expect.poll(() => view.container.querySelector('strong')?.textContent).toBe('Author');
  expect(view.container.querySelectorAll('strong')).toHaveLength(1);
  expect(view.container.querySelector('a, img')).toBeNull();
  expect(view.container.textContent?.trim()).toContain(
    '[Click](https://example.com) **value** <img src=x>',
  );
});
it('translates the text and formats parameters when the locale changes', async () => {
  const view = await mount(
    'Total: {amount}',
    { amount: '{currency(data.price, "EUR")}' },
    dynamic,
    {
      price: 12.5,
    },
  );
  await expect
    .poll(() => view.container.textContent?.trim())
    .toContain(new Intl.NumberFormat('en', { style: 'currency', currency: 'EUR' }).format(12.5));
  await view.rerender({
    i18n: {
      locale: 'bg',
      translate: createTranslator((_key, fallback) =>
        fallback === 'Total: {amount}' ? 'Общо: {amount}' : fallback,
      ),
    },
  });
  await expect
    .poll(() => view.container.textContent?.trim())
    .toBe(
      'Общо: ' + new Intl.NumberFormat('bg', { style: 'currency', currency: 'EUR' }).format(12.5),
    );
});
it('localizes failed expressions in Bulgarian', async () => {
  const view = await mount('{unknown}');
  await view.rerender({ i18n: { locale: 'bg' } });
  await expect
    .poll(() => view.container.querySelector('[role="alert"]')?.textContent)
    .toContain('Неуспешно изчисляване');
});
it('does not evaluate parameters when interpolation is disabled', async () => {
  const view = await mount('{name}', { name: '{data.secret}' }, dynamic, { secret: 'Hidden' });
  await view.rerender({
    uischema: {
      type: 'Label',
      text: '{name}',
      options: { markup: 'markdown', textParams: { name: '{data.secret}' } },
    } as UISchemaElement,
  });
  await expect.poll(() => view.container.textContent?.trim()).toBe('{name}');
  expect(view.container.querySelector('[role="alert"]')).toBeNull();
});

it('updates explicit locale parameters with the data gate closed', async () => {
  const view = await mount('{language} / {locale}', { language: '{locale}', locale: '{locale}' });
  await expect.poll(() => view.container.textContent?.trim()).toBe('en / en');
  expect(view.container.querySelector('[role="alert"]')).toBeNull();
  await view.rerender({ i18n: { locale: 'bg' } });
  await expect.poll(() => view.container.textContent?.trim()).toBe('bg / bg');
  expect(view.container.querySelector('[role="alert"]')).toBeNull();
});

it('diagnoses undeclared locale instead of reading the host locale', async () => {
  const view = await mount('Language: {locale}');
  await view.rerender({ i18n: { locale: 'bg' } });
  await expect
    .poll(() => view.container.querySelector('[data-markup-diagnostic]')?.textContent)
    .toContain('Unknown variable: locale');
  expect(view.container.textContent).not.toContain('Language: bg');
});
