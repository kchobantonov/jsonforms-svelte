# Migration and release notes for the portable renderer profile

These notes describe the current Svelte packages. They are an authoring and host
migration guide. Use the [renderer capabilities](renderers/README.md) for current support and limits.
Keep the authored schema, UI schema and data separate: a presentation option
does not change the data schema.

## Choosing the Svelte host

| If your application uses                                | Import `JsonForms` from                         |
| ------------------------------------------------------- | ----------------------------------------------- |
| Standard JSON Forms with a custom renderer registry     | `@chobantonov/jsonforms-svelte`                 |
| The Flowbite, shadcn or Skeleton renderer family        | `@chobantonov/jsonforms-svelte-renderer-common` |
| Extended renderers that need action or template context | `@chobantonov/jsonforms-svelte-extended`        |

When migrating a family renderer app, add renderer-common as a direct dependency and update the host import. Keep the renderer and cell registries from your chosen family. In custom renderers that use the extended spec, also import the dispatchers and renderer bindings from renderer-common so nested controls use the same inference and dynamic UI behavior as the root.

```ts
import { JsonForms, expandLocaleFormat } from '@chobantonov/jsonforms-svelte-renderer-common';
```

Date and mask helpers are named exports from the package root. The base package continues to export the standard host, dispatchers, bindings and `UnknownRenderer`. See the [shared renderer guide](../packages/jsonforms-svelte-renderer-common/README.md) for dynamic UI and trusted host inputs.

## Importing shared utilities

Renderer-local forwarding modules for date helpers, schema utilities, styles,
translations and host input parsing have been removed. Import shared helpers
from `@chobantonov/jsonforms-svelte-renderer-common` directly. Import shared grid
types such as `AgGridRendererProps` from
`@chobantonov/jsonforms-svelte-extended`. Family package roots no longer forward
these helpers or grid types. The former `createTranslator` alias is now imported
as `createCatalogTranslator` from renderer-common.

## Configuration and local options

Per-element options remain flat: `options.restrict`, `options.collapsed`,
`options.format` and `options.layout` are examples. Global JSON Forms/core and
established keys remain at the top level of `config`, including `restrict`,
`disableAdd`, `disableRemove`, `showUnfocusedDescription` and
`hideRequiredAsterisk`. Portable extension defaults belong under
`config.jsonformsExtended`; vendor-only options use a vendor namespace. There
is **no** `config.jsonformsExtended.restrict`: move an authored value to
`config.restrict`. A local `options.restrict` can still override it.

```json
{
  "config": {
    "restrict": true,
    "jsonformsExtended": {
      "collapsed": false,
      "group": { "collapsed": true },
      "layoutDefaults": { "gap": 16, "wrap": false, "gridColumns": 16 }
    }
  },
  "uischema": {
    "type": "Group",
    "label": "Details",
    "options": { "collapsible": true, "collapsed": false },
    "elements": []
  }
}
```

The local `collapsed: false` above wins over the Group default. Group, mixed,
accordion and array presentations resolve local collapsed, component default,
shared `jsonformsExtended.collapsed`, then false. Collapsing is runtime state;
it does not mutate the UI schema. Outer panels and array items have separate
expansion state. The installed spec defines `layout.span`, gaps and wrapping;
the renderer uses 16px default gaps.

The option resolver preserves explicit `false`, zero and empty translations.
Local arrays, including `[]`, replace configured arrays. The local
`options.monaco` and `options.agGridOptions` bags replace their configured bags
as units; other portable object bags resolve their documented member options.
Review the [config consumption fixture](../tests/fixtures/spec-conformance/config-consumption.json)
for less common options; removed paths are not aliases.

### Canonical settings

