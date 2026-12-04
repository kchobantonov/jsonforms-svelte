# Conditional template slots

TemplateLayout, named Template and Slot outlets participate in the current
object's conditional presentation. The first layout/Control decision remains in
force through registered layouts, with independent nested object boundaries.

Conditional omission preserves the authored template slot list. Unnamed children
keep their original decimal addresses; explicit numeric names cannot alias a
compacted array. Known inactive children remain addressable as empty slots and
never mount a delegated control, select fallback, or report template.unknownSlot.
Genuinely unknown native slots retain diagnostics and fallback; unknown JSX
component types remain rendering errors. JSX expression and component-style child
references are equivalent for known children. Ractive partials and compiled
native Slot components use the same empty-slot rule.

The JSX runtime retains delegated DOM nodes and restores focus/text selection
when staging moves a retained slot. Removed controls are not restored. Slot DOM
remains owned by its delegated renderer for URL handling and lifecycle cleanup.

The shared ConditionalTemplates acceptance suite executes through Flowbite,
Skeleton and shadcn. It covers root and object detail entry, both branch
directions, required stars, named/unnamed/explicit numeric slots, registered
Template/Slot overrides, genuine missing names, opt-out and editor continuity.
These component tests do not certify every template expression, custom engine,
sketch stylesheet or embedding application. Packed/standalone host smoke checks
exercise package consumption separately.

The corresponding normative clarifications, pitfalls and portable example are
in the sibling spec source for its next release. Consumed dependencies remain
pinned to published spec 0.3.0 until that release is available.
