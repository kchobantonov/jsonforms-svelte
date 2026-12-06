import { expect, it } from 'vite-plus/test';
import { sketchElements } from '../src/lib/outlines.ts';

for (const shadow of [false, true]) {
  it(`draws and cleans up outlines in a ${shadow ? 'shadow' : 'document'} root`, async () => {
    const host = document.createElement('div');
    document.body.append(host);
    const parent = shadow ? host.attachShadow({ mode: 'open' }) : host;
    const root = document.createElement('div');
    parent.append(root);
    const button = document.createElement('button');
    button.dataset.slot = 'button';
    button.textContent = 'Save';
    button.style.cssText = 'width: 100px; height: 40px';
    root.append(button);
    const action = sketchElements(root);
    try {
      await expect.poll(() => root.querySelectorAll('svg').length).toBeGreaterThan(0);
      expect(button.dataset.sketchOutline).toBeDefined();
    } finally {
      action?.destroy?.();
      host.remove();
    }
    expect(root.querySelector('svg')).toBeNull();
    expect(button.dataset.sketchOutline).toBeUndefined();
  });
}
