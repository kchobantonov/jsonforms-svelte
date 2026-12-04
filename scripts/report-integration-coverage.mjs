import assert from 'node:assert/strict';
import { readFile, readdir, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { mergeScriptCovs } from '@bcoe/v8-coverage';
import { createCoverageMap } from '@vitest/istanbul-lib-coverage';
import { create, createContext } from '@vitest/istanbul-lib-report';
import convert from 'ast-v8-to-istanbul';
import { parseAstAsync } from 'vite-plus/test/node';
import { isPublicWorkspaceSource } from '../tests/helpers/workspace-coverage.ts';

const output = process.argv[2] ?? fileURLToPath(new URL('../tests/coverage/', import.meta.url));
const directory = path.join(output, 'browser');
const scripts = new Map();
for (const name of await readdir(directory)) {
  if (!name.endsWith('.coverage.json')) continue;
  for (const { hash, functions } of JSON.parse(
    await readFile(path.join(directory, name), 'utf8'),
  )) {
    const entries = scripts.get(hash) ?? [];
    entries.push({ scriptId: hash, url: hash, functions });
    scripts.set(hash, entries);
  }
}
const coverage = createCoverageMap();
for (const [hash, entries] of scripts) {
  const { source, map } = JSON.parse(
    await readFile(path.join(directory, `${hash}.source.json`), 'utf8'),
  );
  const converted = await convert({
    code: source,
    sourceMap: map,
    coverage: {
      url: pathToFileURL(path.join(output, `${hash}.js`)).href,
      functions: mergeScriptCovs(entries).functions,
    },
    ast: await parseAstAsync(source),
  });
  for (const [filename, data] of Object.entries(converted)) {
    if (isPublicWorkspaceSource(filename)) coverage.addFileCoverage(data);
  }
}
assert.ok(
  coverage.files().length,
  'No public integration coverage; build with VITE_JSONFORMS_BUILD_COVERAGE=true',
);
await mkdir(output, { recursive: true });
const context = createContext({ dir: output, coverageMap: coverage });
create('lcovonly', { projectRoot: path.dirname(output) }).execute(context);
create('json').execute(context);
console.log(
  `Integration browser coverage recorded for ${coverage.files().length} public source files.`,
);
