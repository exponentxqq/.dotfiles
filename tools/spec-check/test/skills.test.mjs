import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { makeSkillsRoot, rmrf, tempDir } from './helpers.mjs';
import { detectWriter, findSkillsRoots, hasSkill } from '../lib/skills.mjs';

test('DSH_SKILLS_ROOT 显式覆盖：只认该根，不静默回退', () => {
  const root = tempDir('spec-check-skills-');
  try {
    makeSkillsRoot(root, ['grill-me']);
    assert.deepEqual(findSkillsRoots({ DSH_SKILLS_ROOT: root, HOME: '/nonexistent' }), [root]);
    assert.deepEqual(findSkillsRoots({ DSH_SKILLS_ROOT: path.join(root, 'missing'), HOME: '/nonexistent' }), []);
  } finally {
    rmrf(root);
  }
});

test('hasSkill 只认 <root>/<name>/SKILL.md', () => {
  const root = tempDir('spec-check-skills-');
  try {
    makeSkillsRoot(root, ['writing-skills']);
    assert.equal(hasSkill(root, 'writing-skills'), true);
    assert.equal(hasSkill(root, 'spec-plan'), false);
    assert.equal(hasSkill(null, 'writing-skills'), false);
  } finally {
    rmrf(root);
  }
});

test('detectWriter 只返回聚合层里真实存在的 writer 名', () => {
  const root = tempDir('spec-check-skills-');
  try {
    makeSkillsRoot(root, ['writing-skills', 'nuxt-writer']);
    assert.deepEqual(detectWriter('栈识别结论：纯文档 → writing-skills', root), { name: 'writing-skills', source: 'design.md' });
    assert.deepEqual(detectWriter('栈识别：nuxt-writer（nuxt.config.ts）', root), { name: 'nuxt-writer', source: 'design.md' });
    assert.equal(detectWriter('没有 writer 记录', root), null);
    assert.equal(detectWriter('提到 spring-writer 但根里没有', root), null);
  } finally {
    rmrf(root);
  }
});
