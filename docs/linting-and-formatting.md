# Linting, formatting, and verification

The workspace uses Vite+ from the workspace catalog.
Vite/Vitest commands and imports use Vite+; the pnpm catalog pins its Vite alias
and matching Vitest/browser/coverage packages. Library output still uses
`svelte-package` and `publint`; type checks still use `svelte-check` and TypeScript.

Oxfmt owns repository formatting. Oxlint owns ordinary JS/TS linting, including
integration tests and tooling. ESLint remains scoped to `.svelte`, `.svelte.ts`
and `.svelte.js`, preserving Svelte-aware script, template, accessibility and rune
checks that Oxlint cannot replace. Shared fallback configuration lives in
`scripts/eslint-config.js`, with each package's own Svelte config and TS root.

The root `vite.config.ts` defines package/app JS/TS rules and preserves the
shadcn exceptions. Advisory categories and rule exceptions are configured explicitly in that file. Vite+'s generic type checking is disabled because it does not replace
SvelteKit-aware `svelte-check`; `pnpm check` remains mandatory.

## Source and test layout

In [renderer-common](../packages/jsonforms-svelte-renderer-common/src/lib), group shared code by renderer concern. For example, collection components and helpers live in `src/lib/collections` and their tests live in `tests/collections`. The [extended package](../packages/jsonforms-svelte-extended/src/lib) follows the same pattern for features such as color, file and Monaco. Keep package exports in `src/lib/index.ts` so consumers can import from the package root when files move. Production browser journeys that exercise multiple packages live in [tests/demos](../tests/demos).

## Commands

| Command                                              | Scope                                                                              |
| ---------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `pnpm lint`                                          | Tooling and all workspaces, including integration tests.                           |
| `pnpm check-format`                                  | Repository formatting, excluding generated output and copied native UI components. |
| `pnpm format`                                        | Apply formatting.                                                                  |
| `pnpm fallow`                                        | Show the full code-health inventory.                                               |
| `pnpm fallow:report`                                 | Save a JSON report to `.fallow/report.json`.                                       |
| `pnpm fallow:audit --base origin/master`             | Check findings introduced since the base branch.                                   |
| `pnpm check`                                         | Workspace type checks, including strict TypeScript integration tests.              |
| `pnpm test`                                          | All workspace unit, component, demo wrapper and integration suites.                |
| `pnpm test:shadcn` (also `flowbite`, `skeleton`)     | One renderer set: base, extended, Web Component, demo and integration cases.       |
| `pnpm --filter <package-name> test <file> -t <name>` | Select tests using the workspace runner's ordinary filters.                        |
| `pnpm build:pages`                                   | All libraries, demos and aggregate Pages shell.                                    |
| `node scripts/pack-release.mjs`                      | Prepare and validate release artifacts after building.                             |

See [integration test instructions](../tests/README.md) for artifact prerequisites
and examples of focused runs. Tests live in TypeScript test files; CI uses the same
workspace test command as local verification.

Fallow uses the project-local version in the lockfile. Its [configuration](../.fallowrc.json)
keeps copied Shadcn UI trees in the import graph while hiding findings within those
upstream-owned files; pinned upstream audits review their contents. Explicit source entries
represent the published package exports, which point to `dist` in the manifests. The
`jsonforms-svelte-renderer-common` entry exposes the shared temporal utilities.
Fallow can flag shared renderer components as unrendered when renderer packages consume
them through the public package export. Check renderer templates for uses before removal.
The Web Component test pages
load bundles emitted by Vite, so their exact bundle specifiers are excluded
from unresolved-import checks. The sketch test page must reference the sketch
bundle name.
Extended cell packages retain their public semantic cell names even though
they resolve to the same dispatch component. Fallow reports those aliases. Renderer registration files likewise use `entry`
as a local export name and import it under a distinct name in each barrel.
The pull-request CI job runs `fallow:audit` against the PR base commit and fails on newly
introduced error-severity findings. Use `pnpm fallow` to inspect the full inventory; existing
findings can make that command exit nonzero. The JSON report and analysis cache are local,
ignored artifacts.

For dependency reviews, check Fallow's unused-dependency results against build
inputs before removing a package. The demo Web Component dependencies provide
`dist` files to `vite-plugin-static-copy`; they have no TypeScript import.
Shadcn's copied UI trees use `clsx`, `runed`, `svelte-toolbelt`, `tailwind-merge`
and `tailwind-variants`; their imports remain visible to Fallow. The four demo
Web Component dependencies are exact Fallow exceptions because Vite copies their
bundles through path strings. Manual packed-consumer and source-provenance scripts
are support entries. CSS
`@import` and `@plugin` entries belong in build-time dev dependencies when
their output is bundled. Package ESLint configs import the shared root config,
so only the root manifest needs `globals`.
Web Component packages publish bundled JavaScript and self-contained declarations;
their source libraries are build-time dev dependencies. Demos keep a runtime
dependency on the corresponding Web Component so the static-copy step can read
its `dist` directory.

