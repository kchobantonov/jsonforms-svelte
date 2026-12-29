# @chobantonov/jsonforms-svelte-renderer-common

## 2.2.1

### Patch Changes

- fd422f6: Align additional-property Rename and Delete actions and tuple-item Delete actions with their labels. Keep the value editors full width beneath the actions.
- 5e626ad: Restore Skeleton field sizing and typography in standalone Web Components and keep the dropdown indicator centered inside the combobox.
- @chobantonov/jsonforms-svelte@2.2.1

## 2.2.0

### Minor Changes

- 392b96e: Add the optional signature capture renderer for string controls with `options.format: "signature"`. Capture a draft and save it as a PNG data URL. The renderer uses a theme-aware signing area with smooth strokes and optional pen color, thickness, and paper color.
  
  The Flowbite, Shadcn, and Skeleton extended packages export `SignatureControlRenderer` and `signatureControlRendererEntry` for consumers using custom registries.
  
  Shadcn Sketch uses a lightly hand-drawn dashed border for idle pads and saved previews, with a solid accent border during signing.

### Patch Changes

- 392b96e: Anchor fallback number slider steps at the lower bound, explain and disable grids that lose precision, and allow explicit commits when only one value is selectable. Allow users to confirm provisional values without moving the thumb, and account for native widget rounding.
- 392b96e: Load fonts supplied by Web Component styles in the owning document. Identical font faces share a registration, and each component can update or remove its own fonts without dropping faces still used by other components.
  
  Use the browser CSS parser to discover direct faces and supported stylesheet imports while keeping form selectors inside the shadow root.
  
  Resolve nested font stylesheet imports with cycle protection and preserve custom font precedence when bundled fonts finish loading later.
- Updated dependencies [392b96e]
  - @chobantonov/jsonforms-svelte@2.2.0

## 2.1.0

### Minor Changes

- 5be9a15: Support options.format: file on string Controls to select the shared file picker independently of schema encoding. URI uploads retain their complete data URI across Flowbite, Skeleton and shadcn renderers.
  
  Pass explicit file presentation through array uploads, adornment capability, cell dispatch and grid filename-only search/sort handling.
  
  Adopt the published jsonforms-extended-spec 1.2.0 contract and shared examples.

### Patch Changes

- @chobantonov/jsonforms-svelte@2.1.0

## 2.0.0

### Major Changes

- 21f3c5a: Adopt extended spec 1.0.0 Group placement. Author cover, header and footer as direct `elements` children with `slot`; Group-level region fields are no longer rendered. Preserve first authored slot ownership through conditional and rule filtering, keep fallback children in the body, resolve visible nested heading labels, and aggregate Group indicators through bindings in all regions.
- 484b093: Move shared renderer components and helpers into `@chobantonov/jsonforms-svelte-renderer-common`. Update imports for shared presentation components and switch date helpers to `@chobantonov/jsonforms-svelte-renderer-common`. The form host, renderer and cell dispatch, unknown renderer, and Svelte bindings remain in `@chobantonov/jsonforms-svelte`.
  
  For dynamic UI, confirmation, literal properties, renderer diagnostics and other extended-spec behavior, import `JsonForms` and its renderer bindings from `@chobantonov/jsonforms-svelte-renderer-common`. The base host uses standard JSON Forms inference and dispatch.

### Minor Changes

- a68c491: Preserve authored template child addresses during conditional projection. Known
  inactive native, JSX and Ractive slots render nothing without fallback or false
  unknown-slot diagnostics. Prevent numeric aliases, support equivalent JSX child
  component references, and preserve retained editor focus/selection across staged
  DOM updates. Keep the same object projection through registered Template/Slot
  composition and retain diagnostics for genuinely unknown names.
- ac0b702: Upgrade to Lucide Svelte 1.86 and tailwind-variants 4.1. Native renderer hosts must provide the new dependency majors where declared as peers. Bundled Web Components include the updated icon and variant implementations.
  
  Retain the existing renderer APIs, interactions, icon import paths, and synchronized UI source ownership. The fixed release group advances together because the native peer requirements change.
  
  Preserve the removed Lucide GitHub brand glyph locally through Lucide's public Icon API, retaining its upstream license and the existing renderer icon-library mapping.
  
  Replace production environment checks at Web Component build time so tailwind-variants 4 initializes in standalone browsers without a Node process global.
  
  Remove shadcn-extended's redundant Tailwind CSS dev dependency; its test styles are imported from the base package, and its Vite plugin retains its own compiler dependency.
