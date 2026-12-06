# @chobantonov/jsonforms-svelte-extended

Import `JsonForms` from `@chobantonov/jsonforms-svelte-extended` when the form needs host actions or templates. It wraps the [renderer-common host](../jsonforms-svelte-renderer-common/README.md) and accepts the renderer and cell registries from the chosen family. Handle action requests with the `onhandleaction` callback.

### External values in templates

Pass host-owned values once through `external={external}`. The extended form
also exposes them as `context.external` in templates; replacing the external
object updates the template without changing business data. `settings` is only
the playground's chosen namespace; `external.branding`, for example, is equally
valid. The bridge does not expose resolver settings such as `trustedFunctions`
or change template security gates. In Svelte, a defined `external` takes
precedence over an explicitly supplied `context.external`; removing it restores
that context fallback.

## CEL text environment for host integrations

`buildEnvironment(locale, options)` creates a fresh environment with the same
numeric, temporal, and URI-component helpers as text interpolation:

```ts
import { buildEnvironment } from '@chobantonov/jsonforms-svelte-extended';

const environment = buildEnvironment('bg', { limits: { maxAstNodes: 256 } });
environment.registerVariable('amount', 'dyn');
environment.evaluate('number(amount, 2)', { amount: 1234.5 });
```

The factory accepts the CEL runtime's `EnvironmentOptions`, including structural
limits. It does not share caller-added variables or functions with other hosts or
cached form evaluators. Hosts declare their scope and translator bindings and own
any cache, keyed by locale and evaluator options. Results still require the usual
markup escaping and resolved-URL policy when rendered as markup.

Numeric formatters accept CEL integers and doubles, including `number(1234, 2)`
and `percent(1)`. Integer digits remain exact through formatting. `date`, `time`,
and `dateTime` accept native CEL timestamps and host `Date` values as well as their
existing string inputs. `dateTime(timestamp("2026-10-01T12:30:00Z"))` formats the
same instant as the corresponding timestamp string in the form locale and viewer
time zone. Numeric epoch units are not inferred. The URI helper remains
string-only; use `encodeUriComponent(string(id))` for numeric identifiers.

For list labels, use the existing string-list methods, such as
`roles.map(role, role.name).join(", ")`. Structured lists are not implicitly
serialized into display text. The constrained `$dynamic` evaluator remains a
separate profile; this factory does not change its limits or dependency tracking.
