import { JsonForms } from '@chobantonov/jsonforms-svelte-renderer-common';
import {
  createTranslator,
  RuleEffect,
  type JsonFormsRendererRegistryEntry,
  type UISchemaElement,
} from '@jsonforms/core';
import { cleanup, render } from 'vitest-browser-svelte';
import { afterEach, expect, it } from 'vite-plus/test';

export function groupSlotContracts(renderers: JsonFormsRendererRegistryEntry[]) {
  afterEach(cleanup);
  it.each(['header', 'footer', 'cover', 'body', 'unknown', undefined])(
    'aggregates a bound field in slot %s independently of placement',
    async (slot) => {
      const ui = {
        type: 'Group',
        label: 'All fields',
        options: {
          collapsible: true,
          collapsed: true,
          showDataIndicator: true,
          showValidationIndicator: true,
          showValidationIndicatorCount: true,
        },
        elements: [{ type: 'Control', scope: '#/properties/value', ...(slot ? { slot } : {}) }],
      } as UISchemaElement;
      const view = await render(JsonForms, {
        props: {
          schema: { type: 'object', properties: { value: { type: 'string', minLength: 2 } } },
          data: {},
          uischema: ui,
          renderers,
        },
      });
      const frame = view.container.querySelector('[data-group-frame]')!;
      const assertIndicators = async (hasData: boolean, hasError: boolean) => {
        await expect
          .poll(() => Boolean(frame.querySelector('[data-group-indicator]')))
          .toBe(hasData);
        await expect
          .poll(() => Boolean(frame.querySelector('[data-container-validation-indicator]')))
          .toBe(hasError);
        if (hasError)
          expect(
            frame
              .querySelector('[data-container-validation-indicator]')
              ?.getAttribute('data-error-count'),
          ).toBe('1');
      };
      await assertIndicators(false, false);
      await view.rerender({ data: { value: 'x' } });
      await assertIndicators(true, true);
      await view.rerender({ data: { value: 'valid' } });
      await assertIndicators(true, false);
      await view.rerender({ data: { value: '' } });
      await assertIndicators(false, true);
      await view.rerender({ data: {} });
      await assertIndicators(false, false);
    },
  );
  it('updates the first visible nested heading Label after a locale change', async () => {
    const ui = {
      type: 'Group',
      label: 'Fallback',
      elements: [
        {
          type: 'VerticalLayout',
          slot: 'header',
          elements: [
            {
              type: 'Label',
              text: 'Hidden',
              rule: { effect: RuleEffect.HIDE, condition: { scope: '#', schema: {} } },
            },
            { type: 'Label', text: 'Heading', i18n: 'heading' },
          ],
        },
        { type: 'Control', scope: '#/properties/notes' },
      ],
    } as UISchemaElement;
    const i18n = (locale: string) => ({
      locale,
      translate: createTranslator((key, fallback) =>
        key === 'heading.text' ? (locale === 'bg' ? 'Заглавие' : 'Heading') : fallback,
      ),
    });
    const view = await render(JsonForms, {
      props: {
        schema: { type: 'object', properties: { notes: { type: 'string' } } },
        data: { notes: 'Kept' },
        uischema: ui,
        renderers,
        i18n: i18n('en'),
      },
    });
    const frame = view.container.querySelector('[data-group-frame]')!;
    const input = view.container.querySelector('input');
    await expect.poll(() => frame.getAttribute('aria-label')).toBe('Heading');
    await view.rerender({ i18n: i18n('bg') });
    await expect.poll(() => frame.getAttribute('aria-label')).toBe('Заглавие');
    expect(view.container.querySelector('input')).toBe(input);
  });
  it('preserves first-slot ownership, all-region indicators and editors when the header hides', async () => {
    const uischema = {
      type: 'Group',
      label: 'Fallback',
      options: { collapsible: true, showDataIndicator: true, showValidationIndicator: true },
      elements: [
        {
          type: 'VerticalLayout',
          slot: 'header',
          rule: {
            effect: RuleEffect.SHOW,
            condition: { scope: '#/properties/showHeader', schema: { const: true } },
          },
          elements: [
            { type: 'Label', text: 'Heading' },
            { type: 'Label', text: 'Supporting text' },
          ],
        },
        { type: 'Control', scope: '#/properties/duplicate', slot: 'header', label: 'Duplicate' },
        { type: 'Control', scope: '#/properties/notes', label: 'Notes' },
        {
          type: 'Control',
          scope: '#/properties/footer',
          slot: 'footer',
          label: 'Footer',
          rule: {
            effect: RuleEffect.SHOW,
            condition: { scope: '#/properties/showHeader', schema: { const: true } },
          },
        },
        {
          type: 'Control',
          scope: '#/properties/cover',
          slot: 'cover',
          label: 'Cover',
          rule: {
            effect: RuleEffect.SHOW,
            condition: { scope: '#/properties/showHeader', schema: { const: true } },
          },
        },
        { type: 'Control', scope: '#/properties/unknown', slot: 'unknown', label: 'Unknown' },
      ],
    } as UISchemaElement;
    const schema = {
      type: 'object',
      required: ['footer', 'cover'],
      properties: {
        showHeader: { type: 'boolean' },
        duplicate: { type: 'string' },
        notes: { type: 'string' },
        footer: { type: 'string', minLength: 2 },
        cover: { type: 'string', minLength: 2 },
        unknown: { type: 'string', minLength: 2 },
      },
    };
    const view = await render(JsonForms, {
      props: {
        schema,
        data: { footer: 'x', cover: 'x', showHeader: true, notes: '', duplicate: '' },
        uischema,
        renderers,
      },
    });
    const frame = view.container.querySelector('[data-group-frame]')!;
    await expect.poll(() => frame.getAttribute('aria-label')).toBe('Heading');
    expect(frame.querySelector('[data-group-indicator]')).not.toBeNull();
    expect(frame.querySelector('[data-container-validation-indicator]')).not.toBeNull();
    expect(frame.querySelector('[data-group-header] input')).toBeNull();
    const notes = view.container.querySelector<HTMLInputElement>('input[id*="notes"]')!;
    expect(notes).toBeTruthy();
    notes.focus();
    notes.setSelectionRange(0, 0);
    await view.rerender({
      data: { footer: 'x', cover: 'x', showHeader: false, notes: '', duplicate: '' },
    });
    await expect.poll(() => frame.getAttribute('aria-label')).toBe('Fallback');
    expect(frame.querySelector('[data-group-cover]')).toBeNull();
    expect(frame.querySelector('[data-group-footer]')).toBeNull();
    expect(view.container.querySelector('input[id*="notes"]')).toBe(notes);
    expect(document.activeElement).toBe(notes);
    expect(frame.querySelector('[data-group-header] input')).toBeNull();
    expect(view.container.querySelectorAll('input[id*="duplicate"]')).toHaveLength(1);
    await view.rerender({
      data: { footer: 'x', cover: 'x', showHeader: true, notes: '', duplicate: '', unknown: 'x' },
    });
    await expect.poll(() => frame.getAttribute('aria-label')).toBe('Heading');
    await expect.poll(() => frame.querySelector('[data-group-indicator]')).not.toBeNull();
    await expect
      .poll(() => frame.querySelector('[data-container-validation-indicator]'))
      .not.toBeNull();
  });
}
