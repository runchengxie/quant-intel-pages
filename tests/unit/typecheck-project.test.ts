import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

test('typecheck project includes authored code but not generated browser bundles', () => {
  const root = path.resolve(__dirname, '../..');
  const fixture = fs.mkdtempSync(path.join(os.tmpdir(), 'quant-typecheck-'));
  try {
    const entry = JSON.parse(fs.readFileSync(path.join(root, 'tsconfig.json'), 'utf8'));
    const config = JSON.parse(fs.readFileSync(path.join(root, entry.extends), 'utf8'));
    fs.mkdirSync(path.join(fixture, 'config'));
    config.include = [...config.include, '../dist/**/*', '../platform-cli/**/*'];
    config.extends = path.join(root, 'node_modules/astro/tsconfigs/strict.json');
    fs.writeFileSync(path.join(fixture, 'config/tsconfig.json'), JSON.stringify(config));
    fs.mkdirSync(path.join(fixture, 'src/pages'), { recursive: true });
    fs.mkdirSync(path.join(fixture, 'dist'));
    fs.mkdirSync(path.join(fixture, 'platform-cli'));
    fs.writeFileSync(path.join(fixture, 'src/probe.ts'), 'export const probe = 1;');
    fs.writeFileSync(path.join(fixture, 'src/pages/probe.ts'), 'export const page = 1;');
    fs.writeFileSync(path.join(fixture, 'dist/bundle.js'), 'const generated = 1;');
    fs.writeFileSync(path.join(fixture, 'platform-cli/backend.ts'), 'export const backend = 1;');
    fs.writeFileSync(path.join(fixture, 'tsconfig.json'), JSON.stringify(entry));
    const resolved = JSON.parse(execFileSync(process.execPath, [
      path.join(root, 'node_modules/typescript/bin/tsc'), '--showConfig', '--project', path.join(fixture, 'tsconfig.json'),
    ], { encoding: 'utf8' }));
    assert.ok(resolved.files.includes('./src/probe.ts'));
    assert.ok(resolved.files.includes('./src/pages/probe.ts'));
    assert.ok(!resolved.files.includes('./dist/bundle.js'));
    assert.ok(!resolved.files.includes('./platform-cli/backend.ts'));
  } finally {
    fs.rmSync(fixture, { recursive: true });
  }
});
