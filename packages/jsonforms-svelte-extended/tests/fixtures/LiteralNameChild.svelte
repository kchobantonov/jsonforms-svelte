<script lang="ts">
  import type { UISchemaElement } from '@jsonforms/core';
  const { uischema }: { uischema: UISchemaElement & { name?: string } } = $props();
</script>

<input data-child={uischema.name} value={uischema.name} />
