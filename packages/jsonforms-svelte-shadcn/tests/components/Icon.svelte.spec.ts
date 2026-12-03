import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import { cleanup, render } from 'vitest-browser-svelte';
import Icon from '../../src/lib/components/icons/Icon.svelte';
import { setIconLibrary } from '../../src/lib/components/icons/icon-library.svelte';

describe('Icon', () => {
  afterEach(async () => {
    document.documentElement.removeAttribute('data-icon-library');
    await cleanup();
  });

  it('preserves the GitHub brand glyph after the Lucide major upgrade', async () => {
    const view = await render(Icon, {
      props: {
        name: 'github',
        library: 'lucide',
        class: 'size-4',
        'aria-label': 'Source repository',
      },
    });
    const svg = view.container.querySelector('svg');
    expect(svg?.getAttribute('aria-label')).toBe('Source repository');
    expect(svg?.classList.contains('lucide-github')).toBe(true);
    expect(svg?.classList.contains('size-4')).toBe(true);
    expect(svg?.getAttribute('viewBox')).toBe('0 0 24 24');
    expect(svg?.querySelectorAll('path')).toHaveLength(2);
    expect(svg?.querySelector('path')?.getAttribute('d')).toBe(
      'M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4',
    );
  });

  it('changes the rendered glyph when the icon library changes', async () => {
    document.documentElement.dataset.iconLibrary = 'lucide';
    setIconLibrary('lucide');
    const view = await render(Icon, { props: { name: 'trash', class: 'size-4' } });

    await vi.waitFor(() => expect(view.container.querySelector('svg')).toBeTruthy());
    let previousGlyph = view.container.querySelector('svg')?.innerHTML;

    for (const library of ['tabler', 'hugeicons', 'phosphor', 'remixicon']) {
      document.documentElement.dataset.iconLibrary = library;
      setIconLibrary(library);
      await vi.waitFor(() => {
        expect(view.container.querySelector('svg')?.innerHTML).not.toBe(previousGlyph);
      });
      previousGlyph = view.container.querySelector('svg')?.innerHTML;
    }
  });
});
