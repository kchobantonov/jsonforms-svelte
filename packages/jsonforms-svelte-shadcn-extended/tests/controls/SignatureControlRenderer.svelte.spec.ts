import { cleanup } from 'vitest-browser-svelte';
import { afterEach, expect, it } from 'vite-plus/test';
import { shadcnRenderers } from '@chobantonov/jsonforms-svelte-shadcn';
import { extendedControlRenderers } from '../../src/lib/controls';
import { mountControl, waitForChange } from '../testUtils';

afterEach(cleanup);

it('draws and saves a PNG through the extended registry, and restores the same image on cancel', async () => {
  const renderers = [...extendedControlRenderers, ...shadcnRenderers];
  const { view, onchange } = await mountControl({
    renderers,
    propertySchema: { type: 'string', format: 'uri' },
    options: {
      format: 'signature',
      signaturePenColor: '#1d4ed8',
      signatureStrokeWidth: 5,
      signatureBackgroundColor: '#fff8e1',
    },
    config: { jsonformsExtended: { security: { urlPolicy: { allowImageDataUrls: true } } } },
  });

  const start = view.getByRole('button', { name: 'Tap to sign', exact: true });
  const frame = start.element().closest('[data-signature-frame]')!;
  expect(frame.hasAttribute('data-active')).toBe(false);
  await start.click();
  expect(frame.hasAttribute('data-active')).toBe(true);
  const accept = view.getByRole('button', { name: 'Accept' });
  await expect.element(accept).toBeDisabled();
  const surface = view.getByLabelText('Signature drawing area');
  expect(getComputedStyle(surface.element()).backgroundColor).toBe('rgb(255, 248, 225)');
  await surface.click();
  const context = (surface.element() as HTMLCanvasElement).getContext('2d')!;
  expect(context.fillStyle).toBe('#1d4ed8');
  expect(context.lineWidth).toBe(5);
  await expect.element(accept).toBeEnabled();
  const before = onchange.mock.calls.length;
  await accept.click();
  const change = await waitForChange(onchange, before);
  const saved = change.data.value as string;
  expect(saved).toMatch(/^data:image\/png;base64,/);
  const image = new Image();
  image.src = saved;
  await image.decode();
  const png = document.createElement('canvas').getContext('2d')!;
  png.drawImage(image, 0, 0);
  expect([...png.getImageData(0, 0, 1, 1).data]).toEqual([255, 248, 225, 255]);
  const preview = view.getByRole('img', { name: 'Saved signature' });
  await expect.element(preview).toHaveAttribute('src', saved);
  expect(getComputedStyle(preview.element()).mixBlendMode).toBe('normal');

  await view.getByRole('button', { name: 'Sign again' }).click();
  await expect.element(accept).toBeDisabled();
  await view.getByLabelText('Signature drawing area').click();
  await view.getByRole('button', { name: 'Clear' }).click();
  await expect.element(accept).toBeDisabled();
  await view.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect.element(preview).toHaveAttribute('src', saved);
  await expect.element(view.getByRole('button', { name: 'Sign again' })).toHaveFocus();
  await view.getByRole('button', { name: 'Sign again' }).click();
  await view.getByLabelText('Signature drawing area').click();
  await view.rerender({ data: { value: saved }, readonly: true });
  await expect.element(accept).not.toBeInTheDocument();
  await expect.element(preview).toHaveAttribute('src', saved);
  await view.rerender({ readonly: false });
  await view.getByRole('button', { name: 'Remove saved signature' }).click();
  await expect.element(start).toHaveFocus();
  await view.rerender({ data: { value: saved }, config: {} });
  await expect.element(preview).not.toBeInTheDocument();
  await expect.element(view.getByText('Unable to preview the saved signature.')).toBeVisible();
});

it('preserves draft pixels through theme and width changes and fits the preview', async () => {
  const renderers = [...extendedControlRenderers, ...shadcnRenderers];
  const { view } = await mountControl({
    renderers,
    propertySchema: { type: 'string' },
    options: { format: 'signature' },
    config: { jsonformsExtended: { security: { urlPolicy: { allowImageDataUrls: true } } } },
  });

  const start = view.getByRole('button', { name: 'Tap to sign' });
  const frame = start.element().closest<HTMLElement>('[data-signature-frame]')!;
  const field = frame.parentElement!;
  field.style.setProperty('--color-background', '#ffffff');
  expect(getComputedStyle(frame).backgroundColor).toBe('rgb(255, 255, 255)');
  await start.click();
  const surface = view.getByLabelText('Signature drawing area');
  await surface.click();
  const canvas = surface.element() as HTMLCanvasElement;
  const draft = canvas.toDataURL();

  field.style.setProperty('--color-background', '#141414');
  expect(getComputedStyle(frame).backgroundColor).toBe('rgb(20, 20, 20)');
  expect(getComputedStyle(canvas).mixBlendMode).toBe('difference');
  expect(canvas.toDataURL()).toBe(draft);

  const originalFrame = frame.getBoundingClientRect();
  field.style.maxWidth = `${originalFrame.width / 2}px`;
  const resizedFrame = frame.getBoundingClientRect();
  expect(resizedFrame.width).toBeLessThan(originalFrame.width);
  expect(resizedFrame.height).toBe(originalFrame.height);
  expect(canvas.toDataURL()).toBe(draft);
  const accept = view.getByRole('button', { name: 'Accept' });
  await expect.element(accept).toBeEnabled();
  const before = canvas.getBoundingClientRect();
  await accept.click();

  const preview = view.getByRole('img', { name: 'Saved signature' });
  await expect.element(preview).toHaveAttribute('src', draft);
  await expect.poll(() => getComputedStyle(preview.element()).mixBlendMode).toBe('difference');
  expect(getComputedStyle(preview.element()).backgroundColor).toBe('rgba(0, 0, 0, 0)');
  const image = preview.element() as HTMLImageElement;
  const after = image.getBoundingClientRect();
  expect(getComputedStyle(image).objectFit).toBe('contain');
  const scale = Math.min(after.width / image.naturalWidth, after.height / image.naturalHeight);
  expect(Math.abs(image.naturalWidth * scale - before.width)).toBeLessThan(2);
  expect(Math.abs(image.naturalHeight * scale - before.height)).toBeLessThan(2);
  expect(frame.getBoundingClientRect().height).toBe(originalFrame.height);

  await view.rerender({ data: { value: draft }, readonly: true });
  await expect.element(preview).toHaveAttribute('src', draft);
  await expect.poll(() => getComputedStyle(preview.element()).mixBlendMode).toBe('difference');
});
