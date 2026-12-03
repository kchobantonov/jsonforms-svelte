---
'@chobantonov/jsonforms-svelte-flowbite': patch
'@chobantonov/jsonforms-svelte-skeleton': patch
'@chobantonov/jsonforms-svelte-shadcn': patch
'@chobantonov/jsonforms-svelte-shadcn-sketch-ui': patch
'@chobantonov/jsonforms-svelte-shadcn-webcomponent': patch
'@chobantonov/jsonforms-svelte-shadcn-sketch-webcomponent': patch
---

Upgrade direct Svelte Toolbelt usage to 0.13 and Runed to the Kit-2-compatible 0.37.1 release. Preserve supported internal helper versions for third-party dependencies rather than overriding their declared dependency ranges.

Build packages with @sveltejs/package 3 and require Node 22.22 or later within Node 22 for workspace development. Retain TypeScript 6, Svelte 5.54.1, Kit 2.70.4, and the matching Kit 2 adapter release lines.

Use relative internal library imports so Svelte Package 3 emits portable modules without unresolved Kit-only $lib aliases. Preserve the consumer-facing shadcn UI alias.

Remove the obsolete global Lightning CSS pin so Tailwind uses its declared compatible compiler version.

Remove the obsolete global Jiti pin so Tailwind can use its declared ^2.7.0 dependency.
