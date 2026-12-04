import { shadcnRenderers } from '@chobantonov/jsonforms-svelte-shadcn';
import { shadcnExtendedRenderers } from '../../src/lib/renderers';
import { spec030Acceptance } from '../../../jsonforms-svelte-extended/tests/support/spec030';
spec030Acceptance([...shadcnExtendedRenderers, ...shadcnRenderers]);