- 23d36e1: Add a side-effect-free `/define` browser entry exporting an explicit registration function for custom tag names and per-tag property defaults. Defaults are snapshotted and isolated per element, element inputs override them, and attribute removal or `undefined` restores the configured default. Existing automatic entries, events, slots, and skins remain available.
- 465919f: Support spec 0.3.0 conditional fields directly on object layouts, including
  conditional required indicators, nested object ownership and preserved original
  validation. Cache unchanged branch projections and schema discovery, preserve
  layout occurrence identity, and retain surviving split-pane editors when
  conditional fields change.
  
  Add opt-in Label `textParamSpans` for plain and Markdown output. Named nonempty
  substitutions receive `data-text-param` spans with local/global configuration;
  Markdown parsing and URL decisions remain unchanged, with unmarked fallback when
  safe annotation is uncertain.

### Patch Changes

- 76000b0: Preserve JSON Forms core readOnly compatibility and source precedence instead of stripping camelCase UI/config options. Display inherited conditional projection diagnostics only at their owning boundary while retaining separate reports for independent paths. Verify stable Group body identity as conditional regions empty and return.
- ac0b702: Restore category focus when a browser keeps focus on a connected header that becomes hidden, disabled, or inert. Preserve focus moved to another control, including within a Shadow Root.
- 465919f: Accept object-containing type unions at conditional layout entry points without
  initializing null data. Add native parity cases for nullable layouts, referenced
  conditions, ordinary allOf fields, and local opt-out across all three families.
- ac0b702: Emit valid TypeScript declarations for section-indicator attributes and the native JSON type icon wrappers. Preserve runtime behavior and avoid colliding imported and generated component names in strict packed consumers.
- 1d1a7e9: Keep active-branch error snapshots stable across equivalent validation results and bound reactive dependencies between nested composition branches, preventing deep-tree host replacements from stalling native renderers.
- e513689: Refactor JSX template rendering and conditional-field discovery into focused
  helpers, preserving DOM bindings, delegated slots and schema traversal behavior.
