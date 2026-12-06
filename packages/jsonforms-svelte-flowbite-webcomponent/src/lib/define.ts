import Component from './JsonFormsWebComponent.svelte';
import { registerHostElement } from '@chobantonov/jsonforms-svelte-renderer-common';
import type { JsonFormsFlowbiteElement } from '../../types/index';
export { TRUST_DYNAMIC_FUNCTIONS } from '@chobantonov/jsonforms-svelte-renderer-common';

export function registerJsonFormsFlowbite(
  tagName = 'jsonforms-svelte-flowbite',
  options: { defaults?: Partial<Omit<JsonFormsFlowbiteElement, keyof HTMLElement>> } = {},
): CustomElementConstructor {
  return registerHostElement(Component.element!, tagName, options);
}
