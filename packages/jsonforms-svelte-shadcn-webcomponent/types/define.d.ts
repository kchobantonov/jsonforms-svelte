import type { JsonFormsEventTarget, JsonFormsHostProperties } from '../../../webcomponent-host.js';
export type {
  JsonFormsValidationError,
  JsonFormsValidityEvent,
} from '../../../webcomponent-host.js';

/** Properties and native events supported by this renderer host. */
export interface JsonFormsShadcnElement extends JsonFormsEventTarget, JsonFormsHostProperties {
  theme?: string;
  designSystem?: unknown;
}

/** Capability for callbacks in this bundled custom element; never serialized. */
export declare const TRUST_DYNAMIC_FUNCTIONS: unique symbol;

/** Define only the requested tag. The first definition of a tag wins. */
export declare function registerJsonFormsShadcn(
  tagName?: string,
  options?: { defaults?: Partial<Omit<JsonFormsShadcnElement, keyof HTMLElement>> },
): { new (): JsonFormsShadcnElement };
