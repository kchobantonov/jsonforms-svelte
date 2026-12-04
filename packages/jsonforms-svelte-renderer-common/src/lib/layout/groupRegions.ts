import type { UISchemaElement } from '@jsonforms/core';
import {
  authoredLayout,
  isOmittedTemplateChild,
  layoutChildKey,
  retainLayoutPositions,
} from './layoutIdentity';

type Node = UISchemaElement & {
  elements?: UISchemaElement[];
  slot?: string;
  text?: string;
  i18n?: string;
};
const cache = new WeakMap<UISchemaElement, ReturnType<typeof partition>>();

function partition(element: UISchemaElement) {
  const authored = (authoredLayout(element) as Node).elements ?? [];
  const assignments = new Map<number, string>();
  const assigned = new Set<string>();
  authored.forEach((child, index) => {
    const slot = (child as Node).slot;
    if (slot && ['cover', 'header', 'footer'].includes(slot) && !assigned.has(slot)) {
      assigned.add(slot);
      assignments.set(layoutChildKey(authored, index), slot);
    }
  });
  const children = (element as Node).elements ?? [];
  let cover: UISchemaElement | undefined;
  let header: UISchemaElement[] = [];
  let footer: UISchemaElement[] = [];
  const indices: number[] = [];
  const body = children.filter((child, index) => {
    const slot = assignments.get(layoutChildKey(children, index));
    if (!slot) {
      indices.push(index);
      return true;
    }
    if (isOmittedTemplateChild(child)) return false;
    if (slot === 'cover') cover = child;
    if (slot === 'header') header = [child];
    if (slot === 'footer') footer = [child];
    return false;
  });
  return {
    cover,
    header,
    footer,
    body: retainLayoutPositions(children, body, indices),
    hasRegions: assigned.size > 0,
  };
}

/** Region ownership comes from authored occurrences, before any filtering. */
export function groupRegions(element: UISchemaElement) {
  let result = cache.get(element);
  if (!result) {
    result = partition(element);
    cache.set(element, result);
  }
  return result;
}

export function visibleGroupContent(
  element: UISchemaElement,
  visible: (element: UISchemaElement) => boolean,
): boolean {
  if (isOmittedTemplateChild(element) || !visible(element)) return false;
  if (!['VerticalLayout', 'HorizontalLayout'].includes(element.type)) return true;
  return (element as Node).elements?.some((child) => visibleGroupContent(child, visible)) ?? false;
}

/** Search authored layout children only, never detail or template expansions. */
export function groupHeaderLabel(
  element: UISchemaElement,
  visible: (element: UISchemaElement) => boolean,
): Node | undefined {
  if (isOmittedTemplateChild(element) || !visible(element)) return undefined;
  if (element.type === 'Label') return element as Node;
  if (['Control', 'ListWithDetail', 'Template', 'Slot'].includes(element.type)) return undefined;
  for (const child of (element as Node).elements ?? []) {
    const label = groupHeaderLabel(child, visible);
    if (label) return label;
  }
  return undefined;
}
