<script lang="ts">
  import type { NativeTemplateProps } from '../../src/lib/template/nativeTemplate';
  const { elements, Slot }: NativeTemplateProps = $props();
  const missing = ['__proto__', 'constructor', 'toString', 'hasOwnProperty'];
</script>

{#each elements as { name } (name)}
  <Slot {name} />
{/each}
{#if elements.length === 0}
  {#each missing as name (name)}
    <Slot {name}><b data-fallback={name}>{name}</b></Slot>
  {/each}
{/if}
