import type { JsonFormsSkeletonElement } from './define.js';
export { TRUST_DYNAMIC_FUNCTIONS, registerJsonFormsSkeleton } from './define.js';
export type {
  JsonFormsSkeletonElement,
  JsonFormsValidationError,
  JsonFormsValidityEvent,
} from './define.js';

declare global {
  interface HTMLElementTagNameMap {
    'jsonforms-svelte-skeleton': JsonFormsSkeletonElement;
  }
}
