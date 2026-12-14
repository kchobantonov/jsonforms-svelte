---
'@chobantonov/jsonforms-svelte-extended': minor
'@chobantonov/jsonforms-svelte-renderer-common': minor
'@chobantonov/jsonforms-svelte-flowbite-extended': minor
'@chobantonov/jsonforms-svelte-shadcn-extended': minor
'@chobantonov/jsonforms-svelte-shadcn-sketch-ui': patch
'@chobantonov/jsonforms-svelte-shadcn-sketch-webcomponent': patch
'@chobantonov/jsonforms-svelte-skeleton-extended': minor
---

Add the optional signature capture renderer for string controls with `options.format: "signature"`. Capture a draft and save it as a PNG data URL. The renderer uses a theme-aware signing area with smooth strokes and optional pen color, thickness, and paper color.

The Flowbite, Shadcn, and Skeleton extended packages export `SignatureControlRenderer` and `signatureControlRendererEntry` for consumers using custom registries.

Shadcn Sketch uses a lightly hand-drawn dashed border for idle pads and saved previews, with a solid accent border during signing.
