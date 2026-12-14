import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import type { Browser, Page } from 'playwright';

// Patrick Hand from the spec example, subset to the fixture text with hb-subset.
const font = readFileSync(new URL('./fixtures/PatrickHand-test.ttf', import.meta.url));
const fontRoute = '**/fonts/patrick-hand.ttf';
const cssRoute = '**/fonts/form.css';
const nestedCssRoute = '**/fonts/form-fonts.css';

async function assertRenderedFont(page: Page, selector: string, family: string) {
  const labelSelector = 'label:not([aria-hidden="true"])';
  const label = page.locator(selector).locator(labelSelector);
  await label.waitFor();
  assert.equal(
    await label.evaluate((element) => getComputedStyle(element).fontFamily.split(',')[0]),
    family,
  );
  const loaded = await page.evaluate(async (family) => {
    const faces = await document.fonts.load(`16px "${family}"`, 'Font check');
    return faces.map((face) => face.status);
  }, family);
  assert.deepEqual(loaded, ['loaded']);

  const devtools = await page.context().newCDPSession(page);
  try {
    await devtools.send('DOM.enable');
    await devtools.send('CSS.enable');
    await devtools.send('DOM.getDocument');
    const { result } = await devtools.send('Runtime.evaluate', {
      expression: `document.querySelector(${JSON.stringify(selector)}).shadowRoot.querySelector(${JSON.stringify(labelSelector)})`,
    });
    assert.ok(result.objectId, 'the form exposes the rendered label');
    const { nodeId } = await devtools.send('DOM.requestNode', { objectId: result.objectId });
    const { fonts } = await devtools.send('CSS.getPlatformFontsForNode', { nodeId });
    assert.ok(
      fonts.some(
        ({ familyName, isCustomFont, glyphCount }) =>
          familyName === 'Patrick Hand' && isCustomFont && glyphCount > 0,
      ),
      `Expected rendered Patrick Hand glyphs in ${selector}. Found ${JSON.stringify(fonts)}`,
    );
  } finally {
    await devtools.detach();
  }
}

export async function testWebComponentFonts(page: Page, tag: string) {
  await page.route(fontRoute, (route) => route.fulfill({ contentType: 'font/ttf', body: font }));
  await page.route(cssRoute, (route) =>
    route.fulfill({
      contentType: 'text/css',
      body: '@import url("./form-fonts.css") screen; body { --imported-form-style: 1; }',
    }),
  );
  await page.route(nestedCssRoute, (route) =>
    route.fulfill({
      contentType: 'text/css',
      body: '@font-face { font-family: ImportedTestFont; src: url("./patrick-hand.ttf"); }',
    }),
  );
  try {
    assert.equal(
      await page.evaluate(() =>
        [...document.fonts].some((face) => /DirectTestFont|ImportedTestFont/.test(face.family)),
      ),
      false,
    );
    await page.evaluate((tag) => {
      for (const [index, family] of ['DirectTestFont', 'ImportedTestFont'].entries()) {
        const form = Object.assign(document.createElement(tag), {
          id: `font-form-${index}`,
          schema: { type: 'object', properties: { name: { type: 'string' } } },
          uischema: { type: 'Control', scope: '#/properties/name', label: 'Font check' },
          data: { name: 'Ada' },
        });
        const css = `
          @import url("./fonts/form.css");
          @font-face { font-family: DirectTestFont; src: url("./fonts/patrick-hand.ttf"); }
          @font-face { font-family: InstanceTestFont${index}; src: url("./fonts/patrick-hand.ttf"); }
          label { font: 400 16px ${family}, monospace !important; }
        `;
        if (index === 0) Object.assign(form, { customStyle: css });
        else
          form.setAttribute(
            tag.startsWith('jsonforms-svelte-') ? 'customstyle' : 'custom-style',
            css,
          );
        document.body.append(form);
      }
    }, tag);
    await page.waitForFunction((tag) => {
      const styles = document.head.querySelectorAll(`style[id="${tag}-fonts-custom"]`);
      const css = styles[0]?.textContent ?? '';
      return (
        styles.length === 1 &&
        css.includes('InstanceTestFont0') &&
        css.includes('InstanceTestFont1') &&
        css.match(/DirectTestFont/g)?.length === 1 &&
        css.match(/ImportedTestFont/g)?.length === 1 &&
        css.includes(new URL('./fonts/patrick-hand.ttf', location.href).href) &&
        css.includes('@media screen') &&
        !css.includes('--imported-form-style')
      );
    }, tag);
    await assertRenderedFont(page, `${tag}#font-form-0`, 'DirectTestFont');
    await assertRenderedFont(page, `${tag}#font-form-1`, 'ImportedTestFont');
    await page.evaluate(() => document.getElementById('font-form-0')?.remove());
    await page.waitForFunction((tag) => {
      const css = document.getElementById(`${tag}-fonts-custom`)?.textContent ?? '';
      return css.includes('InstanceTestFont1') && !css.includes('InstanceTestFont0');
    }, tag);
    await assertRenderedFont(page, `${tag}#font-form-1`, 'ImportedTestFont');
  } finally {
    await page.evaluate(() => {
      document.getElementById('font-form-0')?.remove();
      document.getElementById('font-form-1')?.remove();
    });
    await page.unroute(cssRoute);
    await page.unroute(nestedCssRoute);
    await page.unroute(fontRoute);
  }
  await page.waitForFunction((tag) => !document.getElementById(`${tag}-fonts-custom`), tag);
  assert.equal(
    await page.evaluate(() =>
      [...document.fonts].some((face) => /DirectTestFont|ImportedTestFont/.test(face.family)),
    ),
    false,
  );
  assert.equal(
    await page.evaluate(() =>
      getComputedStyle(document.body).getPropertyValue('--imported-form-style'),
    ),
    '',
  );
}

