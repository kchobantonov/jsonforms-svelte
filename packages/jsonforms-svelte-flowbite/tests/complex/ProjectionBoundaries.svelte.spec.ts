import '../test.css';
import { projectionBoundaries } from '../../../jsonforms-svelte-renderer-common/tests/projectionBoundaries';
import { flowbiteRenderers, flowbiteCells } from '../../src/lib';
projectionBoundaries(flowbiteRenderers, flowbiteCells);
