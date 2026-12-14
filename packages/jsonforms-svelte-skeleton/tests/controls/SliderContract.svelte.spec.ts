import '../test.css';
import { afterEach, expect, it, vi } from 'vite-plus/test';
import { page, userEvent } from 'vite-plus/test/browser';
import { cleanup, render } from 'vitest-browser-svelte';
import { JsonForms } from '@chobantonov/jsonforms-svelte-renderer-common';
import { skeletonRenderers, skeletonCells } from '../../src/lib';
import { mountControl } from '../testUtils';

afterEach(cleanup);
const schema = {
  type: 'integer',
  title: 'Amount',
  minimum: 1,
  maximum: 6,
  default: 2,
  multipleOf: 2,
};
const mount = async (value?: unknown) =>
  await mountControl({
    renderers: skeletonRenderers,
    cells: skeletonCells,
    propertySchema: schema,
    value,
    options: { slider: true },
  });

it('announces an unset default, commits native keyboard input, and clears back to absence', async () => {
  const { onchange } = await mount();
  const thumb = page.getByRole('slider', { name: 'Amount', exact: true });
  await expect.element(thumb).toHaveAttribute('aria-valuetext', 'Not set');
  expect(onchange.mock.lastCall?.[0].data.value).toBeUndefined();
  (thumb.element() as HTMLElement).focus();
  await userEvent.keyboard('{ArrowRight}');
  await vi.waitFor(() => expect(onchange.mock.lastCall?.[0].data.value).toBe(4));
  await page.getByRole('button', { name: 'Clear value', exact: true }).click();
  await expect.element(thumb).toHaveAttribute('aria-valuetext', 'Not set');
  expect(onchange.mock.lastCall?.[0].data).not.toHaveProperty('value');
});

it.each(['2', null, false, 3, 8])(
  'retains and identifies an invalid stored value: %j',
  async (value) => {
    const { onchange } = await mount(value);
    const thumb = page.getByRole('slider', { name: 'Amount', exact: true });
    await expect
      .element(thumb)
      .toHaveAttribute('aria-valuetext', `Stored value: ${JSON.stringify(value)}`);
    expect(onchange.mock.lastCall?.[0].data.value).toEqual(value);
  },
);

it('keeps zero present and guards stale actions after readonly changes', async () => {
  const { view, onchange } = await mountControl({
    renderers: skeletonRenderers,
    propertySchema: { ...schema, minimum: 0 },
    value: 0,
    options: { slider: true },
  });
  const thumb = page.getByRole('slider', { name: 'Amount', exact: true });
  await expect.element(thumb).toHaveAttribute('aria-valuetext', '0');
  const clear = page
    .getByRole('button', { name: 'Clear value', exact: true })
    .element() as HTMLButtonElement;
  await view.rerender({ readonly: true, config: { separateReadonlyFromDisabled: true } });
  clear.click();
  (thumb.element() as HTMLElement).focus();
  await userEvent.keyboard('{ArrowRight}');
  expect(onchange.mock.lastCall?.[0].data.value).toBe(0);
  await view.rerender({ readonly: false, i18n: { locale: 'bg' } });
  await page.getByRole('button', { name: 'Изчистване на стойността', exact: true }).click();
  await expect.element(thumb).toHaveAttribute('aria-valuetext', 'Не е зададено');
});

it('uses zero-based fractional multiples for integer tracks and ignores text-input step options', async () => {
  const { onchange } = await mountControl({
    renderers: skeletonRenderers,
    propertySchema: { ...schema, maximum: 10, multipleOf: 1.5, default: 3 },
    value: 3,
    options: { slider: true, step: 1 },
  });
  const thumb = page.getByRole('slider', { name: 'Amount', exact: true });
  (thumb.element() as HTMLElement).focus();
  await userEvent.keyboard('{ArrowRight}');
  await vi.waitFor(() => expect(onchange.mock.lastCall?.[0].data.value).toBe(6));
});

it('edits exact decimal multiples through native keyboard controls', async () => {
  const { onchange } = await mountControl({
    renderers: skeletonRenderers,
    propertySchema: {
      type: 'number',
      title: 'Amount',
      minimum: 0.1,
      maximum: 0.6,
      default: 0.2,
      multipleOf: 0.2,
    },
    value: 0.2,
    options: { slider: true },
  });
  const thumb = page.getByRole('slider', { name: 'Amount', exact: true });
  (thumb.element() as HTMLElement).focus();
  await userEvent.keyboard('{ArrowRight}{ArrowRight}');
  await vi.waitFor(() => expect(onchange.mock.lastCall?.[0].data.value).toBe(0.6));
});

it('clears a primitive slider cell without deleting an array slot', async () => {
  const { view, onchange } = await mountControl({
    renderers: skeletonRenderers,
    cells: skeletonCells,
    propertySchema: { type: 'array', items: schema },
    value: [2, 4],
    options: { table: true, cells: { '': { slider: true } } },
  });
  const clear = view.container.querySelector<HTMLButtonElement>(
    'td button[aria-label="Clear value"]',
  )!;
  expect(clear).not.toBeNull();
  await page.elementLocator(clear).click();
  await vi.waitFor(() => expect(onchange.mock.lastCall?.[0].data.value).toEqual([0, 4]));
});

