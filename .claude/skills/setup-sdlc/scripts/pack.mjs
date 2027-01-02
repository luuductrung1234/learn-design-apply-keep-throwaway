// Copyright (c) 2026 Trung Luu. All rights reserved. See LICENSE in the repository.
// Chỉ chạy trong repo mẫu. Dựng thư mục package npm từ skill.
// Usage: node .claude/skills/setup-sdlc/scripts/pack.mjs <thư mục ra> [phiên bản]
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const skill = join(dirname(fileURLToPath(import.meta.url)), '..');
const root = join(skill, '..', '..', '..');
const meta = JSON.parse(readFileSync(join(skill, 'package.meta.json'), 'utf8'));
const [out, version = `${meta.versionBase}.0`] = process.argv.slice(2);

if (!out || (existsSync(out) && readdirSync(out).length)) {
  console.log('Cần một thư mục ra còn trống.');
  process.exit(1);
}
mkdirSync(out, { recursive: true });
cpSync(skill, join(resolve(out), 'skill'), {
  recursive: true,
  filter: (path) => !meta.exclude.includes(relative(skill, path).split(sep).join('/')),
});
cpSync(join(root, 'LICENSE'), join(out, 'LICENSE'));

// Tên lệnh là tên package bỏ phần scope.
const command = meta.name.split('/').pop();
writeFileSync(join(out, 'package.json'), `${JSON.stringify({
  name: meta.name,
  version,
  description: 'Installs the /setup-sdlc skill for Claude Code: an interactive AI SDLC setup for a new repository.',
  bin: { [command]: 'skill/scripts/install.mjs' },
  files: ['skill'],
  engines: { node: '>=22' },
  license: 'SEE LICENSE IN LICENSE',
  repository: { type: 'git', url: meta.repository },
  publishConfig: { access: meta.access },
}, null, 2)}\n`);

writeFileSync(join(out, 'README.md'), `# ${meta.name}

Run inside the folder of your new repository, then open Claude Code there and type \`/setup-sdlc\`.

Chạy trong thư mục repo mới, rồi mở Claude Code ở đó và gõ \`/setup-sdlc\`.

\`\`\`bash
npx ${meta.name}
\`\`\`

\`--global\` installs into \`~/.claude/skills\`, \`--force\` replaces an installed copy.

Proprietary: all rights reserved. See LICENSE. Only the owner and people the owner authorizes may use it.
`);

console.log(`${meta.name}@${version}`);
