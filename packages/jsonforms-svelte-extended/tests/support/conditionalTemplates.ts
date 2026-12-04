import type {
  BaseUISchemaElement,
  JsonSchema7,
  JsonFormsRendererRegistryEntry,
} from '@jsonforms/core';
import type { Component, ComponentProps } from 'svelte';
import type { NativeTemplateProps } from '../../src/lib/template/nativeTemplate';
import type { UIDiagnostic } from '@chobantonov/jsonforms-svelte-renderer-common';
import { afterEach, expect, it, vi } from 'vite-plus/test';
import { cleanup, render } from 'vitest-browser-svelte';
import { JsonForms } from '@chobantonov/jsonforms-svelte-extended';
import Named from '../fixtures/ConditionalTemplateNamed.svelte';
import Positional from '../fixtures/ConditionalTemplatePositional.svelte';
import Unknown from '../fixtures/ConditionalTemplateUnknown.svelte';
type TemplateUi = BaseUISchemaElement & {
  elements?: TemplateUi[];
  text?: string;
  label?: string;
  name?: string;
  slot?: string;
  scope?: string;
  lang?: string;
  template?: string | Component<NativeTemplateProps>;
};
const schema: JsonSchema7 = JSON.parse(
  '{"type":"object","properties":{"kind":{"type":"string"},"notes":{"type":"string"}},"if":{"properties":{"kind":{"const":"business"}},"required":["kind"]},"then":{"properties":{"vatNumber":{"type":"string"}},"required":["vatNumber","notes"]}}',
);
const children = (named: boolean) => [
  {
    type: 'Control',
    scope: '#/properties/vatNumber',
    label: 'VAT',
    ...(named ? { name: 'vatNumber' } : {}),
  },
  {
    type: 'Control',
    scope: '#/properties/notes',
    label: 'Notes',
    ...(named ? { name: 'notes' } : {}),
  },
];
const values = (kind: string) => ({ kind, notes: 'Kept', vatNumber: 'Retained VAT' });
function source(lang: string, named: boolean): string | Component<NativeTemplateProps> {
  const [vat, notes] = named ? ['vatNumber', 'notes'] : ['0', '1'];
  if (lang === 'native') return named ? Named : Positional;
  if (lang === 'ractive')
    return `<section data-template><div data-vat>{{>${vat}}}</div><div data-notes>{{>${notes}}}</div></section>`;
  if (lang === 'component')
    return '<section data-template><div data-vat><elements.vatNumber /></div><div data-notes><elements.notes /></div></section>';
  return `<section data-template><div data-vat>{elements["${vat}"]}</div><div data-notes>{elements["${notes}"]}</div></section>`;
}
const unknownSlot = (calls: readonly (readonly [UIDiagnostic])[]) =>
  calls.some(([d]) => d.code === 'template.unknownSlot');
