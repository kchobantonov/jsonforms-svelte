<script lang="ts">
  import type { RendererProps } from '@chobantonov/jsonforms-svelte-renderer-common';
  const props: RendererProps = $props();
</script>

<output data-authored-conditional={Boolean(props.schema && 'if' in props.schema && props.schema.if)}
  >{JSON.stringify(props.schema?.required ?? [])}</output
>
