import { createCatalogTranslator as createTranslator } from '@chobantonov/jsonforms-svelte-renderer-common';
import messages from './messages.js';

/** Shared demo-shell messages, using the same locale fallback as form catalogs. */
export const createDemoTranslator = (locale: string) => {
  const translate = createTranslator(locale, messages);
  return (key: string, fallback = key, values?: Record<string, unknown>): string =>
    translate(key, fallback, values) ?? fallback;
};
