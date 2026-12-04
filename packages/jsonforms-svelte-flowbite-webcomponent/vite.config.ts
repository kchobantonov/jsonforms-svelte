import { workspaceTests } from '../../tests/helpers/vite-test-projects.ts';
import { defineConfig } from 'vite-plus';
import tailwindcss from '@tailwindcss/vite';
import {
  webComponentBuild,
  webComponentEnvironment,
  webComponentSvelte,
} from '../../webcomponent-vite.ts';

export default defineConfig({
  base: './',

  plugins: [webComponentEnvironment(), tailwindcss(), webComponentSvelte()],
  build: webComponentBuild(
    import.meta.dirname,
    'JsonFormsSvelteFlowbiteWebComponent',
    'jsonforms-svelte-flowbite.js',
  ),
  test: workspaceTests(import.meta.dirname, 'webcomponent'),
});
