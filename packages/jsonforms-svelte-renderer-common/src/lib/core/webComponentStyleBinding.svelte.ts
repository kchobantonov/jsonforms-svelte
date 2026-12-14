import { onDestroy } from 'svelte';
import { createWebComponentFonts } from './webComponentFonts';
import { syncShadowStyles } from './webComponentHost';

export function bindWebComponentStyles(
  fontNamespace: string,
  getRoot: () => Node | undefined,
  getBaseCss: () => string,
  getCustomCss: () => string,
  options: { styleNamespace?: string; themeCss?: () => string; bundledFonts?: string } = {},
) {
  const fonts = createWebComponentFonts(fontNamespace);
  const { styleNamespace = fontNamespace, themeCss, bundledFonts = '' } = options;
  onDestroy(fonts.dispose);

  $effect(() => {
    const root = getRoot();
    if (!root || !('host' in root)) return;
    const shadowRoot = root as ShadowRoot;
    const baseCss = [getBaseCss(), themeCss?.()].filter(Boolean).join('\n');
    const customCss = getCustomCss();
    syncShadowStyles(
      root,
      `${styleNamespace}-base-style`,
      baseCss,
      `${styleNamespace}-custom-style`,
      customCss,
    );
    const updateFonts = () => fonts.update(shadowRoot.ownerDocument, bundledFonts, customCss);
    updateFonts();
    shadowRoot.host.addEventListener('jsonforms:document-change', updateFonts);
    return () => shadowRoot.host.removeEventListener('jsonforms:document-change', updateFonts);
  });
}
