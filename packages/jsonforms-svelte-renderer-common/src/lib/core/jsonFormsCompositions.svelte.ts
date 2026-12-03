import { useConditionalFields } from '../objects/conditionalFields.svelte';
import { conditionalLayout } from '../objects/conditionalFields';
import { useDynamicTreeResolver } from '../dynamic/dynamicTree.svelte';
import { createMappedBindings, defineControlBinding } from '@chobantonov/jsonforms-svelte';
import type {
  ScopedControlProps,
  ControlStateMapper,
  ControlDispatchMapper,
  RendererProps as BaseRendererProps,
  Required,
} from '@chobantonov/jsonforms-svelte';
import {
  useJsonForms,
  withReactiveProps,
  withNamedControl,
  useControl as useBaseControl,
} from '@chobantonov/jsonforms-svelte';
export {
  useJsonForms,
  useDispatch,
  useTranslator,
  withReactiveProps,
  withReactivePropsFrom,
} from '@chobantonov/jsonforms-svelte';
import {
  errorTargetSegments,
  summaryErrorsAt,
  withoutContainsCandidateErrors,
} from '../validation/errorSummary';
import { dataPathSegments } from './dataPath';
import {
  DynamicUiContextSymbol,
  createDynamicUiResolver,
  type DynamicUiContext,
} from '../dynamic/dynamicUi';
import { scopeDataSegments } from './schemaScope';
import {
  createRuleReferenceReporter,
  ruleValidationElement,
  ruleValidationState,
} from '../validation/ruleValidation';
import { useUIDiagnosticReporter } from '../validation/authorDiagnostic.svelte';
import {
  CollectionIdentityContextSymbol,
  CollectionIdentityStore,
} from '../collections/collectionIdentity';
import { addEnumValue, removeEnumValue, stringSuggestions } from '../controls/enumChoices';
import {
  getAjv,
  getCombinedErrorMessage,
  getControlPath,
  getErrorTranslator,
  getTranslator,
  enumToEnumOptionMapper,
  getI18nKeyPrefix,
  mapDispatchToArrayControlProps,
  mapDispatchToControlProps,
  mapStateToArrayControlProps,
  mapStateToArrayLayoutProps,
  mapStateToControlProps,
  mapStateToEnumControlProps,
  mapStateToLayoutProps,
  mapStateToMultiEnumControlProps,
  update,
  type Categorization,
  type ControlElement,
  type CoreActions,
  type Dispatch,
  type DispatchPropsOfMultiEnumControl,
  type JsonFormsState,
  type JsonSchema,
  type LabelElement,
  type Layout,
  type OwnPropsOfControl,
  type StatePropsOfJsonFormsRenderer,
  type UISchemaElement,
} from '@jsonforms/core';
import {
  ScalarErrorsSymbol,
  scalarErrorMessage,
  type ScalarErrorsContext,
} from '../validation/scalarErrors';
import { getContext, untrack } from 'svelte';
import { AuthoredConfigContextSymbol, type AuthoredConfigContext } from './types';

export interface RendererProps<U = UISchemaElement> extends BaseRendererProps<U> {
  /** Exact members for rule evaluation when a dispatch path contains literal dots. */
  pathSegments?: readonly string[];
  /** Preserve required presentation when a property is dispatched as an isolated root. */
  required?: boolean;
}

export interface ControlProps extends RendererProps {
  uischema: ControlElement;
}

export interface LayoutProps extends RendererProps {
  uischema: Layout;
}

export type { Required } from '@chobantonov/jsonforms-svelte';

const mapDispatchToSafeMultiEnumProps = (
  dispatch: Dispatch<CoreActions>,
): DispatchPropsOfMultiEnumControl => ({
  addItem: (path: string, value: unknown) => {
    dispatch(update(path, (data) => addEnumValue(data, value)));
  },
  removeItem: (path: string, value: unknown) => {
    dispatch(update(path, (data) => removeEnumValue(data, value)));
  },
});

/**
 * Core hook for creating control bindings in Svelte.
 * Returns a derived state that combines props with mapped state.
 */
