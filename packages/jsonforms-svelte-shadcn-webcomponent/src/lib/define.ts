import { registerShadcnElement } from './registerShadcnElement';
import styles from './webcomponent.css?inline';

import type { JsonFormsShadcnElement } from '../../types/index';
export { TRUST_DYNAMIC_FUNCTIONS } from '@chobantonov/jsonforms-svelte-renderer-common';

export function registerJsonFormsShadcn(
  tagName = 'jsonforms-svelte-shadcn',
  options: { defaults?: Partial<Omit<JsonFormsShadcnElement, keyof HTMLElement>> } = {},
): CustomElementConstructor {
  return registerShadcnElement(tagName, { styles }, options);
}
