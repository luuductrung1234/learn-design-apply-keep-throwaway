// Copyright (c) 2026 Trung Luu. All rights reserved. See LICENSE in the repository.
// Chỉ chạy trong repo mẫu. Giữ file mẫu của skill setup-sdlc khớp với repo.
//   node .claude/skills/setup-sdlc/scripts/sync.mjs           tạo lại file mẫu sinh tự động
//   node .claude/skills/setup-sdlc/scripts/sync.mjs --accept  xác nhận đã xem lại các file mẫu viết tay
//   node .claude/skills/setup-sdlc/scripts/sync.mjs --check   báo lỗi nếu file mẫu lệch (dùng trong CI)
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const skill = join(dirname(fileURLToPath(import.meta.url)), '..');
const root = join(skill, '..', '..', '..');
const out = join(skill, 'assets', 'template');
const manifest = join(skill, 'assets', 'sources.json');
const mode = process.argv[2] ?? '';

// Đường dẫn trong file mẫu: không có thư mục ẩn và đuôi .tmpl, để Claude Code, ESLint, CodeQL không đọc nhầm.
const templatePath = (path) => `${path.replace(/(^|\/)\./g, '$1dot-')}.tmpl`;

const walk = (dir) => readdirSync(join(root, dir), { withFileTypes: true })
  .flatMap((e) => (e.isDirectory() ? walk(`${dir}/${e.name}`) : [`${dir}/${e.name}`]));

// Skill đi theo repo mới: mọi skill trừ chính setup-sdlc.
const skills = walk('.claude/skills').filter((path) => !path.startsWith('.claude/skills/setup-sdlc/'));

// File sinh tự động: chép nguyên, chỉ thay phần riêng của repo này.
const generated = [
  ...skills,
  '.claude/scripts/check-tokens.mjs', '.claude/scripts/github-mcp-headers.sh', '.claude/settings.json',
  '.claude/rules/tokens.md', '.claude/rules/working-agreements.md',
  '.github/scripts/projects.mjs', '.github/PROJECTS.md',
  '.github/workflows/projects.yml', '.github/workflows/codeql.yml', '.github/workflows/deploy-pages.yml',
  'home/build.mjs', 'home/minify.mjs', 'home/home.js', 'home/style.css', 'home/index.html',
  'e2e/serve.mjs', 'playwright.config.mjs', 'docs/WORKFLOW.md',
  '.gitignore', '.env.example', 'package.json', 'AGENTS.md', 'LICENSE',
];

// File viết tay trong assets/template: ghi lại mã băm của bản gốc để biết khi nào cần xem lại.
const handwritten = [
  'CLAUDE.md', 'README.md', 'docs/sdlc-profile.md', '.claude/claude-project.md', '.claude/tokens.json', '.mcp.json',
  '.github/projects.json', '.github/workflows/checks.yml', 'eslint.config.mjs', 'e2e/fixtures.mjs', 'e2e/home.spec.mjs',
];

const everywhere = [
  ['luuductrung1234/learn-design-apply-keep-throwaway', '{{OWNER}}/{{REPO}}'],
  ['learn-design-apply-keep-throwaway', '{{REPO}}'],
  ['2026 Trung Luu', '{{YEAR}} {{HOLDER}}'],
  ['Trung Luu', '{{HOLDER}}'],
];
const perFile = {
  '.claude/skills/create-pull-request/SKILL.md': [['đổi luật chơi của', 'đổi hành vi của'], ['night-sushi-market', '{{APP}}'], ['luuductrung1234', '{{REVIEWER}}']],
  '.claude/skills/follow-up-pr/SKILL.md': [['night-sushi-market, sửa điểm wasabi', '{{APP}}, sửa lỗi hiển thị']],
  '.github/PROJECTS.md': [['app: night-sushi-market', 'app: {{APP}}'], ['luuductrung1234', '{{OWNER}}']],
  'docs/WORKFLOW.md': [['night-sushi-market', '{{REPO}}-template']],
  'home/index.html': [
    [/<title>.*<\/title>/, '<title>{{PROJECT_NAME}}</title>'],
    [/(<meta name="description" content=")[^"]*/, '$1{{DESCRIPTION}}'],
    [/<h1>.*<\/h1>/, '<h1>{{PROJECT_NAME}}</h1>'],
    [/<p>Small apps[^<]*<\/p>/, '<p>{{DESCRIPTION}}</p>'],
    ['https://github.com/luuductrung1234/learn-design-apply-keep-throwaway', 'https://github.com/{{OWNER}}/{{REPO}}'],
  ],
  LICENSE: [['https://github.com/luuductrung1234', 'https://github.com/{{OWNER}}']],
};
// Chuỗi riêng của repo này, không được còn lại trong file mẫu.
const forbidden = /luuductrung|Trung Luu|night-sushi|shaken-raft|unfound-galaxy|learn-design-apply|Keep or Throwaway|wasabi|luật chơi|người chơi/i;

const read = (path) => readFileSync(join(root, path), 'utf8');
const hash = (path) => createHash('sha256').update(read(path).replace(/\r/g, '')).digest('hex').slice(0, 16);

function render(path) {
  let text = read(path);
  for (const [from, to] of [...(perFile[path] ?? []), ...everywhere]) text = typeof from === 'string' ? text.replaceAll(from, to) : text.replace(from, to);
  return text;
}

const problems = [];
const saved = existsSync(manifest) ? JSON.parse(readFileSync(manifest, 'utf8')) : {};

for (const path of generated) {
  const target = join(out, templatePath(path));
  const text = render(path);
  if (forbidden.test(text)) problems.push(`${path}: còn chuỗi riêng của repo mẫu. Thêm luật thay thế trong sync.mjs.`);
  if (mode === '--check') {
    if (!existsSync(target) || readFileSync(target, 'utf8') !== text) problems.push(`${path}: file mẫu đã cũ, chạy sync.mjs.`);
  } else {
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, text);
  }
}

const hashes = {};
for (const path of handwritten) {
  const target = join(out, templatePath(path));
  if (!existsSync(target)) problems.push(`${path}: thiếu file mẫu ${relative(root, target)}.`);
  else if (forbidden.test(readFileSync(target, 'utf8'))) problems.push(`${path}: file mẫu còn chuỗi riêng của repo mẫu.`);
  hashes[path] = mode === '--accept' ? hash(path) : saved[path];
  if (mode !== '--accept' && saved[path] !== hash(path)) {
    problems.push(`${path}: bản gốc đã đổi. Xem lại ${relative(root, target)}, rồi chạy sync.mjs --accept.`);
  }
}
if (mode === '--accept') writeFileSync(manifest, `${JSON.stringify(hashes, null, 2)}\n`);

for (const problem of problems) console.log(`${mode === '--check' ? '::error::' : '- '}${problem}`);
if (problems.length) process.exitCode = mode === '--check' ? 1 : 0;
else console.log('Skill setup-sdlc khớp với repo.');
