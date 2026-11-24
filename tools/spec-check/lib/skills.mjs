// skills 聚合层事实：根目录探测、按名核对 SKILL.md、从设计文档里识别 writer skill。
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const isDir = (p) => {
  try {
    return fs.statSync(p).isDirectory();
  } catch {
    return false;
  }
};

/** 按优先级返回候选根（只返回实际存在的目录；一个都不存在时返回 []）。 */
export function findSkillsRoots(env = process.env) {
  const home = env.HOME || os.homedir();
  // 显式覆盖优先且不再回退（测试与非常规布局用）；未设置时按容器/宿主常见根探测。
  const candidates = env.DSH_SKILLS_ROOT !== undefined
    ? [env.DSH_SKILLS_ROOT]
    : [
        path.join(home, '.agents', 'skills'),
        '/home/docker/.agents/skills',
        '/home/xuqinqin/.local/share/agent-skills/skills',
      ];
  const filtered = candidates.filter((p) => typeof p === 'string' && p.length > 0);
  const seen = new Set();
  const roots = [];
  for (const candidate of filtered) {
    const resolved = path.resolve(candidate);
    if (seen.has(resolved)) continue;
    seen.add(resolved);
    if (isDir(resolved)) roots.push(resolved);
  }
  return roots;
}

export function hasSkill(root, name) {
  if (!root) return false;
  return fs.existsSync(path.join(root, name, 'SKILL.md'));
}

/**
 * 从 design.md 文本识别栈对应 writer skill：只认聚合层里真实存在的 skill 名，
 * 形如 `<x>-writer` 或 `writing-skills`。返回 { name, source } 或 null。
 */
export function detectWriter(designText, root) {
  if (!designText || !root) return null;
  const names = new Set();
  for (const token of String(designText).match(/\b[a-z][a-z0-9-]{1,40}\b/g) ?? []) {
    if (!names.has(token)) names.add(token);
  }
  const candidates = [...names].filter((name) => /(?:^writing-skills$|^[a-z][a-z0-9-]*-writer$)/.test(name));
  for (const name of candidates.sort()) {
    if (hasSkill(root, name)) return { name, source: 'design.md' };
  }
  return null;
}
