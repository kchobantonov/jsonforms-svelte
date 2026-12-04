---
'@chobantonov/jsonforms-svelte-renderer-common': minor
'@chobantonov/jsonforms-svelte-flowbite-webcomponent': minor
'@chobantonov/jsonforms-svelte-shadcn-webcomponent': minor
'@chobantonov/jsonforms-svelte-shadcn-sketch-webcomponent': minor
'@chobantonov/jsonforms-svelte-skeleton-webcomponent': minor
---

Add a side-effect-free `/define` browser entry exporting an explicit registration function for custom tag names and per-tag property defaults. Defaults are snapshotted and isolated per element, element inputs override them, and attribute removal or `undefined` restores the configured default. Existing automatic entries, events, slots, and skins remain available.
