#!/usr/bin/env node
// Copyright (c) 2026 Trung Luu. All rights reserved. See LICENSE in the repository.
// Cài skill setup-sdlc vào repo ở thư mục hiện tại, hoặc vào ~/.claude với --global. Đây cũng là lệnh của `npx`.
import { cpSync, existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const USAGE = `setup-sdlc: cài skill /setup-sdlc cho Claude Code / installs the /setup-sdlc skill for Claude Code

  (mặc định / default)  vào ./.claude/skills/setup-sdlc   into the current folder
  --global              vào ~/.claude/skills/setup-sdlc   for every folder
  --force               ghi đè bản đã cài                 replace an installed copy
  --help`;

const stop = (message, code = 1) => { console.log(message); process.exit(code); };
const args = process.argv.slice(2);
if (args.includes('--help')) stop(USAGE, 0);
const unknown = args.filter((a) => a !== '--global' && a !== '--force');
if (unknown.length) stop(`Không nhận / Unknown option: ${unknown.join(' ')}\n\n${USAGE}`);
if (Number(process.versions.node.split('.')[0]) < 22) stop('Cần Node.js 22 trở lên / Node.js 22 or newer is required.');

const source = join(dirname(fileURLToPath(import.meta.url)), '..');
const global_ = args.includes('--global');
const base = global_ ? process.env.CLAUDE_CONFIG_DIR || join(homedir(), '.claude') : resolve('.claude');
const target = join(base, 'skills', 'setup-sdlc');
if (resolve(source) === resolve(target)) stop('Skill đã ở đây rồi / The skill is already here.', 0);
if (existsSync(target) && !args.includes('--force')) stop(`Đã có / Already installed: ${target}\nGhi đè thì thêm / To replace it add: --force`);

// File chỉ dùng ở repo mẫu. Bản cài từ npm không có sẵn các file này, bản cài từ clone thì phải bỏ ra.
const meta = join(source, 'package.meta.json');
const exclude = existsSync(meta) ? JSON.parse(readFileSync(meta, 'utf8')).exclude : [];
rmSync(target, { recursive: true, force: true });
cpSync(source, target, { recursive: true, filter: (path) => !exclude.includes(relative(source, path).split(sep).join('/')) });
// Thư mục tự bỏ qua chính nó, để skill không lọt vào commit của repo mới.
if (!global_) writeFileSync(join(target, '.gitignore'), '*\n');

console.log(`✔ ${target}
Mở Claude Code ${global_ ? 'trong thư mục repo mới' : 'trong thư mục này'} rồi gõ /setup-sdlc
Open Claude Code ${global_ ? 'in your new repo folder' : 'in this folder'} and type /setup-sdlc`);
