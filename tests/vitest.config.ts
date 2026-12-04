import { configDefaults, coverageConfigDefaults, defineConfig, lazyPlugins } from 'vite-plus';
import { webComponentSvelte } from '../webcomponent-vite';
import { publicWorkspaceCoverage } from './helpers/workspace-coverage';

export default defineConfig({
  plugins: lazyPlugins(() => webComponentSvelte()),
  resolve: { alias: publicWorkspaceCoverage().aliases },
  test: {
    name: 'integration',
    // Keep long production matrices observable under agent and CI environments.
    reporters: ['verbose'],
    environment: 'node',
    include: ['**/*.spec.ts'],
    exclude: [...configDefaults.exclude, 'test-results/**', 'coverage/**'],
    fileParallelism: true,
    maxWorkers: 2,
    retry: 1,
    testTimeout: 120_000,
    hookTimeout: 60_000,
    coverage: {
      provider: 'v8',
      allowExternal: true,
      include: publicWorkspaceCoverage().include,
      exclude: [...coverageConfigDefaults.exclude, '**/components/ui/**'],
      clean: false,
      reportsDirectory: 'coverage',
      reporter: [['lcovonly', { file: 'node.info' }]],
    },
    // Browser demos can take longer than Vitest's 1s default to hydrate on CI.
    expect: { poll: { timeout: 10_000 } },
  },
});
