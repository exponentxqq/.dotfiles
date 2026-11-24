// openspec CLI 事实：根、变更清单（含归档）、错误分类。
import { run, whichSync } from './proc.mjs';

export function cliAvailable() {
  return Boolean(whichSync('openspec'));
}

/**
 * 运行 `openspec list --json [--all]` 并分类。
 * @returns {{status: 'ok'|'uninitialized'|'store'|'cli-missing'|'error'|'parse-error',
 *            root: object|null, changes: object[], raw: object|null,
 *            message?: string, exitCode?: number}}
 */
export function listChanges(cwd, { all = false, timeoutMs = 20000 } = {}) {
  if (!cliAvailable()) return { status: 'cli-missing', root: null, changes: [], raw: null };
  const args = ['list', '--json'];
  if (all) args.push('--all');
  const r = run('openspec', args, { cwd, timeoutMs });
  const combined = `${r.stdout}\n${r.stderr}`;
  if (/Invalid store declaration|Declared in/i.test(combined)) {
    return { status: 'store', root: null, changes: [], raw: null, message: combined.trim(), exitCode: r.code };
  }
  let raw = null;
  try {
    raw = JSON.parse(r.stdout);
  } catch {
    // 落到下方按 command 失败分类
  }
  if (raw && typeof raw === 'object') {
    const root = raw.root ?? null;
    const changes = Array.isArray(raw.changes) ? raw.changes : [];
    if (root === null) {
      return { status: 'uninitialized', root: null, changes, raw, message: 'root=null', exitCode: r.code };
    }
    return { status: 'ok', root, changes, raw, exitCode: r.code };
  }
  if (r.notFound) return { status: 'cli-missing', root: null, changes: [], raw: null };
  return {
    status: 'error',
    root: null,
    changes: [],
    raw: null,
    message: (r.stderr || r.stdout || `exit ${r.code}`).trim().slice(0, 300),
    exitCode: r.code,
  };
}

/**
 * 在 --all 清单里定位变更：活动同名 + 归档 `*-<change>` 都算命中。
 * @returns {{matches: object[], active: object|null, archived: object[]}}
 */
export function findChange(changes, name) {
  const suffix = `-${name}`;
  const matches = (changes ?? []).filter((entry) => {
    if (!entry || typeof entry.name !== 'string') return false;
    if (entry.name === name) return true;
    return entry.archived === true && entry.name.endsWith(suffix);
  });
  const active = matches.find((entry) => entry.archived !== true) ?? null;
  const archived = matches.filter((entry) => entry.archived === true);
  return { matches, active, archived };
}
