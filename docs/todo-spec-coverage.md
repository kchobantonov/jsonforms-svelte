# Spec-backed TODO coverage audit

Reviewed on 2026-12-03 against the consumed extended spec 0.3.0. This review
covers both repositories' TODOs. Requirements come from that release; future
visual/editor proposals are not promoted into runtime requirements by a TODO.

## Contract and implementation map

| TODO concern                                    | Contract                      | React changes/evidence                                                                                                                                                                                                                                                                            | Svelte evidence                                                                                                                 |
| ----------------------------------------------- | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Numeric integrity, step and bounds              | §18.19 numeric parsing        | Shared complete-text policy used by native controls and cells; fractional integers, unsafe values and overflow never substitute another number; explicit/multipleOf/fallback steps, exclusive bounds and restrict covered by `todoControlContracts`.                                              | Existing `NumericContract`, numeric-cell and grid numeric suites through all three native families.                             |
| Unicode length, composition, blur               | §18.4, §18.28                 | Shared composition/debounce policy, code-point limits and clear cancellation; native text, multiline, password, autocomplete and shadcn cells use it. `todoControlContracts`, debounce lifecycle tests.                                                                                           | `TextEditing`, `TextCellEditing`, `ConfigTextBasics`, `StringMaskControlRenderer` through all three families.                   |
| Requiredness versus visual star                 | §15, §18.28                   | Required state is bound independently at the actual native editor and delegated cell path. Ordinary and table-cell cases cover hidden markers.                                                                                                                                                    | Existing scalar/cell contract, readonly and temporal native suites. Screen-reader announcement remains manual verification.     |
| File filters and validity ownership             | §18.18.4                      | UI accept including empty wins; restrict:false accepted size errors use the existing owner store, now shared by base file controls. Reads are abortable and scope-checked; cancel/clear invalidate stale completions. Native extended command/ownership tests and existing file/cell/grid suites. | Existing scalar/file-array/cell/grid suites cover accept, size ownership, host errors, cancellation and pending command policy. |
| Duration drafts and quantities                  | §18.18.2                      | Invalid text and component drafts remain local and block consumption. Exact safe integer quantities; Apply does not normalize untouched spelling. Native duration/picker and command tests.                                                                                                       | Existing duration scalar/cell/grid suites cover drafts, Apply/Cancel, large quantities and pending commands.                    |
| Temporal options and invalid text               | §18.19 temporal options       | Editable shadcn text; localized hints, clearable, masks, action staging and full commit-time bounds. Antd preserves impossible/incomplete text instead of native mask normalization. `todoTemporalContracts` plus picker interactions and bounds suites.                                          | Existing native temporal parsing/constraints/range/config suites. Added unpadded-month mask regressions in all families.        |
| Config precedence and compound bags             | Config-consumption inventory  | Shared merger replaces arrays and monaco/agGridOptions as units; adopted by base adapters/grid.                                                                                                                                                                                                   | Existing common merger already enforces this policy.                                                                            |
| Collection bounds, headers, summary suppression | §15.4, §18.8–10               | Native table and shared selection guards, generated header translation, descendant-only summary suppression in table/grid. Existing array/collection/grid tests retained.                                                                                                                         | Existing collection and grid option suites. Paging, selection and row detail have separate tests.                               |
| Object errors                                   | §15.4                         | Direct minProperties and rejected-property messages at the owning object boundary; updated both native object suites.                                                                                                                                                                             | Existing native object boundary suites in all families.                                                                         |
| Commands and combined validity                  | §18.4                         | Root actions flush committable edits before reading data and stop on unresolved drafts/reads. Nested pending scopes aggregate with per-editor updates. `ExtendedJsonForms.onValidityChange` reports errors/additionalErrors/pending independently of data changes.                                | Existing combined validity and consuming-action infrastructure; native extended suites exercised.                               |
| Template diagnostics and cycle scope            | Template/Slot, §21            | Missing/duplicate registry diagnostics, first registry match; caller duplicates diagnose and later child wins. Named expansion guards scoped by form and exact data path. Literal own slot names.                                                                                                 | Existing registry/cycle diagnostics retained; caller duplicate and independent-form ancestry regressions added.                 |
| Adornments                                      | Adornment capability contract | Unsupported variants report capability gaps. Existing adornment tests retained.                                                                                                                                                                                                                   | Added native unsupported-capability tests in all three families.                                                                |

Test names above describe executable renderer suites. Spec conformance vectors
are portable acceptance descriptions, not executable adapter tests.

## Work that remains open