Run `pnpm exec vp lint .` for ordinary JS/TS and `pnpm lint:svelte` for the
Svelte fallback. Package `lint` scripts run formatter, Oxlint and Svelte ESLint.
`pnpm check-format` / `pnpm format` use Oxfmt. Root `vite.config.ts` owns format
settings and generated/copied-source exclusions; package `.prettierrc` files and
standalone Prettier dependencies have been removed. CI keeps the same root gates.

## Rules and exceptions

Recommended semantic, accessibility and Svelte rules remain enabled. TypeScript
checks undefined names in TS/Svelte; plain JavaScript retains ESLint's `no-undef`.
Playwright harness files explicitly allow browser globals used inside `evaluate`
callbacks. The base shadcn package retains its existing open-ended JSON Schema and
component-prop typing exception. Other packages keep their existing stricter
`no-explicit-any` behavior. Reusable shadcn Button components retain the existing
app-route-resolution exception.

Unused-variable checks allow destructured properties that are deliberately excluded
from a forwarded rest object (`ignoreRestSiblings`). Other unused bindings are still
reported. Effect dependency reads use `void` so first-run guards and asynchronous
callbacks retain their subscriptions. Monaco's temporary ancestor set and AG Grid's
memoization maps have line-scoped reactivity exceptions: they do not represent UI
state, and reactive cache writes would invalidate the derived computations that
populate them. Pending detail-dialog edits also use an imperative registry: adding a
flush/cancel callback does not change rendered state. The unused dispatch generic in
the core hook retains its existing public type-argument position. Both exceptions
are scoped to their declarations. Group collapse state and Flowbite/Skeleton additional-property editors use scoped
state/effect synchronization exceptions. Their group renderers retain the public
`children` prop with a line-scoped unused-prop exception and handle body content
through their existing layout integration.
Flowbite's tree DOM-reference map is used by focus handlers only. Its match map is
rebuilt by a derived computation. Both retain plain maps with scoped reactivity
exceptions because map mutations are not independent rendering inputs.

Skeleton's example sidebar uses a hash-relative `goto` target so navigation works in
standalone and embedded demos. Its line-scoped route-resolution exception preserves
that behavior; Pages navigation tests cover relocated hosting.

Generated builds, dependencies and coverage are excluded from lint. Copied native
UI files remain linted but are excluded from the root formatting command; compare
and normalize those through the pinned `shadcn:check`/sync workflow. Handwritten
renderer adapters remain included.

Oxfmt retains two spaces, single quotes and 100 columns. Its Svelte formatter is
enabled with the installed Svelte compiler; Oxfmt currently bundles a Prettier-backed
markup formatter internally. Tailwind sorting remains enabled only for packages
that previously configured it. Copied native UI remains excluded from formatting.
Inventory generation and upstream shadcn normalization use `vite-plus/fmt`, check
format errors and preserve the read-only default of upstream comparison.