it.each([
  { value: undefined, action: 'keyboard' },
  { value: 0.15, action: 'pointer' },
])(
  'confirms the displayed position from $value with $action without moving',
  async ({ value, action }) => {
    const { onchange } = await mountControl({
      renderers: skeletonRenderers,
      propertySchema: {
        type: 'number',
        title: 'Amount',
        minimum: 0.2,
        maximum: 1,
        multipleOf: 0.1,
        default: 0.2,
      },
      value,
      options: { slider: true },
    });
    const thumb = page.getByRole('slider', { name: 'Amount' });
    expect(onchange.mock.lastCall?.[0].data.value).toBe(value);
    if (action === 'keyboard') {
      (thumb.element() as HTMLElement).focus();
      await userEvent.keyboard('{Home}');
    } else {
      await thumb.click();
    }
    await vi.waitFor(() => expect(onchange.mock.lastCall?.[0].data.value).toBe(0.2));
  },
);

it('keeps keyboard movement on an exact scientific-notation grid', async () => {
  const { onchange } = await mountControl({
    renderers: skeletonRenderers,
    propertySchema: {
      type: 'number',
      title: 'Amount',
      minimum: 0,
      maximum: 1e-6,
      multipleOf: 2e-7,
      default: 2e-7,
    },
    value: 2e-7,
    options: { slider: true },
  });
  const thumb = page.getByRole('slider', { name: 'Amount' });
  (thumb.element() as HTMLElement).focus();
  await userEvent.keyboard('{ArrowRight}');
  await vi.waitFor(() => expect(onchange.mock.lastCall?.[0].data.value).toBe(4e-7));
});

it('keeps a narrow fractional range editable and reaches both endpoints', async () => {
  const { onchange } = await mountControl({
    renderers: skeletonRenderers,
    propertySchema: { type: 'number', title: 'Amount', minimum: 0.1, maximum: 0.9, default: 0.1 },
    value: 0.1,
    options: { slider: true },
  });
  const thumb = page.getByRole('slider', { name: 'Amount' });
  (thumb.element() as HTMLElement).focus();
  await userEvent.keyboard('{End}');
  await vi.waitFor(() => expect(onchange.mock.lastCall?.[0].data.value).toBe(0.9));
  await userEvent.keyboard('{Home}');
  await vi.waitFor(() => expect(onchange.mock.lastCall?.[0].data.value).toBe(0.1));
});

it('edits a short open interval without submitting either excluded endpoint', async () => {
  const { onchange } = await mountControl({
    renderers: skeletonRenderers,
    propertySchema: {
      type: 'number',
      title: 'Amount',
      minimum: 0.1,
      maximum: 0.9,
      exclusiveMinimum: 0.1,
      exclusiveMaximum: 0.9,
      default: 0.5,
    },
    value: 0.5,
    options: { slider: true },
  });
  const thumb = page.getByRole('slider', { name: 'Amount' });
  (thumb.element() as HTMLElement).focus();
  await userEvent.keyboard('{ArrowRight}');
  await vi.waitFor(() => expect(onchange.mock.lastCall?.[0].data.value).toBeGreaterThan(0.5));
  expect(onchange.mock.lastCall?.[0].data.value).toBeLessThan(0.9);
});

it('shows a precision diagnostic without offering the unrepresentable grid', async () => {
  const { onchange } = await mountControl({
    renderers: skeletonRenderers,
    propertySchema: {
      type: 'number',
      title: 'Amount',
      minimum: 0,
      maximum: 600000000000,
      multipleOf: 0.0003,
      default: 0,
    },
    value: 567355943585.8864,
    options: { slider: true },
  });
  const alert = page.getByRole('alert');
  await expect.element(alert).toBeVisible();
  expect(alert.element().textContent).toContain(
    'This range cannot be represented accurately by the slider',
  );
  const thumb = page.getByRole('slider', { name: 'Amount' });
  await expect.element(thumb).toBeDisabled();
  expect(onchange.mock.lastCall?.[0].data.value).toBe(567355943585.8864);
});

it.each(['keyboard', 'pointer'])(
  'allows a %s choice when only one value fits the grid',
  async (method) => {
    const { onchange } = await mountControl({
      renderers: skeletonRenderers,
      propertySchema: { ...schema, maximum: 2 },
      value: method === 'pointer' ? 1 : undefined,
      options: { slider: true },
    });
    const thumb = page.getByRole('slider', { name: 'Amount', exact: true });
    if (method === 'keyboard') {
      await expect.element(thumb).toHaveAttribute('aria-valuetext', 'Not set');
      (thumb.element() as HTMLElement).focus();
      await userEvent.keyboard('{ArrowRight}');
    } else {
      await expect.element(thumb).toHaveAttribute('aria-valuetext', 'Stored value: 1');
      await thumb.click();
    }
    await vi.waitFor(() => expect(onchange.mock.lastCall?.[0].data.value).toBe(2));
  },
);

it('measures and focuses the native thumb inside a shadow root', async () => {
  const host = document.createElement('div');
  document.body.append(host);
  const root = host.attachShadow({ mode: 'open' });
  const style = document.createElement('style');
  style.textContent = '[role=slider] { width: 16px; height: 16px; }';
  root.append(style);
  const target = document.createElement('div');
  root.append(target);
  const onchange = vi.fn();
  try {
    await render(JsonForms, {
      target,
      props: {
        schema: {
          type: 'integer',
          title: 'Shadow amount',
          minimum: 0,
          maximum: 10,
          default: 0,
          multipleOf: 1,
        },
        uischema: { type: 'Control', scope: '#', options: { slider: true } },
        data: 2,
        renderers: skeletonRenderers,
        onchange,
      },
    });
    const thumb = page.getByRole('slider', { name: 'Shadow amount', exact: true });
    await expect.element(thumb).toBeVisible();
    (thumb.element() as HTMLElement).focus();
    await userEvent.keyboard('{ArrowRight}');
    await vi.waitFor(() => expect(onchange.mock.lastCall?.[0].data).toBe(3));
    expect(root.activeElement).toBe(thumb.element());
  } finally {
    await cleanup();
    host.remove();
  }
});
