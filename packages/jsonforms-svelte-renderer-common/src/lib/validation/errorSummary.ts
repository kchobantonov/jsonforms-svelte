import { isOmittedTemplateChild } from '../layout/layoutIdentity';
import {
  defaultErrorTranslator,
  getCombinedErrorMessage,
  getI18nKey,
  getControlPath,
  type JsonSchema,
  type Translator,
  type UISchemaElement,
} from '@jsonforms/core';
import type { ErrorObject } from 'ajv';
import { resolveScopeSchema } from '../core/schemaScope';

export interface ErrorSummaryEntry {
  path: string;
  message: string;
}

/** Drop provisional item failures emitted while a failing contains searches for a match. */
export function withoutContainsCandidateErrors(errors: readonly ErrorObject[]): ErrorObject[] {
  const containsErrors = errors.filter((error) => error.keyword === 'contains');
  if (containsErrors.length === 0) return [...errors];
  return errors.filter(
    (error) =>
      !containsErrors.some(
        (container) =>
          error.schemaPath.startsWith(`${container.schemaPath}/`) &&
          error.instancePath.startsWith(`${container.instancePath}/`),
      ),
  );
}

const summaryIndexErrors = new WeakMap<ErrorObject[], ErrorObject[]>();

/** Keep indicator indexes aligned with the errors their summaries display. */
export function errorsForSummaryIndex(
  errors: ErrorObject[] | undefined,
): ErrorObject[] | undefined {
  if (!errors) return undefined;
  const cached = summaryIndexErrors.get(errors);
  if (cached) return cached;
  const filtered = errors.some((error) => error.keyword === 'contains')
    ? withoutContainsCandidateErrors(errors)
    : errors;
  summaryIndexErrors.set(errors, filtered);
  return filtered;
}

/** Preserve literal pointer members and route errors addressed to an object's child. */
export function errorTargetSegments(error: ErrorObject): string[] {
  const segments =
    error.instancePath === ''
      ? []
      : error.instancePath
          .slice(1)
          .split('/')
          .map((part) => part.replaceAll('~1', '/').replaceAll('~0', '~'));
  const child =
    'propertyName' in error
      ? error.propertyName
      : error.keyword === 'propertyNames'
        ? error.params.propertyName
        : error.keyword === 'required' || error.keyword === 'dependencies'
          ? error.params.missingProperty
          : error.keyword === 'additionalProperties'
            ? error.params.additionalProperty
            : undefined;
  if (typeof child === 'string') segments.push(child);
  return segments;
}

export function errorAtControlPath(
  error: ErrorObject,
  path: string,
  pathSegments?: readonly string[],
) {
  if (getControlPath(error) !== path) return false;
  if (!pathSegments) return true;
  const target = errorTargetSegments(error);
  return (
    target.length === pathSegments.length &&
    target.every((part, index) => part === pathSegments[index])
  );
}

/** One entry per validator error: equal text or schema paths do not merge distinct rows. */
export function formatErrorSummary(
  errors: readonly ErrorObject[],
  rootSchema: JsonSchema | undefined,
  rootUiSchema: UISchemaElement | undefined,
  translate: Translator,
  translateError = defaultErrorTranslator,
): ErrorSummaryEntry[] {
  const controls = new Map<string, UISchemaElement>();
  const visited = new Set<object>();
  const visit = (element: unknown) => {
    if (
      !element ||
      typeof element !== 'object' ||
      visited.has(element) ||
      isOmittedTemplateChild(element)
    )
      return;
    visited.add(element);
    const node = element as UISchemaElement & { scope?: string; elements?: unknown[] };
    if (node.type === 'Control' && typeof node.scope === 'string') controls.set(node.scope, node);
    if (Array.isArray(node.elements)) node.elements.forEach(visit);
  };
  visit(rootUiSchema);
  const escape = (part: string) => part.replaceAll('~', '~0').replaceAll('/', '~1');
  return errors.map((error) => {
    let schema: JsonSchema | undefined = rootSchema;
    let scope = '#';
    const labels: string[] = [];
    const parts = errorTargetSegments(error);
    for (let index = 0; index < parts.length; index++) {
      const segment = parts[index];
      if (schema && rootSchema) {
        const resolved = resolveScopeSchema(schema, '#', rootSchema);
        schema = typeof resolved === 'object' ? resolved : undefined;
      }
      const prefix = parts.slice(0, index + 1).join('.');
      const prefixCandidate =
        schema && typeof schema === 'object'
          ? (schema as { prefixItems?: unknown }).prefixItems
          : undefined;
      const prefixItems = Array.isArray(prefixCandidate)
        ? (prefixCandidate as JsonSchema[])
        : undefined;
      const items = schema && typeof schema === 'object' ? schema.items : undefined;
      const additionalItems =
        schema && typeof schema === 'object' ? schema.additionalItems : undefined;
      if ((prefixItems !== undefined || items !== undefined) && /^\d+$/.test(segment)) {
        const position = Number(segment);
        const fixed = prefixItems?.[position];
        const tuple = Array.isArray(items);
        const item =
          fixed !== undefined ? fixed : tuple ? (items[position] ?? additionalItems) : items;
        schema = typeof item === 'object' ? item : undefined;
        scope +=
          fixed !== undefined ? '/prefixItems/' + segment : tuple ? '/items/' + segment : '/items';
        labels.push(String(position + 1));
      } else {
        const properties = schema?.properties;
        schema =
          properties && Object.hasOwn(properties, segment)
            ? properties[segment]
            : typeof schema?.additionalProperties === 'object'
              ? schema.additionalProperties
              : undefined;
        scope += '/properties/' + escape(segment);
        const control = controls.get(scope);
        const label =
          control && 'label' in control && typeof control.label === 'string'
            ? control.label
            : (schema?.title ?? (segment || '""'));
        labels.push(translate(getI18nKey(schema, control, prefix, 'label'), label) ?? label);
      }
    }
    return {
      path: labels.join(' / '),
      message: getCombinedErrorMessage(
        [error],
        translateError,
        translate,
        schema,
        controls.get(scope),
        parts.join('.'),
      ),
    };
  });
}

/** Eligible structured errors at a target and descendants; root includes every target. */
export function summaryErrorsAt(
  core:
    | { errors?: ErrorObject[]; additionalErrors?: ErrorObject[]; validationMode?: string }
    | undefined,
  segments: readonly string[],
): ErrorObject[] {
  const schemaErrors =
    core?.validationMode === 'NoValidation' || core?.validationMode === 'ValidateAndHide'
      ? []
      : (core?.errors ?? []);
  const primary = withoutContainsCandidateErrors(schemaErrors);
  return [...primary, ...(core?.additionalErrors ?? [])].filter((error) => {
    const target = errorTargetSegments(error);
    return segments.every((part, index) => target[index] === part);
  });
}
