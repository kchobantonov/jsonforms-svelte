import { afterEach, expect, it, vi } from 'vite-plus/test';
import { page, userEvent } from 'vite-plus/test/browser';
import { cleanup, render } from 'vitest-browser-svelte';
import { JsonForms } from '@chobantonov/jsonforms-svelte-renderer-common';
import { skeletonRenderers } from '../../src/lib';

afterEach(cleanup);

it.each(['radio', 'cards'])(
  'keeps native %s keyboard direction synchronized with its container',
  async (format) => {
    const target = document.createElement('div');
    target.dir = 'rtl';
    document.body.append(target);
    const onchange = vi.fn();
    try {
      await render(JsonForms, {
        target,
        props: {
          schema: { type: 'string', enum: ['A', 'B'] },
          data: 'A',
          uischema: { type: 'Control', scope: '#', label: 'Decision', options: { format } },
          renderers: skeletonRenderers,
          onchange,
        },
      });
      const group = page.getByRole('radiogroup', { name: 'Decision' });
      await expect.element(group).toHaveAttribute('dir', 'rtl');
      const first = page.getByRole('radio', { name: 'A', exact: true });
      first.element().focus();
      await userEvent.keyboard('{ArrowLeft}');
      await expect.poll(() => onchange.mock.calls.at(-1)?.[0].data).toBe('B');
      target.dir = 'ltr';
      await expect.element(group).toHaveAttribute('dir', 'ltr');
    } finally {
      await cleanup();
      target.remove();
    }
  },
);
