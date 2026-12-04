import '../test.css';
import { literalMixedTree } from '../../../jsonforms-svelte-renderer-common/tests/literalMixedTree';
import { shadcnRenderers, shadcnCells } from '../../src/lib';
literalMixedTree(shadcnRenderers, shadcnCells);
