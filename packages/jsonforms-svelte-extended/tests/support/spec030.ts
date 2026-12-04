import type {
  JsonFormsRendererRegistryEntry,
  JsonSchema,
  JsonSchema7,
  LabelElement,
  UISchemaElement,
} from '@jsonforms/core';
import ConditionalSchemaProbe from './ConditionalSchemaProbe.svelte';
import { afterEach, expect, it, vi } from 'vite-plus/test';
import { cleanup } from 'vitest-browser-svelte';
import { mountForm } from '../../../jsonforms-svelte-renderer-common/tests/renderForm';
import { createRendererAjv } from '@chobantonov/jsonforms-svelte-renderer-common';

export function spec030Acceptance(renderers: JsonFormsRendererRegistryEntry[]) {
  afterEach(cleanup);
  const schema = {
    type: 'object',
    properties: { kind: { type: 'string' }, name: { type: 'string' } },
    if: { properties: { kind: { const: 'business' } }, required: ['kind'] },
    then: { properties: { vat: { type: 'string' } }, required: ['name', 'vat'] },
    else: { properties: { nickname: { type: 'string' } } },
  } as JsonSchema7;
  const control = (name: string) => ({ type: 'Control', scope: `#/properties/${name}` });
  const inputs = (container: HTMLElement) =>
    Array.from(container.querySelectorAll<HTMLInputElement>('input[type="text"]'));
  it.each(['reference', 'allOf', 'nullable'])(
    'aligns conditional layout discovery and object eligibility: %s',
    async (shape) => {
      const branch = {
        if: { properties: { kind: { const: 'business' } }, required: ['kind'] },
        then: { properties: { vat: { type: 'string' } }, required: ['name', 'vat'] },
        else: { properties: { nickname: { type: 'string' } } },
      };
      const source = {
        type: shape === 'nullable' ? ['object', 'null'] : 'object',
        properties: { kind: { type: 'string' }, name: { type: 'string' } },
        ...(shape === 'reference'
          ? { definitions: { Branch: branch }, allOf: [{ $ref: '#/definitions/Branch' }] }
          : shape === 'allOf'
            ? { allOf: [{ properties: { vat: { type: 'string' } }, required: ['name', 'vat'] }] }
            : branch),
      } as JsonSchema;
      const ui = {
        type: 'VerticalLayout',
        options: { conditionalFields: true },
        elements: ['name', 'vat', 'nickname'].map(control),
      } as UISchemaElement;
      const { view, onchange } = await mountForm({
        schema: source,
        uischema: ui,
        renderers,
        validationMode: 'NoValidation',
        data:
          shape === 'nullable'
            ? null
            : { kind: 'business', name: 'Ada', vat: 'BG1', nickname: 'kept' },
      });
      if (shape === 'nullable') {
        await vi.waitFor(() => expect(onchange.mock.lastCall?.[0].data).toBeNull());
        await view.rerender({
          data: { kind: 'business', name: 'Ada', vat: 'BG1', nickname: 'kept' },
        });
      }
      const nameLabel = () =>
        Array.from(view.container.querySelectorAll('label')).find((l) =>
          l.textContent?.startsWith('Name'),
        );
      await vi.waitFor(() =>
        expect(inputs(view.container).map((i) => i.value)).toEqual(['Ada', 'BG1']),
      );
      expect(nameLabel()).toBeTruthy();
      expect(nameLabel()!.textContent).toContain('*');
      await view.rerender({
        data: { kind: 'personal', name: 'Ada', vat: 'BG1', nickname: 'kept' },
      });
      await vi.waitFor(() =>
        expect(inputs(view.container).map((i) => i.value)).toEqual(
          shape === 'allOf' ? ['Ada', 'BG1'] : ['Ada', 'kept'],
        ),
      );
      expect(nameLabel()!.textContent?.includes('*')).toBe(shape === 'allOf');
      if (shape !== 'allOf') {
        await view.rerender({
          data: { kind: 'business', name: 'Ada' },
          uischema: { ...ui, options: { conditionalFields: false } },
        });
        await vi.waitFor(() => expect(nameLabel()!.textContent?.includes('*')).toBe(false));
      }
      if (shape === 'nullable') {
        await view.rerender({ data: null });
        await vi.waitFor(() => expect(onchange.mock.lastCall?.[0].data).toBeNull());
      }
    },
  );
  it.each(['VerticalLayout', 'HorizontalLayout', 'Group'])(
    'projects direct %s fields and required labels without remounting later editors',
    async (type) => {
      const { view } = await mountForm({
        schema,
        renderers,
        validationMode: 'NoValidation',
        data: { kind: 'business', vat: 'BG1', name: 'Ada', nickname: 'kept' },
        uischema: {
          type,
          options: { conditionalFields: true },
          elements: [control('vat'), control('nickname'), control('name'), control('name')],
        },
      } as Parameters<typeof mountForm>[0]);
      await vi.waitFor(() =>
        expect(inputs(view.container).map((i) => i.value)).toEqual(['BG1', 'Ada', 'Ada']),
      );
      const retained = inputs(view.container).slice(1);
      retained[0].focus();
      expect(
        Array.from(view.container.querySelectorAll('label'))
          .filter((l) => l.textContent?.includes('Name'))
          .every((l) => l.textContent?.includes('*')),
      ).toBe(true);
      await view.rerender({
        data: { kind: 'personal', vat: 'BG1', name: 'Ada', nickname: 'kept' },
      });
      await vi.waitFor(() =>
        expect(inputs(view.container).map((i) => i.value)).toEqual(['kept', 'Ada', 'Ada']),
      );
      expect(inputs(view.container).slice(1)).toEqual(retained);
      expect(document.activeElement).toBe(retained[0]);
      expect(
        Array.from(view.container.querySelectorAll('label'))
          .filter((l) => l.textContent?.includes('Name'))
          .every((l) => !l.textContent?.includes('*')),
      ).toBe(true);
    },
  );
  it.each([false, true])(
    'keeps split pane editors mounted when conditional membership changes (replacement: %s)',
    async (replace) => {
      const { view } = await mountForm({
        schema,
        renderers,
        validationMode: 'NoValidation',
        data: { kind: 'business', vat: 'BG1', name: 'Ada', nickname: 'kept' },
        uischema: {
          type: 'HorizontalLayout',
          options: { conditionalFields: true, variant: 'splitter' },
          elements: (replace ? ['vat', 'nickname', 'name'] : ['vat', 'name']).map(control),
        },
      } as Parameters<typeof mountForm>[0]);
      await vi.waitFor(() =>
        expect(inputs(view.container).map((i) => i.value)).toEqual(['BG1', 'Ada']),
      );
      const retained = inputs(view.container)[1];
      retained.focus();
      await view.rerender({ data: { kind: 'personal', name: 'Ada', nickname: 'kept' } });
      await vi.waitFor(() =>
        expect(inputs(view.container).map((i) => i.value)).toEqual(
          replace ? ['kept', 'Ada'] : ['Ada'],
        ),
      );
      expect(inputs(view.container).at(-1)).toBe(retained);
      expect(document.activeElement).toBe(retained);
      await view.rerender({ data: { kind: 'business', vat: 'BG2', name: 'Ada' } });
      await vi.waitFor(() =>
        expect(inputs(view.container).map((i) => i.value)).toEqual(['BG2', 'Ada']),
      );
      expect(inputs(view.container).at(-1)).toBe(retained);
    },
  );
  it('does not evaluate disabled conditions and reuses unchanged decisions', async () => {
    const predicate = vi.fn(() => true);
    const ajv = createRendererAjv();
    ajv.addKeyword({ keyword: 'trackConditional', validate: predicate, errors: false });
    const source = { ...schema, if: { trackConditional: true } } as unknown as JsonSchema;
    const ui = {
      type: 'VerticalLayout',
      elements: [{ type: 'Group', elements: [control('name')] }],
    } as UISchemaElement;
    const { view } = await mountForm({
      schema: source,
      renderers,
      ajv,
      validationMode: 'NoValidation',
      uischema: ui,
      data: { name: 'Ada' },
    });
    await vi.waitFor(() => expect(inputs(view.container)).toHaveLength(1));
    await view.rerender({ data: { name: 'Grace' } });
    expect(predicate).not.toHaveBeenCalled();
    await view.rerender({ config: { jsonformsExtended: { conditionalFields: true } } });
    await vi.waitFor(() => expect(predicate).toHaveBeenCalledTimes(1));
    const retained = inputs(view.container)[0];
    await view.rerender({ data: { name: 'Lin' } });
    await vi.waitFor(() => expect(inputs(view.container)[0].value).toBe('Lin'));
    expect(inputs(view.container)[0]).toBe(retained);
    expect(predicate).toHaveBeenCalledTimes(2);
    await view.rerender({ config: { jsonformsExtended: { conditionalFields: false } } });
    const count = predicate.mock.calls.length;
    await view.rerender({ data: { name: 'Sam' } });
    await vi.waitFor(() => expect(inputs(view.container)[0].value).toBe('Sam'));
    expect(predicate).toHaveBeenCalledTimes(count);
  });
  it('keeps the first layout decision while allowing nested object boundaries to opt in', async () => {
    const { view } = await mountForm({
      schema: {
        type: 'object',
        properties: { ...schema.properties, child: schema },
        if: schema.if,
        then: schema.then,
        else: schema.else,
      },
      renderers,
      validationMode: 'NoValidation',
      config: { jsonformsExtended: { conditionalFields: true } },
      data: {
        kind: 'business',
        name: 'Root',
        child: { kind: 'personal', name: 'Child', nickname: 'child nickname' },
      },
      uischema: {
        type: 'VerticalLayout',
        options: { conditionalFields: false },
        elements: [
          { type: 'Group', options: { conditionalFields: true }, elements: [control('name')] },
          {
            type: 'Control',
            scope: '#/properties/child',
            options: {
              conditionalFields: true,
              detail: {
                type: 'VerticalLayout',
                elements: [control('vat'), control('nickname'), control('name')],
              },
            },
          },
        ],
      },
    } as Parameters<typeof mountForm>[0]);
    await vi.waitFor(() =>
      expect(inputs(view.container).map((i) => i.value)).toEqual([
        'Root',
        'child nickname',
        'Child',
      ]),
    );
    const labels = Array.from(view.container.querySelectorAll('label')).filter((l) =>
      l.textContent?.includes('Name'),
    );
    expect(labels).toHaveLength(2);
    expect(labels.every((l) => !l.textContent?.includes('*'))).toBe(true);
  });
  it('projects categorization descendants and Group header, body, footer and cover', async () => {
    const { view } = await mountForm({
      schema,
      renderers,
      validationMode: 'NoValidation',
      data: { kind: 'business', vat: 'BG1', name: 'Ada', nickname: 'kept' },
      uischema: {
        type: 'Categorization',
        options: { conditionalFields: true },
        elements: [
          {
            type: 'Category',
            label: 'Fields',
            elements: [
              {
                type: 'Group',
                elements: [
                  { ...control('nickname'), slot: 'cover' },
                  control('vat'),
                  control('nickname'),
                  {
                    type: 'VerticalLayout',
                    slot: 'header',
                    elements: [control('nickname'), control('name')],
                  },
                  {
                    type: 'HorizontalLayout',
                    slot: 'footer',
                    elements: [control('nickname'), control('name')],
                  },
                ],
              },
            ],
          },
        ],
      },
    } as Parameters<typeof mountForm>[0]);
    await vi.waitFor(() =>
      expect(inputs(view.container).map((i) => i.value)).toEqual(['Ada', 'BG1', 'Ada']),
    );
    const retained = inputs(view.container).filter((i) => i.value === 'Ada');
    await view.rerender({ data: { kind: 'personal', name: 'Ada', nickname: 'kept' } });
    await vi.waitFor(() =>
      expect(inputs(view.container).filter((i) => i.value === 'kept')).toHaveLength(4),
    );
    expect(inputs(view.container).filter((i) => i.value === 'Ada')).toEqual(retained);
  });
  it('restores the authored schema before testing or rendering whole-value Controls', async () => {
    const seen: unknown[] = [];
    const probe: JsonFormsRendererRegistryEntry = {
      renderer: ConditionalSchemaProbe,
      tester: (ui, candidate) => {
        if (ui.type !== 'Control' || !ui.options?.probe) return -1;
        seen.push(candidate);
        return 10000;
      },
    };
    const { view } = await mountForm({
      schema,
      renderers: [probe, ...renderers],
      data: { kind: 'business', name: 'Ada' },
      validationMode: 'NoValidation',
      uischema: {
        type: 'VerticalLayout',
        options: { conditionalFields: true },
        elements: [{ type: 'Control', scope: '#', options: { probe: true } }, control('name')],
      },
    } as Parameters<typeof mountForm>[0]);
    await vi.waitFor(() =>
      expect(
        view.container.querySelector('output')?.getAttribute('data-authored-conditional'),
      ).toBe('true'),
    );
    expect(seen.length).toBeGreaterThan(0);
    expect(seen.every((value) => value === schema)).toBe(true);
    await view.rerender({ data: { kind: 'personal', name: 'Ada' } });
    expect(view.container.querySelector('output')?.getAttribute('data-authored-conditional')).toBe(
      'true',
    );
    expect(view.container.querySelector('output')?.textContent).toBe('[]');
  });
  it('marks only named plain parameters and honors local opt-out', async () => {
    const ui = {
      type: 'Label',
      text: 'Hello {name}: {zero}/{flag}/{name + "!"}/{locale}',
      options: {
        interpolate: true,
        textParams: { name: 'Ana', zero: 0, flag: false, locale: 'en' },
      },
    } as LabelElement;
    const { view } = await mountForm({
      schema: { type: 'object' },
      data: {},
      uischema: ui,
      renderers,
      config: { jsonformsExtended: { markup: { textParamSpans: true } } },
    });
    await vi.waitFor(() =>
      expect(view.container.querySelectorAll('[data-text-param]')).toHaveLength(3),
    );
    expect(
      Array.from(view.container.querySelectorAll('[data-text-param]')).map((n) => [
        n.getAttribute('data-text-param'),
        n.textContent,
      ]),
    ).toEqual([
      ['name', 'Ana'],
      ['zero', '0'],
      ['flag', 'false'],
    ]);
    await view.rerender({ uischema: { ...ui, options: { ...ui.options, textParamSpans: false } } });
    await vi.waitFor(() => expect(view.container.querySelector('[data-text-param]')).toBeNull());
    expect(view.container.textContent).toContain('Hello Ana: 0/false/Ana!/en');
  });
  it('marks Markdown leaves without changing links, code or fallback grammar', async () => {
    const ui = {
      type: 'Label',
      text: '**{name}** `{name}` [{name}](https://example.com/{path})',
      options: {
        markup: 'markdown',
        interpolate: true,
        textParamSpans: true,
        textParams: { name: 'Ana', path: 'a b' },
      },
    } as LabelElement;
    const { view } = await mountForm({
      schema: { type: 'object' },
      data: {},
      uischema: ui,
      renderers,
    });
    await vi.waitFor(() =>
      expect(view.container.querySelectorAll('[data-text-param="name"]')).toHaveLength(3),
    );
    expect(view.container.querySelector('strong span')?.textContent).toBe('Ana');
    expect(view.container.querySelector('code span')?.textContent).toBe('Ana');
    expect(view.container.querySelector('a')?.getAttribute('href')).toBe(
      'https://example.com/a%20b',
    );
    expect(view.container.querySelector('[data-text-param="path"]')).toBeNull();
    await view.rerender({
      uischema: {
        ...ui,
        text: 'word**{name}**word',
        options: { ...ui.options, textParams: { name: '(Morgan)' } },
      },
    });
    await vi.waitFor(() => expect(view.container.textContent?.trim()).toBe('word**(Morgan)**word'));
    expect(view.container.querySelector('[data-text-param]')).toBeNull();
  });
}