- Real-browser geometry, RTL/narrow hosts, themes, tooltip/focus behavior and
  screen-reader output need manual/browser acceptance. DOM attributes alone do
  not certify these results. Distinct readonly presentation is capability-specific;
  mutation protection is required even where a widget uses disabled presentation.
- §15.7 filters inline Control text by touch; Group/Category structured indicators
  remain independent. Suppressing every untouched container error is not required.
- `contains` requires array-level feedback; richer matching-item highlighting and
  explanation, `not` explanation, dedicated boolean-false presentation, graphical
  authoring, writeOnly summaries and explicit default/example actions remain the
  spec's visual/design backlog. Validator support alone does not prove those UIs.
- Remote choices, timezone selectors, interpolation beyond supported text
  boundaries, asynchronous analysis policy and general host submit integration
  need settled designs. Current pending-edit integration does not promise a
  universal submit API or cancellation of arbitrary host work.
- Tuple scope resolution retains the upstream workaround. External references,
  nested identifiers and literal mixed-tree keys need their own end-to-end evidence.
- These focused checks do not certify all-suite stability, arbitrary date-token
  dialects, browser performance or every keyboard/overlay combination. React
  guided masks support numeric date/time tokens and bracket literals; named or
  custom token formats use unmasked entry with a capability diagnostic.

## Validation record — 2026-12-03

- React: a full sweep ran 442 files/4,175 tests. It initially passed 4,160;
  all 15 failures were corrected and the six affected files passed together
  on rerun (64 tests). This was the initial audit; the later TODO cleanup
  verification is recorded below.
  Additional final runs passed native input/object boundaries (88), template/
  temporal/pending-store cases (25), native picker/cell cases (47), combined
  validity/ownership (13) and config/ownership cases (11). These runs overlap;
  their counts must not be summed as unique coverage.
- Svelte: all three native families passed the numeric/readonly/temporal/object
  suites (135/137/140 tests), extended scalar/cell/grid/duration/file suites
  (85/83/83), text/mask/adornment suites (77/74/74), and collection/pre-touch/
  field-presentation suites (90 each). Named-template cases passed (8), as did
  independent-form cycle-boundary cases (2). These are focused suites, not a
  whole-monorepo Svelte test run.
- Both repositories: library builds, required lint/format checks, release-tooling
  tests, tarball validation and packed/standalone browser-consumer smoke checks
  passed. Svelte's complete workspace type check passed after declarations built.
- Both Fallow dead-code and duplication checks are clear. The React audit against
  `aa4f7e2959eda2c835b91d951d7f130c9f90c486` passes with warnings; inherited
  complexity and warning-level findings remain. Svelte's full health report
  still reports 238 findings at/above error severity; its JSON report command
  does not enforce that gate. Svelte's audit against HEAD passes with zero
  introduced findings. Do not describe either repository as warning-free.
- React lint retains 13 existing warnings in conditional/dynamic helpers and
  earlier conditional/retained-pane tests. Svelte builds/checks retain existing
  state-capture and widget accessibility warnings. Bundling/publint warnings
  remain, including React's static/dynamic locale-import overlap added by the
  localized temporal presentation.
- Spec: 220 Node tests, 89 TypeScript tests, example validation (51 examples,
  213 documents, 7 schemas) and packed-consumer checks passed. Added behavior
  vectors describe portable acceptance; validation does not execute renderer UI.

The consumed spec version remains 0.3.0. Source guidance updates and changesets
are pending; no release, dependency upgrade or commit is part of this audit.

## TODO cleanup follow-up

Completed checkboxes and broad unproven gap claims have been removed from both
TODO files. [Runtime capability notes](runtime-capabilities.md) retain each
remaining entry's disposition, the installed tuple workaround, reference limits
and the executable proof. New React native regressions reproduce and cover
literal-key selection/edit/rename, prototype-like schema keys, separately readonly
checkboxes, cancellation at delayed delivery and isolated configuration. Svelte
already implemented these protections; five additional native cases pass per
family, alongside 62 existing readonly/tree/reference cases per family.

The conditional authoring contract explicitly excludes inference inside
anyOf/oneOf/not/contains. Those old TODO prompts were not missing accepted runtime
behavior. Richer visual treatments, graphical authoring and host API proposals
remain in the design backlog; structured validation remains mandatory.

Follow-up validation completed successfully:

- React: the uninterrupted full suite passed all 445 files and 4,191 tests.
  The subsequent own-property helper extraction also passed the focused mixed/
  native suites (98 tests). Library builds and refreshed packed/standalone
  Antd and shadcn browser consumers passed.
