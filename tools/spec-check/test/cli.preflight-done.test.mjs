import test from 'node:test';
import assert from 'node:assert/strict';
import { makeChange, makeProject, rmrf, runBin, tasksDoc } from './helpers.mjs';

const completeTasks = tasksDoc([{ n: 1, title: '组', tasks: [{ id: '1.1', text: '任务；验证：true', checked: true }] }]);
const pendingTasks = tasksDoc([{ n: 1, title: '组', tasks: [{ id: '1.1', text: '任务；验证：true' }] }]);

test('preflight-done：已归档变更 → archived', () => {
  const project = makeProject();
  try {
    makeChange(project, '2026-01-01-demo', { archived: true, tasks: completeTasks });
    const result = runBin('preflight-done', ['--change', 'demo', '--repo', project], { cwd: project });
    assert.equal(result.code, 0);
    assert.match(result.stdout, /VERDICT archived/);
    assert.match(result.stdout, /state=archived archive=openspec\/changes\/archive\/2026-01-01-demo/);
    assert.match(result.stdout, /tasks=1\/1 state=complete/);
    assert.match(result.stdout, /probe=skipped/);
  } finally {
    rmrf(project);
  }
});

test('preflight-done：任务全勾 → ready-archive；未全勾 → tasks-incomplete', () => {
  const project = makeProject();
  try {
    makeChange(project, 'ready-change', { tasks: completeTasks });
    makeChange(project, 'pending-change', { tasks: pendingTasks });

    const ready = runBin('preflight-done', ['--change', 'ready-change', '--repo', project], { cwd: project });
    assert.equal(ready.code, 0);
    assert.match(ready.stdout, /VERDICT ready-archive/);

    const pending = runBin('preflight-done', ['--change', 'pending-change', '--repo', project], { cwd: project });
    assert.equal(pending.code, 1);
    assert.match(pending.stdout, /VERDICT tasks-incomplete/);
    assert.match(pending.stdout, /!TASKS incomplete 0\/1/);
  } finally {
    rmrf(project);
  }
});

test('preflight-done：change-missing 与 change-ambiguous', () => {
  const project = makeProject();
  const both = makeProject();
  try {
    makeChange(project, 'only-active');
    const missing = runBin('preflight-done', ['--change', 'nope', '--repo', project], { cwd: project });
    assert.equal(missing.code, 1);
    assert.match(missing.stdout, /VERDICT change-missing/);

    makeChange(both, 'demo', { tasks: completeTasks });
    makeChange(both, '2026-01-01-demo', { archived: true, tasks: completeTasks });
    const ambiguous = runBin('preflight-done', ['--change', 'demo', '--repo', both], { cwd: both });
    assert.equal(ambiguous.code, 1);
    assert.match(ambiguous.stdout, /VERDICT change-ambiguous/);
  } finally {
    rmrf(project);
    rmrf(both);
  }
});
