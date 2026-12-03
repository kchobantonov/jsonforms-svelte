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
