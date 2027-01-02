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
  '.github/scripts/projects.mjs', '.github/PROJECTS.md', '.github/workflows/projects.yml',
  '.env.example', 'AGENTS.md', 'LICENSE',
];

// File viết tay trong assets/template: ghi lại mã băm của bản gốc để biết khi nào cần xem lại.
const handwritten = [
  'CLAUDE.md', 'README.md', 'docs/sdlc-profile.md', 'docs/WORKFLOW.md', '.claude/claude-project.md', '.claude/tokens.json',
  '.mcp.json', '.gitignore', '.github/projects.json', '.github/workflows/checks.yml', '.github/workflows/codeql.yml',
];

const everywhere = [
  ['luuductrung1234/learn-design-apply-keep-throwaway', '{{OWNER}}/{{REPO}}'],
  ['learn-design-apply-keep-throwaway', '{{REPO}}'],
  ['2026 Trung Luu', '{{YEAR}} {{HOLDER}}'],
  ['Trung Luu', '{{HOLDER}}'],
];
const perFile = {
  '.claude/rules/working-agreements.md': [[' (spec cũ trong `docs/superpowers/specs/`)', '']],
  '.claude/skills/create-pull-request/SKILL.md': [
    ['spec mới nằm ở `docs/specs/NNNNN-ten/`, spec cũ ở `docs/superpowers/specs/`', 'spec nằm ở `docs/specs/NNNNN-ten/`'],
    ['Repo này công khai: không đưa', 'Repo công khai thì không đưa'],
    ['merge vào `main` là deploy ngay', 'merge vào `main` có thể deploy ngay'],
    ['tên thư mục của app (`home` cho trang chủ)', 'tên app trong `.github/projects.json`'],
    ['- [ ] `?v=` bumped where `index.html` uses it (or "not applicable")\n', ''],
    ['đổi luật chơi của', 'đổi hành vi của'], ['night-sushi-market', '{{APP}}'], ['luuductrung1234', '{{REVIEWER}}']],
  '.claude/skills/follow-up-pr/SKILL.md': [
    ['night-sushi-market, sửa điểm wasabi', '{{APP}}, sửa lỗi hiển thị'],
    ['Repo này công khai, ai cũng comment được.', 'Người khác cũng có thể comment vào repo.'],
    ['ESLint báo cảnh báo. Check `Lint` vẫn xanh', 'Lint báo cảnh báo. Check `Lint` có thể vẫn xanh'],
    ['`npm ci --ignore-scripts && npm run lint`', '`node .github/scripts/run.mjs setup lint`'],
    ['cảnh báo ESLint', 'cảnh báo lint'],
    ['`npm run lint` không còn cảnh báo', 'lint không còn cảnh báo'],
  ],
  '.claude/skills/onboard-project/SKILL.md': [['npm ci --ignore-scripts', 'node .github/scripts/run.mjs setup']],
  '.github/PROJECTS.md': [
    ['App là thư mục có `index.html` (ngay trong đó hoặc trong `public/`), hoặc tên ở `app:` của spec.', 'App là một tên trong `apps` của `projects.json`, hoặc tên ở `app:` của spec.'],
    ['một issue được gắn nhãn là tên thư mục app', 'một issue được gắn nhãn là tên app'],
    ['một PR thêm app mới (`index.html` mới, hoặc spec của app chưa có code).', 'một PR thêm app vào `apps`, hoặc thêm spec của app mới.'],
    [/Workflow đọc spec ở hai nơi:[\s\S]*?thì issue mới được tạo\./, 'Workflow chỉ đọc spec ở `docs/specs/NNNNN-ten/spec.md` (`intent.md`, `plan.md` và `design.md` bị bỏ qua), do skill `write-spec` tạo.'],
    ['app: night-sushi-market', 'app: {{APP}}'],
    ['luuductrung1234', '{{OWNER}}'],
  ],
  LICENSE: [['https://github.com/luuductrung1234', 'https://github.com/{{OWNER}}']],
};
// Chuỗi riêng của repo này, không được còn lại trong file mẫu.
const forbidden = /luuductrung|Trung Luu|night-sushi|shaken-raft|unfound-galaxy|learn-design-apply|Keep or Throwaway|wasabi|luật chơi|người chơi/i;