export const useControl = defineControlBinding(
  <R extends object, D extends object, P extends ScopedControlProps>(
    props: P,
    stateMap: ControlStateMapper<P, R>,
    dispatchMap: ControlDispatchMapper<D> | undefined,
    jsonforms: NonNullable<ReturnType<typeof useJsonForms>>,
    dispatch: Parameters<ControlDispatchMapper<D>>[0],
  ) => {
    const reportRuleReference = createRuleReferenceReporter(
      useUIDiagnosticReporter(),
      () => (props as { path?: string }).path ?? '',
      () => props.uischema,
    );
    const rulePathSegments = () => {
      const own = props as { path?: string; pathSegments?: readonly string[] };
      return own.pathSegments ?? dataPathSegments(own.path ?? '');
    };

    const scalarErrors = getContext<ScalarErrorsContext | undefined>(ScalarErrorsSymbol);
    const mappedState = $derived.by(() => {
      const config = jsonforms.config as Record<string, unknown> | undefined;
      const canonicalConfig =
        config && Object.hasOwn(config, 'readOnly')
          ? Object.fromEntries(Object.entries(config).filter(([key]) => key !== 'readOnly'))
          : config;
      let state = {
        jsonforms:
          canonicalConfig === config ? jsonforms : { ...jsonforms, config: canonicalConfig },
      } as JsonFormsState;
      const options = (props.uischema as UISchemaElement & { options?: Record<string, unknown> })
        .options;
      const canonicalElement =
        options && Object.hasOwn(options, 'readOnly')
          ? {
              ...props.uischema,
              options: Object.fromEntries(
                Object.entries(options).filter(([key]) => key !== 'readOnly'),
              ),
            }
          : props.uischema;
      const mappedProps = {
        ...props,
        uischema: ruleValidationElement(
          canonicalElement as P['uischema'],
          getAjv(state),
          rulePathSegments(),
          reportRuleReference,
        ),
      };
      let mapped = stateMap(ruleValidationState(state), mappedProps);
      let control = mapped as { path?: string; schema?: JsonSchema; errors?: string };
      // JSON Forms flattens both /a.b and /a/b to the data path "a.b". If an
      // error from the other path collides, remap with only pointer-owned errors.
      // Core still applies its validation-mode, pre-touch and translation policy.
      if (control.path && control.schema && 'errors' in mapped) {
        const segments =
          control.path === (props as { path?: string }).path
            ? rulePathSegments()
            : [...rulePathSegments(), ...scopeDataSegments(props.uischema.scope ?? '#')];
        const core = state.jsonforms.core;
        const candidates = [...(core?.errors ?? []), ...(core?.additionalErrors ?? [])].filter(
          (error) => getControlPath(error) === control.path,
        );
        const foreign = (error: (typeof candidates)[number]) => {
          const target = errorTargetSegments(error);
          return (
            getControlPath(error) === control.path &&
            (target.length !== segments.length || target.some((part, i) => part !== segments[i]))
          );
        };
        if (core && candidates.some(foreign)) {
          state = {
            jsonforms: {
              ...state.jsonforms,
              core: {
                ...core,
                errors: core.errors?.filter((error) => !foreign(error)),
                additionalErrors: core.additionalErrors?.filter((error) => !foreign(error)),
              },
            },
          };
          mapped = stateMap(ruleValidationState(state), mappedProps);
          control = mapped as typeof control;
        }
      }
      if ('required' in props && typeof props.required === 'boolean' && 'required' in mapped) {
        mapped.required = props.required;
      }
      if (
        control.path &&
        control.schema &&
        'errors' in mapped &&
        state.jsonforms.core?.validationMode !== 'NoValidation' &&
        state.jsonforms.core?.validationMode !== 'ValidateAndHide' &&
        state.jsonforms.core?.errors?.some((error) => error.keyword === 'contains')
      ) {
        const core = state.jsonforms.core;
        const schemaErrors = core?.errors ?? [];
        const visibleErrors = withoutContainsCandidateErrors(schemaErrors);
        if (
          visibleErrors.length !== schemaErrors.length &&
          schemaErrors.some((error) => getControlPath(error) === control.path)
        ) {
          const atPath = visibleErrors.filter((error) => getControlPath(error) === control.path);
          const hostErrors = (core?.additionalErrors ?? []).filter(
            (error) => getControlPath(error) === control.path,
          );
          return {
            ...mapped,
            errors: getCombinedErrorMessage(
              [...atPath, ...hostErrors],
              getErrorTranslator()(state),
              getTranslator()(state),
              control.schema,
              props.uischema,
              control.path,
            ),
          };
        }
      }
      if (
        ((scalarErrors && control.path === scalarErrors.path) ||
          (control.schema &&
            stringSuggestions(control.schema, state.jsonforms.core?.schema) !== undefined)) &&
        control.schema &&
        'errors' in mapped
      ) {
        return {
          ...mapped,
          errors: scalarErrorMessage(
            state,
            control.schema,
            props.uischema,
            control.path!,
            control.path === (props as { path?: string }).path
              ? rulePathSegments()
              : [...rulePathSegments(), ...scopeDataSegments(props.uischema.scope ?? '#')],
          ),
        };
      }
      return mapped;
    });
    const result = useBaseControl(props, () => mappedState);

    const dispatchMethods = dispatchMap?.(dispatch);
    // Read-only rules must also protect custom controls and array/enum dispatch actions.
    const guardedMethods =
      dispatchMethods &&
      (Object.fromEntries(
        Object.entries(dispatchMethods).map(([name, method]) => [
          name,
          typeof method !== 'function'
            ? method
            : (...args: unknown[]) => {
                if ((mappedState as { readonly?: boolean }).readonly) return () => {};
                const action = method(...args);
                return typeof action !== 'function'
                  ? action
                  : (...actionArgs: unknown[]) => {
                      if (!(mappedState as { readonly?: boolean }).readonly)
                        return action(...actionArgs);
                    };
              },
        ]),
      ) as typeof dispatchMethods);

    return withReactiveProps(result, guardedMethods);
  },
);

