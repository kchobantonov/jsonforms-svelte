<script lang="ts">
  import JsonForms from '../../src/lib/core/JsonForms.svelte';
  import { useUiSchemaCycleGuard } from '../../src/lib/core/uiSchemaCycle.svelte';
  import type { RendererProps } from '../../src/lib/core/jsonFormsCompositions.svelte';
  import Probe from './IndependentCycleProbe.svelte';
  let props: RendererProps = $props();
  const guard = useUiSchemaCycleGuard(() => ({ uischema: props.uischema, path: props.path ?? '' }));
  const child = $derived({
    ...props.uischema,
    options: { ...props.uischema.options, inner: true },
  });
</script>

{#if props.uischema.options?.inner}
  <output>{String(guard.cycle)}</output>
{:else if props.uischema.options?.independent}
  <JsonForms
    schema={{ type: 'string' }}
    data="inner"
    uischema={child}
    renderers={[{ tester: () => 100, renderer: Probe }]}
  />
{:else}
  <Probe {...props} uischema={child} />
{/if}
