import { cleanup, render } from 'vitest-browser-svelte';
import { afterEach, expect, it } from 'vite-plus/test';
import JsonForms from '../../src/lib/core/JsonForms.svelte';
import Probe from '../fixtures/IndependentCycleProbe.svelte';
afterEach(cleanup);
it.each([true, false])(
  'isolates cycle tracking at independent form boundaries: %s',
  async (independent) => {
    const view = await render(JsonForms, {
      props: {
        schema: { type: 'string' },
        data: 'outer',
        uischema: { type: 'Control', scope: '#', options: { independent } },
        renderers: [{ tester: () => 100, renderer: Probe }],
      },
    });
    await expect
      .poll(() => view.container.querySelector('output')?.textContent)
      .toBe(String(!independent));
  },
);