- ac0b702: Share clear-button labeling and focus-preserving attributes across native renderers. Consolidate Skeleton password and row-detail visibility buttons while preserving their pressed/expanded states and distinct tooltip behavior. Share visibility-button attributes with shadcn and keep the existing public component props.
- ac0b702: Update compatible shared dependencies, including AG Grid 36.3, Day.js 1.11.23, and the Lodash peer range. Validate release manifests and Web Component bundles with the updated Changesets release tooling.
- 3834568: Align TODO contract coverage: diagnose unsupported adornments and duplicate caller slots, preserve later caller overrides, scope cycle ancestry to each form, and guide unpadded months without discarding valid digits. Add native regression coverage across all three renderer families.
- Updated dependencies [a1a5ead]
- Updated dependencies [2caadba]
- Updated dependencies [a1a5ead]
- Updated dependencies [2caadba]
- Updated dependencies [a1a5ead]
- Updated dependencies [2caadba]
- Updated dependencies [b52b1dd]
- Updated dependencies [2caadba]
- Updated dependencies [b52b1dd]
- Updated dependencies [2caadba]
- Updated dependencies [a1a5ead]
- Updated dependencies [a1a5ead]
- Updated dependencies [2caadba]
- Updated dependencies [2caadba]
- Updated dependencies [b52b1dd]
- Updated dependencies [aba358e]
- Updated dependencies [b52b1dd]
- Updated dependencies [2caadba]
- Updated dependencies [2caadba]
- Updated dependencies [a1a5ead]
- Updated dependencies [aba358e]
- Updated dependencies [d4dd92d]
- Updated dependencies [a1a5ead]
- Updated dependencies [a1a5ead]
- Updated dependencies [a1a5ead]
- Updated dependencies [2caadba]
- Updated dependencies [a1a5ead]
- Updated dependencies [2caadba]
- Updated dependencies [b52b1dd]
- Updated dependencies [a1a5ead]
- Updated dependencies [2caadba]
- Updated dependencies [a1a5ead]
- Updated dependencies [a1a5ead]
- Updated dependencies [a1a5ead]
- Updated dependencies [2caadba]
- Updated dependencies [a1a5ead]
- Updated dependencies [2caadba]
- Updated dependencies [d4dd92d]
- Updated dependencies [d4dd92d]
- Updated dependencies [2caadba]
- Updated dependencies [a1a5ead]
- Updated dependencies [b52b1dd]
- Updated dependencies [a1a5ead]
- Updated dependencies [2caadba]
- Updated dependencies [aba358e]
- Updated dependencies [2caadba]
- Updated dependencies [a1a5ead]
- Updated dependencies [b52b1dd]
- Updated dependencies [aba358e]
- Updated dependencies [a1a5ead]
- Updated dependencies [2caadba]
- Updated dependencies [a1a5ead]
- Updated dependencies [2caadba]
- Updated dependencies [b52b1dd]
- Updated dependencies [2caadba]
- Updated dependencies [a1a5ead]
- Updated dependencies [b52b1dd]
- Updated dependencies [a1a5ead]
- Updated dependencies [a1a5ead]
- Updated dependencies [2caadba]
- Updated dependencies [2caadba]
- Updated dependencies [b52b1dd]
- Updated dependencies [a1a5ead]
- Updated dependencies [2caadba]
- Updated dependencies [2caadba]
- Updated dependencies [2caadba]
- Updated dependencies [a1a5ead]
- Updated dependencies [a1a5ead]
- Updated dependencies [b52b1dd]
- Updated dependencies [b52b1dd]
- Updated dependencies [2caadba]
- Updated dependencies [2caadba]
- Updated dependencies [2caadba]
- Updated dependencies [2caadba]
- Updated dependencies [2caadba]
- Updated dependencies [2caadba]
- Updated dependencies [2caadba]
- Updated dependencies [2caadba]
- Updated dependencies [2caadba]
- Updated dependencies [2caadba]
- Updated dependencies [2caadba]
- Updated dependencies [b52b1dd]
- Updated dependencies [2caadba]
- Updated dependencies [a1a5ead]
- Updated dependencies [acc5dfa]
- Updated dependencies [b52b1dd]
- Updated dependencies [b52b1dd]
- Updated dependencies [a1a5ead]
- Updated dependencies [2caadba]
- Updated dependencies [a1a5ead]
- Updated dependencies [a1a5ead]
- Updated dependencies [2caadba]
- Updated dependencies [2caadba]
- Updated dependencies [a1a5ead]
- Updated dependencies [b52b1dd]
- Updated dependencies [a1a5ead]
- Updated dependencies [a1a5ead]
- Updated dependencies [2caadba]
- Updated dependencies [a1a5ead]
- Updated dependencies [a1a5ead]
- Updated dependencies [b52b1dd]
- Updated dependencies [b52b1dd]
- Updated dependencies [21aeafe]
- Updated dependencies [b52b1dd]
- Updated dependencies [a1a5ead]
- Updated dependencies [b52b1dd]
- Updated dependencies [a1a5ead]
- Updated dependencies [b52b1dd]
- Updated dependencies [a1a5ead]
- Updated dependencies [2caadba]
- Updated dependencies [b52b1dd]
- Updated dependencies [a1a5ead]
- Updated dependencies [a1a5ead]
- Updated dependencies [a1a5ead]
- Updated dependencies [a1a5ead]
- Updated dependencies [b52b1dd]
- Updated dependencies [a1a5ead]
- Updated dependencies [a1a5ead]
- Updated dependencies [a1a5ead]
- Updated dependencies [b52b1dd]
- Updated dependencies [b52b1dd]
- Updated dependencies [aba358e]
- Updated dependencies [a1a5ead]
- Updated dependencies [a1a5ead]
- Updated dependencies [2caadba]
- Updated dependencies [b52b1dd]
- Updated dependencies [a1a5ead]
- Updated dependencies [59330a6]
- Updated dependencies [2caadba]
- Updated dependencies [a1a5ead]
- Updated dependencies [b52b1dd]
- Updated dependencies [b52b1dd]
- Updated dependencies [a1a5ead]
- Updated dependencies [2caadba]
- Updated dependencies [b52b1dd]
- Updated dependencies [b52b1dd]
- Updated dependencies [b52b1dd]
- Updated dependencies [b52b1dd]
- Updated dependencies [b52b1dd]
- Updated dependencies [b52b1dd]
- Updated dependencies [aba358e]
- Updated dependencies [aba358e]
- Updated dependencies [b52b1dd]
- Updated dependencies [b52b1dd]
- Updated dependencies [a1a5ead]
- Updated dependencies [a1a5ead]
- Updated dependencies [b52b1dd]
- Updated dependencies [a1a5ead]
- Updated dependencies [2caadba]
- Updated dependencies [b52b1dd]
- Updated dependencies [b52b1dd]
- Updated dependencies [2caadba]
- Updated dependencies [a1a5ead]
- Updated dependencies [b52b1dd]
- Updated dependencies [b52b1dd]
- Updated dependencies [b52b1dd]
- Updated dependencies [a1a5ead]
- Updated dependencies [b52b1dd]
- Updated dependencies [a1a5ead]
- Updated dependencies [2caadba]
- Updated dependencies [78b3900]
- Updated dependencies [b52b1dd]
- Updated dependencies [b52b1dd]
- Updated dependencies [b52b1dd]
- Updated dependencies [2caadba]
- Updated dependencies [b52b1dd]
- Updated dependencies [a1a5ead]
- Updated dependencies [2caadba]
- Updated dependencies [a1a5ead]
- Updated dependencies [a1a5ead]
- Updated dependencies [b52b1dd]
- Updated dependencies [b52b1dd]
- Updated dependencies [b52b1dd]
- Updated dependencies [2caadba]
- Updated dependencies [2caadba]
- Updated dependencies [a1a5ead]
- Updated dependencies [b52b1dd]
- Updated dependencies [b52b1dd]
- Updated dependencies [b52b1dd]
- Updated dependencies [2caadba]
- Updated dependencies [b52b1dd]
- Updated dependencies [2caadba]
- Updated dependencies [a1a5ead]
- Updated dependencies [b52b1dd]
- Updated dependencies [a1a5ead]
- Updated dependencies [aba358e]
- Updated dependencies [a1a5ead]
- Updated dependencies [a1a5ead]
- Updated dependencies [a1a5ead]
- Updated dependencies [b52b1dd]
- Updated dependencies [2caadba]
- Updated dependencies [b52b1dd]
- Updated dependencies [2caadba]
- Updated dependencies [a1a5ead]
- Updated dependencies [2caadba]
- Updated dependencies [b52b1dd]
- Updated dependencies [b52b1dd]
- Updated dependencies [b52b1dd]
- Updated dependencies [b52b1dd]
- Updated dependencies [b4a398a]
- Updated dependencies [a1a5ead]
- Updated dependencies [a1a5ead]
- Updated dependencies [b52b1dd]
- Updated dependencies [2caadba]
- Updated dependencies [a1a5ead]
- Updated dependencies [2caadba]
- Updated dependencies [2caadba]
- Updated dependencies [b52b1dd]
- Updated dependencies [2caadba]
- Updated dependencies [a1a5ead]
- Updated dependencies [a1a5ead]
- Updated dependencies [b52b1dd]
- Updated dependencies [484b093]
- Updated dependencies [2caadba]
- Updated dependencies [b52b1dd]
- Updated dependencies [a1a5ead]
- Updated dependencies [b52b1dd]
- Updated dependencies [a1a5ead]
- Updated dependencies [2caadba]
- Updated dependencies [2caadba]
- Updated dependencies [2caadba]
- Updated dependencies [a1a5ead]
- Updated dependencies [2caadba]
- Updated dependencies [a1a5ead]
- Updated dependencies [a1a5ead]
- Updated dependencies [a1a5ead]
- Updated dependencies [a1a5ead]
- Updated dependencies [a1a5ead]
- Updated dependencies [a1a5ead]
- Updated dependencies [2caadba]
- Updated dependencies [a1a5ead]
- Updated dependencies [b52b1dd]
- Updated dependencies [2caadba]
- Updated dependencies [2caadba]
- Updated dependencies [a1a5ead]
- Updated dependencies [a1a5ead]
- Updated dependencies [a1a5ead]
- Updated dependencies [a1a5ead]
- Updated dependencies [b52b1dd]
- Updated dependencies [a1a5ead]
- Updated dependencies [b52b1dd]
- Updated dependencies [b52b1dd]
- Updated dependencies [2caadba]
  - @chobantonov/jsonforms-svelte@2.0.0