export { useOverrideControl } from '@chobantonov/jsonforms-svelte';

const mappedBindings = createMappedBindings<ControlProps, LayoutProps, RendererProps<LabelElement>>(
  useControl,
);

export const {
  useJsonFormsControlWithDetail,
  useJsonFormsOneOfEnumControl,
  useJsonFormsAllOfControl,
  useJsonFormsAnyOfControl,
  useJsonFormsOneOfControl,
  useJsonFormsMasterListItem,
  useJsonFormsLabel,
  useJsonFormsCell,
  useJsonFormsEnumCell,
  useJsonFormsOneOfEnumCell,
  useJsonFormsDispatchCell,
} = mappedBindings;

/** Native layout families share one conditional object boundary. */
export function useJsonFormsLayout(props: LayoutProps) {
  const result = mappedBindings.useJsonFormsLayout(props);
  const form = useJsonForms();
  const resolveTree = useDynamicTreeResolver();
  const conditional = useConditionalFields(
    () => ({
      schema: result.layout.schema,
      rootSchema: form.core!.schema,
      get data() {
        return (props.pathSegments ?? dataPathSegments(result.layout.path)).reduce<unknown>(
          (value, key) =>
            value !== null && typeof value === 'object' && Object.hasOwn(value, key)
              ? (value as Record<string, unknown>)[key]
              : undefined,
          form.core?.data,
        );
      },
      uischema: result.layout.uischema,
      config: result.layout.config,
      path: result.layout.path,
    }),
    'layout',
  );
  const ui = $derived(
    conditional.value.known.size
      ? (conditionalLayout(
          resolveTree(
            result.layout.uischema,
            result.layout.path,
            props.pathSegments ?? dataPathSegments(result.layout.path),
          ),
          conditional.value.schema,
          conditional.value.known,
        ) as Layout)
      : result.layout.uischema,
  );
  const layout = withReactiveProps(result.layout, {
    get schema() {
      return conditional.value.schema;
    },
    get uischema() {
      return ui;
    },
  });
  return withReactiveProps(result, { layout });
}

/**
 * Provides generic bindings for 'Control' elements.
 * Should be used when no specialized bindings are appropriate.
 */
export const useJsonFormsControl = (props: ControlProps) => {
  return useControl(
    props,
    (state, ownProps) => {
      const mapping = mapStateToControlProps(state, ownProps);
      // Core resolves an empty schema at # as missing and substitutes the root.
      // An explicit unrestricted value must keep its own schema and type choices.
      if (
        ownProps.uischema.scope === '#' &&
        ownProps.schema &&
        Object.keys(ownProps.schema).length === 0
      ) {
        mapping.schema = ownProps.schema;
      }
      return mapping;
    },
    mapDispatchToControlProps,
  );
};

/**
 * Provides bindings for 'Control' elements which resolve to 'enum' schema elements.
 */
