<script lang="ts">
  import {
    type ControlProps,
    useJsonFormsControl,
  } from '@chobantonov/jsonforms-svelte-renderer-common';
  import { SignatureControl } from '@chobantonov/jsonforms-svelte-extended';
  import {
    ControlWrapper,
    determineClearValue,
    useShadcnControl,
  } from '@chobantonov/jsonforms-svelte-shadcn';
  import { untrack } from 'svelte';
  import { Button } from '@jsonforms-svelte-shadcn-ui/button';

  const props: ControlProps = $props();
  const binding = useShadcnControl(useJsonFormsControl(untrack(() => props)));
  const emptyValue = determineClearValue('');
</script>

<SignatureControl {binding} {emptyValue}>
  {#snippet wrapper(field)}
    <ControlWrapper {...binding.controlWrapper}>{@render field()}</ControlWrapper>
  {/snippet}
  {#snippet button(text, attributes, primary)}
    <Button {...attributes} variant={primary ? 'default' : 'outline'}>{text}</Button>
  {/snippet}
</SignatureControl>
