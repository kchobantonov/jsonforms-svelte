import { registerShadcnElement } from '../../../jsonforms-svelte-shadcn-webcomponent/src/lib/registerShadcnElement';
import baseStyles from './webcomponent.css?inline';
import sketchStyles from '@chobantonov/jsonforms-svelte-shadcn-sketch-ui/sketch.css?inline';
import { sketchElements } from '@chobantonov/jsonforms-svelte-shadcn-sketch-ui/outlines';

import type { JsonFormsShadcnSketchElement } from '../../types/index';
export { TRUST_DYNAMIC_FUNCTIONS } from '@chobantonov/jsonforms-svelte-renderer-common';

export function registerJsonFormsShadcnSketch(
  tagName = 'jsonforms-svelte-shadcn-sketch',
  options: { defaults?: Partial<Omit<JsonFormsShadcnSketchElement, keyof HTMLElement>> } = {},
): CustomElementConstructor {
  return registerShadcnElement(
    tagName,
    {
      styles: baseStyles + sketchStyles,
      bundledFonts: sketchStyles,
      fontNamespace: 'jsonforms-svelte-shadcn-sketch',
      attach: (node) => sketchElements(node)?.destroy,
    },
    options,
  );
}