export const useJsonFormsEnumControl = (props: ControlProps) => {
  return useControl(
    props,
    (state: JsonFormsState, ownProps: OwnPropsOfControl) => {
      const mapping = mapStateToEnumControlProps(state, ownProps);
      // JSON Forms 3.9 alpha uses a truthiness check for standalone const values.
      // Preserve null, false, zero and the empty string as real finite choices.
      if (
        !Array.isArray(mapping.options) &&
        Object.prototype.hasOwnProperty.call(mapping.schema, 'const')
      ) {
        mapping.options = [
          enumToEnumOptionMapper(
            mapping.schema.const,
            state.jsonforms.i18n?.translate,
            getI18nKeyPrefix(mapping.schema, mapping.uischema, mapping.path),
          ),
        ];
      }
      return mapping;
    },
    mapDispatchToControlProps,
  );
};

/**
 * Provides bindings for 'Control' elements which resolve to 'array' schema elements.
 */
export const useJsonFormsArrayControl = (props: ControlProps) => {
  const identities =
    getContext<CollectionIdentityStore | undefined>(CollectionIdentityContextSymbol) ??
    new CollectionIdentityStore();
  return useControl(
    props,
    (state: JsonFormsState, ownProps: OwnPropsOfControl) => {
      const mapping = mapStateToArrayControlProps(state, ownProps);
      // A root-type replacement can invalidate the item schema before Svelte
      // disposes old cell bindings. An absent items schema is unrestricted;
      // keep those final reactive reads safe without retaining stale data.
      mapping.schema ??= {};
      // Structured summaries include root-array descendants and preserve literal pointer members.
      mapping.childErrors = summaryErrorsAt(
        state.jsonforms.core,
        props.pathSegments
          ? [...props.pathSegments, ...scopeDataSegments(props.uischema.scope)]
          : dataPathSegments(mapping.path),
      );
      return { ...mapping, rowKeys: identities.keys(mapping.data) };
    },
    mapDispatchToArrayControlProps,
  );
};

/**
 * Provides bindings for 'Control' elements which resolve to multiple choice enums.
 */
/** Array-choice controls which update complete arrays, including positional token removal. */
export const useJsonFormsArrayChoicesControl = (props: ControlProps) =>
  useControl(props, mapStateToMultiEnumControlProps, mapDispatchToControlProps);

export const useJsonFormsMultiEnumControl = (props: ControlProps) => {
  return useControl(props, mapStateToMultiEnumControlProps, mapDispatchToSafeMultiEnumProps);
};

/**
 * Provides bindings for 'Control' elements which resolve to 'array' elements which
 * shall be rendered as a layout instead of a control.
 */
export const useJsonFormsArrayLayout = (props: ControlProps) => {
  const result = useControl(props, (state, ownProps) => {
    const mapping = mapStateToArrayLayoutProps(state, ownProps);
    // Missing items means unrestricted values, not the enclosing form schema.
    // Keep child dispatch from falling back to the root schema/UI schema.
    mapping.schema ??= {};
    return mapping;
  });

  return withNamedControl(result, 'layout');
};

/**
 * Provides specialized bindings which can be used for any renderer.
 * Useful for meta elements like dispatchers.
 */
