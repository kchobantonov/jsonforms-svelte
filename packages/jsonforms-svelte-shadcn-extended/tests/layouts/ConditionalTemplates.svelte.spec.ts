import { shadcnRenderers } from '@chobantonov/jsonforms-svelte-shadcn';
import { shadcnExtendedRenderers } from '../../src/lib/renderers';
import { conditionalTemplateTests } from '../../../jsonforms-svelte-extended/tests/support/conditionalTemplates';
conditionalTemplateTests([...shadcnExtendedRenderers, ...shadcnRenderers]);
