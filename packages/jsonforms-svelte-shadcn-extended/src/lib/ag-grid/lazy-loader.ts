import type { Component } from 'svelte';
import type { AgGridRendererProps } from '@chobantonov/jsonforms-svelte-extended';

let rendererPromise: Promise<{ default: Component<AgGridRendererProps> }> | undefined;

/**
 * Loads the Shadcn renderer implementation once. Native dynamic-import caching also
 * ensures that AG Grid's runtime is shared by every renderer instance.
 */
export const loadAgGridArrayRenderer = () => {
  rendererPromise ??= import('./runtime/AgGridArrayControlRenderer.svelte');
  return rendererPromise;
};

/** Indicates whether an AG Grid renderer has actually won renderer selection. */
export const isAgGridRendererRuntimeRequested = () => rendererPromise !== undefined;
