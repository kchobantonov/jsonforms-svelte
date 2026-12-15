import { expect } from 'vite-plus/test';
import initialData from '@chobantonov/jsonforms-extended-spec/examples/signature-capture/data.json';
import translations from '@chobantonov/jsonforms-extended-spec/examples/signature-capture/translations.json';
import messages from '../../packages/jsonforms-svelte-renderer-common/src/lib/locale/messages.js';
import { demoTest } from '../helpers/demo';
import { demoEditorLabel } from '../helpers/demo-labels';

demoTest(
  'signature capture saves the accepted draft',
  async ({ page, family, locale, webcomponent, base }) => {
    await page.addInitScript(
      ({ family, locale }) =>
        localStorage.setItem(
          `${family}-example-locale`,
          JSON.stringify({ version: 1, value: locale }),
        ),
      { family, locale },
    );
    await page.goto(
      `${base}/${family}/#/examples/spec-signature-capture?use-webcomponent=${webcomponent}&drawer=false`,
    );
    const labels = messages[locale];
    const pad = page.getByRole('group', {
      name: translations[locale]['newSignature.label'],
      exact: true,
    });
    const accept = pad.getByRole('button', { name: labels['signature.accept'], exact: true });
    await pad.getByRole('button', { name: labels['signature.sign'], exact: true }).click();
    const surface = pad.getByLabel(labels['signature.surface'], { exact: true });
    await expect.poll(() => accept.isDisabled()).toBe(true);
    await surface.click({ position: { x: 24, y: 24 } });
    await expect.poll(() => accept.isEnabled()).toBe(true);
    await accept.click();

    const preview = pad.getByRole('img', { name: labels['signature.preview'], exact: true });
    await expect.poll(() => preview.getAttribute('src')).toMatch(/^data:image\/png;base64,/);
    const saved = await preview.getAttribute('src');
    await page.getByRole('tab', { name: demoEditorLabel(locale, 'Data'), exact: true }).click();
    const dataEditor = page.locator(
      '.monaco-editor:visible .inputarea, .monaco-editor:visible .native-edit-context',
    );
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
    await expect
      .poll(async () => {
        await dataEditor.focus();
        await page.keyboard.press('ControlOrMeta+A');
        await page.keyboard.press('ControlOrMeta+C');
        return JSON.parse(await page.evaluate(() => navigator.clipboard.readText()));
      })
      .toEqual({ ...initialData, newSignature: saved });
  },
);
