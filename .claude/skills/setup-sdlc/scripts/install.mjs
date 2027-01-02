// Copyright (c) 2026 Trung Luu. All rights reserved. See LICENSE in the repository.
// Cài skill setup-sdlc vào máy (~/.claude/skills), để gọi được trong một repo trống.
import { cpSync, rmSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const source = join(dirname(fileURLToPath(import.meta.url)), '..');
const target = join(process.env.CLAUDE_CONFIG_DIR || join(homedir(), '.claude'), 'skills', 'setup-sdlc');
rmSync(target, { recursive: true, force: true });
cpSync(source, target, { recursive: true });
console.log(`Đã cài vào ${target}.\nMở Claude Code trong thư mục repo mới rồi gõ /setup-sdlc`);
