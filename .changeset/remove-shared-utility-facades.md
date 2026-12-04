---
'@chobantonov/jsonforms-svelte-flowbite': major
'@chobantonov/jsonforms-svelte-shadcn': major
'@chobantonov/jsonforms-svelte-skeleton': major
'@chobantonov/jsonforms-svelte-flowbite-extended': major
'@chobantonov/jsonforms-svelte-shadcn-extended': major
'@chobantonov/jsonforms-svelte-skeleton-extended': major
'@chobantonov/jsonforms-svelte-flowbite-webcomponent': major
'@chobantonov/jsonforms-svelte-shadcn-webcomponent': major
'@chobantonov/jsonforms-svelte-shadcn-sketch-webcomponent': major
'@chobantonov/jsonforms-svelte-skeleton-webcomponent': major
---

Remove forwarding modules and renderer re-exports for shared utilities and grid types. Import these directly from the owning renderer-common or extended package. Web Component entry points and renderer registries remain available.
