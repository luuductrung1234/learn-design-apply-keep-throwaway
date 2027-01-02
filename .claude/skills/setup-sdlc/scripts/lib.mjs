// Copyright (c) 2026 Trung Luu. All rights reserved. See LICENSE in the repository.
// Dùng chung cho setup.mjs. Chạy ở thư mục gốc của repo đang được thiết lập. Không bao giờ in giá trị token.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const skill = join(dirname(fileURLToPath(import.meta.url)), '..');
const templates = join(skill, 'assets', 'template');
const english = join(skill, 'assets', 'en');
export const LANGUAGES = { vi: 'tiếng Việt', en: 'English' };
export const catalog = JSON.parse(readFileSync(join(skill, 'catalog.json'), 'utf8'));
const STATE = '.claude/sdlc-setup.json';

export const read = (path) => { try { return readFileSync(path, 'utf8'); } catch { return ''; } };
export const json = (text, fallback = null) => { try { return JSON.parse(text); } catch { return fallback; } };
export function write(path, text) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
}

export const loadState = () => json(read(STATE), { config: {}, steps: {} });
export const saveState = (state) => write(STATE, `${JSON.stringify(state, null, 2)}\n`);

export function run(command, args, { timeout = 60_000, input, env } = {}) {
  const result = spawnSync(command, args, { encoding: 'utf8', timeout, input, env: { ...process.env, ...env } });
  return { ok: result.status === 0, out: `${result.stdout ?? ''}${result.stderr ?? ''}`.trim(), stdout: result.stdout ?? '' };
}

/** Gọi GitHub bằng tài khoản đang đăng nhập trong gh. */
export function gh(path, { method = 'GET', body } = {}) {
  const args = ['api', '-X', method, path];
  if (body) args.push('--input', '-');
  const result = run('gh', args, { input: body && JSON.stringify(body) });
  return { ok: result.ok, data: json(result.stdout), error: result.ok ? '' : result.out.split('\n').pop() };
}

// ---------- File mẫu ----------

const walk = (dir, prefix = '') => readdirSync(dir, { withFileTypes: true })
  .flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name), `${prefix}${e.name}/`) : [`${prefix}${e.name}`]));

export const stack = () => json(read('.github/sdlc.json'), {});

export function fill(text, config) {
  const values = {
    OWNER: config.owner, REPO: config.repo, PROJECT_NAME: config.projectName, DESCRIPTION: config.description,
    HOLDER: config.holder, YEAR: config.year, APP: config.app, REVIEWER: config.reviewer, LANGUAGE: LANGUAGES[config.language],
  };
  return text.replace(/\{\{([A-Z_]+)\}\}/g, (whole, key) => values[key] ?? whole);
}

const SMOKE = 'docs/smoke-spec.md';
export const smokePath = 'docs/specs/00000-setup-smoke/spec.md';

const targetOf = (template) => template.replace(/\.tmpl$/, '').replace(/(^|\/)dot-/g, '$1.');

// Bản tiếng Anh chỉ chứa phần khác bản gốc: nguyên file, hoặc bảng thay chuỗi cho file code.
function templateText(file, config) {
  const base = readFileSync(join(templates, file), 'utf8');
  if (config.language !== 'en') return base;
  const full = join(english, file);
  if (existsSync(full)) return readFileSync(full, 'utf8');
  const table = json(read(join(english, file.replace(/\.tmpl$/, '.replace.json'))), []);
  return table.reduce((text, [from, to]) => text.replaceAll(from, () => to), base);
}

export function templateFiles(config) {
  return walk(templates)
    .filter((file) => file !== `${SMOKE}.tmpl`)
    .map((file) => ({ target: targetOf(file), text: () => fill(templateText(file, config), config) }));
}

export const smokeSpec = (config) => fill(templateText(`${SMOKE}.tmpl`, config), config);

/** Không ghi đè file đã có, trừ khi được nêu tên trong force. */
export function render(config, force = []) {
  const result = { created: [], same: [], conflicts: [] };
  for (const { target, text } of templateFiles(config)) {
    const content = text();
    if (!existsSync(target) || force.includes(target)) {
      write(target, content);
      result.created.push(target);
    } else {
      result[read(target) === content ? 'same' : 'conflicts'].push(target);
    }
  }
  return result;
}
