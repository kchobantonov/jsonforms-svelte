---
'@chobantonov/jsonforms-svelte-skeleton': patch
'@chobantonov/jsonforms-svelte-shadcn': patch
'@chobantonov/jsonforms-svelte-shadcn-sketch-ui': patch
'@chobantonov/jsonforms-svelte-extended': patch
---

Update compatible renderer dependencies, including Svelte 5.54.1, Svelte Toolbelt 0.10.7, and icon libraries. Retain dependency release lines required by the current renderer APIs and framework integrations.

Limit Svelte peer support to versions below 5.58.1. Svelte 5.58.1 through 5.59.2 leave Flowbite row-detail dialogs open after external data replacement. Use Svelte 5.54.1, which emits valid optional-parameter syntax and passes the jsonforms-editor action-timing reproduction. Preserve the existing 5.49.2 compiler floor, verified through the ESM compiler with the compatible printer.

Constrain Svelte 5.54.1’s ESM compiler to the compatible esrap 2.2.3 AST printer. Preserve optional snippet parameter syntax and validate generated JavaScript through the same ESM compiler path used by Vite.