const mount = (
  renderers: JsonFormsRendererRegistryEntry[],
  ui: TemplateUi,
  extra: Partial<ComponentProps<typeof JsonForms>> = {},
) => {
  const ondiagnostic = vi.fn<(diagnostic: UIDiagnostic) => void>();
  return render(JsonForms, {
    props: {
      schema,
      data: values('personal'),
      uischema: ui,
      renderers,
      validationMode: 'NoValidation',
      config: { jsonformsExtended: { security: { allowScriptEvaluation: true } } },
      ondiagnostic,
      ...extra,
    },
  }).then((view) => ({ view, ondiagnostic }));
};
async function expectPersonalSlots(container: Element) {
  await vi.waitFor(() => expect(container.querySelector('[data-notes] input')).not.toBeNull());
  expect(container.querySelector('[data-vat] input')).toBeNull();
}
export function conditionalTemplateTests(renderers: JsonFormsRendererRegistryEntry[]) {
  afterEach(cleanup);
  it('keeps Template names independent of Group slots and excludes expansions from the accessible name', async () => {
    const ui = {
      type: 'Group',
      label: 'Partner',
      options: { conditionalFields: true },
      elements: [
        { type: 'Template', name: 'partner-summary', slot: 'header' },
        { type: 'Template', name: 'header' },
        { type: 'Control', scope: '#/properties/notes' },
      ],
    };
    const registry = [
      {
        tester: () => -1,
        uischema: {
          type: 'VerticalLayout',
          name: 'partner-summary',
          elements: [{ type: 'Label', text: 'Expanded header' }],
        },
      },
      {
        tester: () => -1,
        uischema: {
          type: 'VerticalLayout',
          name: 'header',
          elements: [{ type: 'Label', text: 'Named body' }],
        },
      },
    ];
    const { view } = await mount(renderers, ui, { uischemas: registry });
    await expect.poll(() => view.container.textContent).toContain('Expanded header');
    expect(view.container.querySelector('[data-group-frame]')?.getAttribute('aria-label')).toBe(
      'Partner',
    );
    expect(view.container.querySelector('[data-group-header]')?.textContent).toContain(
      'Expanded header',
    );
    expect(view.container.querySelector('[data-group-header]')?.textContent).not.toContain(
      'Named body',
    );
    expect(view.container.textContent).toContain('Named body');
    expect(view.container.querySelectorAll('input')).toHaveLength(1);
  });
  const cases = ['jsx', 'ractive', 'native', 'component'].flatMap((lang) =>
    (lang === 'component' ? [true] : [false, true]).flatMap((named) =>
      [false, true].map((detail) => ({ lang, named, detail })),
    ),
  );
  for (const { lang, named, detail } of cases) {
    it(`keeps ${lang} ${named ? 'named' : 'positional'} slots stable at ${detail ? 'object detail' : 'root'} entry`, async () => {
      const layout = {
        type: 'TemplateLayout',
        lang: lang === 'component' ? 'jsx' : lang,
        template: source(lang, named),
        elements: children(named),
        options: { conditionalFields: !detail },
      };
      const ui = detail
        ? { type: 'Control', scope: '#', options: { conditionalFields: true, detail: layout } }
        : layout;
      const { view, ondiagnostic } = await mount(renderers, ui);
      const host = view.container;
      await vi.waitFor(() =>
        expect(host.querySelector<HTMLInputElement>('[data-notes] input')?.value).toBe('Kept'),
      );
      expect(host.querySelector('[data-vat] input')).toBeNull();
      const note = host.querySelector('[data-notes] input')!;
      const label = () => host.querySelector('[data-notes] label')!;
      expect(label()).not.toBeNull();
      expect(label().textContent).not.toContain('*');
      (note as HTMLInputElement).focus();
      (note as HTMLInputElement).setSelectionRange(1, 3);
      await view.rerender({ data: values('business') });
      await vi.waitFor(() =>
        expect(host.querySelector<HTMLInputElement>('[data-vat] input')?.value).toBe(
          'Retained VAT',
        ),
      );
      expect(label().textContent).toContain('*');
      expect(host.querySelector('[data-notes] input')).toBe(note);
      expect(document.activeElement).toBe(note);
      expect((note as HTMLInputElement).selectionStart).toBe(1);
      expect((note as HTMLInputElement).selectionEnd).toBe(3);
      await view.rerender({ data: values('personal') });
      await vi.waitFor(() => expect(host.querySelector('[data-vat] input')).toBeNull());
      expect(label().textContent).not.toContain('*');
      expect(host.querySelector('[data-notes] input')).toBe(note);
      expect(unknownSlot(ondiagnostic.mock.calls)).toBe(false);
      expect(host.querySelector('[role="alert"]')).toBeNull();
    });
  }
  it('retains authored names through dynamic overlays and conditional omission', async () => {
    const fields = children(true);
    const { view, ondiagnostic } = await mount(
      renderers,
      {
        type: 'TemplateLayout',
        lang: 'jsx',
        template: source('component', true),
        options: { conditionalFields: true },
        elements: [
          {
            ...fields[0],
            $dynamic: { label: { literal: 'Dynamic VAT' }, name: { literal: 'renamed' } },
          } as TemplateUi,
          fields[1],
        ],
      },
      {
        config: {
          jsonformsExtended: {
            security: { allowScriptEvaluation: true },
            dynamic: { enabled: true },
          },
        },
      },
    );
    await expectPersonalSlots(view.container);
    await view.rerender({ data: values('business') });
    await vi.waitFor(() =>
      expect(view.container.querySelector('[data-vat] label')?.textContent).toContain(
        'Dynamic VAT',
      ),
    );
    expect(unknownSlot(ondiagnostic.mock.calls)).toBe(false);
  });
  it('preserves explicit numeric addresses without aliases', async () => {
    const { view } = await mount(renderers, {
      type: 'TemplateLayout',
      lang: 'jsx',
      template: source('jsx', false),
      options: { conditionalFields: true },
      elements: children(false).map((el, index) => ({ ...el, name: String(index) })),
    });
    await expectPersonalSlots(view.container);
    expect(view.container.querySelectorAll('input')).toHaveLength(1);
  });
  it('distinguishes unknown native slots and inactive known slots including fallback', async () => {
    const { view, ondiagnostic } = await mount(renderers, {
      type: 'TemplateLayout',
      template: Unknown,
      options: { conditionalFields: true },
      elements: children(true),
    });
    await vi.waitFor(() =>
      expect(view.container.querySelector('[data-unknown-fallback]')).not.toBeNull(),
    );
    expect(view.container.querySelector('[data-inactive-fallback]')).toBeNull();
    expect(unknownSlot(ondiagnostic.mock.calls)).toBe(true);
    expect(
      ondiagnostic.mock.calls
        .filter(([d]) => d.code === 'template.unknownSlot')
        .every(([d]) => d.details?.name === 'typo'),
    ).toBe(true);
  });
  it('keeps unknown JSX component references as authoring failures', async () => {
    const { view, ondiagnostic } = await mount(renderers, {
      type: 'TemplateLayout',
      lang: 'jsx',
      options: { conditionalFields: true },
      elements: children(true),
      template: '<section><elements.typo /></section>',
    });
    await vi.waitFor(() => expect(view.container.querySelector('[role="alert"]')).not.toBeNull());
    expect(ondiagnostic.mock.calls.some(([d]) => d.code === 'template.renderFailed')).toBe(true);
  });
  it('projects named template overrides without activating inactive fallback', async () => {
    const registryLayout: TemplateUi = {
      type: 'VerticalLayout',
      name: 'card',
      elements: [
        {
          type: 'Slot',
          name: 'vatNumber',
          elements: [{ type: 'Label', text: 'Wrong fallback' }],
        },
        { type: 'Slot', name: 'notes' },
      ],
    };
    const { view } = await mount(
      renderers,
      {
        type: 'Template',
        name: 'card',
        options: { conditionalFields: true },
        elements: children(true),
      },
      {
        uischemas: [
          {
            tester: () => -1,
            uischema: registryLayout,
          },
        ],
      },
    );
    await vi.waitFor(() => expect(view.container.querySelectorAll('input')).toHaveLength(1));
    expect(view.container.querySelector<HTMLInputElement>('input')?.value).toBe('Kept');
    expect(view.container.textContent).not.toContain('Wrong fallback');
  });
  it('retains JSX slot focus and selection inside a shadow root', async () => {
    const host = document.createElement('div');
    document.body.append(host);
    const shadow = host.attachShadow({ mode: 'open' });
    const target = document.createElement('div');
    shadow.append(target);
    try {
      const view = await render(JsonForms, {
        target,
        props: {
          schema,
          data: values('personal'),
          uischema: {
            type: 'TemplateLayout',
            lang: 'jsx',
            options: { conditionalFields: true },
            template: source('jsx', true),
            elements: children(true),
          } as TemplateUi,
          renderers,
          validationMode: 'NoValidation',
          config: { jsonformsExtended: { security: { allowScriptEvaluation: true } } },
        },
      });
      await vi.waitFor(() => expect(target.querySelector('[data-notes] input')).not.toBeNull());
      const note = target.querySelector<HTMLInputElement>('[data-notes] input')!;
      note.focus();
      note.setSelectionRange(1, 3);
      await view.rerender({ data: values('business') });
      await vi.waitFor(() => expect(target.querySelector('[data-vat] input')).not.toBeNull());
      expect(target.querySelector('[data-notes] input')).toBe(note);
      expect(shadow.activeElement).toBe(note);
      expect(note.selectionStart).toBe(1);
      expect(note.selectionEnd).toBe(3);
    } finally {
      await cleanup();
      host.remove();
    }
  });
  it('projects a Slot outlet used directly at the root', async () => {
    const { view } = await mount(
      renderers,
      { type: 'Slot', options: { conditionalFields: true }, elements: [children(true)[0]] },
      { data: values('business') },
    );
    await vi.waitFor(() =>
      expect(view.container.querySelector<HTMLInputElement>('input')?.value).toBe('Retained VAT'),
    );
    await view.rerender({ data: values('personal') });
    await vi.waitFor(() => expect(view.container.querySelector('input')).toBeNull());
    await view.rerender({ data: values('business') });
    await vi.waitFor(() =>
      expect(view.container.querySelector<HTMLInputElement>('input')?.value).toBe('Retained VAT'),
    );
  });
  it.each([false, true])('honors a disabled template owner (ancestor: %s)', async (ancestor) => {
    const layout = {
      type: 'TemplateLayout',
      options: { conditionalFields: ancestor },
      template: Named,
      elements: children(true),
    };
    const ui = ancestor
      ? { type: 'VerticalLayout', options: { conditionalFields: false }, elements: [layout] }
      : layout;
    const { view } = await mount(renderers, ui, {
      config: { jsonformsExtended: { conditionalFields: true } },
    });
    await vi.waitFor(() => expect(view.container.querySelectorAll('input')).toHaveLength(2));
    expect(view.container.querySelector('[data-notes] label')?.textContent).not.toContain('*');
  });
}
