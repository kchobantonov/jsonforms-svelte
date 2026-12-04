import { flowbiteRenderers } from '@chobantonov/jsonforms-svelte-flowbite';
import { flowbiteExtendedRenderers } from '../../src/lib/renderers';
import { conditionalTemplateTests } from '../../../jsonforms-svelte-extended/tests/support/conditionalTemplates';
conditionalTemplateTests([...flowbiteExtendedRenderers, ...flowbiteRenderers]);
