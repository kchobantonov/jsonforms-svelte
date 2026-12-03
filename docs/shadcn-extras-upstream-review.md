# Shadcn Extras component ownership

Stepper, Tags Input and Color Picker use upstream commit
`b18b6301951a519aea96ac791a881c547cea44be` from `ieedan/shadcn-svelte-extras`.
Their manifests record the revision, MIT attribution and runtime dependencies.
The components are copied source in the standard demo, Web Component and sketch
UI trees. [Stepper manifest](../scripts/shadcn-extras-upstream.json),
[Tags Input manifest](../scripts/shadcn-extras-tags-input-upstream.json),
[Color Picker manifest](../scripts/shadcn-extras-color-picker-upstream.json)

## Retained adaptations

The sync tool rewrites UI aliases and preserves attribution and licenses. It
checks source anchors before applying component-specific adaptations.
[Sync implementation](../scripts/shadcn-extras-sync.ts)

- Stepper fixes item IDs at registration, unregisters destroyed steps and derives
  order from trigger DOM order. JSON Forms category selection, validation
  indicators and responsive navigation remain in the renderer.
- Tags Input provides localized accessible names for removal buttons. The chips
  renderer selects it for free, unique string arrays with compatible add/remove
  permissions; other array presentations retain their own mutation guards.
- Color Picker carries TypeScript state adaptations and forwards a portal target
  to its format selector. The renderer owns JSON Forms value conversion, imported
  invalid values, readonly handling and the Clear value footer. Clearing resets
  the form value and picker draft.

## Verification and updates

The Extras checks cover the two standard UI copies. Review sketch copies as part
of an upstream update. Use a separate staging directory for each component.

```sh
pnpm shadcn-extras:check --ref b18b6301951a519aea96ac791a881c547cea44be --stage /tmp/stepper-review
pnpm shadcn-extras:check --component tags-input --ref b18b6301951a519aea96ac791a881c547cea44be --stage /tmp/tags-review
pnpm shadcn-extras:check --component color-picker --ref b18b6301951a519aea96ac791a881c547cea44be --stage /tmp/color-review
```

Without `--ref`, the commands compare against upstream main. The monthly audit
runs all three checks. Staging retains raw source, adapted candidates and hashes;
generated declarations are excluded from the source comparison. Review imports,
dependencies, styles, licenses and adapter anchors before updating the revision.
[Maintenance procedure](shadcn-maintenance.md)

Build the renderer and Web Component before the demo that embeds its bundle.
Run the relevant categorization, array-choice and color component tests and
production browser journeys in both locales and host modes. Test results apply
to the artifacts exercised by that run. [Integration test instructions](../tests/README.md)
