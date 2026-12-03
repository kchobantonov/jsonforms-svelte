import { expect, it } from 'vite-plus/test';
import { categoryFocusWasLost } from '../../src/lib/layout/categorySelection.svelte';

for (const shadow of [false, true]) {
  it.each(['disabled', 'hidden', 'inert'] as const)(
    `recovers unavailable owned focus without stealing external focus (${shadow ? 'shadow' : 'document'} / %s)`,
    (state) => {
      const host = document.createElement('section');
      const root = document.createElement('div');
      const wrapper = document.createElement('div');
      const header = document.createElement('button');
      const elsewhere = document.createElement('button');
      const surface = shadow ? host.attachShadow({ mode: 'open' }) : host;
      surface.append(root);
      root.append(wrapper);
      wrapper.append(header);
      document.body.append(host, elsewhere);
      try {
        header.focus();
        expect(categoryFocusWasLost(root, header)).toBe(false);
        if (state === 'disabled') header.disabled = true;
        else if (state === 'hidden') wrapper.hidden = true;
        else wrapper.inert = true;
        expect(categoryFocusWasLost(root, header)).toBe(true);
        elsewhere.focus();
        expect(categoryFocusWasLost(root, header)).toBe(false);
      } finally {
        host.remove();
        elsewhere.remove();
      }
    },
  );
}