| Behavior                          | Setting                                                                              |
| --------------------------------- | ------------------------------------------------------------------------------------ |
| Template language                 | `config.jsonformsExtended.defaultTemplateLang` or explicit `lang`                    |
| Monaco error publication          | `config.jsonformsExtended.propagateErrors` or local `options.propagateErrors`        |
| Section disclosure                | `config.jsonformsExtended.collapsible` or local `options.collapsible`                |
| Section data indicator            | `config.jsonformsExtended.showDataIndicator` or local `options.showDataIndicator`    |
| Monaco configuration              | Flat `config.monaco` or local `options.monaco`                                       |
| AG Grid configuration             | Flat `config.agGridOptions` or local `options.agGridOptions`                         |
| Editor, grid and split dimensions | Flat `config.width`/`height` or local `options.width`/`height`                       |
| Edit restriction                  | `config.restrict` or local `options.restrict`                                        |
| Minimum item width                | `config.jsonformsSvelte.layoutDefaults.minItemWidth` or local `options.minItemWidth` |

For example, keep a global editor default under flat `config.monaco`
and put a complete replacement in a Control's `options.monaco` when that
Control needs different editor options. The same replacement rule applies to
`agGridOptions`. Do not put the language or JSON conversion choice inside
Monaco's native `options` bag: use the Control's flat `language`/`:language`
and `convertJson` options. `monaco.initActions` runs named Monaco actions after
their language provider registers, with a bounded wait for unavailable actions
that does not keep the initialized editor busy. A local edit or host model
replacement during that wait cancels the late action.
The [renderer capability guide](renderers/README.md)
lists the optional registrations and current limits.

## Renderer selection and data inference

Registry testers select the highest score. The first registered entry wins a
tie, so place a custom entry before a default entry when their testers have the
same rank. Explicit UI choices such as `options.format`, `options.variant` and
`options.table` can change which specialized renderer wins; simply supplying
schema data does not request those presentations. Keep the base and extended
renderer **and cell** registries installed when the form uses their features.

An omitted schema is inferred from the current JSON root, including scalars,
arrays and null. An authored `{}` remains an explicit unrestricted schema.
External data replacement that changes the inferred root type regenerates the
root presentation; ordinary same-type edits retain editor identity. When
inference is undesirable, pass an explicit schema. An omitted UI schema is
generated from the effective schema, with a root Control fallback for
unrestricted or boolean schemas.

Existing authored schema and UI schema remain authoritative: inference only
applies when those inputs are absent. When a specialized renderer is selected,
its finite-choice IDs, object-property keys and collection row identities are
presentation details; they do not replace stored JSON values. Translated
labels are presentation text, so applications should continue to store enum
values and literal property keys unchanged when switching locales.

## Validation and host events

`onchange` still reports `{ data, errors }`. It does not represent pending
renderer-owned validation or all host additional errors. Hosts that gate Save
or Submit should also listen to `onvaliditychange`:

```ts
function handleValidityChange(event: JsonFormsValidityEvent) {
  const canSubmit = event.current && event.valid && !event.pending;
  // Keep this state separate from the latest onchange data.
}
```

The event contains `current`, `errors`, `additionalErrors`, `pending` and
`valid`. `current` is false in `NoValidation`, and `valid` requires current
schema results, no pending work and no schema or additional errors. A change
in validation mode or an asynchronous editor result can emit this event without
a data edit. The framework-native prop `additionalErrors` supplies host errors;
renderer-owned errors are merged through the form-local publication channel.
The extended form also accepts `onhandleaction` and a host `context` for Button
actions. Web Components emit `validity-change` and `handle-action` custom
events; read their typed values from `event.detail`.

## Visible UI changes

Portable horizontal/vertical layouts default to 16px gaps, and horizontal
wrapping is opt-in. Groups use a full-header disclosure trigger and keep the
body mounted while collapsed. Choice cards use a distinct selected border and
keyboard-focus outline; their rich content is inert and remains outside the
accessible radio name. Array and table commands apply the shared confirmation
and restriction policies. Inline field errors may wait for blur, while Group
and Category indicators report current displayable errors immediately.

## Releasing compatible packages

The [release configuration](../.changeset/config.json) lists the public packages in the fixed Changesets group, including renderer-common and the sketch packages. Run `pnpm exec changeset status` to see the proposed release versions for your checkout. The demos and demo-common are private. The changesets include specific notes for field,
collection, composition, editor, host and accessibility changes. Hosts should
rebuild their renderer **and cell** registries with the matching package
versions, migrate removed config paths above, and verify any app-owned shadcn
component copy against the updated native adapter expectations.