Official references: [Vite+ migration](https://viteplus.dev/guide/migrate),
[Oxfmt language support](https://oxc.rs/docs/guide/usage/formatter/language-support),
[Oxlint compatibility](https://oxc.rs/compatibility), and
[Svelte ESLint setup](https://svelte.dev/docs/cli/eslint).

## Renderer option types

Flowbite and Skeleton expose `AppliedOptions`, `MaskTokenOptions` and `VendorProps`.
Directly consumed options are typed; extension keys remain `unknown`. Vendor paths
still forward their existing property bags. Consumers inspecting a vendor field can
narrow it or use `VendorProps<Pick<ComponentProps<typeof NativeComponent>, 'field'>>`
when its native component is known. These types do not validate configuration at
runtime or change merge precedence. The legacy temporal boolean `mask` option and
Maska mask form remain separate uses of the same option; the string-mask adapter
retains its existing forwarding behavior.

CI runs the full workspace type gate after the dependency-ordered build. Workspace
package exports point to `dist` declarations, which a fresh checkout does not yet
have; each package build still runs its own Svelte check before bundling.

## Svelte compatibility

Public Svelte peer ranges come from `catalogs.peers` in the workspace catalog.
Check the package manifests and lockfile when selecting a runtime version.
[Workspace catalog](../pnpm-workspace.yaml)

`pnpm check:svelte-minimums` compiles library Svelte components and rune modules
with compiler versions resolved from package peer ranges and the workspace
catalog. The gate checks explicit caret minimums before compiling. This compiler check does not establish browser or peer-dependency
compatibility. Packed native consumers exercise package exports and runtime edits
with the selected Svelte version. [Compiler gate](../scripts/check-svelte-minimums.mjs)

`pnpm audit:spec-examples` checks that the demo adapters match the installed `@chobantonov/jsonforms-extended-spec@1.1.1` catalog and that no canonical fixture files remain in demo-common. Pass `--source <directory>` to audit another spec source. The demo and tests use the version locked in `pnpm-lock.yaml`.

## Focused development checks

Batch related fixes, then run the affected tests and package checks. Use the package's `prepack` script when a consumer needs refreshed library output without a production demo build. Do not call `svelte-package` directly for shadcn packages: their scripts set `SHADCN_PRESERVE_UI_IMPORTS=true`, preserving consumer UI aliases.

Run focused production journeys from `tests/demos` through the integration
workspace, using the file and test-name filters described in its README. Refresh
affected library output before starting a development server. Web Component
checks require refreshed bundles and demo copies of those bundles.

Full demo matrices and packed-consumer checks remain integration and final acceptance gates. A passing development-server scenario does not replace production packaging evidence.

## CI and release gates

CI uses the Node version in `.node-version` and installs the frozen lockfile with
Vite+. Library and demo builds use Vite Task caching and workspace dependency
ordering, with two concurrent builds. SvelteKit type checks run after the build
has generated dependency declarations. Demo artifacts are built before browser
journeys that serve those artifacts.

`pnpm test:release` checks public-package policy, pending changesets, packed
manifest rewriting and Changesets versioning in temporary fixtures. Private demos
and support packages are excluded from releases. Publishing runs these tests and
validates tarballs before Changesets publishes the fixed public-package group.

The release workflow pairs Changesets CLI 3 with `changesets/action@v2` and its
hyphenated inputs. The action passes `CHANGESETS_OUTPUT` through the custom
publish script to detect published packages and creates their tags and GitHub
releases itself. Action v1's stdout detection is incompatible with CLI 3: npm
publishing can succeed while GitHub releases are skipped. If this happens,
backfill the missing package tags and releases at the original publishing commit
using each package's versioned changelog entry. Do not bump or republish the npm
packages to recover GitHub metadata.

`pnpm test:packed` exercises Web Components extracted from release tarballs.
`pnpm test:standalone` runs the same browser acceptance against the built `dist`
trees, including the sketch host. `JSONFORMS_PACKED_ARTIFACTS` reuses a validated
tarball directory for packed tests.

`pnpm test:coverage` selects only non-private packages declaring a `test:coverage`
script and invokes their dedicated coverage commands with V8
coverage and per-test reporting,
and a 90-second test budget for instrumented native-control renders.
Shared test configuration limits workers to two; browser component files remain
serial within each library project. Library and Web Component tests resolve public
Svelte workspace imports to original source. Coverage includes each tested package
and its transitive public workspace dependencies, including unexecuted source;
consumer tests can therefore credit shared controllers and components. The package
runs remain sequential to bound browser and Vite server memory. Coverage excludes copied native UI trees,
matching the ownership boundary used for the React reports. `pnpm merge-report`
merges public-package LCOV files into `coverage/lcov.info` with repository-relative
source paths, combining shared-source hits into one record per file and ignoring
private-package reports even if left over from an earlier run.

The coverage command then runs the integration tests under root `tests/`.
Use `pnpm build:coverage` first to build production
bundles from original public workspace source with source maps. Integration
browser helpers collect Chromium V8 execution ranges when
`JSONFORMS_INTEGRATION_COVERAGE=true`; the integration reporter combines ranges
for each bundle, maps them to original source, and retains only public package
files. Root Node integration coverage uses the same public-source boundary.
Copied UI trees, `apps/` and private `demo-common` source remain excluded.
`pnpm merge-report` includes both integration reports from `tests/coverage/`.
Packed tests still require validated release tarballs, as described above.

CI runs `pnpm test:coverage --packages-only` and the root integration command in
separate steps, collecting packed and standalone browser coverage too. This avoids
running those suites twice. Private `demo-common` and demo app tests continue to
run separately without coverage. CI uploads the reports and submits the merged
result to Coveralls. Superseded
Pages CI runs are cancelled; release runs retain their serialized queue.

Packed and standalone browser tests stage one renderer family at a time and
remove its extraction after its checks finish. All four families are still
exercised; this bounds temporary extraction space to one bundle instead of four.

## Canonical coverage maps

Each public source file's owning package report defines the merged executable
line, branch and function maps. Run every public-package coverage suite at the
same source revision before merging; missing owner maps fail the merge. Consumer
packages contribute line hits and contribute branch/function hits only when the
full corresponding map matches the owner. Different Svelte compilation modes
can produce incompatible maps even between package suites.

Browser and Node integration reports supplement existing canonical executable
lines only. They cannot invent new denominator entries from generated code or
source-map offsets. Complete integration branch/function maps remain available
separately in `tests/coverage/*.info`, JSON reports and CI artifacts. The merge
logs unmapped generated lines and incompatible consumer maps. Existing uncovered
package branches remain counted; no threshold is reduced. Compare Coveralls
percentages only between reports using the same canonical-map policy.

Use `pnpm build:coverage` for coverage checkpoints. It builds libraries and demos
with source coverage maps and task caches disabled, then assembles the Pages
shell. Replaying a regular-build cache can otherwise restore relative maps that
the integration collector cannot attribute to public source. CI uses this same
command. Normal development builds retain their cache behavior.
