import { registerExamples } from '../register.js';
import { ExampleInputDescription } from '../../../../../jsonforms-svelte-demo-common/src/dev/examples';
import data from './data.json';
import i18n from './i18n.json';
import schema from './schema.json';
import uischema from './uischema.json';

export const input: ExampleInputDescription = { schema, uischema, data, i18n };

registerExamples([
  {
    name: 'main',
    label: 'Main',
    input,
  },
]);
