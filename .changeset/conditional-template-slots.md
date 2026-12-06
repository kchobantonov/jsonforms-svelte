---
'@chobantonov/jsonforms-svelte-renderer-common': minor
'@chobantonov/jsonforms-svelte-extended': minor
'@chobantonov/jsonforms-svelte-flowbite-extended': patch
'@chobantonov/jsonforms-svelte-skeleton-extended': patch
'@chobantonov/jsonforms-svelte-shadcn-extended': patch
---

Preserve authored template child addresses during conditional projection. Known
inactive native, JSX and Ractive slots render nothing without fallback or false
unknown-slot diagnostics. Prevent numeric aliases, support equivalent JSX child
component references, and preserve retained editor focus/selection across staged
DOM updates. Keep the same object projection through registered Template/Slot
composition and retain diagnostics for genuinely unknown names.
