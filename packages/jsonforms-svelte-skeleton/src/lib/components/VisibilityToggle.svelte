<script lang="ts">
  import TooltipContent from './TooltipContent.svelte';
  import { Tooltip } from '@skeletonlabs/skeleton-svelte';
  import { EyeIcon, EyeOffIcon } from '@lucide/svelte';
  import { onMount } from 'svelte';
  import {
    visibilityToggleAttributes,
    type VisibilityToggleProps,
  } from '@chobantonov/jsonforms-svelte-renderer-common';
  import { getPortalRootNodeGetter, getPortalTargetResolver } from '../util';

  const props: VisibilityToggleProps = $props();
  const button = $derived(visibilityToggleAttributes(props));
  const getRootNode = getPortalRootNodeGetter();
  const resolvePortalTarget = getPortalTargetResolver();
  let focused = $state(false);
  let hovered = $state(false);
  let dismissed = $state(false);
  const tooltipOpen = $derived((focused || hovered) && !dismissed);
  const tooltipProps = $derived(props.expanded ? { open: tooltipOpen, openDelay: 0 } : {});
  const tooltipEvents = $derived(
    props.expanded
      ? {
          onpointerenter: () => {
            hovered = true;
            dismissed = false;
          },
          onpointerleave: () => (hovered = false),
          onfocus: () => {
            focused = true;
            dismissed = false;
          },
          onblur: () => (focused = false),
        }
      : {},
  );
  onMount(() => {
    if (!props.expanded) return;
    const dismissOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && focused) dismissed = true;
    };
    window.addEventListener('keydown', dismissOnEscape, true);
    return () => window.removeEventListener('keydown', dismissOnEscape, true);
  });
</script>

<Tooltip {...tooltipProps} {getRootNode} positioning={{ placement: 'top', strategy: 'fixed' }}>
  <Tooltip.Trigger
    type="button"
    {...button}
    {...tooltipEvents}
    class={`btn-icon ${props.class ?? ''}`}
    style={props.style}
  >
    {#if props.active}<EyeIcon class="h-5 w-5" />{:else}<EyeOffIcon class="h-5 w-5" />{/if}
  </Tooltip.Trigger>
  <TooltipContent target={resolvePortalTarget() ?? undefined}>{props.label}</TooltipContent>
</Tooltip>
