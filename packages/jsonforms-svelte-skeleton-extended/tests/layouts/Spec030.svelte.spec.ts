import { skeletonRenderers } from '@chobantonov/jsonforms-svelte-skeleton';
import { skeletonExtendedRenderers } from '../../src/lib/renderers';
import { spec030Acceptance } from '../../../jsonforms-svelte-extended/tests/support/spec030';
spec030Acceptance([...skeletonExtendedRenderers, ...skeletonRenderers]);
