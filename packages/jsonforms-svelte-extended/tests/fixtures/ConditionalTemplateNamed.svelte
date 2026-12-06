<script lang="ts">
  import type { NativeTemplateProps } from '../../src/lib/template/nativeTemplate';
  const { Slot }: NativeTemplateProps = $props();
</script>

<section data-template>
  <div data-vat><Slot name="vatNumber" /></div>
  <div data-notes><Slot name="notes" /></div>
</section>
