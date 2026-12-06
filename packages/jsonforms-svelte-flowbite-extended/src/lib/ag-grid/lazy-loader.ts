import type { Component } from 'svelte';
import type { AgGridRendererProps } from '@chobantonov/jsonforms-svelte-extended';

let rendererPromise: Promise<{ default: Component<AgGridRendererProps> }> | undefined;

/** Loads the Flowbite implementation only after its tester wins. */
export const loadAgGridArrayRenderer = () => {
  rendererPromise ??= import('./runtime/AgGridArrayControlRenderer.svelte');
  return rendererPromise;
};

export const isAgGridRendererRuntimeRequested = () => rendererPromise !== undefined;
