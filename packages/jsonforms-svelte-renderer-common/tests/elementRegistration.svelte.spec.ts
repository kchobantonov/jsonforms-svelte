import { describe, expect, it } from 'vite-plus/test';
import { registerHostElement } from '../src/lib/core/elementRegistration';

class TestHost extends HTMLElement {
  static observedAttributes = ['locale', 'data', 'config'];
  values: Record<string, unknown> = {};
  get locale() {
    return this.values.locale;
  }
  set locale(value: unknown) {
    this.values.locale = value;
  }
  get data() {
    return this.values.data;
  }
  set data(value: unknown) {
    this.values.data = value;
  }
  get config() {
    return this.values.config;
  }
  set config(value: unknown) {
    this.values.config = value;
  }
  attributeChangedCallback(name: string, _oldValue: string | null, value: string | null) {
    this.values[name] = value;
  }
}
class Service {}

let sequence = 0;
const tag = () => `test-host-registration-${++sequence}`;

describe('host registration defaults', () => {
  it('uses independent constructors, snapshots inputs, and isolates mutable defaults', () => {
    const service = new Service();
    const capability = Symbol('trusted');
    const callback = () => undefined;
    const defaults = {
      data: { names: ['Ada'] },
      config: { service, callback, [capability]: true },
    };
    const name = tag();
    const first = registerHostElement(TestHost, name, { defaults });
    const second = registerHostElement(TestHost, tag(), { defaults });
    expect(first).not.toBe(second);
    expect(registerHostElement(TestHost, name, { defaults: { data: 'replacement' } })).toBe(first);
    defaults.data.names.push('Changed outside');
    const form = new first() as TestHost;
    const other = new first() as TestHost;
    (form.data as typeof defaults.data).names.push('Changed inside');
    expect(other.data).toEqual({ names: ['Ada'] });
    const config = form.config as typeof defaults.config;
    expect(config.service).toBe(service);
    expect(config.callback).toBe(callback);
    expect(config[capability]).toBe(true);
  });

  it('restores defaults after removing an attribute or assigning undefined and preserves explicit values', () => {
    const Constructor = registerHostElement(TestHost, tag(), {
      defaults: { locale: 'bg', data: { name: 'Ada' } },
    });
    const form = new Constructor() as TestHost;
    form.setAttribute('locale', 'en');
    expect(form.locale).toBe('en');
    form.removeAttribute('locale');
    expect(form.locale).toBe('bg');
    form.locale = 'de';
    form.locale = undefined;
    expect(form.locale).toBe('bg');
    form.data = null;
    expect(form.data).toBeNull();
    form.data = false;
    expect(form.data).toBe(false);
    form.data = undefined;
    expect(form.data).toEqual({ name: 'Ada' });
  });

  it('preserves values assigned before definition without shadowing the registered setters', () => {
    const name = tag();
    const form = document.createElement(name);
    Reflect.set(form, 'locale', 'de');
    const data = { name: 'Before upgrade' };
    Object.defineProperty(form, 'data', { configurable: true, get: () => data });
    registerHostElement(TestHost, name, { defaults: { locale: 'bg', data: { name: 'Default' } } });
    customElements.upgrade(form);
    expect((form as TestHost).locale).toBe('de');
    expect((form as TestHost).data).toBe(data);
    expect(Object.hasOwn(form, 'locale')).toBe(false);
    form.setAttribute('locale', 'fr');
    expect((form as TestHost).locale).toBe('fr');
  });

  it('rejects unsupported default properties before registering the tag', () => {
    for (const property of ['misspelledLocale', 'innerHTML', '__proto__']) {
      const name = tag();
      expect(() =>
        registerHostElement(TestHost, name, { defaults: Object.fromEntries([[property, 'bg']]) }),
      ).toThrow('Unknown form property');
      expect(customElements.get(name)).toBeUndefined();
    }
  });
});
