import type { UISchemaElement } from '@jsonforms/core';
import { afterEach, expect, it, vi } from 'vite-plus/test';
import { cleanup, render } from 'vitest-browser-svelte';
import JsonForms from '../../src/lib/components/JsonForms.svelte';
import {
  nativeTemplateLayoutRendererEntry,
  templateLayoutRendererEntry,
} from '../../src/lib/layouts';
import { defineNativeTemplate } from '../../src/lib/template/defineNativeTemplate';
import LiteralNameTemplate from '../fixtures/LiteralNameTemplate.svelte';
import LiteralNameChild from '../fixtures/LiteralNameChild.svelte';

const names = [
  '__proto__',
  'constructor',
  'toString',
  'hasOwnProperty',
  'ordinary',
  'slot"{{data.selected}}%',
  'a[[data.selected]]b',
  'a[[[data.selected]]]b',
  'p[0]',
];
const renderers = [
  nativeTemplateLayoutRendererEntry,
  templateLayoutRendererEntry,
  { tester: () => 1, renderer: LiteralNameChild },
];
const config = { jsonformsExtended: { security: { allowScriptEvaluation: true } } };
afterEach(cleanup);

it.each(['ractive', 'jsx', 'native', 'bridge'])(
  '%s preserves literal child names and input continuity',
  async (lang) => {
    const template =
      lang === 'ractive'
        ? '{{#each elements}}{{> (name)}}{{/each}}'
        : lang === 'jsx'
          ? '<>{elements}</>'
          : lang === 'bridge'
            ? defineNativeTemplate(LiteralNameTemplate)
            : LiteralNameTemplate;
    const view = await render(JsonForms, {
      props: {
        schema: { type: 'object' },
        data: { selected: '__proto__' },
        config,
        renderers,
        uischema: {
          type: 'TemplateLayout',
          ...(lang === 'jsx' ? { lang } : {}),
          template,
          elements: names.map((name) => ({ type: 'Control', scope: '#', name })),
        } as unknown as UISchemaElement,
      },
    });
    const readNames = () =>
      Array.from(view.container.querySelectorAll('input'), (input) =>
        input.getAttribute('data-child'),
      );
    await vi.waitFor(() => expect(readNames()).toEqual(names));
    const inputs = Array.from(view.container.querySelectorAll('input'));
    inputs[0].focus();
    inputs[0].value = 'local draft';
    await view.rerender({ data: { selected: 'ordinary' } });
    await vi.waitFor(() => expect(readNames()).toEqual(names));
    Array.from(view.container.querySelectorAll('input')).forEach((input, index) =>
      expect(input).toBe(inputs[index]),
    );
    expect(document.activeElement).toBe(inputs[0]);
    expect(inputs[0].value).toBe('local draft');
    expect(view.container.querySelector('[data-injected]')).toBeNull();
  },
);

it.each(['ractive', 'jsx'])(
  '%s resolves dynamic prototype-like child names through dispatch',
  async (lang) => {
    const view = await render(JsonForms, {
      props: {
        schema: { type: 'object' },
        data: { selected: '__proto__' },
        config,
        renderers,
        uischema: {
          type: 'TemplateLayout',
          lang,
          template: lang === 'jsx' ? '<>{elements[data.selected]}</>' : '{{> (data.selected)}}',
          elements: names.map((name) => ({ type: 'Control', scope: '#', name })),
        } as unknown as UISchemaElement,
      },
    });
    for (const name of names) {
      await view.rerender({ data: { selected: name } });
      await vi.waitFor(() =>
        expect(
          Array.from(view.container.querySelectorAll('input'), (input) =>
            input.getAttribute('data-child'),
          ),
        ).toEqual([name]),
      );
    }
  },
);

it.each([false, true])(
  'native missing prototype-like slots use fallback (bridge: %s)',
  async (bridge) => {
    const ondiagnostic = vi.fn();
    const view = await render(JsonForms, {
      props: {
        schema: { type: 'object' },
        data: {},
        renderers,
        ondiagnostic,
        uischema: {
          type: 'TemplateLayout',
          template: bridge ? defineNativeTemplate(LiteralNameTemplate) : LiteralNameTemplate,
          elements: [],
        } as unknown as UISchemaElement,
      },
    });
    const missing = names.slice(0, 4);
    await vi.waitFor(() =>
      expect(
        Array.from(view.container.querySelectorAll('[data-fallback]'), (el) =>
          el.getAttribute('data-fallback'),
        ),
      ).toEqual(missing),
    );
    for (const name of missing)
      expect(ondiagnostic).toHaveBeenCalledWith(
        expect.objectContaining({
          code: 'template.unknownSlot',
          details: expect.objectContaining({ name }),
        }),
      );
  },
);
