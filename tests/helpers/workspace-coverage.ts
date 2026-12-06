import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Plugin } from 'vite-plus';

interface WorkspacePackage {
  name: string;
  private?: boolean;
  svelte?: string;
  dependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
}

const packagesRoot = fileURLToPath(new URL('../../packages/', import.meta.url));
const packages = new Map(
  readdirSync(packagesRoot).map((name) => {
    const directory = path.join(packagesRoot, name);
    const manifest: WorkspacePackage = JSON.parse(
      readFileSync(path.join(directory, 'package.json'), 'utf8'),
    );
    return [manifest.name, { directory, manifest }] as const;
  }),
);

function sourceConfiguration(sources: Iterable<{ directory: string; manifest: WorkspacePackage }>) {
  const entries = [...sources].filter(({ manifest }) => !manifest.private);
  return {
    include: entries.map(({ directory }) =>
      path.join(directory, 'src/lib/**/*.{js,ts,svelte}').split(path.sep).join('/'),
    ),
    aliases: entries
      .filter(({ manifest }) => manifest.svelte)
      .map(({ directory, manifest }) => ({
        find: new RegExp(`^${manifest.name}$`),
        replacement: path.join(directory, 'src/lib/index.ts'),
      })),
  };
}

export function publicWorkspaceCoverage() {
  return sourceConfiguration(packages.values());
}

export function isPublicWorkspaceSource(filename: string) {
  const normalized = filename.split(path.sep).join('/');
  if (!/\.(?:js|ts|svelte)$/.test(normalized)) return false;
  if (/\/components\/ui\/|\.d\.ts$|\.(?:spec|test)\.[jt]sx?$/.test(normalized)) return false;
  return [...packages.values()].some(
    ({ directory, manifest }) =>
      !manifest.private && filename.startsWith(path.join(directory, 'src/lib') + path.sep),
  );
}

// Production integration coverage needs original-source maps too. Keep regular
// development and release builds on the published package resolution path.
export function workspaceSourceBuild(): Plugin {
  return {
    name: 'workspace-source-coverage',
    apply: 'build',
    config: () =>
      process.env.VITE_JSONFORMS_BUILD_COVERAGE === 'true'
        ? {
            build: {
              sourcemap: true,
              rolldownOptions: {
                output: {
                  sourcemapPathTransform: (source, map) => path.resolve(path.dirname(map), source),
                },
              },
            },
            resolve: { alias: publicWorkspaceCoverage().aliases },
          }
        : {},
  };
}

// Include unexecuted source in each dependency too. The final merge counts each
// original file once, including hits recorded by any of its consumers.
export function workspaceCoverage(directory: string) {
  const manifest: WorkspacePackage = JSON.parse(
    readFileSync(path.join(directory, 'package.json'), 'utf8'),
  );
  const visited = new Set<string>();
  function visit(name: string) {
    const entry = packages.get(name);
    if (!entry || entry.manifest.private || visited.has(name)) return;
    visited.add(name);
    for (const dependency of Object.keys({
      ...entry.manifest.dependencies,
      ...entry.manifest.peerDependencies,
      ...entry.manifest.devDependencies,
    })) {
      visit(dependency);
    }
  }
  visit(manifest.name);
  return sourceConfiguration([...visited].map((name) => packages.get(name)!));
}
