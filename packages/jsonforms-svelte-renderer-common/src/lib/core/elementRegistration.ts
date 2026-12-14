import cloneDeepWith from 'lodash/cloneDeepWith';
import isPlainObject from 'lodash/isPlainObject';

/** Copy mutable inputs while preserving opaque services and capability identities. */
function copyDefaults<T>(value: T): T {
  return cloneDeepWith(value, (item) =>
    item !== null && typeof item === 'object' && !Array.isArray(item) && !isPlainObject(item)
      ? item
      : undefined,
  );
}

interface HostElement extends HTMLElement {
  attributeChangedCallback?(name: string, oldValue: string | null, value: string | null): void;
}

function propertyDescriptor(prototype: object, name: string): PropertyDescriptor | undefined {
  for (let current = prototype; current; current = Object.getPrototypeOf(current)) {
    const descriptor = Object.getOwnPropertyDescriptor(current, name);
    if (descriptor) return descriptor;
  }
}

/** Define an independent tag without registering any other renderer tag. */
export function registerHostElement(
  Element: { new (): HostElement; observedAttributes?: readonly string[] },
  tagName: string,
  options: { defaults?: object } = {},
): CustomElementConstructor {
  const existing = customElements.get(tagName);
  if (existing) return existing;
  const defaults = copyDefaults(options.defaults ?? {});
  const entries = Object.entries(defaults);
  const attributes = new Set(Element.observedAttributes ?? []);
  class RegisteredFormElement extends Element {
    constructor() {
      super();
      for (const [key, value] of entries) {
        const own = Object.getOwnPropertyDescriptor(this, key);
        const input = own ? Reflect.get(this, key) : copyDefaults(value);
        if (own) delete (this as unknown as Record<string, unknown>)[key];
        (this as unknown as Record<string, unknown>)[key] = input;
      }
    }

    adoptedCallback() {
      this.dispatchEvent(new Event('jsonforms:document-change'));
    }

    override attributeChangedCallback(name: string, oldValue: string | null, value: string | null) {
      const entry = entries.find(([key]) => key.toLowerCase() === name);
      if (value === null && entry) {
        (this as unknown as Record<string, unknown>)[entry[0]] = undefined;
        return;
      }
      super.attributeChangedCallback?.(name, oldValue, value);
    }
  }
  for (const [key, value] of entries) {
    const descriptor = propertyDescriptor(Element.prototype, key);
    if (!attributes.has(key.toLowerCase()) || !descriptor?.set)
      throw new TypeError(`Unknown form property in defaults: ${key}`);
    Object.defineProperty(RegisteredFormElement.prototype, key, {
      configurable: true,
      get: descriptor.get,
      set(input: unknown) {
        descriptor.set!.call(this, input === undefined ? copyDefaults(value) : input);
      },
    });
  }
  customElements.define(tagName, RegisteredFormElement);
  return RegisteredFormElement;
}
