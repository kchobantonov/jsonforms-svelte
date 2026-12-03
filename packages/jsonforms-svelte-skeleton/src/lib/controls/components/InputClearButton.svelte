<script lang="ts">
  import { XIcon } from '@lucide/svelte';
  import {
    useInputClearButton,
    type InputClearButtonProps,
  } from '@chobantonov/jsonforms-svelte-renderer-common';
  const props: InputClearButtonProps = $props();
  const clear = useInputClearButton(() => props);
</script>

<button
  type="button"
  class="hover:preset-tonal rounded-base text-surface-600-400 invisible inline-flex size-7 items-center justify-center opacity-0 transition-opacity group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100 focus-visible:visible focus-visible:opacity-100"
  style={props.multiline
    ? 'position: absolute; inset-inline-end: 0.25rem; inset-block-start: 0.75rem;'
    : 'position: absolute; inset-block: 0; inset-inline-end: 0.25rem; margin-block: auto;'}
  {...clear.attributes}
>
  <XIcon class="size-4" />
</button>
