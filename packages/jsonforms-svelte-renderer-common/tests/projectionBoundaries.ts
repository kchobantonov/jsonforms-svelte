import type {
  JsonFormsRendererRegistryEntry,
  JsonFormsCellRendererRegistryEntry,
  JsonSchema7,
} from '@jsonforms/core';
import { afterEach, expect, it, vi } from 'vite-plus/test';
import { cleanup, render } from 'vitest-browser-svelte';
import { JsonForms } from '@chobantonov/jsonforms-svelte-renderer-common';

const schema: JsonSchema7 = {
  type: 'object',
  properties: { kind: { type: 'string' }, name: { type: 'string' } },
  if: { properties: { kind: { const: 'business' } }, required: ['kind'] },
  then: { properties: { vat: { type: 'string' } } },
};
const data = { kind: 'business', name: 'Ada', vat: 'VAT123' };
const name = { type: 'Control', scope: '#/properties/name' };
const vat = { type: 'Control', scope: '#/properties/vat' };
const message = 'A conditional field condition could not be evaluated.';

export function projectionBoundaries(
  renderers: JsonFormsRendererRegistryEntry[],
  cells: JsonFormsCellRendererRegistryEntry[],
) {
  afterEach(cleanup);
  it.each(
    ['header', 'footer', 'cover'].flatMap((region) =>
      [false, true].map((collapsible) => ({ region, collapsible })),
    ),
  )(
    'keeps the Group body mounted when the last $region field disappears with collapsible=$collapsible',
    async ({ region, collapsible }) => {
      const view = await render(JsonForms, {
        props: {
          schema,
          data,
          renderers,
          cells,
          uischema: {
            type: 'Group',
            label: 'Customer',
            options: { conditionalFields: true, collapsible },
            [region]: region === 'cover' ? vat : [vat],
            elements: [name],
          },
        },
      });
      const input = () =>
        [...view.container.querySelectorAll('input')].find((input) => input.value === 'Ada');
      await vi.waitFor(() => expect(input()).toBeTruthy());
      const original = input()!;
      original.focus();
      original.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
      original.value = 'Draft Ada';
      original.dispatchEvent(new InputEvent('input', { bubbles: true, isComposing: true }));
      original.setSelectionRange(1, 2);
      await view.rerender({ data: { ...data, kind: 'personal' } });
      await vi.waitFor(() =>
        expect(
          [...view.container.querySelectorAll('input')].some((input) => input.value === 'VAT123'),
        ).toBe(false),
      );
      expect(view.container.contains(original)).toBe(true);
      expect(original.value).toBe('Draft Ada');
      expect(document.activeElement).toBe(original);
      expect([original.selectionStart, original.selectionEnd]).toEqual([1, 2]);
      await view.rerender({ data });
      await vi.waitFor(() =>
        expect(
          [...view.container.querySelectorAll('input')].some((input) => input.value === 'VAT123'),
        ).toBe(true),
      );
      expect(view.container.contains(original)).toBe(true);
      expect(original.value).toBe('Draft Ada');
    },
  );
  it.each(['layout', 'object'])(
    'reports conditional diagnostics once at the owning %s boundary',
    async (entry) => {
      const ondiagnostic = vi.fn();
      const inner = {
        type: 'Group',
        elements: [
          {
            type: 'Control',
            scope: '#',
            options: { detail: { type: 'VerticalLayout', elements: [name] } },
          },
        ],
      };
      const uischema =
        entry === 'object'
          ? { type: 'Control', scope: '#', options: { conditionalFields: true, detail: inner } }
          : { type: 'VerticalLayout', options: { conditionalFields: true }, elements: [inner] };
      const view = await render(JsonForms, {
        props: {
          schema: { ...schema, if: { type: 'invalid' } } as JsonSchema7,
          validationMode: 'NoValidation',
          data,
          uischema,
          renderers,
          cells,
          ondiagnostic,
        },
      });
      await vi.waitFor(() =>
        expect(
          ondiagnostic.mock.calls.filter(
            ([value]) => value.code === 'conditional.evaluationFailed',
          ),
        ).toHaveLength(1),
      );
      const statuses = () =>
        [...view.container.querySelectorAll('[role="status"]')].filter(
          (node) => node.textContent === message,
        );
      // Layout owners report through the diagnostic sink; only object owners also display status.
      expect(statuses()).toHaveLength(entry === 'object' ? 1 : 0);
    },
  );
  it('keeps identical diagnostics for independent object paths', async () => {
    const ondiagnostic = vi.fn();
    const invalid = { ...schema, if: { type: 'invalid' } } as JsonSchema7;
    const view = await render(JsonForms, {
      props: {
        schema: { type: 'object', properties: { left: invalid, right: invalid } },
        data: { left: data, right: data },
        validationMode: 'NoValidation',
        renderers,
        cells,
        ondiagnostic,
        uischema: {
          type: 'VerticalLayout',
          elements: ['left', 'right'].map((key) => ({
            type: 'Control',
            scope: `#/properties/${key}`,
            options: {
              conditionalFields: true,
              detail: { type: 'VerticalLayout', elements: [name] },
            },
          })),
        },
      },
    });
    await vi.waitFor(() =>
      expect(
        ondiagnostic.mock.calls.filter(([value]) => value.code === 'conditional.evaluationFailed'),
      ).toHaveLength(2),
    );
    expect(
      [...view.container.querySelectorAll('[role="status"]')].filter(
        (node) => node.textContent === message,
      ),
    ).toHaveLength(2);
    expect(
      ondiagnostic.mock.calls
        .filter(([value]) => value.code === 'conditional.evaluationFailed')
        .map(([value]) => value.details?.path)
        .sort(),
    ).toEqual(['left', 'right']);
  });
  it.each([
    { config: { readOnly: true }, options: {}, locked: true },
    { config: {}, options: { readOnly: true }, locked: true },
    { config: { readOnly: true, separateReadonlyFromDisabled: true }, options: {}, locked: true },
    { config: {}, options: { readonly: false, readOnly: true }, locked: false },
    { config: { readonly: false, readOnly: true }, options: {}, locked: false },
    { config: { readonly: true }, options: { readOnly: false }, locked: false },
  ])('preserves core camelCase readOnly compatibility: %j', async ({ config, options, locked }) => {
    const view = await render(JsonForms, {
      props: {
        schema: { type: 'string' },
        data: 'Original',
        uischema: { type: 'Control', scope: '#', options },
        config,
        renderers,
        cells,
      },
    });
    const input = view.container.querySelector<HTMLInputElement>('input[id$="-input"]')!;
    expect(input).toBeTruthy();
    await vi.waitFor(() => expect(input.readOnly || input.disabled).toBe(locked));
  });
}
