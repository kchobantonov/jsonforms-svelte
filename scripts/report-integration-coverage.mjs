import assert from 'node:assert/strict';
import { readFile, readdir, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Worker } from 'node:worker_threads';
import { mergeScriptCovs } from '@bcoe/v8-coverage';
import { createCoverageMap } from '@vitest/istanbul-lib-coverage';
import { create, createContext } from '@vitest/istanbul-lib-report';

const output = process.argv[2] ?? fileURLToPath(new URL('../tests/coverage/', import.meta.url));
const directory = path.join(output, 'browser');
const scripts = new Map();
for (const name of await readdir(directory)) {
  if (!name.endsWith('.coverage.json')) continue;
  for (const { hash, functions } of JSON.parse(
    await readFile(path.join(directory, name), 'utf8'),
  )) {
    // Retain one merged snapshot per bundle, rather than every test's ranges.
    const previous = scripts.get(hash);
    const current = { scriptId: hash, url: hash, functions };
    scripts.set(hash, previous ? mergeScriptCovs([previous, current]) : current);
  }
}
const coverage = createCoverageMap();
for (const [hash, entry] of scripts) {
  // A worker releases the bundle's AST, source map and conversion caches on exit.
  // Run sequentially so peak conversion memory does not scale with bundle count.
  const converted = await new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./convert-integration-coverage.mjs', import.meta.url), {
      workerData: { directory, output, hash, coverage: entry },
    });
    let result;
    worker.once('message', (data) => {
      result = data;
    });
    worker.once('error', reject);
    worker.once('exit', (code) => {
      if (code !== 0) reject(new Error(`Coverage conversion failed for ${hash} (exit ${code})`));
      else if (!result) reject(new Error(`Coverage conversion returned no result for ${hash}`));
      else resolve(result);
    });
  });
  scripts.delete(hash);
  coverage.merge(converted);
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
