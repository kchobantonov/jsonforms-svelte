# @chobantonov/jsonforms-svelte-skeleton

See the [renderer family capabilities](../../docs/renderers/README.md) for the
Skeleton registration, option defaults, runtime profile and known limits.

Skeleton-themed JSON Forms renderers for Svelte 5.

## Installation

```bash
pnpm add @chobantonov/jsonforms-svelte-skeleton @chobantonov/jsonforms-svelte-renderer-common @skeletonlabs/skeleton @skeletonlabs/skeleton-svelte
```

Use matching `@skeletonlabs/skeleton` and `@skeletonlabs/skeleton-svelte`
versions `^5.0.7`. For applications upgrading from Skeleton v4, migrate custom
themes and removed utility classes with the
[Skeleton v5 migration guide](https://www.skeleton.dev/docs/svelte/get-started/migrate-from-v4).

## Usage

```ts
import { skeletonRenderers } from '@chobantonov/jsonforms-svelte-skeleton';
```

## Choice search

Skeleton defaults to searchable finite choices, including multi-selects. Set
`options.autocomplete: false` to disable typing into a multi-select while
keeping its choice list available.

## Tailwind

Make sure your app styles include Skeleton and the package sources:

```css
@import 'tailwindcss';
@import '@skeletonlabs/skeleton';
@import '@skeletonlabs/skeleton-svelte';
@import '@skeletonlabs/skeleton/themes/cerberus';
```

Set `data-theme="cerberus"` on your app root, or import and select another Skeleton
preset theme. Add these paths to your Tailwind sources:

```txt
./src/**/*.{html,js,svelte,ts}
./node_modules/@skeletonlabs/skeleton-svelte/dist
./node_modules/@chobantonov/jsonforms-svelte-renderer-common/dist
./node_modules/@chobantonov/jsonforms-svelte-skeleton/dist
```