export const useJsonFormsRenderer = (props: RendererProps) => {
  const jsonforms = useJsonForms();

  // Keep forwarded properties independent. A single derived mapping joins every
  // ancestor property into every descendant dependency, which grows rapidly in
  // nested arrays and combinators (including native component teardown).
  const rawProps = {
    get schema() {
      return props.schema ?? jsonforms.core?.schema;
    },
    get rootSchema() {
      return jsonforms.core?.schema;
    },
    get uischema() {
      return props.uischema ?? jsonforms.core?.uischema;
    },
    get renderers() {
      return props.renderers ?? jsonforms.renderers;
    },
    get cells() {
      return props.cells ?? jsonforms.cells;
    },
    get path() {
      return props.path;
    },
    get enabled() {
      return props.enabled;
    },
    get config() {
      return jsonforms.config;
    },
    get required() {
      return props.required;
    },
  } as Required<StatePropsOfJsonFormsRenderer> & { required?: boolean };

  let renderer = $state.raw<{
    schema: Required<StatePropsOfJsonFormsRenderer>['schema'];
    uischema: Required<StatePropsOfJsonFormsRenderer>['uischema'];
    renderers: Required<StatePropsOfJsonFormsRenderer>['renderers'];
    rootSchema: Required<StatePropsOfJsonFormsRenderer>['rootSchema'];
    config: Required<StatePropsOfJsonFormsRenderer>['config'];
  }>(
    untrack(() => ({
      schema: rawProps.schema,
      uischema: rawProps.uischema,
      renderers: rawProps.renderers,
      rootSchema: rawProps.rootSchema,
      config: rawProps.config,
    })),
  );

  $effect(() => {
    const nextSchema = rawProps.schema;
    let nextUiSchema = rawProps.uischema;
    const nextRenderers = rawProps.renderers;
    const nextRootSchema = rawProps.rootSchema;
    const nextConfig = rawProps.config;
    const current = untrack(() => renderer);

    if (
      current.uischema !== nextUiSchema &&
      current.uischema &&
      nextUiSchema &&
      JSON.stringify(current.uischema) === JSON.stringify(nextUiSchema)
    ) {
      nextUiSchema = current.uischema;
    }

    if (
      current.schema !== nextSchema ||
      current.uischema !== nextUiSchema ||
      current.renderers !== nextRenderers ||
      current.rootSchema !== nextRootSchema ||
      current.config !== nextConfig
    ) {
      renderer = {
        schema: nextSchema,
        uischema: nextUiSchema,
        renderers: nextRenderers,
        rootSchema: nextRootSchema,
        config: nextConfig,
      };
    }
  });

  // A dispatch boundary holds an immutable prop snapshot. This also bounds
  // Svelte's teardown dependency walk across deeply nested native components.
  const nextRendererProps = $derived.by(() => {
    const { rootSchema: _rootSchema, ...forwarded } = rawProps;
    return forwarded;
  });
  let rendererProps = $state.raw(untrack(() => nextRendererProps));
  $effect(() => {
    const next = nextRendererProps;
    const current = untrack(() => rendererProps);
    if (
      Object.keys(next).some(
        (key) => next[key as keyof typeof next] !== current[key as keyof typeof current],
      )
    ) {
      rendererProps = next;
    }
  });

  return {
    get renderer() {
      return renderer;
    },
    get rendererProps() {
      return rendererProps;
    },
  };
};

/**
 * Provides bindings for 'Categorization' elements.
 */
export const useJsonFormsCategorization = (props: LayoutProps) => {
  const result = useJsonFormsLayout(props);
  const reportRuleReference = createRuleReferenceReporter(
    useUIDiagnosticReporter(),
    () => props.path,
    () => result.layout.uischema,
  );

  const jsonforms = useJsonForms();
  const dynamicContext = getContext<DynamicUiContext | undefined>(DynamicUiContextSymbol);
  // Resolver identity is a cache detail; changes to it must not trigger category derivation.
  // eslint-disable-next-line svelte/prefer-svelte-reactivity
  const categoryResolvers = new Map<number, ReturnType<typeof createDynamicUiResolver>>();
  const resolveCategory = (index: number) => {
    if (!categoryResolvers.has(index))
      categoryResolvers.set(index, createDynamicUiResolver(dynamicContext?.cache));
    return categoryResolvers.get(index)!;
  };
  const categories = $derived.by(() => {
    const authoredCategories = (result.layout.uischema as Categorization).elements;
    for (const index of categoryResolvers.keys())
      if (index >= authoredCategories.length) categoryResolvers.delete(index);
    return authoredCategories.map((category, index) => {
      const effective =
        dynamicContext?.value && Object.hasOwn(category, '$dynamic')
          ? resolveCategory(index)(category, {
              get data() {
                return jsonforms.core?.data;
              },
              path: props.path,
              get external() {
                return dynamicContext.value?.external;
              },
              get item() {
                return dynamicContext.item;
              },
              get errors() {
                return jsonforms.core?.errors;
              },
              trustedFunctions: dynamicContext.value.trustedFunctions,
              get config() {
                return jsonforms.config as Record<string, unknown> | undefined;
              },
              get locale() {
                return jsonforms.i18n?.locale;
              },
            }).element
          : category;
      return {
        ...props,
        ...mapStateToLayoutProps(ruleValidationState({ jsonforms }), {
          ...props,
          schema: result.layout.schema,
          uischema: ruleValidationElement(
            effective,
            getAjv({ jsonforms }),
            props.pathSegments ?? dataPathSegments(props.path),
            reportRuleReference,
          ),
        }),
        uischema: effective,
      };
    });
  });

  return withReactiveProps(result, {
    get categories() {
      return categories;
    },
  });
};

/** Read authored options separately from defaults inserted by core reducers. */
export function useAuthoredConfig(): AuthoredConfigContext {
  const authored = getContext<AuthoredConfigContext | undefined>(AuthoredConfigContextSymbol);
  if (authored) return authored;
  // Custom context providers supply their own config and own its defaults.
  const form = useJsonForms();
  return {
    get value() {
      return form.config as Record<string, unknown> | undefined;
    },
  };
}
