import Component from './JsonFormsWebComponent.svelte';
import { registerHostElement } from '@chobantonov/jsonforms-svelte-renderer-common';
import type { JsonFormsSkeletonElement } from '../../types/index';
export { TRUST_DYNAMIC_FUNCTIONS } from '@chobantonov/jsonforms-svelte-renderer-common';

export function registerJsonFormsSkeleton(
  tagName = 'jsonforms-svelte-skeleton',
  options: { defaults?: Partial<Omit<JsonFormsSkeletonElement, keyof HTMLElement>> } = {},
): CustomElementConstructor {
  return registerHostElement(Component.element!, tagName, options);
}
