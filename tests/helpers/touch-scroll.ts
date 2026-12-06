import type { CDPSession, Locator } from 'playwright';

/** Scroll a popup through real Chromium touch gestures, including on short viewports. */
export async function touchScrollToEnd(cdp: CDPSession, list: Locator): Promise<void> {
  const swipeInside = async () => {
    const bounds = (await list.boundingBox())!;
    const x = bounds.x + bounds.width / 2;
    const start = bounds.y + bounds.height * 0.8;
    const end = bounds.y + bounds.height * 0.2;
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ id: 0, x, y: start }],
    });
    for (let step = 1; step <= 8; step++) {
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ id: 0, x, y: start + ((end - start) * step) / 8 }],
      });
      await new Promise((resolve) => setTimeout(resolve, 8));
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  };
  const initial = (await list.boundingBox())!;
  await cdp.send('Input.synthesizeScrollGesture', {
    x: initial.x + initial.width / 2,
    y: initial.y + initial.height / 2,
    yDistance: -(await list.evaluate((element) => element.scrollHeight)),
    speed: 2000,
    preventFling: true,
    gestureSourceType: 'touch',
  });
  // On short viewports the first gesture can stop at the popup edge. Continue
  // with swipes that stay inside it until Chromium reports the scroll end.
  // A short popup exposes far less travel per swipe than a desktop list.
  // Budget from its full scroll range, including touch slop and dropped input,
  // rather than stopping after a fixed number of gestures near the last option.
  const distance = await list.evaluate((element) => element.scrollHeight - element.clientHeight);
  const attempts = Math.max(60, Math.ceil(distance / Math.max(1, initial.height * 0.3)) * 3);
  let previousTop = -1;
  let stalled = 0;
  for (let attempt = 0; attempt < attempts; attempt++) {
    await list.evaluate(
      () =>
        new Promise<void>((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        ),
    );
    const { top, max } = await list.evaluate((element) => ({
      top: element.scrollTop,
      max: element.scrollHeight - element.clientHeight,
    }));
    if (top >= max - 0.5) return;
    stalled = top <= previousTop + 1 ? stalled + 1 : 0;
    // Extra travel allowance must not hide a popup that cannot scroll at all.
    if (stalled >= 10) break;
    if (attempt >= 1 && top <= previousTop + 1) {
      // Some headless Linux compositors drop synthesized scroll gestures.
      // Dispatch a real touch sequence inside the scroll surface in that case.
      await swipeInside();
      previousTop = top;
      continue;
    }
    previousTop = top;
    const bounds = (await list.boundingBox())!;
    await cdp.send('Input.synthesizeScrollGesture', {
      x: bounds.x + bounds.width / 2,
      y: bounds.y + bounds.height / 2,
      yDistance: -Math.min(150, Math.max(40, bounds.height * 0.4)),
      speed: 1200,
      preventFling: true,
      gestureSourceType: 'touch',
    });
  }
  const { top, max } = await list.evaluate((element) => ({
    top: element.scrollTop,
    max: element.scrollHeight - element.clientHeight,
  }));
  throw new Error(`Touch scrolling stopped at ${top} of ${max} pixels`);
}
