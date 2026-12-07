import { expect } from 'vite-plus/test';
import type { Locator, Page } from 'playwright';

/** Use real wheel input until the popup reaches its scroll end. */
export async function wheelScrollToEnd(page: Page, list: Locator): Promise<void> {
  await expect
    .poll(async () => {
      const remaining = await list.evaluate(
        (element) => element.scrollHeight - element.clientHeight - element.scrollTop,
      );
      // Do not wheel a list that fits: Chromium can scroll its ancestors instead.
      if (remaining <= 0.5) return { complete: true, remaining };
      await list.hover();
      await page.mouse.wheel(0, Math.min(500, Math.ceil(remaining)));
      return { complete: false, remaining };
    })
    .toMatchObject({ complete: true });
}
