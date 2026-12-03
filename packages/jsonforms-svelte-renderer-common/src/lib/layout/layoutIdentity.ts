import type { UISchemaElement } from '@jsonforms/core';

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
