<script lang="ts">
  import {
    type ControlProps,
    useJsonFormsControl,
  } from '@chobantonov/jsonforms-svelte-renderer-common';
  import { SignatureControl } from '@chobantonov/jsonforms-svelte-extended';
  import {
    ControlWrapper,
    determineClearValue,
    useSkeletonControl,
  } from '@chobantonov/jsonforms-svelte-skeleton';
  import { untrack } from 'svelte';

  const props: ControlProps = $props();
  const binding = useSkeletonControl(useJsonFormsControl(untrack(() => props)));
  const emptyValue = determineClearValue('');
</script>

<SignatureControl {binding} {emptyValue}>
  {#snippet wrapper(field)}
    <ControlWrapper {...binding.controlWrapper}>{@render field()}</ControlWrapper>
  {/snippet}
  {#snippet button(text, attributes, primary)}
    <button
      {...attributes}
      class={primary ? 'btn preset-filled-primary-500' : 'btn preset-outlined-surface-500'}
      >{text}</button
    >
  {/snippet}
</SignatureControl>
