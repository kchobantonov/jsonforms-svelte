# Shadcn component ownership

## Pinned source

The official component baseline uses the Nova registry at commit
`23daf0e26e65e247e49a18b9757b19c4f95437e0`. The accepted-source manifest
records the component list and source digests for the standard demo and Web
Component copies. Dependency versions are recorded separately in the workspace
catalog and lockfile. [Accepted source](../scripts/shadcn-accepted-source.json)

The sketch UI package has its own copied components and stylesheet. The official
sync command checks and updates the two standard copies. Review the sketch
copies when adopting a new registry revision. Stepper, Tags Input and Color Picker
use the separate Extras registry. [Extras ownership](shadcn-extras-upstream-review.md)

## Source and renderer boundaries

Keep copied primitives aligned with the pinned registry. Put JSON Forms data,
validation, localization and presentation behavior in renderer-owned components.
The sync adapter resolves registry aliases and icon placeholders and preserves
Resizable's imperative layout forwarding. Review those adaptations when upstream
source changes. [Sync implementation](../scripts/shadcn-sync.ts)

Both standard hosts map `@jsonforms-svelte-shadcn-ui` to their own UI tree.
SvelteKit uses `kit.alias`; the Web Component uses Vite and TypeScript aliases.
The sketch host maps the same imports to its sketch UI package.

Renderer-owned Popover, Select and Tooltip content components supply fixed
positioning and portal targets. Select content caps its height at the smaller
of 16rem and the available space. The numeric renderer owns its Bits UI thumb
and value tooltip, including the translated accessible name, description and
value text. Split layouts use the Resizable layout API. Verify these integrations
in both native and Shadow DOM hosts when updating copied primitives.

## Reproducing a comparison

Compare against the adopted revision with the read-only command below. Source
ordering and recorded adapters can produce textual differences; inspect the report
before changing live components.

```sh
pnpm shadcn:check --ref 23daf0e26e65e247e49a18b9757b19c4f95437e0 --stage /tmp/shadcn-pinned-review
```

The monthly workflow compares upstream main and local files with the accepted
baseline. It detects changes to the upstream revision, source digests, component
set and local copies. Generated declaration files are excluded from source
comparison.

```sh
pnpm shadcn:check --accepted-baseline scripts/shadcn-accepted-source.json --stage /tmp/shadcn-current-review
```

Follow the staged update procedure and run the affected component, renderer and
built-demo tests before accepting a new baseline. Historical comparison counts
and test runs remain in Git history. [Maintenance procedure](shadcn-maintenance.md)
