#!/usr/bin/env node
// 页套拼装器：node page-set-build.mjs <src-dir> <out-dir>。只读 pages.mjs / parts/ / pages/，只写 HTML。
// 对比台 {{OPTIONS}} 按出现序：第 1 处 A=首页，第 2 处起 B=首页第一态。

import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const NAME = 'page-set-build';
const fail = (msg) => { console.error(`${NAME}: ${msg}`); process.exit(1); };
const read = (p) => readFileSync(p, 'utf8');
const trimEnd = (s) => s.replace(/\s+$/u, '');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const isDir = (p) => { try { return statSync(p).isDirectory(); } catch { return false; } };

// 单遍替换：替换值不再被二次扫描；未声明的占位符原样保留。
const fill = (tpl, values) => tpl.replace(/\{\{([A-Z][A-Z0-9_]*)\}\}/g, (all, key) => (key in values ? values[key] : all));

async function loadPages(src) {
  const modPath = join(src, 'pages.mjs');
  if (!existsSync(modPath)) fail(`缺少 ${modPath}`);
  let mod;
  try {
    mod = await import(pathToFileURL(modPath).href);
  } catch (err) {
    fail(`导入 ${modPath} 失败：${err instanceof Error ? err.message : err}`);
  }
  const { SET, PAGES } = mod;
  if (!SET || typeof SET !== 'object') fail('pages.mjs 缺少 export const SET');
  for (const key of ['slug', 'change', 'grade', 'generated']) {
    if (typeof SET[key] !== 'string' || SET[key].trim() === '') fail(`SET.${key} 必须是非空字符串`);
  }
  if (!Array.isArray(PAGES) || PAGES.length === 0) fail('pages.mjs 缺少非空 export const PAGES');
  const seen = new Set();
  const pages = PAGES.map((page, i) => {
    const at = `PAGES[${i}]`;
    if (!page || typeof page !== 'object') fail(`${at} 必须是对象`);
    const file = page.file;
    if (typeof file !== 'string' || file === 'index.html' || basename(file) !== file
      || !/^[A-Za-z0-9_-][A-Za-z0-9._-]*\.html$/.test(file)) {
      fail(`${at}.file 必须是安全的 .html 文件名（不得为 index.html）：${file}`);
    }
    if (seen.has(file)) fail(`${at}.file 重复：${file}`);
    seen.add(file);
    if (typeof page.title !== 'string' || page.title.trim() === '') fail(`${at}.title 必须是非空字符串`);
    const states = page.states ?? [];
    if (!Array.isArray(states)) fail(`${at}.states 必须是数组`);
    for (const [j, s] of states.entries()) {
      if (!s || typeof s.id !== 'string' || !/^[A-Za-z][A-Za-z0-9_-]*$/.test(s.id)
        || typeof s.label !== 'string' || s.label.trim() === '') {
        fail(`${at}.states[${j}] 需合法 id 与非空 label`);
      }
    }
    return {
      file,
      title: page.title,
      route: String(page.route ?? '—'),
      grade: String(page.grade ?? SET.grade),
      confirm: String(page.confirm ?? '—'),
      states,
    };
  });
  return { SET, pages };
}

