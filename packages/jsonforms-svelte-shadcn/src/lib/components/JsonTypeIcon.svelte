<script lang="ts">
  import { JsonTypeIcon as CommonJsonTypeIcon } from '@chobantonov/jsonforms-svelte-renderer-common';
  import type { ComponentProps } from 'svelte';
  type Props = Omit<ComponentProps<typeof CommonJsonTypeIcon>, 'activeColor'>;
  const props: Props = $props();
</script>

<CommonJsonTypeIcon {...props} activeColor="text-foreground" />
