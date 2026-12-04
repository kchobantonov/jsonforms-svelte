import { defineConfig } from 'vite-plus';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { workspaceTests } from '../../tests/helpers/vite-test-projects.ts';

export default defineConfig({
  plugins: [svelte()],
  test: workspaceTests(import.meta.dirname),
});
