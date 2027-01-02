// Copyright (c) 2026 Trung Luu. All rights reserved. See LICENSE in the repository.
// Chỉ chạy trong repo mẫu. Đóng gói, cài bằng npx vào thư mục trống, rồi tạo thử dự án ở cả hai ngôn ngữ.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const skill = join(dirname(fileURLToPath(import.meta.url)), '..');
const meta = JSON.parse(readFileSync(join(skill, 'package.meta.json'), 'utf8'));
const temp = mkdtempSync(join(tmpdir(), 'setup-sdlc-'));
const run = (command, args, cwd) => execFileSync(command, args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
const walk = (dir, prefix = '') => readdirSync(dir, { withFileTypes: true })
  .flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name), `${prefix}${e.name}/`) : [`${prefix}${e.name}`]));

try {
  const pkg = join(temp, 'pkg');
  run('node', [join(skill, 'scripts', 'pack.mjs'), pkg]);
  const [{ filename }] = JSON.parse(run('npm', ['pack', '--json', '--pack-destination', temp], pkg));
  const npx = (cwd, ...args) => run('npm', ['exec', '--yes', `--package=${join(temp, filename)}`, '--', meta.name.split('/').pop(), ...args], cwd);
  const expected = walk(skill).filter((file) => !meta.exclude.includes(file) && !file.endsWith('.DS_Store')).sort();

  for (const language of ['vi', 'en']) {
    const repo = join(temp, `repo-${language}`);
    mkdirSync(repo);
    run('git', ['init', '-q'], repo);
    npx(repo);
    const installed = join(repo, '.claude', 'skills', 'setup-sdlc');
    assert.deepEqual(walk(installed).filter((file) => file !== '.gitignore').sort(), expected, 'package thiếu hoặc thừa file');
    assert.equal(run('git', ['status', '--porcelain'], repo), '', 'skill đã cài không được hiện trong git status');
    assert.throws(() => npx(repo), 'cài lại không có --force phải dừng');
    npx(repo, '--force');

    const setup = (...args) => run('node', [join(installed, 'scripts', 'setup.mjs'), ...args], repo);
    setup('language', language);
    setup('config', 'tracker=github', 'tasks=github-issues', 'owner=octo', 'repo=demo', 'visibility=public',
      'projectName=Demo', 'description=Demo.', 'holder=Octo', 'app=demo', 'reviewer=octo');
    // Các bước cần GitHub thật thì đánh dấu đạt, để thử được bước tạo file.
    const state = join(repo, '.claude', 'sdlc-setup.json');
    const data = JSON.parse(readFileSync(state, 'utf8'));
    for (const id of ['tools', 'config', 'repo']) data.steps[id] = { done: true };
    writeFileSync(state, JSON.stringify(data));
    setup('render');
    assert.match(setup('verify', 'scaffold'), /ĐẠT bước "scaffold"/);
    assert.ok(existsSync(join(repo, 'CLAUDE.md')));
    console.log(`✔ npx ${meta.name}, tạo dự án "${language}"`);
  }
} finally {
  rmSync(temp, { recursive: true, force: true });
}
