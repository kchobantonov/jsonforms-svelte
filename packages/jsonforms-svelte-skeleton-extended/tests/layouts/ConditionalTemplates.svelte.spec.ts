import { skeletonRenderers } from '@chobantonov/jsonforms-svelte-skeleton';
import { skeletonExtendedRenderers } from '../../src/lib/renderers';
import { conditionalTemplateTests } from '../../../jsonforms-svelte-extended/tests/support/conditionalTemplates';
conditionalTemplateTests([...skeletonExtendedRenderers, ...skeletonRenderers]);
