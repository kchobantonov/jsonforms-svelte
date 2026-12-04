import type { JsonFormsFlowbiteElement } from './define.js';
export { TRUST_DYNAMIC_FUNCTIONS, registerJsonFormsFlowbite } from './define.js';
export type {
  JsonFormsFlowbiteElement,
  JsonFormsValidationError,
  JsonFormsValidityEvent,
} from './define.js';

declare global {
  interface HTMLElementTagNameMap {
    'jsonforms-svelte-flowbite': JsonFormsFlowbiteElement;
  }
}
