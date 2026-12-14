<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { useJsonFormsControl } from '@chobantonov/jsonforms-svelte-renderer-common';
  import SignatureField from './SignatureField.svelte';

  interface SignatureButtonAttributes {
    type: 'button';
    id?: string;
    disabled?: boolean;
    'data-signature-action'?: 'start' | 'cancel';
    'aria-label'?: string;
    title?: string;
    onclick(): void;
    onfocus(): void;
    onblur(): void;
  }

  interface Binding {
    control: ReturnType<typeof useJsonFormsControl>['control'];
    appliedOptions: Record<string, unknown>;
    clearable: boolean;
    handleFocus(): void;
    handleBlur(): void;
    onChange(value: unknown): void;
  }
  const {
    binding,
    emptyValue,
    wrapper,
    button,
  }: {
    binding: Binding;
    emptyValue: unknown;
    wrapper: Snippet<[Snippet]>;
    button: Snippet<[string, SignatureButtonAttributes, boolean]>;
  } = $props();
</script>

{#snippet field()}
  {#if binding.control.visible}
    <SignatureField
      id={binding.control.id}
      path={binding.control.path}
      label={binding.control.label}
      value={binding.control.data}
      editable={binding.control.enabled && !binding.control.readonly}
      clearable={binding.clearable}
      invalid={!!binding.control.errors}
      focus={binding.appliedOptions.focus === true}
      config={binding.control.config}
      options={binding.appliedOptions}
      onChange={(value) => binding.onChange(value ?? emptyValue)}
    >
      {#snippet action(text, { marker, primary, ...props })}
        {@render button(
          text,
          {
            ...props,
            type: 'button',
            'data-signature-action': marker,
            onfocus: binding.handleFocus,
            onblur: binding.handleBlur,
          },
          !!primary,
        )}
      {/snippet}
    </SignatureField>
  {/if}
{/snippet}

{@render wrapper(field)}