export async function testWebComponentFontImports(browser: Browser) {
  const page = await browser.newPage();
  const root = 'http://jsonforms-font-test.invalid';
  const requests = [] as string[];
  const stylesheets = new Map([
    [
      '/fonts/a.css',
      '@import url("./b.css"); @font-face { font-family: CycleA; src: url("./cycle-a.ttf"); }',
    ],
    [
      '/fonts/b.css',
      '@import url("./a.css"); @font-face { font-family: CycleB; src: url("./cycle-b.ttf"); }',
    ],
    ['/fonts/outer.css', '@import url("./nested/faces.css") screen;'],
    [
      '/fonts/nested/faces.css',
      '@font-face { font-family: NestedFace; src: url("../nested-face.ttf"); }',
    ],
    ['/fonts/bundled.css', '@font-face { font-family: OverrideFace; src: url("./bundled.ttf"); }'],
  ]);
  try {
    await page.route(`${root}/**`, (route) => {
      const path = new URL(route.request().url()).pathname;
      requests.push(path);
      if (path === '/')
        return route.fulfill({ contentType: 'text/html', body: '<!doctype html><body></body>' });
      const css = stylesheets.get(path);
      if (css) return route.fulfill({ contentType: 'text/css', body: css });
      if (path.endsWith('.ttf')) return route.fulfill({ contentType: 'font/ttf', body: font });
      return route.fulfill({ status: 404 });
    });
    await page.goto(root);
    const source = readFileSync(
      new URL(
        '../../packages/jsonforms-svelte-renderer-common/src/lib/core/webComponentFonts.ts',
        import.meta.url,
      ),
      'utf8',
    );
    await page.addScriptTag({
      content: stripTypeScriptTypes(source).replace(
        'export function createWebComponentFonts',
        'globalThis.createWebComponentFonts = function',
      ),
    });
    await page.evaluate(() => {
      type FontsFactory = (namespace: string) => {
        update(document: Document, bundledCss: string, customCss: string): void;
      };
      const createFonts = (
        globalThis as typeof globalThis & { createWebComponentFonts: FontsFactory }
      ).createWebComponentFonts;
      createFonts('font-a').update(document, '', '@import url("/fonts/a.css");');
      createFonts('font-b').update(document, '', '@import url("/fonts/b.css");');
      createFonts('font-nested').update(document, '', '@import url("/fonts/outer.css");');
      createFonts('font-order').update(
        document,
        '@import url("/fonts/bundled.css");',
        '@font-face { font-family: OverrideFace; src: url("/fonts/custom.ttf"); }',
      );
    });
    // Get both the base and custom sheets before requesting any OverrideFace
    // glyphs. This distinguishes which source actually wins the cascade.
    await page.waitForFunction(() =>
      document.getElementById('font-order-fonts')?.textContent?.includes('bundled.ttf'),
    );
    await page.evaluate(async () => {
      const sample = document.createElement('span');
      sample.textContent = 'Font check';
      sample.style.font = '16px OverrideFace, monospace';
      document.body.append(sample);
      sample.getBoundingClientRect();
      await document.fonts.ready;
    });

    const faults = [];
    if (!requests.includes('/fonts/custom.ttf') || requests.includes('/fonts/bundled.ttf')) {
      faults.push('the custom face must render when the import-only bundled sheet finishes last');
    }
    const expanded = await page
      .waitForFunction(
        () => {
          const a = document.getElementById('font-a-fonts-custom')?.textContent ?? '';
          const b = document.getElementById('font-b-fonts-custom')?.textContent ?? '';
          const nested = document.getElementById('font-nested-fonts-custom')?.textContent ?? '';
          return (
            a.includes('CycleA') &&
            a.includes('CycleB') &&
            a.indexOf('CycleB') < a.indexOf('CycleA') &&
            b.includes('CycleA') &&
            b.includes('CycleB') &&
            b.indexOf('CycleA') < b.indexOf('CycleB') &&
            nested.includes('@media screen') &&
            nested.includes(new URL('/fonts/nested-face.ttf', location.href).href)
          );
        },
        undefined,
        { timeout: 3000 },
      )
      .then(
        () => true,
        () => false,
      );
    if (!expanded) faults.push('expand nested imports and both concurrent roots of a cycle');
    for (const path of ['/fonts/a.css', '/fonts/b.css']) {
      if (requests.filter((request) => request === path).length !== 1) {
        faults.push(`fetch ${path} once across concurrent traversals`);
      }
    }
    assert.deepEqual(faults, []);
  } finally {
    await page.close();
  }
}
