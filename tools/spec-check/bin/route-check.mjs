#!/usr/bin/env node
// 路由自检：映射（含 fallback、--model 覆盖、快照路由）⊆ profile allowedModels，
// 并在提供会话授权面时 ⊆ 授权面；另有 --print-providers 与 --image-key 两个只读查询。
import fs from 'node:fs';
import { ArgsError, parseArgs, parseModelOverride } from '../lib/args.mjs';
import { Report, main } from '../lib/report.mjs';
import {
  configuredTiers,
  defaultMappingPath,
  defaultProfilePath,
  isPoolRoute,
  loadMapping,
} from '../lib/mapping.mjs';
import { loadWhitelist, whitelistRoutes } from '../lib/whitelist.mjs';
import { buildRouteItems, checkRoutes, imageCapability, parseAuthorizedSurface, routeString } from '../lib/routes.mjs';
import { readSnapshot } from '../lib/snapshot.mjs';

const USAGE = `用法：route-check.mjs [选项]

  --print-providers             列出映射涉及的 provider（供 list_subagent_models 逐 provider 核对；池映射含 apply.<档>）
  --authorized-stdin            从标准输入读会话授权面；每行 provider=<id> model=<id>
  --no-authorized               显式声明授权面不可用：只做静态核对，VERDICT ok-static
  --snapshot <路径>             核对 /tmp/spec-flow/<change>/routing.md 中的路由
  --image-key <键>              报告该键路由的读图能力（如 vision；池档用 apply.<档>）
  --model <键>=<provider>/<模型>  覆盖主路由（可重复；apply 为池映射时整池扁平为单路由）
  --mapping <路径>              映射文件（默认仓库内 dsh/spec-workflow.yaml）
  --profile <路径>              profile 白名单（默认 dsh/profiles/web/cordis.patch.yml）
  --help                        显示本帮助

退出码：0 通过 / 1 确定问题 / 2 无法评估。详见 tools/spec-check/README.md。`;

const exitWith = (report, verdict, code) => {
  process.stdout.write(report.render(verdict));
  return code;
};

/** --image-key 的可用键名：池映射的键展开为 `<键>.<档>`。 */
const imageKeyNames = (mapping) => {
  const names = [];
  for (const [key, route] of mapping.models) {
    if (isPoolRoute(route)) {
      for (const tier of configuredTiers(route)) names.push(`${key}.${tier}`);
      continue;
    }
    names.push(key);
  }
  return names;
};

