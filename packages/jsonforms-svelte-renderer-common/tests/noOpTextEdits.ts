import { expect, vi } from 'vite-plus/test';

/** Native editing must settle even when the host has no new data to echo. */
export async function expectNoOpTextEdit({
  input,
  edit,
  data,
  validity,
}: {
  input: HTMLInputElement | HTMLTextAreaElement;
  edit: (text: string) => void;
  data: () => unknown;
  validity: () => { pending: boolean; valid: boolean } | undefined;
}) {
  await vi.waitFor(() => expect(data()).toBe('x'));
  await vi.waitFor(() => expect(validity()).toMatchObject({ pending: false, valid: true }));
  // One synchronous turn guarantees both events precede the debounce callback.
  edit('xy');
  edit('x');
  await new Promise((resolve) => setTimeout(resolve, 350));
  expect(input.value).toBe('x');
  expect(data()).toBe('x');
  expect(validity()).toMatchObject({ pending: false, valid: true });
  edit('y');
  input.dispatchEvent(new FocusEvent('blur'));
  await vi.waitFor(() => expect(data()).toBe('y'));
  await vi.waitFor(() => expect(validity()).toMatchObject({ pending: false, valid: true }));
}
