import type { UISchemaElement } from '@jsonforms/core';

const layoutAuthors = new WeakMap<UISchemaElement, UISchemaElement>();
export const authoredLayout = (element: UISchemaElement): UISchemaElement =>
  layoutAuthors.get(element) ?? element;

/** Filtering regions must not change the frame enclosing surviving editors. */
export function retainLayoutAuthor<T extends UISchemaElement>(
  source: UISchemaElement,
  target: T,
): T {
  layoutAuthors.set(target, authoredLayout(source));
  return target;
}

/** Dynamic copies inherit filtering provenance only when the source was filtered. */
export function inheritLayoutAuthor<T extends UISchemaElement>(
  source: UISchemaElement,
  target: T,
): T {
  const author = layoutAuthors.get(source);
  if (author) layoutAuthors.set(target, author);
  return target;
}

// Occurrence positions belong to the authored list, never to a Control's scope.
// A form may deliberately display the same binding (or object) more than once.
const positions = new WeakMap<readonly UISchemaElement[], readonly number[]>();
export const layoutChildKey = (elements: readonly UISchemaElement[], index: number): number =>
  positions.get(elements)?.[index] ?? index;

export function retainLayoutPositions<T extends UISchemaElement[]>(
  source: readonly UISchemaElement[],
  next: T,
  indices?: readonly number[],
): T {
  if (source !== next)
    positions.set(
      next,
      next.map((_, index) => layoutChildKey(source, indices?.[index] ?? index)),
    );
  return next;
}

// Template addresses survive conditional omission. This is presentation metadata,
// never a serialized UI-schema option or a mutation of an authored child.
const omittedTemplateChildren = new WeakSet<object>();
const omittedTemplateViews = new WeakMap<UISchemaElement, UISchemaElement>();
export const isOmittedTemplateChild = (element: unknown): boolean =>
  element !== null && typeof element === 'object' && omittedTemplateChildren.has(element);
export function omitTemplateChild(element: UISchemaElement): UISchemaElement {
  if (isOmittedTemplateChild(element)) return element;
  let view = omittedTemplateViews.get(element);
  if (!view) {
    view = { ...element };
    omittedTemplateViews.set(element, view);
    omittedTemplateChildren.add(view);
  }
  return view;
}
export function retainTemplateOmission<T extends UISchemaElement>(
  source: UISchemaElement,
  target: T,
): T {
  if (isOmittedTemplateChild(source)) omittedTemplateChildren.add(target);
  return target;
}
