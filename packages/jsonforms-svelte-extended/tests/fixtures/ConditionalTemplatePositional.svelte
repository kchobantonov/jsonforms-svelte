<script lang="ts">
  import type { NativeTemplateProps } from '../../src/lib/template/nativeTemplate';
  const { Slot }: NativeTemplateProps = $props();
</script>

<section data-template>
  <div data-vat><Slot name="0" /></div>
  <div data-notes><Slot name="1" /></div>
</section>
