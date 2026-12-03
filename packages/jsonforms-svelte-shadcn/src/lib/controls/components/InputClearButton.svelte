<script lang="ts">
  import { XIcon } from '../../components/icons';
  import { Button } from '@jsonforms-svelte-shadcn-ui/button';
  import {
    useInputClearButton,
    type InputClearButtonProps,
  } from '@chobantonov/jsonforms-svelte-renderer-common';
  const props: InputClearButtonProps = $props();
  const clear = useInputClearButton(() => props);
</script>

<Button
  variant="ghost"
  size="icon-xs"
  class={[
    'absolute end-1 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100',
    props.multiline ? 'top-2' : 'inset-y-0 my-auto',
  ]}
  {...clear.attributes}
>
  <XIcon class="size-4" />
</Button>
