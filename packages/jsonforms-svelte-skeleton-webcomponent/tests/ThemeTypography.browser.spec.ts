import { expect, it, vi } from 'vite-plus/test';
import '../src/lib/webcomponent-register.js';

it('applies custom Skeleton v5 typography to the Shadow DOM form', async () => {
  const element = document.createElement('jsonforms-svelte-skeleton');
  Object.assign(element, {
    theme: 'custom',
    schema: { type: 'string' },
    data: 'Ada',
    uischema: { type: 'Control', scope: '#', label: 'Name' },
    customStyle: `:host {
      --typo-base--font-family: monospace;
      --typo-base--font-size: 18px;
      --typo-base--line-height: 1.75;
      --typo-base--letter-spacing: 2px;
    }`,
  });
  document.body.append(element);
  try {
    await vi.waitFor(() => expect(element.shadowRoot?.querySelector('input')).toBeTruthy());
    await vi.waitFor(() => expect(getComputedStyle(element).fontFamily).toBe('monospace'));
    const typography = getComputedStyle(element);
    expect(typography.fontFamily).toBe('monospace');
    expect(typography.fontSize).toBe('18px');
    expect(typography.lineHeight).toBe('31.5px');
    expect(typography.letterSpacing).toBe('2px');
    const label = element.shadowRoot!.querySelector('label')!;
    expect(getComputedStyle(label).fontFamily).toBe('monospace');
  } finally {
    element.remove();
  }
});

it('matches Skeleton input sizing for text and combobox controls', async () => {
  const element = document.createElement('jsonforms-svelte-skeleton');
  Object.assign(element, {
    theme: 'cerberus',
    schema: {
      type: 'object',
      properties: {
        status: { type: 'string', enum: ['Ready', 'Pending'] },
        note: { type: 'string' },
      },
    },
    data: { status: 'Ready', note: 'Smoke test' },
    uischema: {
      type: 'VerticalLayout',
      elements: [
        { type: 'Control', scope: '#/properties/status' },
        { type: 'Control', scope: '#/properties/note' },
      ],
    },
  });
  document.body.append(element);
  try {
    const find = (selector: string) => element.shadowRoot?.querySelector<HTMLElement>(selector);
    await vi.waitFor(() => expect(find('[role="combobox"]')).toBeTruthy());
    const combobox = find('[role="combobox"]')!;
    const note = find('input:not([role="combobox"])')!;
    const icon = element.shadowRoot?.querySelector<SVGElement>(
      '[data-scope="combobox"][data-part="trigger"] svg',
    );
    if (!icon) throw new Error('The Skeleton combobox trigger has no icon.');
    const reference = document.createElement('input');
    reference.className = 'input';
    note.parentElement!.append(reference);
    const height = (element: HTMLElement | SVGElement) => element.getBoundingClientRect().height;
    expect(height(reference)).toBeGreaterThanOrEqual(30);
    expect(height(note)).toBeCloseTo(height(reference));
    expect(height(combobox)).toBeCloseTo(height(reference));
    expect(height(icon)).toBeLessThan(height(combobox));
    const fieldBounds = combobox.getBoundingClientRect();
    const iconBounds = icon.getBoundingClientRect();
    expect(iconBounds.top).toBeGreaterThanOrEqual(fieldBounds.top);
    expect(iconBounds.bottom).toBeLessThanOrEqual(fieldBounds.bottom);
    const center = (bounds: DOMRect) => bounds.top + bounds.height / 2;
    expect(Math.abs(center(iconBounds) - center(fieldBounds))).toBeLessThan(2);
  } finally {
    element.remove();
  }
});
