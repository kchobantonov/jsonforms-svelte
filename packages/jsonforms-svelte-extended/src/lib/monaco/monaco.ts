import {
  isMixedSchema,
  resolveMixedStructuredLayout,
  toCss,
} from '@chobantonov/jsonforms-svelte-renderer-common';
import {
  Resolve,
  and,
  isStringControl,
  optionIs,
  or,
  rankWith,
  uiTypeIs,
  type JsonSchema,
  type Tester,
  type RankedTester,
} from '@jsonforms/core';
import type { editor } from 'monaco-editor';

const explicitMonacoControlTester = rankWith(
  3,
  and(
    optionIs('format', 'code'),
    or(
      isStringControl,
      and(uiTypeIs('Control'), optionIs('language', 'json'), optionIs('convertJson', true)),
    ),
  ),
);

export const isMixedCodeControl: Tester = (uischema, schema, context) =>
  uiTypeIs('Control')(uischema, schema, context) &&
  resolveMixedStructuredLayout(uischema.options, context.config) === 'code' &&
  isMixedSchema(uischema, schema, context);

export const monacoControlTester: RankedTester = (uischema, schema, context) =>
  isMixedCodeControl(uischema, schema, context)
    ? 21
    : explicitMonacoControlTester(uischema, schema, context);

export interface MonacoRendererOptions {
  rows?: number;
  minRows?: number;
  maxRows?: number;
  autoGrow?: boolean;
  options?: Omit<
    editor.IStandaloneEditorConstructionOptions,
    'language' | 'model' | 'theme' | 'value'
  >;
  initActions?: string[];
}

export function resolveMonacoErrorPublication(
  config: Record<string, unknown> | undefined,
  local: Record<string, unknown> | undefined,
  mixedCode = false,
): boolean {
  if (mixedCode) return true;
  const extended = config?.jsonformsExtended;
  const namespaced =
    extended && typeof extended === 'object' && !Array.isArray(extended)
      ? (extended as Record<string, unknown>).propagateErrors
      : undefined;
  if (typeof local?.propagateErrors === 'boolean') return local.propagateErrors;
  if (typeof namespaced === 'boolean') return namespaced;
  return false;
}

/** Monaco bags replace wholesale; error publication has a namespaced default.
 * Keep this separate from native renderer option merging and tester dispatch.
 */
export function resolveMonacoAppliedOptions(
  config: Record<string, unknown> | undefined,
  local: Record<string, unknown> | undefined,
  mixedCode = false,
): Record<string, unknown> {
  const propagateErrors = resolveMonacoErrorPublication(config, local, mixedCode);
  return {
    ...config,
    ...local,
    propagateErrors,
    ...(mixedCode
      ? {
          format: 'code',
          language: 'json',
          ':language': undefined,
          convertJson: true,
          propagateErrors: true,
        }
      : {}),
  };
}

type ContentAnnotatedSchema = JsonSchema & {
  contentMediaType?: unknown;
  contentEncoding?: unknown;
  contentSchema?: unknown;
};

export function isJsonContentString(schema: ContentAnnotatedSchema | undefined): boolean {
  return (
    schema?.type === 'string' &&
    schema.contentMediaType === 'application/json' &&
    schema.contentEncoding === undefined
  );
}

export function getJsonContentSchema(
  schema: ContentAnnotatedSchema | undefined,
): JsonSchema | boolean | undefined {
  if (!isJsonContentString(schema)) return undefined;
  const content = schema?.contentSchema;
  return typeof content === 'boolean' ||
    (content !== null && typeof content === 'object' && !Array.isArray(content))
    ? (content as JsonSchema | boolean)
    : undefined;
}

export const resolveMonacoLanguage = (
  options: Record<string, unknown> | undefined,
  rootData: unknown,
  schema?: JsonSchema,
): string => {
  const path = options?.[':language'];
  if (typeof path === 'string') {
    const resolved = Resolve.data(rootData, path);
    if (typeof resolved === 'string' && resolved) return resolved;
  }
  if (typeof options?.language === 'string' && options.language) return options.language;
  return options?.format === 'code' &&
    options.language === undefined &&
    options[':language'] === undefined &&
    isJsonContentString(schema)
    ? 'json'
    : 'plaintext';
};

export const toMonacoEditorValue = (
  value: unknown,
  language: string,
  convertJson: boolean,
): string => {
  if (language === 'json' && convertJson) {
    return value === undefined ? '' : JSON.stringify(value, null, 2);
  }
  return value == null ? '' : typeof value === 'string' ? value : String(value);
};

export const fromMonacoEditorValue = (
  value: string,
  language: string,
  convertJson: boolean,
): { valid: boolean; value: unknown } => {
  if (language === 'json' && convertJson) {
    try {
      return { valid: true, value: JSON.parse(value) };
    } catch {
      return { valid: false, value };
    }
  }
  return { valid: true, value: value || undefined };
};

export const resolveMonacoOptions = (
  options: Record<string, unknown> | undefined,
): MonacoRendererOptions => {
  const profile = options?.monaco;
  if (!profile || typeof profile !== 'object' || Array.isArray(profile)) return {};
  const result = { ...profile } as MonacoRendererOptions;
  if (result.options && typeof result.options === 'object' && !Array.isArray(result.options)) {
    const controlled = new Set(['language', 'model', 'theme', 'value']);
    result.options = Object.fromEntries(
      Object.entries(result.options).filter(([key]) => !controlled.has(key)),
    );
  } else {
    delete result.options;
  }
  return result;
};

/** Flat/local dimensions use CSS pixels for numbers and authored CSS units for strings. */
export const resolveMonacoDimension = (value: unknown): string | undefined =>
  (typeof value === 'number' && Number.isFinite(value) && value >= 0) ||
  (typeof value === 'string' && value.trim().length > 0)
    ? toCss(value)
    : undefined;
