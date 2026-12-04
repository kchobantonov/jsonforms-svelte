import type { JsonFormsShadcnSketchElement } from './define.js';
export { TRUST_DYNAMIC_FUNCTIONS, registerJsonFormsShadcnSketch } from './define.js';
export type {
  JsonFormsShadcnSketchElement,
  JsonFormsValidationError,
  JsonFormsValidityEvent,
} from './define.js';

declare global {
  interface HTMLElementTagNameMap {
    'jsonforms-svelte-shadcn-sketch': JsonFormsShadcnSketchElement;
  }
}
