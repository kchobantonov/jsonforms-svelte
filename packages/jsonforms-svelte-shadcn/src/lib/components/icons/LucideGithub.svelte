<script lang="ts">
  import { Icon, type LucideProps } from '@lucide/svelte';
  import { githubIconData } from '@chobantonov/jsonforms-svelte-renderer-common';

  const props: LucideProps = $props();
</script>

<Icon {...props} icon={githubIconData} />
