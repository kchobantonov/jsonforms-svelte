import type {
  JsonFormsRendererRegistryEntry,
  JsonFormsCellRendererRegistryEntry,
} from '@jsonforms/core';
import { afterEach, expect, it, vi } from 'vite-plus/test';
import { cleanup, render } from 'vitest-browser-svelte';
import { JsonForms } from '@chobantonov/jsonforms-svelte-renderer-common';

export function literalMixedTree(
  renderers: JsonFormsRendererRegistryEntry[],
  cells: JsonFormsCellRendererRegistryEntry[],
) {
  afterEach(cleanup);
  it.each(['a.b', '', 'constructor'])(
    'edits imported literal mixed-tree key %j independently',
    async (key) => {
      const onchange = vi.fn();
      const view = await render(JsonForms, {
        props: {
          schema: {
            type: 'object',
            properties: {
              value: {
                type: ['object', 'null'],
                additionalProperties: { type: 'object', properties: { note: { type: 'string' } } },
              },
            },
          },
          uischema: {
            type: 'Control',
            scope: '#/properties/value',
            options: { restrict: true, confirmation: { delete: 'never' } },
          },
          data: { value: { [key]: { note: 'Literal' }, a: { b: { note: 'Neighbor' } } } },
          renderers,
          cells,
          i18n: { locale: 'en' },
          onchange,
        },
      });
      const toggle = view.container.querySelector<HTMLButtonElement>(
        'button[aria-label="Tree navigation"]',
      );
      if (toggle?.getAttribute('aria-expanded') === 'false') toggle.click();
      const renameButtons = () => [
        ...document.querySelectorAll<HTMLButtonElement>('[role="tree"] button[title="Rename"]'),
      ];
      await vi.waitFor(() => {
        if (!renameButtons().length) {
          const root = document.querySelector('[role="treeitem"]');
          (
            root?.querySelector<HTMLElement>('[role="button"][aria-label^="Expand "]') ??
            root?.querySelector<HTMLElement>('button') ??
            (root as HTMLElement)
          )?.click();
        }
        expect(renameButtons().length).toBeGreaterThan(0);
      });
      const row = renameButtons()
        .map((button) => button.closest<HTMLElement>('[role="treeitem"]')!)
        .find((element) =>
          [...element.querySelectorAll('span')].some(
            (span) => span.classList.contains('truncate') && span.textContent === (key || '""'),
          ),
        );
      expect(row).toBeTruthy();
      row!.querySelector<HTMLButtonElement>('button')!.click();
      await expect
        .poll(() =>
          [...view.container.querySelectorAll('input')].some((input) => input.value === 'Literal'),
        )
        .toBe(true);
      const input = [...view.container.querySelectorAll('input')].find(
        (field) => field.value === 'Literal',
      )!;
      input.value = 'Changed';
      input.dispatchEvent(new InputEvent('input', { bubbles: true }));
      await vi.waitFor(() =>
        expect(onchange.mock.lastCall?.[0].data).toEqual({
          value: { [key]: { note: 'Changed' }, a: { b: { note: 'Neighbor' } } },
        }),
      );
    },
  );
  it('shows a prototype-like recursive-tree label without inventing a rename schema', async () => {
    const view = await render(JsonForms, {
      props: {
        schema: {
          type: 'object',
          properties: { children: { type: 'array', items: { $ref: '#' } } },
        },
        data: { constructor: 'Visible', children: [] },
        uischema: {
          type: 'Control',
          scope: '#',
          options: {
            recursiveTree: { childrenProperty: 'children', labelProperty: 'constructor' },
          },
        },
        renderers,
        cells,
      },
    });
    expect(view.container.textContent).toContain('Visible');
    expect(
      view.container.querySelector('button[aria-label="Rename Visible"],button[title="Rename"]'),
    ).toBeNull();
  });

  it('cancels text delivery when readonly arrives before the debounce deadline', async () => {
    const onchange = vi.fn();
    const view = await render(JsonForms, {
      props: {
        schema: { type: 'string' },
        data: 'old',
        uischema: { type: 'Control', scope: '#' },
        config: { separateReadonlyFromDisabled: true },
        renderers,
        cells,
        onchange,
      },
    });
    const input = view.container.querySelector('input')!;
    input.value = 'Queued';
    input.dispatchEvent(new InputEvent('input', { bubbles: true }));
    await view.rerender({ readonly: true });
    await new Promise((resolve) => setTimeout(resolve, 380));
    expect(onchange.mock.lastCall?.[0].data).toBe('old');
    expect(input.readOnly).toBe(true);
  });
}
