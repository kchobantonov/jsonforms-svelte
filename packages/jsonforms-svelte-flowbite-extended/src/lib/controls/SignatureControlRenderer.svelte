<script lang="ts">
  import {
    type ControlProps,
    useJsonFormsControl,
  } from '@chobantonov/jsonforms-svelte-renderer-common';
  import { SignatureControl } from '@chobantonov/jsonforms-svelte-extended';
  import {
    ControlWrapper,
    determineClearValue,
    useFlowbiteControl,
  } from '@chobantonov/jsonforms-svelte-flowbite';
  import { untrack } from 'svelte';
  import { Button } from 'flowbite-svelte';

  const props: ControlProps = $props();
  const binding = useFlowbiteControl(useJsonFormsControl(untrack(() => props)));
  const emptyValue = determineClearValue('');
</script>

<SignatureControl {binding} {emptyValue}>
  {#snippet wrapper(field)}
    <ControlWrapper {...binding.controlWrapper}>{@render field()}</ControlWrapper>
  {/snippet}
  {#snippet button(text, attributes, primary)}
    <Button {...attributes} color={primary ? 'blue' : 'alternative'}>{text}</Button>
  {/snippet}
</SignatureControl>
