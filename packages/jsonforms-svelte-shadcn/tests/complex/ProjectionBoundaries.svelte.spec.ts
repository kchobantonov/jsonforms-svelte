import '../test.css';
import { projectionBoundaries } from '../../../jsonforms-svelte-renderer-common/tests/projectionBoundaries';
import { shadcnRenderers, shadcnCells } from '../../src/lib';
projectionBoundaries(shadcnRenderers, shadcnCells);
