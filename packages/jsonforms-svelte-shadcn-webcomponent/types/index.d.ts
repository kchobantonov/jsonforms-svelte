import type { JsonFormsShadcnElement } from './define.js';
export { TRUST_DYNAMIC_FUNCTIONS, registerJsonFormsShadcn } from './define.js';
export type {
  JsonFormsShadcnElement,
  JsonFormsValidationError,
  JsonFormsValidityEvent,
} from './define.js';

declare global {
  interface HTMLElementTagNameMap {
    'jsonforms-svelte-shadcn': JsonFormsShadcnElement;
  }
}
