<script lang="ts">
  import { getContext, untrack } from 'svelte';
  import {
    nativeTemplateMountSlotContext,
    type NativeTemplateMountSlot,
    type NativeTemplateSlotProps,
  } from '../template/nativeTemplate';
  const { name, children }: NativeTemplateSlotProps = $props();
  const mountSlot = getContext<NativeTemplateMountSlot>(nativeTemplateMountSlotContext);
  let target = $state<HTMLElement | null>(null);
  let missing = $state(false);
  const slotName = $derived(name);
  $effect(() => {
    if (!target) return;
    let active = true;
    // Track the slot address, not reactive reads made while mounting the
    // delegated renderer. Otherwise a data update remounts the editor.
    const slotTarget = target;
    const currentName = slotName;
    const destroy = untrack(() =>
      mountSlot(slotTarget, currentName, (value) => {
        if (active) missing = value;
      }),
    );
    return () => {
      active = false;
      void destroy();
    };
  });
</script>

<div bind:this={target} style="display: contents"></div>
{#if missing}{@render children?.()}{/if}
