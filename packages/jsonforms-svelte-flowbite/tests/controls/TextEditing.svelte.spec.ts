import { expectNoOpTextEdit } from '../../../jsonforms-svelte-renderer-common/tests/noOpTextEdits';
import '../test.css';
import { page } from 'vite-plus/test/browser';
import { JsonForms } from '@chobantonov/jsonforms-svelte-renderer-common';
import { afterEach, expect, it, vi } from 'vite-plus/test';
import { cleanup, render } from 'vitest-browser-svelte';
import { flowbiteRenderers } from '../../src/lib';

afterEach(cleanup);

for (const variant of ['text', 'multiline', 'password']) {
  const multiline = variant === 'multiline';
  async function mount(data = '', restrict = true) {
    const onchange = vi.fn();
    const onvaliditychange = vi.fn();
    const view = await render(JsonForms, {
      props: {
        schema: { type: 'string', maxLength: 1 },
        data,
        uischema: {
          type: 'Control',
          scope: '#',
          options: {
            multi: multiline,
            restrict,
            ...(variant === 'password' ? { format: 'password' } : {}),
          },
        },
        renderers: flowbiteRenderers,
        onchange,
        onvaliditychange,
      },
    });
    const input = view.container.querySelector<HTMLInputElement | HTMLTextAreaElement>(
      multiline ? 'textarea' : 'input',
    )!;
    return { view, input, onchange, onvaliditychange };
  }
  function edit(input: HTMLInputElement | HTMLTextAreaElement, value: string, isComposing = false) {
    input.value = value;
    input.dispatchEvent(new InputEvent('input', { bubbles: true, isComposing }));
  }
  it(`settles ${variant} type-and-revert edits without a changed model`, async () => {
    const view = await mount('x', false);
    await expectNoOpTextEdit({
      input: view.input,
      edit: (text) => edit(view.input, text),
      data: () => view.onchange.mock.lastCall?.[0].data,
      validity: () => view.onvaliditychange.mock.lastCall?.[0],
    });
  });
  it(`shows the populated ${variant} clear button only on hover or focus`, async () => {
    const { view, input } = await mount('a');
    view.container.style.padding = '40px';
    const clear = view.container.querySelector<HTMLButtonElement>(
      'button[aria-label="Clear value"]',
    )!;
    await page.elementLocator(view.container).hover({ position: { x: 1, y: 1 } });
    expect(getComputedStyle(clear).visibility).toBe('hidden');
    await page.elementLocator(input).hover();
    expect(getComputedStyle(clear).visibility).toBe('visible');
    await page.elementLocator(view.container).hover({ position: { x: 1, y: 1 } });
    expect(getComputedStyle(clear).visibility).toBe('hidden');
    input.focus();
    expect(getComputedStyle(clear).visibility).toBe('visible');
    input.blur();
    expect(getComputedStyle(clear).visibility).toBe('hidden');
  });
  it(`uses code-point limits for ${variant} completed edits`, async () => {
    const { input, onchange } = await mount();
    expect(input.hasAttribute('maxlength')).toBe(false);
    edit(input, '😀x');
    input.dispatchEvent(new FocusEvent('blur'));
    await vi.waitFor(() => expect(onchange.mock.lastCall?.[0].data).toBe('😀'));
    expect(input.value).toBe('😀');
    edit(input, 'e\u0301');
    input.dispatchEvent(new FocusEvent('blur'));
    await vi.waitFor(() => expect(onchange.mock.lastCall?.[0].data).toBe('e'));
  });
  it(`preserves ${variant} composition and blocks combined validity`, async () => {
    const { input, onchange, onvaliditychange } = await mount();
    await vi.waitFor(() => expect(onchange).toHaveBeenCalled());
    onchange.mockClear();
    input.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
    edit(input, 'にほ', true);
    input.dispatchEvent(new FocusEvent('blur'));
    await vi.waitFor(() => expect(onvaliditychange.mock.lastCall?.[0].pending).toBe(true));
    expect(onchange).not.toHaveBeenCalled();
    expect(input.value).toBe('にほ');
    input.value = '日';
    input.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }));
    edit(input, '日');
    input.dispatchEvent(new FocusEvent('blur'));
    await vi.waitFor(() => expect(onchange.mock.lastCall?.[0].data).toBe('日'));
    expect(onchange).toHaveBeenCalledTimes(1);
    await vi.waitFor(() => expect(onvaliditychange.mock.lastCall?.[0].pending).toBe(false));
  });
  it(`cancels pending ${variant} edits on host replacement`, async () => {
    const { view, input, onchange } = await mount();
    edit(input, 'a');
    await view.rerender({ data: 'b' });
    input.dispatchEvent(new FocusEvent('blur'));
    await vi.waitFor(() => expect(input.value).toBe('b'));
    expect(onchange.mock.calls.some(([event]) => event.data === 'a')).toBe(false);
  });
  it(`preserves typing across its own ${variant} commit feedback`, async () => {
    const { input, onchange } = await mount('', false);
    edit(input, 'a');
    input.dispatchEvent(new FocusEvent('blur'));
    edit(input, 'ab');
    await vi.waitFor(() => expect(onchange.mock.lastCall?.[0].data).toBe('a'));
    expect(input.value).toBe('ab');
    input.dispatchEvent(new FocusEvent('blur'));
    await vi.waitFor(() => expect(onchange.mock.lastCall?.[0].data).toBe('ab'));
  });
  it(`revokes pending ${variant} edits when readonly changes`, async () => {
    const { view, input, onchange } = await mount();
    edit(input, 'a');
    await view.rerender({ readonly: true });
    input.dispatchEvent(new FocusEvent('blur'));
    expect(input.value).toBe('');
    expect(onchange.mock.calls.some(([event]) => event.data === 'a')).toBe(false);
  });
  it(`keeps native ${variant} readonly focusable without exposing mutation actions`, async () => {
    const { view, input, onchange } = await mount('a');
    await view.rerender({ readonly: true, config: { separateReadonlyFromDisabled: true } });
    expect(input.disabled).toBe(false);
    expect(input.readOnly).toBe(true);
    expect(view.container.querySelector('button[aria-label="Clear value"]')).toBeNull();
    input.focus();
    expect(document.activeElement).toBe(input);
    onchange.mockClear();
    edit(input, 'b');
    input.dispatchEvent(new FocusEvent('blur'));
    expect(input.value).toBe('a');
    expect(onchange).not.toHaveBeenCalled();
  });
  it(`clearing supersedes queued ${variant} input`, async () => {
    const { view, input, onchange } = await mount('a');
    input.focus();
    edit(input, 'b');
    await view.getByRole('button', { name: 'Clear value', exact: true }).click();
    await vi.waitFor(() => expect(input.value).toBe(''));
    expect(onchange.mock.calls.some(([event]) => event.data === 'b')).toBe(false);
  });
  it(`preserves text after a restricted ${variant} insertion and its caret`, async () => {
    const { view, input, onchange } = await mount('abc');
    await view.rerender({ schema: { type: 'string', maxLength: 3 } });
    input.focus();
    input.value = 'a😀bc';
    input.setSelectionRange(3, 3);
    input.dispatchEvent(
      new InputEvent('input', { bubbles: true, inputType: 'insertText', data: '😀' }),
    );
    expect(input.value).toBe('abc');
    expect(input.selectionStart).toBe(1);
    input.dispatchEvent(new FocusEvent('blur'));
    expect(onchange.mock.calls.some(([event]) => event.data === 'a😀b')).toBe(false);
    await view.rerender({ schema: { type: 'string', maxLength: 1 }, data: '😀' });
    input.value = '😁😀';
    input.setSelectionRange(2, 2);
    input.dispatchEvent(new InputEvent('input', { bubbles: true }));
    expect(input.value).toBe('😀');
    expect(input.selectionStart).toBe(0);
  });
  it(`preserves invalid imported ${variant} values and allows correction`, async () => {
    const { input, onchange } = await mount('abc');
    expect(input.value).toBe('abc');
    edit(input, 'ab');
    input.dispatchEvent(new FocusEvent('blur'));
    await vi.waitFor(() => expect(onchange.mock.lastCall?.[0].data).toBe('ab'));
    expect(input.value).toBe('ab');
  });
  it(`keeps unrestricted ${variant} edits`, async () => {
    const { input, onchange } = await mount('', false);
    edit(input, '😀ab');
    input.dispatchEvent(new FocusEvent('blur'));
    await vi.waitFor(() => expect(onchange.mock.lastCall?.[0].data).toBe('😀ab'));
  });
  it(`cancels ${variant} composition on a returned host value and removal without clearing host errors`, async () => {
    const { view, input, onchange, onvaliditychange } = await mount('', false);
    const host = {
      instancePath: '',
      keyword: 'server',
      schemaPath: '',
      params: {},
      message: 'Keep host error',
    };
    edit(input, 'a');
    input.dispatchEvent(new FocusEvent('blur'));
    await vi.waitFor(() => expect(onchange.mock.lastCall?.[0].data).toBe('a'));
    await view.rerender({ data: 'b', additionalErrors: [host] });
    input.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
    edit(input, 'draft', true);
    await vi.waitFor(() => expect(onvaliditychange.mock.lastCall?.[0].pending).toBe(true));
    await view.rerender({ data: 'a' });
    await vi.waitFor(() => expect(onvaliditychange.mock.lastCall?.[0].pending).toBe(false));
    input.value = 'late';
    input.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }));
    input.dispatchEvent(new FocusEvent('blur'));
    expect(input.value).toBe('a');
    expect(onchange.mock.lastCall?.[0].data).toBe('a');
    expect(onvaliditychange.mock.lastCall?.[0].additionalErrors).toEqual([host]);
    input.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
    await vi.waitFor(() => expect(onvaliditychange.mock.lastCall?.[0].pending).toBe(true));
    await view.rerender({ uischema: { type: 'VerticalLayout', elements: [] } });
    await vi.waitFor(() => expect(onvaliditychange.mock.lastCall?.[0].pending).toBe(false));
    expect(onvaliditychange.mock.lastCall?.[0].additionalErrors).toEqual([host]);
    expect(input.isConnected).toBe(false);
  });
}

it('keeps suggested free text provisional during IME composition', async () => {
  const onchange = vi.fn();
  const view = await render(JsonForms, {
    props: {
      schema: { anyOf: [{ enum: ['A', 'B'] }, { type: 'string' }], maxLength: 1 },
      data: 'A',
      uischema: { type: 'Control', scope: '#', options: { restrict: true } },
      renderers: flowbiteRenderers,
      onchange,
    },
  });
  const input = view.container.querySelector<HTMLInputElement>('input')!;
  await vi.waitFor(() => expect(onchange).toHaveBeenCalled());
  onchange.mockClear();
  input.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
  input.value = '😀x';
  input.dispatchEvent(new InputEvent('input', { bubbles: true, isComposing: true }));
  expect(onchange).not.toHaveBeenCalled();
  input.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }));
  await vi.waitFor(() => expect(onchange.mock.lastCall?.[0].data).toBe('😀'));
  expect(input.value).toBe('😀');
});
