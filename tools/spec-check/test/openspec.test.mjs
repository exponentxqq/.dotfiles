import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { makeChange, makeProject, rmrf, tempDir } from './helpers.mjs';
import { findChange, listChanges } from '../lib/openspec.mjs';

test('openspec list --json --all：根、活动与归档变更', () => {
  const project = makeProject();
  try {
    makeChange(project, 'demo-active');
    makeChange(project, '2026-01-01-demo-archived', { archived: true });
    const list = listChanges(project, { all: true });
    assert.equal(list.status, 'ok');
    assert.equal(fs.realpathSync(list.root.path), fs.realpathSync(project));
    const names = list.changes.map((entry) => entry.name);
    assert.ok(names.includes('demo-active'));
    assert.ok(names.includes('2026-01-01-demo-archived'));
    assert.equal(list.changes.find((entry) => entry.name === '2026-01-01-demo-archived').archived, true);
  } finally {
    rmrf(project);
  }
});

test('无 OpenSpec 根：uninitialized 且不副作用创建 openspec/', () => {
  const dir = tempDir('spec-check-empty-');
  try {
    const list = listChanges(dir, { all: true });
    assert.equal(list.status, 'uninitialized');
    assert.equal(list.root, null);
    assert.equal(fs.existsSync(path.join(dir, 'openspec')), false);
    assert.deepEqual(fs.readdirSync(dir), []);
  } finally {
    rmrf(dir);
  }
});

test('findChange 区分活动/归档/歧义', () => {
  assert.equal(findChange([{ name: 'demo' }], 'demo').matches.length, 1);
  assert.equal(findChange([{ name: '2026-01-01-demo', archived: true }], 'demo').archived.length, 1);
  assert.equal(findChange([{ name: 'demo' }], 'other').matches.length, 0);
  const ambiguous = findChange([{ name: 'demo' }, { name: '2026-01-01-demo', archived: true }], 'demo');
  assert.equal(ambiguous.matches.length, 2);
  assert.ok(ambiguous.active);
});
