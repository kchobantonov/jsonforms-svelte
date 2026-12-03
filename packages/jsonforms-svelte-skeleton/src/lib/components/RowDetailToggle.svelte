<script lang="ts">
  import VisibilityToggle from './VisibilityToggle.svelte';
  import type { ComponentProps } from 'svelte';
  type Props = Omit<ComponentProps<typeof VisibilityToggle>, 'active' | 'expanded'> & {
    open: boolean;
  };
  const { open, ...props }: Props = $props();
</script>

<VisibilityToggle {...props} active={open} expanded />
