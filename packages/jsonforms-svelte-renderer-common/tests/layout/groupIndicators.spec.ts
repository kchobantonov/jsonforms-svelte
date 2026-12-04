import { expect, it } from 'vite-plus/test';
import { groupHasData } from '../../src/lib/layout/groupState.svelte';
import { sectionBoundPaths, sectionValidation } from '../../src/lib/layout/sectionValidation';
const slots = ['header', 'footer', 'cover', 'body', 'unknown', undefined];
const fields = slots.map((slot, index) => ({
  type: 'Control',
  scope: `#/properties/field${index}`,
  ...(slot ? { slot } : {}),
}));
const ui = {
  type: 'Group',
  options: {
    showDataIndicator: true,
    showValidationIndicator: true,
    showValidationIndicatorCount: true,
  },
  elements: [
    ...fields,
    { type: 'Label', text: 'Presentation only', scope: '#/properties/decoration' },
    { type: 'ImageView', src: '/image.png', scope: '#/properties/decoration' },
  ],
};

it('collects bindings in all Group regions and ignores presentation-only scope metadata', () => {
  expect(sectionBoundPaths(ui)).toEqual(fields.map((_, index) => [`field${index}`]));
  expect(groupHasData(ui, { decoration: 'Not bound' })).toBe(false);
  fields.forEach((_, index) => expect(groupHasData(ui, { [`field${index}`]: 0 })).toBe(true));
});
it('counts each bound error once across regions and excludes unbound decoration errors', () => {
  const names = [...fields.map((_, index) => `field${index}`), 'decoration'];
  const errors = names.map((name) => ({
    instancePath: `/${name}`,
    schemaPath: '#/minLength',
    keyword: 'minLength',
    params: { limit: 2 },
    message: 'Too short',
  }));
  expect(
    sectionValidation({ errors }, [], { ...ui, elements: [...ui.elements, fields[0]] }, undefined),
  ).toEqual({ show: true, count: 6 });
});
