// Copyright (c) 2026 Trung Luu. All rights reserved. See LICENSE in the repository.
// Cảnh báo access token sắp hết hạn theo .claude/tokens.json. Không có gì cần báo thì không in gì.
// Không bao giờ in giá trị token. Giá trị chỉ được gửi tới api.github.com để đọc ngày hết hạn.

import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (path) => {
  try { return readFileSync(join(root, path), 'utf8'); } catch { return ''; }
};
const envEntries = (text) =>
  [...text.matchAll(/^[ \t]*(?:export[ \t]+)?([A-Za-z_]\w*)[ \t]*=(.*)$/gm)]
    .map(([, name, value]) => [name, value.replace(/["' \t\r]/g, '')]);

// Ngày hết hạn đọc từ GitHub: 'YYYY-MM-DD', 'never', 'rejected', hoặc null nếu không hỏi được.
async function askGitHub(value) {
  if (!/^(ghp_|github_pat_)\w+$/.test(value ?? '')) return null;
  try {
    const res = await fetch('https://api.github.com/user', {
      headers: { authorization: `Bearer ${value}`, 'user-agent': 'check-tokens' },
      redirect: 'error',
      signal: AbortSignal.timeout(5000),
    });
    if (res.status === 401) return 'rejected';
    if (!res.ok) return null;
    const header = res.headers.get('github-authentication-token-expiration');
    return header ? header.slice(0, 10) : 'never';
  } catch {
    return null;
  }
}

async function main() {
  const { warnDays, tokens } = JSON.parse(read('.claude/tokens.json'));
  const local = Object.fromEntries(envEntries(read('.env')));
  const today = Date.parse(new Date().toISOString().slice(0, 10));
  const lines = [];

  for (const { name, store, check, expires, renew } of tokens) {
    const live = store === 'env' && check === 'github' ? await askGitHub(local[name] || process.env[name]) : null;
    if (live === 'rejected') {
      lines.push(`${name}: GitHub từ chối token (hết hạn hoặc bị thu hồi). Tạo lại tại ${renew}`);
      continue;
    }
    const date = live ?? expires;
    if (live && live !== expires) lines.push(`${name}: ghi "expires": "${live}" vào .claude/tokens.json.`);
    if (date === 'never') continue;
    const days = Math.round((Date.parse(date ?? '') - today) / 86400000);
    if (Number.isNaN(days)) {
      lines.push(`${name}: chưa biết ngày hết hạn. Xem tại ${renew} rồi ghi vào .claude/tokens.json ("YYYY-MM-DD" hoặc "never").`);
    } else if (days <= warnDays) {
      const when = days < 0 ? `đã hết hạn ngày ${date}` : `hết hạn ngày ${date} (còn ${days} ngày)`;
      lines.push(`${name}: ${when}. Tạo lại tại ${renew}`);
    }
  }

  // Token mới mà quên khai báo.
  const workflows = '.github/workflows';
  let files = [];
  try { files = readdirSync(join(root, workflows)); } catch { /* không có workflow */ }
  const used = [
    ...envEntries(read('.env') + '\n' + read('.env.example')).map(([name]) => name),
    ...files.flatMap((file) => [...read(join(workflows, file)).matchAll(/secrets\.(\w+)/g)].map((m) => m[1])),
  ].filter((name) => /(TOKEN|PAT|KEY|SECRET)$/.test(name) && name !== 'GITHUB_TOKEN');
  for (const name of new Set(used)) {
    if (!tokens.some((t) => t.name === name)) lines.push(`${name}: chưa khai báo trong .claude/tokens.json.`);
  }

  if (lines.length) {
    console.log('Kiểm tra token: báo cho chủ repo các mục sau trong câu trả lời đầu tiên.');
    for (const line of lines) console.log(`- ${line}`);
  }
}

// Lỗi của việc kiểm tra không được chặn phiên làm việc.
main().catch((error) => console.log(`Kiểm tra token không chạy được: ${error.name}. Xem .claude/tokens.json.`));
