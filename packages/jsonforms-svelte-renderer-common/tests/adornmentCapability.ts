import { supportsInputAdornments } from '../src/lib/controls/inputAdornments';
import type { JsonFormsRendererRegistryEntry } from '@jsonforms/core';
import { afterEach, expect, it, vi } from 'vite-plus/test';
import { cleanup } from 'vitest-browser-svelte';
import { mountForm } from './renderForm';

export function adornmentCapabilityTests(renderers: JsonFormsRendererRegistryEntry[]) {
  afterEach(cleanup);
  it('excludes explicitly selected URI uploads from text input adornments', () => {
    expect(supportsInputAdornments({ type: 'string', format: 'uri' }, { format: 'file' })).toBe(
      false,
    );
  });
  it('reports an unsupported adornment variant without changing stored data', async () => {
    const ondiagnostic = vi.fn();
    const view = await mountForm({
      schema: { type: 'string' },
      uischema: {
        type: 'Control',
        scope: '#',
        options: { variant: 'otp', startAdornment: 'Code' },
      },
      data: '1234',
      renderers,
      ondiagnostic,
    });
    await vi.waitFor(() =>
      expect(
        ondiagnostic.mock.calls.some(([entry]) => entry.code === 'adornment.unsupportedVariant'),
      ).toBe(true),
    );
    expect(view.view.container.querySelector('[data-input-adornments]')).toBeNull();
  });
}
