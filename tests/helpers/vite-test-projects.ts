import { coverageConfigDefaults, type TestUserConfig } from 'vite-plus';
import { playwright } from 'vite-plus/test/browser-playwright';
import { workspaceCoverage } from './workspace-coverage.ts';

function browserExclusions(suite: string) {
  if (suite === 'webcomponent') return {};
  return { exclude: [suite === 'library' ? 'src/lib/server/**' : 'tests/src/lib/server/**'] };
}

function serverTestFiles(suite: string, roots: string[]) {
  if (suite === 'webcomponent') return ['tests/**/*.spec.ts'];
  return roots.map((root) => `${root}/**/*.{test,spec}.{js,ts}`);
}

export function workspaceTests(
  directory: string,
  suite: 'library' | 'demo' | 'demo-common' | 'webcomponent' = 'library',
): TestUserConfig {
  const sources = ['library', 'webcomponent'].includes(suite)
    ? workspaceCoverage(directory)
    : undefined;
  const roots = suite === 'library' ? ['src', 'tests'] : ['tests'];
  const browserTests =
    suite === 'webcomponent'
      ? ['tests/**/*.browser.spec.ts']
      : roots.map((root) => `${root}/**/*.svelte.{test,spec}.{js,ts}`);
  const serverTests = serverTestFiles(suite, roots);

  return {
    // Preserve separate SvelteKit browser and server plugin lifecycles.
    sharedViteServer: false,
    maxWorkers: 2,
    coverage: {
      provider: 'v8',
      allowExternal: true,
      // Vitest 5 matches in-root files against relative paths; absolute
      // patterns remain necessary for dependency source outside this package.
      include: ['src/lib/**/*.{js,ts,svelte}', ...(sources?.include ?? [])],
      exclude: [...coverageConfigDefaults.exclude, '**/components/ui/**'],
      reporter: ['text-summary', 'lcov', 'html', 'json'],
      reportsDirectory: 'coverage',
    },
    expect: { requireAssertions: true },
    projects: [
      {
        extends: true,
        resolve: { alias: sources?.aliases ?? [] },
        test: {
          name: 'client',
          ...(suite === 'demo' ? {} : { fileParallelism: false }),
          browser: {
            // Keep existing partial locator matches explicit under Vitest 5.
            locators: { exact: false },
            enabled: true,
            provider: playwright(),
            instances: [{ browser: 'chromium', headless: true }],
          },
          include: browserTests,
          ...browserExclusions(suite),
        },
      },
      {
        extends: true,
        resolve: { alias: sources?.aliases ?? [] },
        test: { name: 'server', environment: 'node', include: serverTests, exclude: browserTests },
      },
    ],
  };
}

export const rendererTestDependencies = [
  'ajv',
  'lodash/isEmpty',
  'lodash/isObject',
  'lodash/isEqual',
  'lodash/memoize',
  'lodash/template',
  'lodash/startCase',
  'lodash/omit',
  'lodash/set',
  'tailwind-variants',
];

// Prebundle lazy presentation dependencies before Chromium starts a test.
// Discovering them mid-test reloads the page and can interrupt interpolation.
export const extendedPresentationDependencies = [
  '@chobantonov/jsonforms-svelte-extended > @marcbachmann/cel-js',
  '@chobantonov/jsonforms-svelte-extended > markdown-it',
];

export const extendedMonacoWorker =
  '@chobantonov/jsonforms-svelte-extended > monaco-editor/esm/vs/language/css/workerManager.js';

export function testDependencies(include: string[]) {
  return process.env.VITEST === 'true' ? { optimizeDeps: { include } } : {};
}
