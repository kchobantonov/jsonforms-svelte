<script lang="ts">
  import type { NativeTemplateProps } from '../../src/lib/template/nativeTemplate';
  const { Slot }: NativeTemplateProps = $props();
</script>

<section>
  <div data-vat><Slot name="vatNumber"><b data-inactive-fallback>Wrong fallback</b></Slot></div>
  <div data-notes><Slot name="notes" /></div>
  <Slot name="typo"><b data-unknown-fallback>Author fallback</b></Slot>
</section>
