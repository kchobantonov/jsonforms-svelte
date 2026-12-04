import { expect } from 'vite-plus/test';
import { demoTest } from '../helpers/demo';
import translations from '@chobantonov/jsonforms-extended-spec/examples/conditional-template-slots/translations.json';

demoTest('conditional-template-slots', async ({ page, family, locale, webcomponent, base }) => {
  await page.addInitScript(
    ({ family, locale }) =>
      localStorage.setItem(
        `${family}-example-locale`,
        JSON.stringify({ version: 1, value: locale }),
      ),
    { family, locale },
  );
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(
    `${base}/${family}/#/examples/spec-conditional-template-slots?use-webcomponent=${webcomponent}&drawer=false`,
  );
  const notes = page.locator('[data-notes] input:visible');
  const vat = page.locator('[data-vat] input:visible');
  await notes.waitFor();
  expect(await notes.inputValue()).toBe('Retained notes');
  expect(await vat.count()).toBe(0);
  const original = await notes.elementHandle();
  await notes.fill('Edited notes');
  await notes.blur();
  const chooseKind = async (value: 'personal' | 'business') => {
    const native = page.locator('[data-kind] select:visible');
    if (await native.count())
      await native.selectOption({ label: translations[locale][`kind.${value}`] });
    else {
      await page.locator('[data-kind] [role="combobox"]:visible').click();
      await page
        .getByRole('option', { name: translations[locale][`kind.${value}`], exact: true })
        .click();
    }
  };
  await chooseKind('business');
  await vat.waitFor();
  expect(await vat.inputValue()).toBe('BG123');
  const required = () =>
    notes.evaluate(
      (input: HTMLInputElement) => input.required || input.getAttribute('aria-required') === 'true',
    );
  await expect.poll(required).toBe(true);
  await vat.fill('BG999');
  await vat.blur();
  await chooseKind('personal');
  await expect.poll(() => vat.count()).toBe(0);
  await expect.poll(required).toBe(false);
  expect(await notes.inputValue()).toBe('Edited notes');
  expect(await notes.evaluate((node, previous) => node === previous, original)).toBe(true);
  await chooseKind('business');
  await vat.waitFor();
  expect(await vat.inputValue()).toBe('BG999');
  expect(await notes.inputValue()).toBe('Edited notes');
  expect(errors).toEqual([]);
});
