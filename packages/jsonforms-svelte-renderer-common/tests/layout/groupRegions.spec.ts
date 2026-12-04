import type { UISchemaElement } from '@jsonforms/core';
import { createDynamicTreeResolver } from '../../src/lib/dynamic/dynamicTree';
import { describe, it, expect } from 'vite-plus/test';
import {
  groupRegions,
  groupHeaderLabel,
  visibleGroupContent,
} from '../../src/lib/layout/groupRegions';
import { retainLayoutAuthor, retainLayoutPositions } from '../../src/lib/layout/layoutIdentity';

const label = (text: string, slot?: string) => ({
  type: 'Label',
  text,
  ...(slot ? { slot } : {}),
});
describe('Group 1.0 placement', () => {
  it('uses the first direct assignment, independently of name, and keeps fallback children in order', () => {
    const first = label('First', 'header');
    const duplicate = label('Duplicate', 'header');
    const unknown = label('Unknown', 'unknown');
    const bodySlot = label('Body fallback', 'body');
    const named = { ...label('Named'), name: 'header' };
    const nested = {
      type: 'VerticalLayout',
      elements: [label('Nested', 'footer')],
    };
    const group = {
      type: 'Group',
      elements: [
        unknown,
        bodySlot,
        first,
        named,
        duplicate,
        nested,
        label('Foot', 'footer'),
        label('Cover', 'cover'),
      ],
    };
    const result = groupRegions(group);
    expect(result.header).toEqual([first]);
    expect(result.body).toEqual([unknown, bodySlot, named, duplicate, nested]);
    expect(result.cover).toMatchObject({ text: 'Cover' });
    expect(result.footer[0]).toMatchObject({ text: 'Foot' });
    expect(groupRegions(group)).toBe(result);
  });
  it('does not promote a duplicate when conditional filtering removes the first assignment', () => {
    const group = {
      type: 'Group',
      elements: [label('First', 'header'), label('Duplicate', 'header'), label('Body')],
    };
    const next = retainLayoutAuthor(group, {
      ...group,
      elements: retainLayoutPositions(group.elements, group.elements.slice(1), [1, 2]),
    });
    expect(groupRegions(next).header).toEqual([]);
    expect(groupRegions(next).body).toEqual(group.elements.slice(1));
    expect(groupRegions(next).hasRegions).toBe(true);
  });
  it('uses depth-first visible authored Labels without entering independent contexts', () => {
    const hidden = label('Hidden');
    const title = label('Title');
    const header = {
      type: 'VerticalLayout',
      elements: [
        hidden,
        { type: 'Control', options: { detail: label('Wrong') } },
        { type: 'HorizontalLayout', elements: [title, label('Subtitle')] },
      ],
    };
    expect(groupHeaderLabel(header, (node) => node !== hidden)).toBe(title);
    expect(visibleGroupContent({ type: 'Template', elements: [] }, () => true)).toBe(true);
    expect(groupHeaderLabel({ ...header, type: 'TemplateLayout' }, (node) => node !== hidden)).toBe(
      title,
    );
    expect(
      groupHeaderLabel({ type: 'Template', name: 'summary' } as UISchemaElement, () => true),
    ).toBeUndefined();
    expect(
      visibleGroupContent(
        { type: 'VerticalLayout', elements: [hidden] },
        (node) => node !== hidden,
      ),
    ).toBe(false);
  });
  it('ignores removed Group-level region fields', () => {
    const body = label('Body');
    const result = groupRegions({
      type: 'Group',
      elements: [body],
      header: [label('Old')],
      footer: [label('Old')],
      cover: label('Old'),
    } as UISchemaElement);
    expect(result.header).toEqual([]);
    expect(result.cover).toBeUndefined();
    expect(result.footer).toEqual([]);
    expect(result.body).toEqual([body]);
    expect(result.hasRegions).toBe(false);
  });
});

it('retains placement through conditional filtering followed by generic dynamic traversal', () => {
  const first = {
    type: 'Control',
    scope: '#/properties/hidden',
    slot: 'header',
  };
  const duplicate = {
    type: 'Label',
    text: 'Body',
    slot: 'header',
    $dynamic: { text: { literal: 'Changed' } },
  };
  const group = { type: 'Group', elements: [first, duplicate] };
  const filtered = retainLayoutAuthor(group, {
    ...group,
    elements: retainLayoutPositions(group.elements, [duplicate], [1]),
  });
  const effective = createDynamicTreeResolver()(filtered, (node) => ({
    element: node === duplicate ? { ...node, text: 'Changed' } : node,
    failures: [],
  }));
  expect(groupRegions(effective).header).toEqual([]);
  expect(groupRegions(effective).body).toMatchObject([{ text: 'Changed' }]);
});

it('partitions the effective elements supplied by an ordinary dynamic overlay', () => {
  const group = {
    type: 'Group',
    elements: [label('Original body')],
    $dynamic: {},
  };
  const effective = createDynamicTreeResolver()(group, (node) => ({
    element:
      node === group
        ? {
            ...group,
            elements: [label('New heading', 'header'), label('New body')],
          }
        : node,
    failures: [],
  }));
  expect(groupRegions(effective).header).toMatchObject([{ text: 'New heading' }]);
  expect(groupRegions(effective).body).toMatchObject([{ text: 'New body' }]);
});
