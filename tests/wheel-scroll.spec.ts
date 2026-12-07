import { expect, test } from 'vite-plus/test';
import { chromium } from 'playwright';
import { wheelScrollToEnd } from './helpers/wheel-scroll';

test.each([3, 100])(
  'wheel scrolling reaches popup end with %i options without scrolling the page',
  async (count) => {
    const browser = await chromium.launch();
    try {
      const page = await browser.newPage({ viewport: { width: 390, height: 300 } });
      await page.setContent(`
      <style>
        body { margin: 0; height: 2000px; }
        #list { height: 100px; overflow-y: auto; border: 1px solid; }
        #list > div { height: 30px; }
      </style>
      <div id="list">${Array.from({ length: count }, (_, index) => `<div>Option ${index}</div>`).join('')}</div>
    `);
      const list = page.locator('#list');
      await wheelScrollToEnd(page, list);
      expect(
        await list.evaluate(
          (element) => element.scrollHeight - element.clientHeight - element.scrollTop,
        ),
      ).toBeLessThanOrEqual(0.5);
      expect(await page.evaluate(() => window.scrollY)).toBe(0);
    } finally {
      await browser.close();
    }
  },
);
