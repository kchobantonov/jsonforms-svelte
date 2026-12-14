import type { Attachment } from 'svelte/attachments';
import { registerHostElement } from '@chobantonov/jsonforms-svelte-renderer-common';
import ShadcnComponent from './JsonFormsWebComponent.svelte';

export interface ShadcnElementSkin {
  styles: string;
  bundledFonts?: string;
  fontNamespace?: string;
  attach?: Attachment<HTMLDivElement>;
}

export function registerShadcnElement(
  tag: string,
  skin: ShadcnElementSkin,
  options: { defaults?: object } = {},
): CustomElementConstructor {
  const Element = ShadcnComponent.element!;
  return registerHostElement(
    class extends Element {
      get skin() {
        return skin;
      }
    },
    tag,
    options,
  );
}
