---
'@chobantonov/jsonforms-svelte-renderer-common': patch
'@chobantonov/jsonforms-svelte-flowbite-webcomponent': patch
'@chobantonov/jsonforms-svelte-skeleton-webcomponent': patch
'@chobantonov/jsonforms-svelte-shadcn-webcomponent': patch
'@chobantonov/jsonforms-svelte-shadcn-sketch-webcomponent': patch
---

Load fonts supplied by Web Component styles in the owning document. Identical font faces share a registration, and each component can update or remove its own fonts without dropping faces still used by other components.

Use the browser CSS parser to discover direct faces and supported stylesheet imports while keeping form selectors inside the shadow root.

Resolve nested font stylesheet imports with cycle protection and preserve custom font precedence when bundled fonts finish loading later.
