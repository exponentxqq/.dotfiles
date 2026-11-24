// 派发登记簿（`/tmp/spec-flow/<change>/progress.md`）只读解析。
// v4 条目形如：`- T1.1 | scope=… | agent=… | state=done | at=… | src=… | route=… | reason=…`
// 无可识别 v4 行时明确标 legacy，不推断 active（v3 仍可人工读取，不阻断在途变更）。
import fs from 'node:fs';
import path from 'node:path';

export const STATES = new Set(['active', 'done', 'void', 'stalled']);

export function parseRegistry(text) {
  const entries = [];
  const problems = [];
  const lines = String(text ?? '').replace(/\r\n/g, '\n').split('\n');
  for (let index = 0; index < lines.length; index += 1) {
    const raw = lines[index];
    const head = raw.match(/^\s*-\s*(T\d+\.\d+(?:@r\d+)?)\s*\|(.*)$/);
    if (!head) continue;
    const fields = {};
    for (const segment of head[2].split('|')) {
      const piece = segment.trim();
      const eq = piece.indexOf('=');
      if (eq <= 0) continue;
      fields[piece.slice(0, eq).trim()] = piece.slice(eq + 1).trim();
    }
    const lineNo = index + 1;
    if (!fields.state) {
      problems.push(`条目 ${head[1]} 缺 state（第 ${lineNo} 行）`);
      continue;
    }
    if (!STATES.has(fields.state)) {
      problems.push(`条目 ${head[1]} 的 state 非法：${fields.state}（第 ${lineNo} 行）`);
      continue;
    }
    entries.push({ task: head[1], ...fields, line: lineNo });
  }
  const byState = (state) => entries.filter((entry) => entry.state === state);
  return {
    format: entries.length > 0 ? 'v4' : 'legacy',
    entries,
    active: byState('active'),
    stalled: byState('stalled'),
    voided: byState('void'),
    done: byState('done'),
    pending: entries.filter((entry) => entry.agent === 'pending'),
    problems,
  };
}

export function readRegistry(changeDir) {
  const file = path.join(changeDir, 'progress.md');
  let text;
  try {
    text = fs.readFileSync(file, 'utf8');
  } catch {
    return { exists: false, file, format: 'missing', entries: [], active: [], stalled: [], pending: [], problems: [] };
  }
  return { exists: true, file, ...parseRegistry(text) };
}
