# Group children in spec 1.0.0

All children belong to `elements`. The first direct child with `slot: "cover"`,
`slot: "header"` or `slot: "footer"` fills that region. Later matches and unknown
slot names remain in the body in authored order. There is no dedicated `body`
slot: `slot: "body"` is an unknown value and uses this same fallback. `name` still selects registered
Templates and does not select a Group region. Nested slots do not fill an ancestor.

```json
{
  "type": "Group",
  "label": "Supplier",
  "elements": [
    {
      "type": "VerticalLayout",
      "slot": "header",
      "elements": [
        { "type": "Label", "text": "Verified supplier" },
        { "type": "Label", "text": "Current account" }
      ]
    },
    { "type": "Control", "scope": "#/properties/name" },
    {
      "type": "Button",
      "slot": "footer",
      "label": "Verify",
      "action": "verify"
    }
  ]
}
```

Migrate former Group-level `cover`, `header` and `footer` fields into slotted
children. Use one layout to compose several region children. The former fields
are not supported by the renderers.

Placement is computed from authored occurrences before filtering. An omitted or
hidden first header does not promote a duplicate. The first visible Label in the
header's authored layout subtree provides the accessible name; an empty header
uses the Group label. Dynamic text and locale changes update that name. Registered
Template expansions and Control details do not supply the name.

Bindings anywhere in Group `elements` contribute to data and validation
indicators, including cover, header and footer fields and body fallback children.
Labels and images do not contribute merely by displaying content. Placement and
collapse do not exclude bound fields from aggregation or document validation. Collapse hides the body and footer while keeping cover and heading
visible; authored actions stay outside the disclosure trigger.

All three native renderer families run Group slot, dynamic-header and conditional
editor-continuity tests. The published Group example comes from the installed
spec 1.0.0 package. These checks do not certify every custom renderer or template.

All-region aggregation follows the post-1.0.0 contract clarification in the sibling
spec source; published 1.0.0 still states body-only aggregation. The dependency
remains pinned to 1.0.0 until the clarified spec is released.
