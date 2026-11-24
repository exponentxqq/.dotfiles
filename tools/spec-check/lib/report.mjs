// 行式有界报告：固定段名 + key=value + "!" 问题行 + 末行 VERDICT。
// 退出码：0 通过 / 1 确定问题 / 2 无法评估（unchecked、parse-error 永不视为通过）。

export const EXIT = Object.freeze({ PASS: 0, PROBLEM: 1, UNEVALUABLE: 2 });

export class Report {
  #maxLines;
  #lines = [];
  #problems = 0;

  constructor({ maxLines = 25 } = {}) {
    this.#maxLines = maxLines;
  }

  section(name) {
    this.#lines.push(`== ${name} ==`);
    return this;
  }

  kv(key, value) {
    this.#lines.push(`${key}=${value}`);
    return this;
  }

  line(text) {
    this.#lines.push(String(text));
    return this;
  }

  problem(code, message = '') {
    this.#problems += 1;
    this.#lines.push(message ? `!${code} ${message}` : `!${code}`);
    return this;
  }

  get problemCount() {
    return this.#problems;
  }

  get size() {
    return this.#lines.length;
  }

  /** 除末行 VERDICT 外还剩余多少行可用；供入口给列表动态定上限。 */
  remaining(reserve = 0) {
    return Math.max(0, this.#maxLines - 1 - this.#lines.length - reserve);
  }

  render(verdict) {
    let body = this.#lines.slice();
    const budget = this.#maxLines - 1;
    if (body.length > budget) {
      const dropped = body.length - budget;
      const keep = Math.max(0, budget - 1);
      body = body.slice(0, keep);
      body.push(`!BOUND dropped=${dropped}`);
    }
    return [...body, `VERDICT ${verdict}`, ''].join('\n');
  }
}

function emit(verdict, lines) {
  process.stdout.write([...lines, `VERDICT ${verdict}`, ''].join('\n'));
}

/** 入口统一收口：把异常转成有界报告与三档退出码。 */
export async function main(handler) {
  try {
    const code = await handler();
    process.exitCode = Number.isInteger(code) ? code : EXIT.UNEVALUABLE;
  } catch (err) {
    const verdict = err && typeof err.checkVerdict === 'string' ? err.checkVerdict : 'unchecked';
    const exit = err && Number.isInteger(err.checkExit) ? err.checkExit : EXIT.UNEVALUABLE;
    const code = err && typeof err.checkCode === 'string' ? err.checkCode : verdict === 'parse-error' ? 'PARSE' : 'INTERNAL';
    emit(verdict, ['== ERROR ==', `!${code} ${err && err.message ? err.message : String(err)}`]);
    process.exitCode = exit;
    if (process.env.SPEC_CHECK_DEBUG && err && err.stack) process.stderr.write(`${err.stack}\n`);
  }
}
