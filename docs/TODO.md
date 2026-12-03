# Renderer follow-up and verification backlog

Recorded on 2026-12-03 after reviewing the React cross-implementation audit and
current Svelte source. The contract is our consumed
`@chobantonov/jsonforms-extended-spec@0.3.0`, not the sibling `rb-spec` contract.
No Svelte tests were executed for this documentation follow-up. Source evidence
below identifies existing protections; unchecked items request remaining adapter
verification, not a claim that React defects reproduce in Svelte.

## Cross-renderer acceptance checks

Run applicable checks through Flowbite, Skeleton and shadcn native registries,
including cells and AG Grid. Reuse existing tests before adding new ones; record
executed coverage by family. General support notes remain in
[renderer documentation](renderers/README.md) and the
[spec 0.3.0 follow-up](renderers/spec-030.md).

- [ ] **Numeric integrity, steps and bounds.** Common controls/numeric.ts and
      numeric.svelte.ts already parse complete numbers, reject fractional integer
      edits/precision loss, resolve explicit/multipleOf/fallback stepping, diagnose
      invalid steps and guard bounds. Verify all native adapters retain raw text
      until parsing and do not bypass those helpers for spinners, paste, cells or
      grids. Cases: 1.9 must never become 1, 1e3, 9007199254740993, overflow,
      exclusive limits, invalid incoming values and restrict:false.
- [ ] **Unicode length and composition.** Common controls/textInput.svelte.ts
      already uses Array.from for code points. Verify no native maxlength or
      alternate multiline/autocomplete/masked path reintroduces UTF-16 limits;
      maxLength:1 must permit a supplementary character. Cover IME, paste,
      stored/display representation and restrict:false.
- [ ] **File filters, size ownership and async lifecycle.** Extended
      file/fileOptions.ts explicitly prioritizes UI accept, including empty;
      fileControl.svelte.ts resolves restrict and tracks read ownership, with
      fileSizeErrors.svelte.ts providing size-error integration. Verify these
      protections in every native scalar/file-array/cell/grid boundary: accept
      precedence, restricted rejection before reading, unrestricted invalid-size
      commits with owned errors, host-error preservation, pending command validity,
      stale read disposal, clear and chooser cancellation. Failed reads preserving
      old data stay local. See [validation ownership](renderer-owned-validation.md).
- [ ] **Duration drafts and pending validity.** Extended
      duration/durationDraft.svelte.ts already keeps invalid drafts from committed
      data and registers blocked edits. Verify guided text/picker paths and host
      command integration across families/cells: partial prefixes, Cancel/Apply,
      large components, unchanged equivalent spellings, readonly and external
      replacement. Committed validation uses the schema; never duplicate duration
      failures into additionalErrors. Verify declared fractional/negative limits.
- [ ] **Collection options and header translation.** Common
      collections/arrayCollection.svelte.ts handles summary suppression and bounds;
      arrayTable.svelte.ts translates headers, and extended
      ag-grid/gridArrayControl.svelte.ts has mutation guards. Verify every
      presentation uses those policies, respects disableAdd/disableRemove and
      restrict, hides only descendant summaries, retains direct/item errors,
      translates generated headers and resolves nested grid option precedence.
      Cover paging, sorting/filtering, logical selection and pending row-detail
      exits rather than assuming native boundaries inherit shared helper behavior.
- [ ] **Temporal native-option parity.** Check showActions, translated action
      labels, guided entry/mask:false, pickerIcon, clearable:false, localized display
      defaults/format hints, staged date-time bounds and range feedback through
      formats/temporalEditor.svelte.ts and each native TemporalInput/TemporalPicker.
      Verify complete drafts and Apply handlers as well as buttons, text versus
      picker range policy, cancellation and readonly/disabled operation. This
      follow-up does not establish that any of these options is missing.
- [ ] **Object error discoverability.** Common validation/objectErrors.ts
      indexes direct and rejected-property errors separately. Verify generated and
      registered titled/untitled object layouts display minProperties and forbidden
      keys at the owning boundary, without blaming unrelated fields or hiding the
      only error behind an undiscoverable indicator. Preserve invalid stored data.
- [ ] **Accessible required state and readonly presentation.** Common text and
      numeric attributes already carry required independently of visual labels.
      Verify native wrappers/cells preserve that state when hideRequiredAsterisk
      changes locally/globally. Check boolean/choice/temporal/file controls and
      separateReadonlyFromDisabled capabilities; document platform limits rather
      than treating disabled presentation as proof of distinct readonly support.
- [ ] **Blur, commands and pre-touch policy.** Common textInput.svelte.ts already
      flushes on blur and registers dialog flush/cancel hooks. Verify native event
      wiring and keyboard-triggered consuming commands, IME drafts, clear
      superseding queued writes, disposal, rebinding and external replacement.
      Follow §15.7: touch-filter inline Control text without changing structured
      validity; Group/Category indicators remain independent of control touch.
      Broader touch-aware summaries require a separate design decision.
- [ ] **Adornments, diagnostics and browser acceptance.** Verify unsupported
      variants report author-facing capability gaps and all eligible variants
      retain native icons, translated explanations and keyboard access. Exercise
      RTL, narrow hosts, themes, focus/hover and tooltip geometry in real browsers.
      Audit missing/duplicate Template/Slot names and cycles plus consistent
      diagnostic routing; stable codes are recommended by §21. Existing diagnostics
      or component tests do not establish every failure path or visual result.

## Contract boundaries and existing protections

Do not import requirements for schema-inferred Monaco storage, gridWidth,
timezone selectors or remote choice providers from the other implementation.
Our code-editor profile uses explicit language:json plus convertJson:true;
remote acquisition and timezone selectors remain separate designs. Interpolation
beyond supported text boundaries requires its own settled contract.

Preserve existing tuple dispatch, registry-cycle protection, translated plain-text
summary filtering, pagination/row details, array item identity and Monaco owned
errors. Audit native integration where coverage is missing rather than describing
these features as wholly unimplemented. Verify dotted/empty mixed-tree keys end
to end, source-item selection after reorder/filter/page changes, and pending detail
exits. Do not claim those cases passed from helper source alone.

The React audit passed 508 tests in 30 focused files; those counts are React-only
and include tests preserving known defects. They are not Svelte evidence.
Full-suite stability, screen-reader output, browser geometry and performance need
separate recorded verification. Existing example evidence and limitations are in
[the evidence map](spec-example-evidence-map.md).
