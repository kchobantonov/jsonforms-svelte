# @chobantonov/jsonforms-svelte-shadcn-sketch-ui

## 2.2.1

No changes in this release.

## 2.2.0

### Patch Changes

- 392b96e: Add the optional signature capture renderer for string controls with `options.format: "signature"`. Capture a draft and save it as a PNG data URL. The renderer uses a theme-aware signing area with smooth strokes and optional pen color, thickness, and paper color.
  
  The Flowbite, Shadcn, and Skeleton extended packages export `SignatureControlRenderer` and `signatureControlRendererEntry` for consumers using custom registries.
  
  Shadcn Sketch uses a lightly hand-drawn dashed border for idle pads and saved previews, with a solid accent border during signing.

## 2.1.0

No changes in this release.

## 2.0.0

### Major Changes

- ac0b702: Upgrade to Lucide Svelte 1.86 and tailwind-variants 4.1. Native renderer hosts must provide the new dependency majors where declared as peers. Bundled Web Components include the updated icon and variant implementations.
  
  Retain the existing renderer APIs, interactions, icon import paths, and synchronized UI source ownership. The fixed release group advances together because the native peer requirements change.
  
  Preserve the removed Lucide GitHub brand glyph locally through Lucide's public Icon API, retaining its upstream license and the existing renderer icon-library mapping.
  
  Replace production environment checks at Web Component build time so tailwind-variants 4 initializes in standalone browsers without a Node process global.
  
  Remove shadcn-extended's redundant Tailwind CSS dev dependency; its test styles are imported from the base package, and its Vite plugin retains its own compiler dependency.

### Patch Changes

- ac0b702: Update compatible renderer dependencies, including Svelte 5.54.1, Svelte Toolbelt 0.10.7, and icon libraries. Retain dependency release lines required by the current renderer APIs and framework integrations.
  
  Limit Svelte peer support to versions below 5.58.1. Svelte 5.58.1 through 5.59.2 leave Flowbite row-detail dialogs open after external data replacement. Use Svelte 5.54.1, which emits valid optional-parameter syntax and passes the jsonforms-editor action-timing reproduction. Preserve the existing 5.49.2 compiler floor, verified through the ESM compiler with the compatible printer.
  
  Constrain Svelte 5.54.1’s ESM compiler to the compatible esrap 2.2.3 AST printer. Preserve optional snippet parameter syntax and validate generated JavaScript through the same ESM compiler path used by Vite.
- ac0b702: Upgrade direct Svelte Toolbelt usage to 0.13 and Runed to the Kit-2-compatible 0.37.1 release. Preserve supported internal helper versions for third-party dependencies rather than overriding their declared dependency ranges.
  
  Build packages with @sveltejs/package 3 and require Node 22.22 or later within Node 22 for workspace development. Retain TypeScript 6, Svelte 5.54.1, Kit 2.70.4, and the matching Kit 2 adapter release lines.
  
  Use relative internal library imports so Svelte Package 3 emits portable modules without unresolved Kit-only $lib aliases. Preserve the consumer-facing shadcn UI alias.
  
  Remove the obsolete global Lightning CSS pin so Tailwind uses its declared compatible compiler version.
  
  Remove the obsolete global Jiti pin so Tailwind can use its declared ^2.7.0 dependency.
- 0088552: Refresh the copied Nova and shadcn-svelte-extras components, including the sketch UI copy. Use the composable Extras Color Picker inside the existing color input and swatch field, with a Clear value action in the popup.
- 484b093: Restore the numeric slider's accessible thumb and value tooltip. Keep keyboard navigation visible in searchable choices and position overlays within custom portal hosts. Translate the color picker's saturation and brightness controls.
