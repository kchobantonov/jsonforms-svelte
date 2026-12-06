<script lang="ts">
  import { splitTextParamSpans, type TextParamSubstitution } from './textParamSpans';
  const { text, substitutions }: { text: string; substitutions: readonly TextParamSubstitution[] } =
    $props();
</script>

{#each splitTextParamSpans(text, substitutions) as part, index (index)}
  {#if part.name}<span data-text-param={part.name}>{part.text}</span>{:else}{part.text}{/if}
{/each}
