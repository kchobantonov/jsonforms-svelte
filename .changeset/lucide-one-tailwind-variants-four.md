---
'@chobantonov/jsonforms-svelte-renderer-common': minor
'@chobantonov/jsonforms-svelte-flowbite': major
'@chobantonov/jsonforms-svelte-flowbite-extended': major
'@chobantonov/jsonforms-svelte-skeleton': major
'@chobantonov/jsonforms-svelte-skeleton-extended': major
'@chobantonov/jsonforms-svelte-shadcn': major
'@chobantonov/jsonforms-svelte-shadcn-extended': major
'@chobantonov/jsonforms-svelte-shadcn-sketch-ui': major
'@chobantonov/jsonforms-svelte-flowbite-webcomponent': patch
'@chobantonov/jsonforms-svelte-skeleton-webcomponent': patch
'@chobantonov/jsonforms-svelte-shadcn-webcomponent': patch
'@chobantonov/jsonforms-svelte-shadcn-sketch-webcomponent': patch
---

Upgrade to Lucide Svelte 1.86 and tailwind-variants 4.1. Native renderer hosts must provide the new dependency majors where declared as peers. Bundled Web Components include the updated icon and variant implementations.

Retain the existing renderer APIs, interactions, icon import paths, and synchronized UI source ownership. The fixed release group advances together because the native peer requirements change.

Preserve the removed Lucide GitHub brand glyph locally through Lucide's public Icon API, retaining its upstream license and the existing renderer icon-library mapping.

Replace production environment checks at Web Component build time so tailwind-variants 4 initializes in standalone browsers without a Node process global.

Remove shadcn-extended's redundant Tailwind CSS dev dependency; its test styles are imported from the base package, and its Vite plugin retains its own compiler dependency.
