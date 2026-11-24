// 参数解析：只认各入口声明的长选项。未知选项、缺值、非法位置参数一律抛错，
// 由 report.main 统一转成 exit 2 + VERDICT unchecked（拼写错误不得被静默忽略）。

export class ArgsError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ArgsError';
    this.checkExit = 2;
    this.checkVerdict = 'unchecked';
    this.checkCode = 'ARGS';
  }
}

const isOptionLike = (token) => typeof token === 'string' && token.length > 1 && token.startsWith('-');

/**
 * @param {string[]} argv
 * @param {{flags?: string[], values?: string[], allowPositionals?: boolean}} spec
 * @returns {{has: (name: string) => boolean, get: (name: string, fallback?: string) => string|undefined,
 *            all: (name: string) => string[], positionals: string[]}}
 */
export function parseArgs(argv, { flags = [], values = [], allowPositionals = false } = {}) {
  const flagSet = new Set([...flags, 'help']);
  const valueSet = new Set(values);
  const seenFlags = new Set();
  const options = new Map();
  const positionals = [];

  const pushValue = (name, value) => {
    if (value === '') throw new ArgsError(`--${name} 的值为空`);
    if (!options.has(name)) options.set(name, []);
    options.get(name).push(value);
  };

  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === '--') {
      positionals.push(...argv.slice(i + 1));
      break;
    }
    if (token === '-h') {
      seenFlags.add('help');
      continue;
    }
    if (!isOptionLike(token) || token === '-') {
      if (!allowPositionals) throw new ArgsError(`意外的位置参数：${token}`);
      positionals.push(token);
      continue;
    }
    if (!token.startsWith('--')) throw new ArgsError(`未知选项：${token}`);

    const eq = token.indexOf('=');
    const name = eq === -1 ? token.slice(2) : token.slice(2, eq);
    const inline = eq === -1 ? undefined : token.slice(eq + 1);

    if (flagSet.has(name)) {
      if (inline !== undefined) throw new ArgsError(`--${name} 不接受值`);
      seenFlags.add(name);
      continue;
    }
    if (!valueSet.has(name)) throw new ArgsError(`未知选项：--${name}（可用：${[...valueSet].map((v) => `--${v}`).join(' ')}）`);

    if (inline !== undefined) {
      pushValue(name, inline);
      continue;
    }
    const next = argv[i + 1];
    if (next === undefined || (isOptionLike(next) && next !== '-')) {
      throw new ArgsError(`--${name} 缺少值`);
    }
    pushValue(name, next);
    i += 1;
  }

  return {
    has: (name) => seenFlags.has(name),
    get: (name, fallback) => {
      const list = options.get(name);
      return list && list.length > 0 ? list[list.length - 1] : fallback;
    },
    all: (name) => options.get(name) ?? [],
    positionals,
  };
}

/** 把 `--model key=provider/model` 解析成 { key, provider, model }。 */
export function parseModelOverride(raw, { file = '--model' } = {}) {
  const text = String(raw ?? '');
  const eq = text.indexOf('=');
  if (eq <= 0 || eq === text.length - 1) {
    throw new ArgsError(`${file} 需形如 <键>=<provider>/<模型>：${text}`);
  }
  const key = text.slice(0, eq).trim();
  const route = text.slice(eq + 1).trim();
  const slash = route.indexOf('/');
  if (!key || slash <= 0 || slash === route.length - 1) {
    throw new ArgsError(`${file} 路由需形如 <provider>/<模型>：${text}`);
  }
  return { key, provider: route.slice(0, slash), model: route.slice(slash + 1) };
}
