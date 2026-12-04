import type { Page } from 'playwright';
import assert from 'node:assert/strict';

/**
 * @param {import('playwright').Page} page
 * @param {{ url: string, registerName: string, tagName: string, defaultTag: string }} options
 */
export async function checkCustomRegistration(
  page: Page,
  options: { url: string; registerName: string; tagName: string; defaultTag: string },
) {
  await page.evaluate(({ tagName }) => {
    const form = document.createElement(tagName);
    Reflect.set(form, 'data', { name: 'Before upgrade' });
    document.body.append(form);
  }, options);
  await page.addScriptTag({
    type: 'module',
    content: `globalThis.registrationModule = await import(${JSON.stringify(options.url)});`,
  });
  await page.waitForFunction(() => Boolean(Reflect.get(window, 'registrationModule')));
  const registration = await page.evaluate(({ registerName, tagName, defaultTag }) => {
    const module = Reflect.get(window, 'registrationModule');
    const isolated = customElements.get(defaultTag) === undefined;
    const defaults = {
      locale: 'bg',
      readonly: true,
      data: { name: 'Ada' },
      schema: { type: 'object', properties: { name: { type: 'string' } } },
      config: { jsonformsExtended: { dynamicValues: { enabled: true } } },
      uischema: {
        type: 'VerticalLayout',
        elements: [
          { type: 'Control', scope: '#/properties/name', i18n: 'person' },
          {
            type: 'Label',
            text: 'Formatting: {number(1234, 2)} | {percent(1)} | {dateTime(timestamp("2026-10-01T12:30:00Z"))}',
            options: { interpolate: true },
          },
        ],
      },
      translations: {
        en: { 'person.label': 'Name' },
        bg: { 'person.label': 'Име' },
      },
    };
    const first = module[registerName](tagName, { defaults });
    defaults.data.name = 'Mutated after registration';
    const second = module[registerName](`${tagName}-second`, {
      defaults: { ...defaults, locale: 'en', readonly: false },
    });
    return {
      isolated,
      independent: first !== second,
      idempotent: first === module[registerName](tagName, { defaults: { locale: 'de' } }),
    };
  }, options);
  assert.deepEqual(registration, {
    isolated: true,
    independent: true,
    idempotent: true,
  });
  const form = page.locator(options.tagName);
  const input = form.getByRole('textbox', { name: 'Име' });
  await input.waitFor();
  assert.equal(await input.inputValue(), 'Before upgrade');
  await page.evaluate(({ tagName }) => {
    document.querySelector(tagName)?.remove();
    const form = document.createElement(tagName);
    Reflect.set(form, 'readonly', false);
    document.body.addEventListener('change', (event) => {
      if (event instanceof CustomEvent && event.detail?.data?.name === 'Grace') {
        document.documentElement.dataset.customChange = JSON.stringify({
          data: event.detail.data,
          bubbles: event.bubbles,
          composed: event.composed,
        });
      }
    });
    document.body.append(form);
  }, options);
  await input.waitFor();
  assert.equal(await input.inputValue(), 'Ada');
  const formatted = await page.evaluate(
    (locale) =>
      `Formatting: ${new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(1234)} | ${new Intl.NumberFormat(locale, { style: 'percent' }).format(1)} | ${new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date('2026-10-01T12:30:00Z'))}`,
    'bg',
  );
  await form.getByText(formatted, { exact: true }).waitFor();

  assert.equal(await input.isDisabled(), false);
  await input.fill('Grace');
  await page.waitForFunction(() => Boolean(document.documentElement.dataset.customChange));
  assert.deepEqual(
    await page.evaluate(() => JSON.parse(document.documentElement.dataset.customChange ?? '{}')),
    {
      data: { name: 'Grace' },
      bubbles: true,
      composed: true,
    },
  );
  await page.evaluate(
    ({ tagName }) => document.querySelector(tagName)?.setAttribute('locale', 'en'),
    options,
  );
  await form.getByRole('textbox', { name: 'Name' }).waitFor();
  await page.evaluate(
    ({ tagName }) => document.querySelector(tagName)?.removeAttribute('locale'),
    options,
  );
  await input.waitFor();
  await page.evaluate(({ tagName }) => {
    const form = document.querySelector(tagName);
    if (form) Reflect.set(form, 'locale', 'en');
  }, options);
  await form.getByRole('textbox', { name: 'Name' }).waitFor();
  await page.evaluate(({ tagName }) => {
    const form = document.querySelector(tagName);
    if (form) Reflect.set(form, 'locale', undefined);
  }, options);
  await input.waitFor();
  await page.evaluate(({ tagName }) => {
    document.querySelector(tagName)?.remove();
    document.body.append(document.createElement(`${tagName}-second`));
  }, options);
  await page.locator(`${options.tagName}-second`).getByRole('textbox', { name: 'Name' }).waitFor();
  assert.equal(
    await page.evaluate(({ defaultTag }) => customElements.get(defaultTag) === undefined, options),
    true,
  );
}
