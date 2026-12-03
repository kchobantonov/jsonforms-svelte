---
'@chobantonov/jsonforms-svelte-extended': minor
---

Remove implicit locale from interpolated text and Label summaries. Text may read
only declared parameters; undeclared {locale} produces the ordinary unknown-variable
diagnostic. A parameter named locale is now allowed and retains its resolved value.
Pass the host locale explicitly with `textParams: { language: "{locale}" }` or
`textParams: { locale: "{locale}" }`. Parameter expressions retain host locale
access with the data-access gate closed; formatting still uses the host locale.
This adopts the explicit-locale contract in the sibling spec source; the installed
0.2.0 spec fixtures still describe the earlier behavior until its next release.
