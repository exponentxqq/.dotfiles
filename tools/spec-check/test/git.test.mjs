import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { initGit, rmrf, tempDir, write } from './helpers.mjs';
import { branchExists, isRepo, logOneline, statusPorcelain, toplevel, worktreeList } from '../lib/git.mjs';

test('临时 git 仓：脏文件、提交、日志、worktree 与分支', () => {
  const dir = tempDir('spec-check-git-');
  try {
    initGit(dir);
    write(path.join(dir, 'a.txt'), 'a');
    const untracked = statusPorcelain(dir);
    assert.equal(untracked.ok, true);
    assert.deepEqual(untracked.files.map((file) => file.path), ['a.txt']);
    assert.equal(untracked.files[0].untracked, true);

    assert.equal(spawnSync('git', ['add', 'a.txt'], { cwd: dir }).status, 0);
    assert.equal(spawnSync('git', ['commit', '-qm', 'init'], { cwd: dir }).status, 0);
    assert.equal(statusPorcelain(dir).files.length, 0);

    write(path.join(dir, 'a.txt'), 'b');
    const modified = statusPorcelain(dir).files[0];
    assert.equal(modified.x, ' ');
    assert.equal(modified.y, 'M');

    const log = logOneline(dir, 1);
    assert.equal(log.ok, true);
    assert.match(log.lines[0], /init/);

    const worktrees = worktreeList(dir);
    assert.equal(worktrees.ok, true);
    assert.equal(worktrees.entries.length, 1);
    assert.equal(fs.realpathSync(worktrees.entries[0].path), fs.realpathSync(dir));

    assert.equal(isRepo(dir), true);
    assert.equal(fs.realpathSync(toplevel(dir)), fs.realpathSync(dir));
    assert.equal(branchExists(dir, 'no-such-branch'), false);
    assert.equal(spawnSync('git', ['branch', 'feature/x'], { cwd: dir }).status, 0);
    assert.equal(branchExists(dir, 'feature/x'), true);
  } finally {
    rmrf(dir);
  }
});

test('非 git 目录返回 false 与空事实', () => {
  const dir = tempDir('spec-check-nogit-');
  try {
    assert.equal(isRepo(dir), false);
    assert.equal(toplevel(dir), null);
    assert.deepEqual(worktreeList(dir).entries, []);
    assert.equal(statusPorcelain(dir).ok, false);
  } finally {
    rmrf(dir);
  }
});