// File mẫu không được giả định công nghệ của dự án. projects.mjs còn nhánh dò thư mục cho repo mẫu.
const stackBound = /eslint|GitHub Pages|index\.html|npm (ci|run)|playwright|localStorage|trang chủ/i;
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
  if (!path.endsWith('projects.mjs') && stackBound.test(text)) problems.push(`${path}: còn chữ gắn với công nghệ của repo mẫu. Thêm luật thay thế trong sync.mjs.`);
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
  else if (forbidden.test(readFileSync(target, 'utf8')) || stackBound.test(readFileSync(target, 'utf8'))) {
    problems.push(`${path}: file mẫu còn chuỗi riêng hoặc công nghệ của repo mẫu.`);
  }
  hashes[path] = mode === '--accept' ? hash(path) : saved[path];
  if (mode !== '--accept' && saved[path] !== hash(path)) {
    problems.push(`${path}: bản gốc đã đổi. Xem lại ${relative(root, target)}, rồi chạy sync.mjs --accept.`);
  }
}
// Bản tiếng Anh. File nguyên: ghi mã băm của bản tiếng Việt để biết khi nào phải dịch lại. Bảng thay chuỗi: chuỗi gốc phải còn.
const vietnamese = /[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹáàãéèíìóòõúùý]/i;
const english = join(skill, 'assets', 'en');
const list = (dir, prefix = '') => readdirSync(dir, { withFileTypes: true })
  .flatMap((e) => (e.isDirectory() ? list(join(dir, e.name), `${prefix}${e.name}/`) : [`${prefix}${e.name}`]));
const placeholders = (text) => [...new Set(text.match(/\{\{[A-Z_]+\}\}/g))].sort().join(' ');

function translate(file, source) {
  const full = join(english, file);
  if (existsSync(full)) {
    const key = `en:${file}`;
    const now = createHash('sha256').update(source).digest('hex').slice(0, 16);
    hashes[key] = mode === '--accept' ? now : saved[key];
    if (mode !== '--accept' && saved[key] !== now) problems.push(`${file}: bản tiếng Việt đã đổi. Dịch lại assets/en/${file}, rồi chạy sync.mjs --accept.`);
    return readFileSync(full, 'utf8');
  }
  const table = join(english, file.replace(/\.tmpl$/, '.replace.json'));
  if (!existsSync(table)) return null;
  return JSON.parse(readFileSync(table, 'utf8')).reduce((text, [from, to]) => {
    if (!text.includes(from)) problems.push(`${file}: bảng tiếng Anh còn chuỗi không có trong bản gốc: ${from}`);
    return text.replaceAll(from, () => to);
  }, source);
}

const templates = list(out);
for (const file of templates) {
  const source = readFileSync(join(out, file), 'utf8').replace(/\r/g, '');
  if (!vietnamese.test(source)) continue;
  const text = translate(file, source);
  if (text === null) { problems.push(`${file}: chưa có bản tiếng Anh trong assets/en.`); continue; }
  if (vietnamese.test(text)) problems.push(`${file}: bản tiếng Anh còn tiếng Việt.`);
  if (placeholders(text) !== placeholders(source)) problems.push(`${file}: bản tiếng Anh khác chỗ điền {{...}} so với bản gốc.`);
  if (forbidden.test(text) || (!file.includes('projects.mjs') && stackBound.test(text))) problems.push(`${file}: bản tiếng Anh còn chuỗi riêng hoặc công nghệ của repo mẫu.`);
}
for (const file of list(english)) {
  const source = file.replace(/\.replace\.json$/, '.tmpl');
  if (!templates.includes(source)) problems.push(`assets/en/${file}: không còn bản gốc.`);
}
if (mode === '--accept') writeFileSync(manifest, `${JSON.stringify(hashes, null, 2)}\n`);

for (const problem of problems) console.log(`${mode === '--check' ? '::error::' : '- '}${problem}`);
if (problems.length) process.exitCode = mode === '--check' ? 1 : 0;
else console.log('Skill setup-sdlc khớp với repo.');
