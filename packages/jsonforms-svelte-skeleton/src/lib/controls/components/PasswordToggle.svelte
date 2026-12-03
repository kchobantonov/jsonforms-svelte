<script lang="ts">
  import VisibilityToggle from '../../components/VisibilityToggle.svelte';
  import type { ComponentProps } from 'svelte';
  type Props = Omit<ComponentProps<typeof VisibilityToggle>, 'active' | 'expanded'> & {
    revealed: boolean;
  };
  const { revealed, ...props }: Props = $props();
</script>

<VisibilityToggle {...props} active={revealed} />
