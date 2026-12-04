# Runtime capability boundaries

This records capability limits and verification evidence, not a list of missing
features inferred from broad acceptance questions. The consumed contract is the
extended spec 1.0.0.

## Remaining TODO investigation

| Previous TODO                            | Finding and disposition                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Literal mixed-tree keys                  | React native tests reproduced selection of nested `a.b` instead of literal `a.b`, loss of empty segments, and a readonly checkbox still enabled. Literal node editing now isolates the actual selected value, rebundles local schema references and writes through literal segments. Native tests also cover rename with dotted/space-bearing names. Svelte already preserves literal paths; its existing command tests and the new imported-key cases verify that behavior.                             |
| Readonly presentation                    | Mutation guards are mandatory. React Antd checkbox/toggle/choice/slider/OTP/formatted input paths now guard separate readonly state. Text/password/numeric entry retains readonly presentation and suppresses clear. Controls without a native readonly affordance use disabled presentation; this is an explicit capability limit. Svelte's ConfigReadonly and NativeReadonly suites passed in Flowbite, Skeleton and shadcn.                                                                           |
| References                               | React supports the local JSON Pointer reference forms exercised by its fixtures; its unresolved-local-reference/NoValidation test preserves data and displays the missing-renderer diagnostic. Do not infer support for registered external resources, anchors or nested identifier bases from AJV support. Svelte's SuppliedReferences/NestedIdReferences suites execute its broader integration support, including diagnostics and recovery. Neither implementation implicitly fetches remote schemas. |
| Conditional alternatives                 | The published conditional-fields contract limits discovery to if/then/else, allOf and Draft-07 dependencies. It explicitly does not infer fields inside anyOf/oneOf, not or contains. Removing a broad alternative-discovery TODO does not claim such inference was implemented. Template/Slot placement and reference-scope regressions remain executable coverage in each project.                                                                                                                     |
| Tuple core resolution                    | The installed core's schemaMatches/schemaSubPathMatches still special-case object scopes. The existing tuple re-rooting workaround remains necessary and tested. It is an implemented compatibility measure, not an unimplemented renderer feature. Remove it only after adopting a core fix and rerunning tuple regressions.                                                                                                                                                                            |
| Contains/not/false presentation          | Spec §§18.8–10 require discoverable structured validation, including empty arrays and errors with no input. Dedicated contains matching badges, not editors and boolean-false widgets are not required. Reliable validator-aware deletion matching is capability-specific; do not guess matches or silently remove invalid data. Their richer visual/authoring treatments stay in the spec roadmap.                                                                                                      |
| Browser/accessibility/performance review | General RTL/theme/geometry/screen-reader and sustained-load checklists do not demonstrate a defect. Component/browser checks are evidence only for the exercised interactions. No broad browser, screen-reader or arbitrary large-form certification is claimed. A concrete regression belongs in TODO with its fixture and failing expectation.                                                                                                                                                         |

## Explicit limits

- Disabled presentation is used for widgets lacking a distinct native readonly mode.
  An enabled state must never authorize a write to an effectively readonly value.
- Literal isolated editors validate their own subtree. Global error navigation,
  absolute root-data expressions and registered UI-schema rules across the isolated
  boundary need explicit support; they are not inferred from ordinary nested editing.
- The installed React core's default validator (`addUsedSchema: false`) cannot
  compile an anonymous root that refers to bare `#`; provide a root `$id` for
  that recursive form, as the published recursive fixture does. This is a
  validator integration limit, not permission to strip references or edit an
  unresolved fragment as unconstrained data.
- Reference lookup does not merge arbitrary dialect semantics beside $ref. Host
  schema preparation and validator registration remain separate capabilities.
- The graphical editor and future text/remote-provider vocabularies are not shipped
  runtime features. See the spec roadmap rather than reproducing it as a known defect.

## Executed follow-up checks

Svelte's seven native readonly/tree/reference suites passed 62 tests per family,
and its new literal-key/queued-readonly suite passed five tests in each family.
React's new remaining-TODO native suite covers dotted/empty tree editing,
whitespace-preserving dotted rename, separate readonly mutation prevention and
unresolved-reference diagnostics under NoValidation. This evidence supplements
the earlier [coverage record](todo-spec-coverage.md); it does not replace it with
an unsupported blanket claim of parity.

The initial full React follow-up reproduced a heavy AG Grid test exceeding its
20-second runner limit. Its four independently bounded five-second flushes already
consume that entire budget. The test now allows setup/cleanup as well (30 seconds),
and passes in the focused run; it does not use extra sleeps or weaken assertions.
The final full-suite result is recorded in the coverage audit.

## Core readonly compatibility and conditional ownership

Use `options.readonly` and `config.readonly` in portable authoring. Both adapters
preserve JSON Forms core's `readOnly` UI/config compatibility alias. A boolean
lowercase option wins over the camelCase alias at the same source; local options
still precede global defaults. JSON Schema continues to use `readOnly`. Removing
an adapter's alias handler alone would not remove support supplied by core.

Conditional region filtering preserves compatible Group body editor instances,
focus and selection when the final header/footer/cover field disappears and
returns. React now derives frame selection from authored region metadata; Svelte
already has a stable body structure. Projection failures are reported by their
owning boundary. Descendants reuse schema/field decisions without repeating the
owner's diagnostic; equal failures at independent paths remain separate.

Shared native regressions cover these transitions, collapsible/noncollapsible
Groups, nested same-object reuse, independent object paths, and alias precedence.

The existing Svelte unresolved-reference repair transition can also emit a
`renderer.unsupported` warning while a child binding is remapped. This was
reproduced with the unchanged implementation. Conditional recovery assertions
count the `conditional.referenceFailed` channel specifically; this change does
not claim that every transient renderer diagnostic is coalesced.
