import { flowbiteRenderers } from '@chobantonov/jsonforms-svelte-flowbite';
import { flowbiteExtendedRenderers } from '../../src/lib/renderers';
import { spec030Acceptance } from '../../../jsonforms-svelte-extended/tests/support/spec030';
spec030Acceptance([...flowbiteExtendedRenderers, ...flowbiteRenderers]);