async function main() {
  const [, , srcArg, outArg] = process.argv;
  if (!srcArg || !outArg) fail('用法：node page-set-build.mjs <src-dir> <out-set-dir>');
  const src = resolve(srcArg);
  const out = resolve(outArg);
  if (!isDir(src)) fail(`源目录不存在或不是目录：${src}`);
  if (src === out) fail('输出目录不得等于源目录');

  const { SET, pages } = await loadPages(src);
  const total = pages.length;
  const readPart = (...segs) => {
    const path = join(src, ...segs);
    if (!existsSync(path)) fail(`缺少 ${path}`);
    return read(path);
  };

  const style = trimEnd(readPart('parts', 'common.css'));
  const headTpl = readPart('parts', 'head.html');
  const navTpl = readPart('parts', 'nav.html');
  const indexTpl = readPart('parts', 'index.html');

  const navItems = (current) => pages.map((p) => (p.file === current
    ? `<a href="${p.file}" aria-current="page">${esc(p.title)}</a>`
    : `<a href="${p.file}">${esc(p.title)}</a>`)).join('');

  const indexBar = `变更 ${esc(SET.change)} · 页套 ${esc(SET.slug)} · 共 ${total} 页 · 集档 ${esc(SET.grade)} · 生成时间 ${esc(SET.generated)} · 「界面演示，非最终实现」`;
  const pageBar = (p, i) => `变更 ${esc(SET.change)} · 页套 ${esc(SET.slug)} · 页 ${esc(p.title)}（${i + 1}/${total}） · 分档 ${esc(p.grade)} · 生成时间 ${esc(SET.generated)} · 「界面演示，非最终实现」`;

  const rows = pages.map((p, i) => {
    const states = p.states.length === 0
      ? '<span class="muted">—</span>'
      : p.states.map((s) => `<a href="${p.file}#${s.id}">${esc(s.label)}</a>`).join(' · ');
    return [
      '<tr>',
      `<td data-th="页序">${i + 1}</td>`,
      `<td data-th="页面"><a href="${p.file}">${esc(p.title)}</a></td>`,
      `<td data-th="路由">${esc(p.route)}</td>`,
      `<td data-th="档">${esc(p.grade)}</td>`,
      `<td data-th="状态">${states}</td>`,
      `<td data-th="确认点">${esc(p.confirm)}</td>`,
      '</tr>',
    ].join('\n');
  }).join('\n');

  const optionHtml = (selected) => pages.map((p) => {
    const own = `<option value="${p.file}"${p.file === selected ? ' selected' : ''}>${esc(p.title)}</option>`;
    return own + p.states.map((s) => {
      const value = `${p.file}#${s.id}`;
      return `<option value="${value}"${value === selected ? ' selected' : ''}>${esc(`${p.title} · ${s.label}`)}</option>`;
    }).join('');
  }).join('');
  const firstState = pages[0].states[0] ? `${pages[0].file}#${pages[0].states[0].id}` : pages[0].file;
  const optsA = optionHtml(pages[0].file);
  const optsB = optionHtml(firstState);

  let optionNo = 0;
  const indexHtml = fill(indexTpl, {
    TITLE: esc(`页面地图 · 页套 ${SET.slug}`),
    SET: indexBar,
    PAGE_NO: '1',
    PAGE_TOTAL: String(total),
    GRADE: esc(SET.grade),
    NAV_ITEMS: '',
    STYLE: style,
    PAGE_CSS: '',
    INDEX_ROWS: rows,
  }).replace(/\{\{OPTIONS\}\}/g, () => (optionNo++ === 0 ? optsA : optsB));

  const outputs = pages.map((p, i) => {
    const bodyPath = join(src, 'pages', `${p.file}.body.html`);
    if (!existsSync(bodyPath)) fail(`缺少页面 body：${bodyPath}（body 文件名固定为 <file>.body.html）`);
    const cssPath = join(src, 'pages', `${p.file}.css`);
    const pageCss = existsSync(cssPath) ? trimEnd(read(cssPath)) : '';
    if (pageCss.includes('</style')) fail(`${cssPath} 不得包含 </style>`);
    const values = {
      TITLE: esc(`${p.title} · 页套 ${SET.slug}`),
      SET: pageBar(p, i),
      PAGE_NO: String(i + 1),
      PAGE_TOTAL: String(total),
      GRADE: esc(p.grade),
      NAV_ITEMS: navItems(p.file),
      STYLE: style,
      PAGE_CSS: pageCss,
      INDEX_ROWS: '',
    };
    const head = trimEnd(fill(headTpl, values));
    const nav = trimEnd(fill(navTpl, values));
    const body = trimEnd(read(bodyPath));
    return { file: p.file, html: `${head}\n\n${nav}\n\n<main class="wrap">\n${body}\n</main>\n</body>\n</html>\n` };
  });

  mkdirSync(out, { recursive: true });
  writeFileSync(join(out, 'index.html'), indexHtml);
  for (const { file, html } of outputs) writeFileSync(join(out, file), html);
  console.log(`built ${total} pages -> ${out}`);
}

main().catch((err) => fail(err instanceof Error ? err.message : String(err)));
