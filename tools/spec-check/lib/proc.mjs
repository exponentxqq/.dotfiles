// 子进程封装：统一超时、ENOENT 与 maxBuffer，把「命令不存在」和「命令失败」区分开。
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const isExecutable = (p) => {
  try {
    const st = fs.statSync(p);
    return st.isFile() && (st.mode & 0o111) !== 0;
  } catch {
    return false;
  }
};

/** 按 PATH 查找可执行文件；找不到返回 null（不退化为「命令失败」）。 */
export function whichSync(name, { env = process.env } = {}) {
  if (!name) return null;
  if (name.includes('/') || name.includes('\\')) return isExecutable(name) ? name : null;
  const dirs = String(env.PATH ?? '').split(path.delimiter);
  for (const dir of dirs) {
    if (!dir) continue;
    const candidate = path.join(dir, name);
    if (isExecutable(candidate)) return candidate;
  }
  return null;
}

/**
 * @returns {{ok: boolean, code: number|null, signal: string|null, stdout: string, stderr: string,
 *            notFound: boolean, timedOut: boolean, error: Error|null}}
 */
export function run(cmd, args = [], { cwd, input, timeoutMs = 15000, env = process.env, maxBuffer = 8 * 1024 * 1024 } = {}) {
  let result;
  try {
    result = spawnSync(cmd, args, { cwd, input, encoding: 'utf8', timeout: timeoutMs, env, maxBuffer });
  } catch (err) {
    return { ok: false, code: null, signal: null, stdout: '', stderr: '', notFound: false, timedOut: false, error: err };
  }
  const error = result.error ?? null;
  const notFound = error?.code === 'ENOENT';
  const timedOut = error?.code === 'ETIMEDOUT' || (result.status === null && result.signal === 'SIGTERM');
  return {
    ok: !error && result.status === 0,
    code: result.status,
    signal: result.signal ?? null,
    stdout: result.stdout ?? '',
    stderr: result.stderr ?? '',
    notFound,
    timedOut,
    error,
  };
}