## Dependency compatibility

Public packages declare the Svelte peer range `^5.49.2 <5.58.1`, with development
and runtime acceptance tests using 5.54.1. This version emits valid JavaScript
for optional snippet parameters and passes the jsonforms-editor action-timing reproduction. The compiler-floor check covers local
renderer sources and does not certify every upstream UI-library/version combination.

Newer Svelte releases also change action update timing in jsonforms-editor: an
action can receive updated items before their DOM children exist. Keep the
shared development runtime pinned to 5.54.1.

Svelte 5.58.1 through 5.59.2 leave Flowbite row-detail dialogs open after external
row replacement. Keep the upper bound until the whole-row
draft replacement cases in the [Flowbite row-detail tests](../packages/jsonforms-svelte-flowbite/tests/complex/RowDetail.svelte.spec.ts) pass
against a newer runtime.

Skeleton renderers require `@skeletonlabs/skeleton` and
`@skeletonlabs/skeleton-svelte` version `^5.0.7`. Update both packages together.
Calendar announcements use the native localized `valueText` field. Native radio
and card controls follow live container direction for layout and keyboard navigation. Web Components
use the v5 typography tokens, and the obsolete v4 input-color workaround has
been removed. Preset themes update with the package; migrate custom themes and
app-owned classes using the [Skeleton v5 migration guide](https://www.skeleton.dev/docs/svelte/get-started/migrate-from-v4).
Monaco remains on 0.55.1 because 0.56 and later change the exported editor and
worker paths.
TypeScript remains on version 6.

Svelte 5.54.1 uses `esrap` 2.2.3 for its ESM compiler in this workspace. Newer
2.4 printers preserve optional TypeScript markers that this compiler leaves in
its AST, producing invalid JavaScript. Keep the compatible printer constraint
when using this Svelte release; the compiler-floor check exercises the ESM
compiler and validates its generated JavaScript.

Strict declaration checking with this printer also needs
`@typescript-eslint/types`: esrap 2.2.3 references that package without declaring
it as a dependency. The clean packed-consumer check installs it explicitly.

## Lucide Svelte 1 and tailwind-variants 4

The shared catalog now selects `@lucide/svelte: ^1.86.0` and
`tailwind-variants: ^4.1.0`. Native renderer hosts must upgrade their matching
peers together. The fixed release group has a pending major Changeset because
raising these peer requirements changes the native host contract. Standalone
Web Components bundle the upgraded dependencies and retain their existing APIs.

Lucide 1 removed its deprecated GitHub brand icon. The shadcn renderer preserves
that existing glyph in renderer-common’s `githubIconData`, shared by the shadcn
`LucideGithub.svelte` adapter and Skeleton demo. Both use the public Lucide `Icon`
component; the shared data retains the original ISC/MIT notices from Lucide 0.577.0. The `github` icon name, library mapping, SVG geometry and forwarded
attributes remain covered by a browser regression test. Other icon import paths
are retained, and synchronized shadcn UI sources are unchanged.

Tailwind-variants 4 changes merge configuration, empty return values and type
inference; see the [upstream migration guide](https://github.com/heroui-inc/tailwind-variants/blob/main/.docs/migrations/v3-to-v4.md).
The current synchronized UI recipes use the ordinary `tv` and `VariantProps`
exports and do not use the removed parse hook or moved custom merge configuration.
An upgrade comparison of all 18 normal/sketch recipes exercised 376 default,
variant and conflicting-class combinations against 3.3.1 and 4.1.0; every generated
class string was identical. This comparison supplements component and packaged
consumer checks and does not claim exhaustive equivalence of the two merge engines.

The editor must adopt a published release containing these peer changes before
switching its own Lucide and tailwind-variants catalog to the new majors. Do not
force the new versions into the previously published 1.0.2 renderers through peer
exceptions or dependency overrides. Local tarball validation can verify the
coordinated upgrade before publication without committing local artifact paths.

Web Component production builds explicitly replace `process.env.NODE_ENV` at
build time. Tailwind-variants 4 uses that expression to select debug behavior;
Vite library mode otherwise preserves it and a standalone browser has no Node
`process` global. The shared build-only plugin removes that dependency without
adding a global shim or changing native/component-test environments. Packed and
standalone consumer tests check module initialization before waiting for custom
element registration, so import errors fail promptly instead of hanging.

The local editor rehearsal found an independent adoption blocker in this working
tree: `@chobantonov/jsonforms-svelte` no longer exports `horizontalLayoutWidths`,
which the current editor's drag-zone sizing still imports. The pending portable
layout model is not a drop-in replacement for that legacy 12-column helper.
Do not switch the editor's registry versions solely to pick up these dependency
majors; migrate and verify its layout integration separately. The isolated peer
check also required the new renderer-common package, Day.js >=1.11.23,
Maska >=3.2.2 and Bits UI >=2.20.0. The editor retains its working published
renderer dependencies until both that migration and a compatible release exist.

## Framework helper and packaging compatibility

The additional dependency review selects Svelte Toolbelt 0.13.0,
Runed 0.37.1, and `@sveltejs/package` 3.0.3. Workspace development now requires
Node `^22.22.0`, matching Chokidar 6's engine requirement. The existing CI pin
22.23.3 already meets it. TypeScript remains 6 and Svelte remains 5.54.1.

Toolbelt 0.13 requires Svelte >=5.31.0. Its [0.12 changes](https://github.com/huntabyte/svelte-toolbelt/releases/tag/v0.12.0)
move box accessors and markers to prototypes; current UI consumers access
`current` and use supported helper APIs rather than inspecting own properties or
symbols. Third-party Bits UI and Toolbelt dependencies retain their declared
internal helper versions; no overrides force them onto an unsupported minor.
Runed 0.37.1 is the last Kit-2-compatible release line. The latest 0.38 requires
Kit 3, so it is not selected for this workspace.

Svelte Package 3 reads packaging aliases differently from the Kit 2 packaging
flow. Replacing 34 internal `$lib` imports across 23 library source files with
equivalent relative imports preserves portable output. The generated files for
all ten native/helper package output directories match the pre-upgrade build
byte for byte. Consumer-provided `@jsonforms-svelte-shadcn-ui` aliases remain
unchanged, and synchronized UI sources are not customized by this migration.

Kit 2.70.4, adapter-auto 7.0.1, and adapter-static 3.0.11 are the latest compatible
Kit 2 lines. Kit 3.4.1 requires Svelte >=5.57.1 and TypeScript 6; the current pin
is 5.54.1. Adapter-auto 8/9 and adapter-static 4 require Kit 3. Adopting that
framework stack also needs resolution of the Kit-2 peers in the supported
Runed 0.35/0.37 dependency graph. A Node version increase alone does not resolve
those framework contracts. See the [Kit 3 metadata](https://registry.npmjs.org/@sveltejs/kit/3.4.1),
[adapter-auto metadata](https://registry.npmjs.org/@sveltejs/adapter-auto/9.0.0),
[adapter-static metadata](https://registry.npmjs.org/@sveltejs/adapter-static/4.0.1),
and [Runed 0.38 metadata](https://registry.npmjs.org/runed/0.38.0).

All fourteen public packages remain in the same fixed Changesets group. The
pending publishable release plan assigns 2.0.0 to every member. Private demos
and development packages may appear in status output with type `none`; they are
not published and do not need that public version number. This group is
independent from the editor repository's own fixed release group.

The dependency review also removes the old global Lightning CSS override. Tailwind
4.3.5 declares Lightning CSS 1.33.0, whereas older Tailwind releases use 1.30.2.
Let each release resolve its own declared compiler dependency instead of forcing
an incompatible version into newer Tailwind builds.

The installed-manifest audit also removes the obsolete global Jiti pin: Tailwind
4.3.5 requires Jiti ^2.7.0. The existing AJV Formats 3 override is retained.
Although JSON Forms core declares AJV Formats ^2.1.1, using 2.x breaks the
renderer helper's offset-time-bound parity with schema validation, as covered
by `tests/formats/temporalOptions.spec.ts`. This is an existing, test-backed
compatibility exception; it does not claim that the upstream package's declared
range includes version 3. Keep that regression case when revisiting the override.
