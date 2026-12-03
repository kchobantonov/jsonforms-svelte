import { expect, it } from 'vite-plus/test';
import { createSpecConditionalFieldsExample } from './index';
import sourceSchema from '@chobantonov/jsonforms-extended-spec/examples/conditional-fields/schema.json';
import sourceUi from '@chobantonov/jsonforms-extended-spec/examples/conditional-fields/uischema.json';

it('keeps the canonical schemas and supplies live EN/BG field and group labels', () => {
  let locale = 'en';
  const example = createSpecConditionalFieldsExample(() => locale);
  expect(example.schema).toEqual(sourceSchema);
  expect(example.uischema).not.toBe(sourceUi);
  expect(example.i18n?.translate?.('name.label', '')).toBe('Name');
  expect(sourceUi.elements.filter((category) => category.label === 'Direct layout')).toHaveLength(
    1,
  );
  expect(example.i18n?.translate?.('Direct layout.label', '')).toBe('Direct layout');
  locale = 'bg';
  expect(example.i18n?.translate?.('name.label', '')).toBe('Име');
  expect(example.i18n?.translate?.('Billing.label', '')).toBe('Фактуриране');
  expect(example.i18n?.translate?.('Direct layout.label', '')).toBe('Директно оформление');
});
