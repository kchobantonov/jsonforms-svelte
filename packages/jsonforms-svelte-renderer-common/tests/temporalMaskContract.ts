import type { JsonFormsRendererRegistryEntry } from '@jsonforms/core';
import { afterEach, expect, it, vi } from 'vite-plus/test';
import { cleanup } from 'vitest-browser-svelte';
import { mountControl } from './renderForm';
export function temporalMaskContract(renderers: JsonFormsRendererRegistryEntry[]) {
  afterEach(cleanup);
  it.each([1, 2, 9, 10, 12])('accepts month %s with an unpadded temporal mask', async (month) => {
    const { view, onchange } = await mountControl({
      renderers,
      propertySchema: { type: 'string', format: 'date' },
      value: '2026-01-01',
      options: { dateFormat: 'M/D/YYYY', dateSaveFormat: 'YYYY-MM-DD' },
    });
    const input = view.container.querySelector<HTMLInputElement>('input')!;
    input.value = `${month}/3/2026`;
    input.dispatchEvent(new InputEvent('input', { bubbles: true }));
    await vi.waitFor(() =>
      expect(onchange.mock.lastCall?.[0].data.value).toBe(
        `2026-${String(month).padStart(2, '0')}-03`,
      ),
    );
  });
}
