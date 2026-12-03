import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';
import { transformWithOxc } from 'vite';
import { parse } from 'yaml';

// This checks compiler compatibility, not a browser/runtime minimum-version matrix.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const workspace = parse(readFileSync(path.join(root, 'pnpm-workspace.yaml'), 'utf8'));
const floors = Object.fromEntries(
  readdirSync(path.join(root, 'packages')).flatMap((name) => {
    const manifest = JSON.parse(
      readFileSync(path.join(root, 'packages', name, 'package.json'), 'utf8'),
    );
    const peer = manifest.peerDependencies?.svelte;
    if (!peer) return [];
    const range = peer === 'catalog:peers' ? workspace.catalogs.peers.svelte : peer;
    const minimum = range.match(/^\^(\d+\.\d+\.\d+)(?: <\d+\.\d+\.\d+)?$/);
    assert.ok(minimum, `${name}: unsupported Svelte peer range`);
    return [[name, minimum[1]]];
  }),
);
const alias = (version) => `svelte-${version.replaceAll('.', '-')}`;
const directoryIndex = process.argv.indexOf('--compiler-dir');
const supplied = directoryIndex >= 0;
const directory = supplied
  ? path.resolve(process.argv[directoryIndex + 1])
  : mkdtempSync(path.join(tmpdir(), 'jsonforms-svelte-minimums-'));
const files = (directory) =>
  readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(directory, entry.name);
    return entry.isDirectory() ? files(file) : /\.svelte(\.ts)?$/.test(entry.name) ? [file] : [];
  });
try {
  if (!supplied) {
    writeFileSync(
      path.join(directory, 'package.json'),
      JSON.stringify({
        private: true,
        pnpm: {
          overrides: { esrap: workspace.overrides[`svelte@${workspace.catalog.svelte}>esrap`] },
        },
        dependencies: Object.fromEntries(
          [...new Set(Object.values(floors))].map((version) => [
            alias(version),
            `npm:svelte@${version}`,
          ]),
        ),
      }),
    );
    execFileSync('pnpm', ['install', '--ignore-scripts', '--no-frozen-lockfile'], {
      cwd: directory,
      stdio: 'inherit',
    });
  }
  const require = createRequire(path.join(directory, 'package.json'));
  for (const [name, version] of Object.entries(floors)) {
    const packageRoot = path.join(root, 'packages', name);
    const manifest = JSON.parse(readFileSync(path.join(packageRoot, 'package.json'), 'utf8'));
    const advertisedRange =
      manifest.peerDependencies.svelte === 'catalog:peers'
        ? workspace.catalogs.peers.svelte
        : manifest.peerDependencies.svelte;
    assert.equal(advertisedRange.split(' ')[0], `^${version}`, `${name}: advertised minimum drift`);
    const compilerManifestPath = require.resolve(`${alias(version)}/package.json`);
    const compilerManifest = JSON.parse(readFileSync(compilerManifestPath, 'utf8'));
    // Match Vite's ESM compiler; the bundled CJS compiler embeds its own printer.
    const compiler = await import(
      pathToFileURL(
        path.resolve(
          path.dirname(compilerManifestPath),
          compilerManifest.exports['./compiler'].default,
        ),
      ).href
    );
    assert.equal(compiler.VERSION, version);
    const sources = files(path.join(packageRoot, 'src/lib'));
    for (const filename of sources) {
      const source = readFileSync(filename, 'utf8');
      for (const generate of ['client', 'server']) {
        let compiled;
        if (filename.endsWith('.svelte.ts')) {
          const javascript = ts.transpileModule(source, {
            compilerOptions: {
              target: ts.ScriptTarget.ESNext,
              module: ts.ModuleKind.ESNext,
              verbatimModuleSyntax: true,
            },
          }).outputText;
          compiled = compiler.compileModule(javascript, { filename, generate });
        } else compiled = compiler.compile(source, { filename, generate });
        // Older compilers can succeed while leaving TypeScript-only syntax in snippets.
        await transformWithOxc(compiled.js.code, `${filename}.js`, { lang: 'js' });
      }
    }
    console.log(
      `${name}: ${sources.length} source files compile for client and server with Svelte ${version}`,
    );
  }
} finally {
  if (!supplied) rmSync(directory, { recursive: true, force: true });
}
