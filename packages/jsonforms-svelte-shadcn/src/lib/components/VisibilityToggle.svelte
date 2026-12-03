<script lang="ts">
  import TooltipContent from './TooltipContent.svelte';
  import { mergeProps } from 'bits-ui';
  import { Button } from '@jsonforms-svelte-shadcn-ui/button';
  import * as Tooltip from '@jsonforms-svelte-shadcn-ui/tooltip';
  import { EyeIcon, EyeOffIcon } from './icons';
  import {
    visibilityToggleAttributes,
    type VisibilityToggleProps,
  } from '@chobantonov/jsonforms-svelte-renderer-common';
  type Props = Omit<VisibilityToggleProps, 'style'>;
  const props: Props = $props();
  const button = $derived(visibilityToggleAttributes(props));
</script>

<Tooltip.Provider
  ><Tooltip.Root
    ><Tooltip.Trigger>
      {#snippet child({ props: triggerProps })}
        <Button
          {...mergeProps(triggerProps, button)}
          type="button"
          variant="ghost"
          size="icon"
          class={props.class ?? ''}
        >
          {#if props.active}<EyeIcon class="h-5 w-5" />{:else}<EyeOffIcon class="h-5 w-5" />{/if}
        </Button>
      {/snippet}
    </Tooltip.Trigger><TooltipContent>{props.label}</TooltipContent>
  </Tooltip.Root></Tooltip.Provider
>
