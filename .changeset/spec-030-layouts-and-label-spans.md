---
'@chobantonov/jsonforms-svelte-renderer-common': minor
'@chobantonov/jsonforms-svelte-extended': minor
'@chobantonov/jsonforms-svelte-flowbite': minor
'@chobantonov/jsonforms-svelte-flowbite-extended': minor
'@chobantonov/jsonforms-svelte-skeleton': minor
'@chobantonov/jsonforms-svelte-skeleton-extended': minor
'@chobantonov/jsonforms-svelte-shadcn': minor
'@chobantonov/jsonforms-svelte-shadcn-extended': minor
---

Support spec 0.3.0 conditional fields directly on object layouts, including
conditional required indicators, nested object ownership and preserved original
validation. Cache unchanged branch projections and schema discovery, preserve
layout occurrence identity, and retain surviving split-pane editors when
conditional fields change.

Add opt-in Label `textParamSpans` for plain and Markdown output. Named nonempty
substitutions receive `data-text-param` spans with local/global configuration;
Markdown parsing and URL decisions remain unchanged, with unmarked fallback when
safe annotation is uncertain.
