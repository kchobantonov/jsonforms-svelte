# @chobantonov/jsonforms-svelte-shadcn-webcomponent

## 2.2.1

No changes in this release.

## 2.2.0

### Patch Changes

- 392b96e: Add the optional signature capture renderer for string controls with `options.format: "signature"`. Capture a draft and save it as a PNG data URL. The renderer uses a theme-aware signing area with smooth strokes and optional pen color, thickness, and paper color.
  
  The Flowbite, Shadcn, and Skeleton extended packages export `SignatureControlRenderer` and `signatureControlRendererEntry` for consumers using custom registries.
  
  Shadcn Sketch uses a lightly hand-drawn dashed border for idle pads and saved previews, with a solid accent border during signing.
- 392b96e: Load fonts supplied by Web Component styles in the owning document. Identical font faces share a registration, and each component can update or remove its own fonts without dropping faces still used by other components.
  
  Use the browser CSS parser to discover direct faces and supported stylesheet imports while keeping form selectors inside the shadow root.
  
  Resolve nested font stylesheet imports with cycle protection and preserve custom font precedence when bundled fonts finish loading later.

## 2.1.0

No changes in this release.

## 2.0.0

### Major Changes

- 0e935a4: Remove forwarding modules and renderer re-exports for shared utilities and grid types. Import these directly from the owning renderer-common or extended package. Web Component entry points and renderer registries remain available.

### Minor Changes

- 23d36e1: Add a side-effect-free `/define` browser entry exporting an explicit registration function for custom tag names and per-tag property defaults. Defaults are snapshotted and isolated per element, element inputs override them, and attribute removal or `undefined` restores the configured default. Existing automatic entries, events, slots, and skins remain available.

### Patch Changes

- ac0b702: Upgrade direct Svelte Toolbelt usage to 0.13 and Runed to the Kit-2-compatible 0.37.1 release. Preserve supported internal helper versions for third-party dependencies rather than overriding their declared dependency ranges.
  
  Build packages with @sveltejs/package 3 and require Node 22.22 or later within Node 22 for workspace development. Retain TypeScript 6, Svelte 5.54.1, Kit 2.70.4, and the matching Kit 2 adapter release lines.
  
  Use relative internal library imports so Svelte Package 3 emits portable modules without unresolved Kit-only $lib aliases. Preserve the consumer-facing shadcn UI alias.
  
  Remove the obsolete global Lightning CSS pin so Tailwind uses its declared compatible compiler version.
  
  Remove the obsolete global Jiti pin so Tailwind can use its declared ^2.7.0 dependency.
- ac0b702: Upgrade to Lucide Svelte 1.86 and tailwind-variants 4.1. Native renderer hosts must provide the new dependency majors where declared as peers. Bundled Web Components include the updated icon and variant implementations.
  
  Retain the existing renderer APIs, interactions, icon import paths, and synchronized UI source ownership. The fixed release group advances together because the native peer requirements change.
  
  Preserve the removed Lucide GitHub brand glyph locally through Lucide's public Icon API, retaining its upstream license and the existing renderer icon-library mapping.
  
  Replace production environment checks at Web Component build time so tailwind-variants 4 initializes in standalone browsers without a Node process global.
  
  Remove shadcn-extended's redundant Tailwind CSS dev dependency; its test styles are imported from the base package, and its Vite plugin retains its own compiler dependency.
- 0088552: Refresh the copied Nova and shadcn-svelte-extras components, including the sketch UI copy. Use the composable Extras Color Picker inside the existing color input and swatch field, with a Clear value action in the popup.
- 484b093: Restore the numeric slider's accessible thumb and value tooltip. Keep keyboard navigation visible in searchable choices and position overlays within custom portal hosts. Translate the color picker's saturation and brightness controls.
- 0088552: Declare the source libraries and CSS plugins as build dependencies. The published Web Component bundles and their type declarations have no external imports, so consumers only need the bundle.

## 1.0.2

### Patch Changes

- bfcaa62: Correct browser web-component exports and published TypeScript declarations, validate packed artifacts for all packages, fix the Flowbite AG Grid CSS selector, and prepare independent npm consumers.
- Updated dependencies [bfcaa62]
  - @chobantonov/jsonforms-svelte@1.0.2
  - @chobantonov/jsonforms-svelte-extended@1.0.2
  - @chobantonov/jsonforms-svelte-shadcn@1.0.2
  - @chobantonov/jsonforms-svelte-shadcn-extended@1.0.2

## 1.0.1

### Patch Changes

- 79b2ff4: Publish the initial npm packages for the core Svelte bindings, Flowbite and Shadcn renderer sets, extended helpers, and web components.
- Updated dependencies [79b2ff4]
  - @chobantonov/jsonforms-svelte@1.0.1
  - @chobantonov/jsonforms-svelte-extended@1.0.1
  - @chobantonov/jsonforms-svelte-shadcn@1.0.1
  - @chobantonov/jsonforms-svelte-shadcn-extended@1.0.1