- Svelte: the additional readonly/tree/reference checks passed 62 existing tests
  and five new regression tests per native family. The final affected-package
  type check found no errors; existing Svelte warnings remain.
- Repository lint/format checks passed. Both dead-code and duplication checks
  are clear. The React change audit passes with warnings; the Svelte change
  audit has no introduced findings. The inherited health-report findings above
  remain and are not evidence of warning-free repositories.

## Group and diagnostic ownership verification — 2026-12-04

- React: 42 files / 419 tests passed across conditional discovery/projection,
  dynamic resolution, layouts, native adapters and splitter boundaries. The
  strengthened composition-draft cases also passed in both native families
  (12 cases); these overlap the larger run and are not additional unique tests.
- Svelte: six native suites passed 65 Flowbite, 66 Skeleton and 67 shadcn tests.
  The strengthened composition-draft cases passed six tests per family. Group
  body identity already held in Svelte; its displayed inherited messages and
  stripped core readOnly aliases needed fixes. Existing recovery assertions now
  count the conditional diagnostic code, independently of renderer warnings.
- React library builds, Svelte common packaging, workspace and affected-package
  type/component checks passed. Required lint, formatting, dead-code and
  duplication checks passed; existing warnings and inherited health findings
  remain as described above. No broader all-suite or browser certification is
  implied by these focused checks.
- Spec: 220 Node and 89 TypeScript tests passed; example validation passed for
  51 examples, 213 documents and seven schemas. New behavior vectors specify
  acceptance targets; they are not renderer UI execution by themselves.

## Spec 0.4.0 and coverage-map verification — 2026-12-04

The workspace catalog and lockfile now consume published spec 0.4.0. Earlier
version statements in this audit describe their original review dates.

- All 14 public-package coverage suites passed across batches: 876 files and
  7,937 tests. This includes a new sketch-outline lifecycle browser suite.
- The canonical merged report contains 24,182 executable lines and 20,090
  branches: 22,858 lines and 15,752 branches covered (87.21% combined). Production
  integration reports supplement known lines without adding synthetic branches.
  This locally generated percentage is not a new hosted Coveralls result.
- Own-package coverage patterns now match Vitest 5 relative paths. Coverage
  builds bypass task caches so restored ordinary source maps cannot silently
  empty production browser coverage. Regression tests cover both cases.
- All 62 release-tooling tests, workspace checks, release tarball validation and
  packed/standalone Web Component checks passed. Coverage libraries and all
  four demos were rebuilt uncached; disk exhaustion required recovering the
  demo stages serially. Native coverage suites were also rerun after cleanup.
- The published catalog audit passed for 51 examples. Node integration passed
  198 tests. The conditional-template-slots journey passed all 12 combinations
  of three renderer families, two locales and native/Web Component hosts.
- Required lint, formatting, dead-code and duplication checks passed. Existing
  Svelte warnings and inherited health-report findings remain; the change audit
  introduces no findings. These checks do not certify every demo journey.

## Group migration to spec 1.0.0 — 2026-12-04

The workspace now consumes published spec 1.0.0. Group regions are selected from
direct `elements` children by `slot`; former Group-level region fields are ignored.
See [Group slots and migration](renderers/group-slots.md) for examples and migration steps.

All three native families execute first-slot ownership, indicators across all regions,
region visibility, localized nested headings and editor-continuity checks. All
three extended families execute registered Template name/slot independence.
Conditional projection and dynamic traversal use the ordinary `elements` tree;
generic filtering provenance preserves placement without overriding replacement
children supplied by a dynamic overlay.

The canonical conformance snapshot and its hashes now match the published 1.0.0
release (80 behavior vectors). Snapshot retention does not execute all vectors;
the native suites execute their selected canonical cases and the Group contracts
above. The config inventory includes the already implemented dynamic and Label
span settings. The example audit uses all 51 published examples without copying
them into the demos.

Relevant suites, library builds, workspace type/component checks and packed/
standalone consumers passed. Repository lint, formatting and Fallow dead-code/
duplication checks passed. The change audit introduces no findings. Inherited
Svelte warnings and the full health-report findings remain.

The all-region indicator follow-up supersedes published 1.0.0's body-only rule.
Fields in the cover, header and footer now participate alongside body fields;
presentation-only Labels and images do not. Tests cover empty, invalid, valid
and cleared values in all six placement cases, including an unknown `body` slot.
The retained conformance snapshot still records published 1.0.0; local executable
cases cover this newer clarification. The spec source contains the clarified
rule, acceptance vector and footer-field example. The dependency remains 1.0.0
pending publication of the clarification.
