---
'@chobantonov/jsonforms-svelte': major
'@chobantonov/jsonforms-svelte-extended': major
'@chobantonov/jsonforms-svelte-flowbite': major
'@chobantonov/jsonforms-svelte-flowbite-extended': major
'@chobantonov/jsonforms-svelte-shadcn': major
'@chobantonov/jsonforms-svelte-shadcn-extended': major
'@chobantonov/jsonforms-svelte-skeleton': major
'@chobantonov/jsonforms-svelte-skeleton-extended': major
---

Declare Svelte peer support as `^5.49.2 <5.58.1` across the renderer packages. Verify local sources and their generated JavaScript at the 5.49.2 compiler floor, and use Svelte 5.54.1 for development and runtime acceptance tests. Exclude newer runtimes with observed row-detail and editor action-timing regressions. Existing applications on Svelte 5.50.1 remain compatible when using a compatible AST printer.
