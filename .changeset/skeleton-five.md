---
'@chobantonov/jsonforms-svelte-skeleton': major
'@chobantonov/jsonforms-svelte-skeleton-extended': major
'@chobantonov/jsonforms-svelte-skeleton-webcomponent': major
---

Migrate the native and Web Component Skeleton renderers to Skeleton 5.0.7. Require matching Skeleton v5 core and Svelte packages. Use native localized calendar day labels, migrate Shadow DOM typography to the v5 tokens, and remove the obsolete v4 input-color workaround.

Release focus from a retiring native category header before its DOM update, and preserve focus that has moved outside the form. Keep radio and card controls synchronized with live container direction, including native RTL keyboard navigation.

Hosts must upgrade both Skeleton packages together and migrate any app-owned custom themes, design tokens, or removed v4 utility classes using Skeleton's v5 migration guide. Renderer options and the extended-spec contract remain unchanged.
