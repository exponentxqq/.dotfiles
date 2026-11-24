import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { SKILL_NAMES, makeChange, makeProject, makeSkillsRoot, rmrf, runBin, tempDir } from './helpers.mjs';

const lines = (text) => text.trimEnd().split('\n');

function setup({ skills = SKILL_NAMES, change = true } = {}) {
  const project = makeProject();
  const skillsRoot = makeSkillsRoot(tempDir('spec-check-skills-'), skills);
  if (change) makeChange(project, 'demo');
  return { project, skillsRoot };
}

test('preflight-plan：ready 与 --change 校验', () => {
  const { project, skillsRoot } = setup();
  try {
    const result = runBin('preflight-plan', ['--change', 'demo', '--repo', project], { cwd: project, env: { DSH_SKILLS_ROOT: skillsRoot } });
    assert.equal(result.code, 0);
    assert.match(result.stdout, /VERDICT ready/);
    assert.match(result.stdout, /openspec=ok root=/);
    assert.match(result.stdout, /change=demo status=in-progress tasks=0\/1/);
    assert.match(result.stdout, /capability=openspec-propose ok/);
    assert.ok(lines(result.stdout).length <= 25);
  } finally {
    rmrf(project);
    rmrf(skillsRoot);
  }
});

test('preflight-plan：change-not-found 与无 openspec 根不副作用创建', () => {
  const { project, skillsRoot } = setup();
  const empty = tempDir('spec-check-empty-');
  try {
    const missing = runBin('preflight-plan', ['--change', 'nope', '--repo', project], { cwd: project, env: { DSH_SKILLS_ROOT: skillsRoot } });
    assert.equal(missing.code, 1);
    assert.match(missing.stdout, /VERDICT change-not-found/);

    const uninitialized = runBin('preflight-plan', ['--repo', empty], { cwd: empty, env: { DSH_SKILLS_ROOT: skillsRoot } });
    assert.equal(uninitialized.code, 1);
    assert.match(uninitialized.stdout, /VERDICT openspec-uninitialized/);
    assert.equal(fs.existsSync(path.join(empty, 'openspec')), false);
    assert.deepEqual(fs.readdirSync(empty), []);
  } finally {
    rmrf(project);
    rmrf(skillsRoot);
    rmrf(empty);
  }
});

test('preflight-plan：skills-missing、grill-me 降级与 stderr 为空', () => {
  const project = makeProject();
  const missingRequired = makeSkillsRoot(tempDir('spec-check-skills-'), SKILL_NAMES.filter((name) => name !== 'openspec-explore'));
  const missingGrill = makeSkillsRoot(tempDir('spec-check-skills-'), SKILL_NAMES.filter((name) => name !== 'grill-me'));
  try {
    makeChange(project, 'demo');
    const blocked = runBin('preflight-plan', ['--repo', project], { cwd: project, env: { DSH_SKILLS_ROOT: missingRequired } });
    assert.equal(blocked.code, 1);
    assert.match(blocked.stdout, /VERDICT skills-missing/);
    assert.match(blocked.stdout, /!CAP openspec-explore missing/);

    const degraded = runBin('preflight-plan', ['--repo', project], { cwd: project, env: { DSH_SKILLS_ROOT: missingGrill } });
    assert.equal(degraded.code, 0);
    assert.match(degraded.stdout, /VERDICT ready/);
    assert.match(degraded.stdout, /!CAP grill-me missing/);
    assert.equal(degraded.stderr, '');
  } finally {
    rmrf(project);
    rmrf(missingRequired);
    rmrf(missingGrill);
  }
});

test('preflight-plan：CLI 缺失 exit 2；非 git 仓库 blocked', () => {
  const project = makeProject();
  const noGit = makeProject({ git: false });
  const skillsRoot = makeSkillsRoot(tempDir('spec-check-skills-'));
  try {
    makeChange(project, 'demo');
    const noCli = runBin('preflight-plan', ['--repo', project], {
      cwd: project,
      env: { PATH: '/nonexistent', DSH_SKILLS_ROOT: skillsRoot },
    });
    assert.equal(noCli.code, 2);
    assert.match(noCli.stdout, /VERDICT unchecked/);
    assert.match(noCli.stdout, /!OPENSPEC CLI 缺失/);

    const notRepo = runBin('preflight-plan', ['--repo', noGit], { cwd: noGit, env: { DSH_SKILLS_ROOT: skillsRoot } });
    assert.equal(notRepo.code, 1);
    assert.match(notRepo.stdout, /VERDICT blocked/);
    assert.match(notRepo.stdout, /!GIT not-a-repo/);
  } finally {
    rmrf(project);
    rmrf(noGit);
    rmrf(skillsRoot);
  }
});

test('preflight-flow：ready 与能力缺失；未知参数 exit 2', () => {
  const { project, skillsRoot } = setup();
  const noPlan = makeSkillsRoot(tempDir('spec-check-skills-'), SKILL_NAMES.filter((name) => name !== 'spec-plan'));
  try {
    const ready = runBin('preflight-flow', ['--change', 'demo', '--repo', project], { cwd: project, env: { DSH_SKILLS_ROOT: skillsRoot } });
    assert.equal(ready.code, 0);
    assert.match(ready.stdout, /VERDICT ready/);
    assert.match(ready.stdout, /capability=spec-plan ok/);

    const blocked = runBin('preflight-flow', ['--repo', project], { cwd: project, env: { DSH_SKILLS_ROOT: noPlan } });
    assert.equal(blocked.code, 1);
    assert.match(blocked.stdout, /VERDICT skills-missing/);

    const unknown = runBin('preflight-flow', ['--nope'], { cwd: project, env: { DSH_SKILLS_ROOT: skillsRoot } });
    assert.equal(unknown.code, 2);
    assert.match(unknown.stdout, /!ARGS/);
    assert.match(unknown.stdout, /VERDICT unchecked/);

    const help = runBin('preflight-flow', ['--help'], { cwd: project });
    assert.equal(help.code, 0);
    assert.match(help.stdout, /用法：preflight-flow/);
  } finally {
    rmrf(project);
    rmrf(skillsRoot);
    rmrf(noPlan);
  }
});