await main(async () => {
  const args = parseArgs(process.argv.slice(2), {
    flags: ['print-providers', 'authorized-stdin', 'no-authorized'],
    values: ['snapshot', 'image-key', 'mapping', 'profile', 'model'],
  });
  if (args.has('help')) {
    process.stdout.write(`${USAGE}\n`);
    return 0;
  }
  if (args.has('authorized-stdin') && args.has('no-authorized')) {
    throw new ArgsError('--authorized-stdin 与 --no-authorized 不能同时使用');
  }

  const mapping = loadMapping(args.get('mapping', defaultMappingPath()));
  const overrides = new Map();
  for (const raw of args.all('model')) {
    const parsed = parseModelOverride(raw);
    if (!mapping.models.has(parsed.key)) {
      throw new ArgsError(`--model 的键 ${parsed.key} 不在映射文件里（可用：${[...mapping.models.keys()].join(',')}）`);
    }
    overrides.set(parsed.key, { provider: parsed.provider, model: parsed.model });
  }

  const report = new Report({ maxLines: 20 });
  report.section('ROUTE');

  const snapshotFile = args.get('snapshot');
  let snapshot = null;
  if (snapshotFile) {
    snapshot = readSnapshot(snapshotFile);
    if (!snapshot.exists) {
      report.problem('SNAPSHOT', `missing path=${snapshotFile}（先由 preflight-apply --write-snapshot 生成）`);
      return exitWith(report, 'unchecked', 2);
    }
    if (snapshot.problems.length > 0) {
      for (const problem of snapshot.problems.slice(0, 3)) report.problem('SNAPSHOT', problem);
      return exitWith(report, 'unchecked', 2);
    }
  }

  const items = buildRouteItems({ mapping: mapping.models, overrides, snapshot });

  if (args.has('print-providers')) {
    const providers = new Map();
    for (const item of items) {
      if (item.invalid) continue;
      const value = routeString(item.route);
      if (value === 'inherit' || value === 'none') continue;
      const provider = value.split('/')[0];
      if (!providers.has(provider)) providers.set(provider, new Set());
      providers.get(provider).add(item.key);
    }
    for (const provider of [...providers.keys()].sort()) {
      report.line(`provider=${provider} keys=${[...providers.get(provider)].join(',')}`);
    }
    report.kv('providerCount', providers.size);
    return exitWith(report, 'providers', 0);
  }

  const whitelist = loadWhitelist(args.get('profile', defaultProfilePath()));
  const allowed = whitelistRoutes(whitelist);

  let authorized = null;
  let authLabel = 'unchecked';
  if (args.has('authorized-stdin')) {
    const raw = fs.readFileSync(0, 'utf8');
    const parsed = parseAuthorizedSurface(raw);
    if (!parsed.ok) {
      report.problem('AUTH', 'unparsed（标准输入里没有任何可识别的 provider/model 行）');
      return exitWith(report, 'authorized-unparsed', 2);
    }
    authorized = parsed.routes;
    authLabel = 'checked';
  }

  const { results, staticBad, authBad, invalid } = checkRoutes({
    items,
    whitelistSet: allowed,
    authorizedSet: authorized,
  });

  report.kv('mapping', `${mapping.models.size} engine=${mapping.engine} parallelism=${mapping.parallelism}`);
  report.kv('allowedModels', allowed.size);
  report.kv('auth', authLabel);

  const emitRouteLine = (displayKey, primary, fallback) => {
    const fbPart = fallback
      ? `fallback=${fallback.value} fb=${fallback.static}/${fallback.auth}`
      : 'fallback=none fb=-';
    report.line(`key=${displayKey} route=${primary.value} static=${primary.static} auth=${primary.auth} src=${primary.source} ${fbPart}`);
  };

  for (const [key, route] of mapping.models) {
    if (isPoolRoute(route)) {
      // 池映射：--model apply= 整池扁平时只出单条 key=apply（无 fallback）；未覆盖时逐档出 apply.<档>
      const flat = results.find((item) => item.key === key);
      if (flat) emitRouteLine(key, flat, results.find((item) => item.key === `${key}.fallback`));
      for (const tier of configuredTiers(route)) {
        const tierKey = `${key}.${tier}`;
        const primary = results.find((item) => item.key === tierKey);
        if (!primary) continue;
        emitRouteLine(tierKey, primary, results.find((item) => item.key === `${tierKey}.fallback`));
      }
      continue;
    }
    const primary = results.find((item) => item.key === key);
    if (!primary) continue;
    emitRouteLine(key, primary, results.find((item) => item.key === `${key}.fallback`));
  }
  if (snapshot) {
    const covered = new Set(
      results
        .filter((entry) => entry.source === 'snapshot')
        .map((entry) => entry.canonical ?? entry.key),
    ).size;
    report.line(`snapshot=${snapshotFile} stage=${snapshot.meta.stage ?? '?'} covered=${covered}`);
  }

  const imageKey = args.get('image-key');
  if (imageKey) {
    let primary = null;
    const dot = imageKey.lastIndexOf('.');
    if (dot > 0) {
      const base = mapping.models.get(imageKey.slice(0, dot));
      const tier = imageKey.slice(dot + 1);
      if (isPoolRoute(base) && configuredTiers(base).includes(tier)) primary = base.pool[tier];
    }
    if (!primary) {
      const route = mapping.models.get(imageKey);
      if (route && isPoolRoute(route)) {
        const tiers = configuredTiers(route).map((tier) => `${imageKey}.${tier}`);
        throw new ArgsError(`--image-key ${imageKey} 不能指向池形态路由，请改用 ${tiers.join(' 或 ')}`);
      }
      if (!route) {
        throw new ArgsError(
          `--image-key 的键 ${imageKey} 不在映射文件里（可用：${imageKeyNames(mapping).join(',')}）`,
        );
      }
      primary = overrides.get(imageKey) ?? route;
    }
    const entry = whitelist.models.find((item) => item.provider === primary.provider && item.model === primary.model) ?? null;
    const capability = imageCapability({ provider: primary.provider, model: primary.model, whitelistEntry: entry });
    report.line(`image=${capability.status} key=${imageKey} route=${primary.provider}/${primary.model} source=${capability.source}`);
    if (capability.status === 'unknown') {
      report.problem('IMAGE', `key=${imageKey} 能力未知（按 refs/routing.md 人工核对 pi-ai 数据）`);
    }
  }

  for (const item of [...staticBad, ...authBad].slice(0, 4)) {
    const kind = item.static === 'bad' ? 'static=missing-in-allowedModels' : 'auth=not-authorized';
    report.problem(item.static === 'bad' ? 'ROUTE' : 'AUTH', `key=${item.key} route=${item.value} ${kind}`);
  }
  if (invalid.length > 0) {
    for (const item of invalid.slice(0, 3)) report.problem('ROUTE', `key=${item.key} route=${item.value} invalid`);
  }
  if (authLabel === 'unchecked') {
    report.problem('AUTH', 'unchecked（未提供授权面；仅静态核对，技能须留痕并依赖派发错误 + 三档回退）');
  }

  if (staticBad.length > 0 || authBad.length > 0 || invalid.length > 0) {
    const total = staticBad.length + authBad.length + invalid.length;
    if (total > 4) report.problem('ROUTE', `另有 ${total - 4} 条未列出`);
    return exitWith(report, 'mismatch', 1);
  }
  return exitWith(report, authorized ? 'ok' : 'ok-static', 0);
});
