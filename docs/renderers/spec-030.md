# Conditional layouts and Label parameter spans

These features were introduced in spec 0.3 and now follow
`@chobantonov/jsonforms-extended-spec@1.1.1` and are shared
by Flowbite, Skeleton and shadcn.

## Direct conditional layouts

```json
{
  "type": "VerticalLayout",
  "options": { "conditionalFields": true },
  "elements": [
    { "type": "Control", "scope": "#/properties/name" },
    { "type": "Control", "scope": "#/properties/vat" },
    { "type": "Control", "scope": "#/properties/nickname" }
  ]
}
```

With an object schema whose `if` selects `then.properties.vat` and
`then.required: ["name", "vat"]`, business data displays name and vat with
required indicators. If `else.properties.nickname` applies instead, nickname
replaces vat and name's conditional required indicator disappears. Values for
inactive fields stay in data. Presence dependencies count `false` and `null` as
present. The complete authored schema continues to validate the document.

The first object entry owns the decision. Its layouts share the resulting
schema through groups, categories and split panes; local false at the entry
overrides the global default. A nested layout cannot reverse that decision.
Nested object Controls, array items and separate form hosts have independent
boundaries. Same-object whole-value editors receive the authored schema before
renderer selection, so editor validation does not use a presentation projection.

Disabled entries skip conditional discovery and predicate evaluation. Completed
schema searches and compiled predicates are cached by immutable schema/reference
context. Each mounted boundary retains one projection for its latest branch
decisions, so unrelated edits do not recreate field schemas. Filtering shares
untouched layout nodes and preserves authored occurrence keys, including repeated
bindings and Group regions. Split pane membership changes preserve surviving
editors; orientation changes can recreate the native pane group. Predicates
still evaluate current data while enabled; these changes do not promise zero
work on every keystroke.

## Named Label substitutions

```json
{
  "type": "Label",
  "text": "Hello **{member}**, you have {count} seats.",
  "options": {
    "markup": "markdown",
    "interpolate": true,
    "textParamSpans": true,
    "textParams": { "member": "Morgan", "count": 0 }
  }
}
```

The HTML output wraps eligible substitutions in
`<span data-text-param="member">Morgan</span>` and
`<span data-text-param="count">0</span>`. Styling can use
`[data-text-param="member"] { font-weight: 700; }` in a host stylesheet.
Shadow-root hosts need the stylesheet inside their shadow root.

The default is false. A Label's own `options.textParamSpans` overrides
`config.jsonformsExtended.markup.textParamSpans` in either direction. Layout
options do not become Label options. Only successful, nonempty, bare declared
parameter references receive markers. Zero and false are eligible; expressions,
empty values and escaped braces remain ordinary text. A declared parameter named
`locale` is eligible; undeclared `{locale}` is an authoring error. Read the host
locale through an explicit parameter, for example
`"textParams": { "language": "{locale}" }`.
Interpolation must also be enabled.

Plain output uses native Svelte text and span nodes. Markdown markers are placed
inside rendered text/code leaves, never attributes or URLs. The original token
tree and link-policy inputs remain authoritative. If tracking would change
Markdown parsing, the entire Label uses equivalent unmarked output. Disabled
tracking performs only the normal Markdown parse. Author HTML stays text.

## Executable coverage

- Shared `tests/support/spec030.ts`, invoked by each native extended registry:
  direct vertical/horizontal/group layouts, conditional stars, repeated bindings,
  split editor identity/focus, nested boundaries, category/Group regions, disabled
  predicate evaluation, plain spans and Markdown/link/fallback behavior.
- Common conditional unit tests: references, recursive schemas, dependencies,
  nonmutation, completed-search caching, stable projection identity, structural
  sharing and authored child occurrence positions.
- Extended presentation unit tests: published Markdown equivalence vectors in
  both profiles, URL decisions, marker-like content and parse counts.

These are Chromium component tests and server unit tests. They do not establish
new built-demo journey, standalone Web Component or sketch-specific visual
coverage. Custom layout renderers participate when they use the common
`useJsonFormsLayout` binding and dispatch children with its projected schema.

### Discovery parity cases

Conditional discovery follows supported references in the original document
context and includes field-bearing allOf branches without an if. Completed
searches are isolated by schema and reference-root identity. Object-context
layouts accept type arrays containing object, including ["object", "null"].
Null/object/null transitions preserve null without automatically creating an
object. The shared native acceptance suite executes referenced branches,
unconditional allOf fields, nullable object layouts and local opt-out in each
family. Framework-neutral vectors are included in the consumed spec 1.0.0 release.
