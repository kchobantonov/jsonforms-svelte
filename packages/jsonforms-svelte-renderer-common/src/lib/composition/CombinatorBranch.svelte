<script lang="ts">
  import { dataPathSegments, dataAtSegments, dataPathToPointer } from '../core/dataPath.js';
  import {
    useJsonForms,
    withReactiveProps,
    withReactivePropsFrom,
    JsonFormsContextSymbol,
  } from '@chobantonov/jsonforms-svelte';
  import {
    default as DispatchRenderer,
    type DispatchRendererProps,
  } from '../core/DispatchRenderer.svelte';
  import { setContext, untrack } from 'svelte';
  import isEqual from 'lodash/isEqual';
  import { branchValidator, mergeBranchErrors, shouldValidateActiveBranch } from './branchErrors';

  const {
    active = true,
    validationOptions,
    ...props
  }: DispatchRendererProps & {
    active?: boolean;
    validationOptions?: { validateActiveBranch?: boolean };
  } = $props();
  const parent = useJsonForms();
  const pathSegments = $derived(props.pathSegments ?? dataPathSegments(props.path));
  const enabled = $derived(
    shouldValidateActiveBranch(
      active,
      validationOptions?.validateActiveBranch,
      parent.config?.validateActiveBranch,
      parent.core?.validationMode,
    ),
  );
  const validate = $derived.by(() => {
    if (!enabled || !parent.core?.ajv || !parent.core.schema) return undefined;
    try {
      return branchValidator(parent.core.ajv, props.schema, parent.core.schema);
    } catch {
      return undefined;
    }
  });
  const localErrors = $derived.by(() => {
    if (!validate) return [];
    const value = dataAtSegments(parent.core?.data, pathSegments);
    validate(value);
    const prefix = dataPathToPointer(pathSegments);
    return (validate.errors ?? []).map((error) => ({
      ...error,
      instancePath: prefix + error.instancePath,
    }));
  });
  const nextErrors = $derived(mergeBranchErrors(parent.core?.errors ?? [], localErrors));
  // Publish an error snapshot at each branch boundary. Chaining derived error
  // arrays through every ancestor creates many paths through the same reactive
  // graph when Svelte checks an effect's untracked writes after a host update.
  let errors = $state.raw(untrack(() => nextErrors));
  $effect(() => {
    const next = nextErrors;
    if (
      !isEqual(
        next,
        untrack(() => errors),
      )
    )
      errors = next;
  });
  // Only errors depend on branch validation. Keep schema, data and registries
  // independent so recursive children do not traverse all ancestor validators.
  const core = withReactivePropsFrom(() => parent.core!, {
    get errors() {
      return errors;
    },
  });
  setContext(
    JsonFormsContextSymbol,
    withReactiveProps(parent, {
      get core() {
        return parent.core ? core : undefined;
      },
    }),
  );
</script>

<DispatchRenderer {...props} />
