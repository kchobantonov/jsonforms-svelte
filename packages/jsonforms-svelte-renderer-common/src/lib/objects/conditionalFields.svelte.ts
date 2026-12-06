import { getContext, setContext, untrack } from 'svelte';
import type { JsonSchema, UISchemaElement } from '@jsonforms/core';
import { useJsonForms } from '@chobantonov/jsonforms-svelte';
import { useUIDiagnosticReporter } from '../validation/authorDiagnostic.svelte.js';
import {
  conditionalFieldsEnabled,
  hasConditionalFields,
  createConditionalProjector,
  authoredConditionalSchema,
  type ConditionalProjection,
} from './conditionalFields';

const contextKey = Symbol('conditional object presentation');
interface ConditionalBoundary {
  form: ReturnType<typeof useJsonForms>;
  path: string;
  source: JsonSchema;
  value: ConditionalProjection;
  enabled: boolean;
}

export function useConditionalFields(
  get: () => {
    schema: JsonSchema;
    rootSchema: JsonSchema;
    data: unknown;
    uischema: UISchemaElement;
    config: unknown;
    path?: string;
  },
  mode: 'control' | 'layout' = 'control',
) {
  const form = useJsonForms();
  const reportDiagnostic = useUIDiagnosticReporter();
  const parent = getContext<ConditionalBoundary | undefined>(contextKey);
  const project = createConditionalProjector({ immutableData: true });
  const sameBoundary = $derived(parent?.form === form && parent.path === (get().path ?? ''));
  const inherited = $derived(
    sameBoundary && (parent!.source === get().schema || parent!.value.schema === get().schema)
      ? parent
      : undefined,
  );
  const source = $derived(inherited?.source ?? authoredConditionalSchema(get().schema));
  const unprojected = $derived({
    schema: source,
    known: new Set<string>(),
    diagnostics: [] as string[],
  });
  // Subscribe projection to its actual inputs, rather than the mapped layout object.
  // Mapped state can refresh several times during a single config/data update.
  const data = $derived(get().data);
  const root = $derived(get().rootSchema);
  const ajv = $derived(form.core?.ajv);
  const optedOut = $derived(get().uischema.options?.conditionalFields === false);
  const eligible = $derived(
    conditionalFieldsEnabled(get().uischema, get().config) &&
      hasConditionalFields(source, undefined, root) &&
      Boolean(ajv),
  );
  const inheritedLayout = $derived(mode === 'layout' && sameBoundary);
  const objectType = $derived(
    source.type === undefined ||
      source.type === 'object' ||
      (Array.isArray(source.type) && source.type.includes('object')),
  );
  const nonObjectLayout = $derived(mode === 'layout' && !objectType);
  const projection = $derived.by((): ConditionalProjection => {
    if (inheritedLayout) return inherited?.value ?? unprojected;
    if (nonObjectLayout) return unprojected;
    if (inherited?.enabled && !optedOut) return inherited.value;
    if (!eligible) return unprojected;
    const input = { schema: source, root, data, ajv: ajv! };
    // Predicates inspect only these input snapshots, not incidental mapped state.
    return untrack(() => project(input.schema, input.root, input.data, input.ajv));
  });
  setContext<ConditionalBoundary>(contextKey, {
    form,
    get path() {
      return get().path ?? '';
    },
    get source() {
      return source;
    },
    get value() {
      return projection;
    },
    get enabled() {
      return projection.schema !== source;
    },
  });
  const diagnostics = $derived(projection === inherited?.value ? [] : projection.diagnostics);
  let reported = new Set<string>();
  $effect(() => {
    if (projection === inherited?.value) return;
    const path = get().path ?? '';
    const active = new Set<string>();
    for (const code of projection.diagnostics) {
      const key = JSON.stringify([path, code]);
      active.add(key);
      if (reported.has(key)) continue;
      reported.add(key);
      reportDiagnostic(code, {
        severity: 'warning',
        message:
          code === 'conditional.referenceFailed'
            ? 'A conditional field reference could not be resolved.'
            : 'Conditional field evaluation failed.',
        path,
      });
    }
    reported = active;
  });
  return {
    get diagnostics() {
      return diagnostics;
    },
    get value() {
      return projection;
    },
  };
}
