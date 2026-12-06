import { getExamples } from './register.js';
import type { ExampleDescription } from '../../../../jsonforms-svelte-demo-common/src/dev/examples';

// Load all example modules for side-effect registration.
const modules = import.meta.glob('./*/index.ts', { eager: true });
void modules;

export const examples: ExampleDescription[] = getExamples();
