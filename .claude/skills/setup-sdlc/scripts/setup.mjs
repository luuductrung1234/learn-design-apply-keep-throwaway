// Copyright (c) 2026 Trung Luu. All rights reserved. See LICENSE in the repository.
// Trợ lý thiết lập SDLC. Chạy ở thư mục gốc của repo đang thiết lập: node <skill>/scripts/setup.mjs <lệnh>
//   language vi|en                  chọn ngôn ngữ, việc đầu tiên phải làm
//   status                          các bước và bước tiếp theo
//   catalog                         tracker và MCP để chọn
//   config key=value ...            ghi lựa chọn
//   render [--force <file> ...]     tạo file từ mẫu, không ghi đè file đã có
//   apply github-settings|template-board|ruleset|mcp <id>|smoke
//   verify <bước>                   kiểm chứng; chỉ đạt mới được qua bước sau
//   confirm <bước> <mã> <ghi chú>   ghi xác nhận của developer cho mục máy không kiểm tra được
//   probe-prompt cloud|laptop       câu lệnh để dán vào thread của Claude Project
import { randomBytes } from 'node:crypto';
import { catalog, gh, json, LANGUAGES, loadState, read, render, run, saveState, smokePath, smokeSpec, stack, write } from './lib.mjs';
import { findBoard, statusField, STATUSES, STEPS } from './checks.mjs';

const [command, ...args] = process.argv.slice(2);
const state = loadState();
const { config } = state;
const done = (id) => state.steps[id]?.done === true;
const stop = (message) => { console.log(message); process.exit(1); };
const stepOf = (id) => STEPS.find((s) => s.id === id) ?? stop(`Không có bước "${id}". Xem: setup.mjs status`);

const CHOOSE = 'Chọn ngôn ngữ trước / Choose a language first: setup.mjs language vi|en';

function setLanguage([code]) {
  if (!Object.hasOwn(LANGUAGES, code ?? '')) stop(CHOOSE);
  if (config.language && config.language !== code && done('scaffold')) stop('File đã được tạo bằng ngôn ngữ cũ, không đổi được nữa / Files already exist in the other language.');
  config.language = code;
  state.steps.language = { done: true, checkedAt: new Date().toISOString(), confirmed: {} };
  saveState(state);
  console.log(`✔ ${LANGUAGES[code]}`);
}

function status() {
  if (!config.language) console.log(`${CHOOSE}\n`);
  STEPS.forEach((step, i) => console.log(`${done(step.id) ? '✓' : '○'} ${i + 1}. ${step.id}: ${step.title}`));
  const next = STEPS.find((s) => !done(s.id));
  console.log(next ? `\nBước tiếp theo: ${next.id}` : '\nĐã xong mọi bước.');
}

function setConfig() {
  if (!config.language) stop(CHOOSE);
  const ALLOWED = ['tracker', 'tasks', 'owner', 'repo', 'visibility', 'projectName', 'description', 'holder', 'year', 'app', 'reviewer', 'mcps'];
  for (const pair of args) {
    const at = pair.indexOf('=');
    const key = pair.slice(0, at);
    const value = pair.slice(at + 1).trim();
    if (at < 1 || !ALLOWED.includes(key)) stop(`Không nhận "${pair}". Khóa: ${ALLOWED.join(', ')}`);
    if (/[\n\r"`<>\\{}]/.test(value)) stop(`${key}: không dùng xuống dòng, nháy kép, ngoặc nhọn, dấu \\ hay backtick.`);
    if (['owner', 'repo', 'reviewer'].includes(key) && !/^[A-Za-z0-9_.-]+$/.test(value)) stop(`${key}: chỉ dùng chữ, số, ".", "_", "-".`);
    const list = { tracker: catalog.repoTrackers, tasks: catalog.taskTrackers }[key];
    if (list && !list.some((i) => i.id === value && i.supported)) stop(`"${value}" chưa được hỗ trợ.`);
    config[key] = value;
  }
  config.year ??= String(new Date().getFullYear());
  config.nonce ??= randomBytes(6).toString('hex');
  saveState(state);
  console.log(JSON.stringify(config, null, 2));
}

async function verify(id) {
  const step = stepOf(id);
  const blocker = STEPS.slice(0, STEPS.indexOf(step)).find((s) => !done(s.id));
  if (blocker) stop(`Chưa được qua bước này: bước "${blocker.id}" chưa đạt.`);
  const confirmed = state.steps[id]?.confirmed ?? {};
  const results = await step.check({ config, done });
  let pending = 0;
  for (const r of results) {
    if (r.key) {
      const note = confirmed[r.key];
      console.log(note ? `✔ (developer xác nhận) ${r.key}: ${note}` : `? CẦN XÁC NHẬN [${r.key}] ${r.ask}`);
      if (!note) pending++;
    } else {
      console.log(`${r.ok ? '✔' : '✘'} ${r.name}${!r.ok && r.detail ? ` — ${r.detail}` : ''}`);
      if (!r.ok) pending++;
    }
  }
  state.steps[id] = { done: !pending, checkedAt: new Date().toISOString(), confirmed };
  saveState(state);
  console.log(pending ? `\nCHƯA ĐẠT: ${pending} mục.` : `\nĐẠT bước "${id}".`);
  if (pending) process.exitCode = 1;
}

function confirm([id, key, ...note]) {
  stepOf(id);
  if (!key || !note.length) stop('Cần: confirm <bước> <mã> <developer đã nói gì>');
  state.steps[id] ??= { done: false, confirmed: {} };
  state.steps[id].confirmed[key] = note.join(' ');
  saveState(state);
  console.log(`Đã ghi. Chạy lại: setup.mjs verify ${id}`);
}

const need = (id) => { if (!done(id)) stop(`Cần đạt bước "${id}" trước.`); };

function call(path, method, body, label) {
  const result = gh(path, { method, body });
  console.log(`${result.ok ? '✔' : '✘'} ${label}${result.ok ? '' : ` — ${result.error}`}`);
  return result;
}

function applyPages(base) {
  const method = gh(`${base}/pages`).ok ? 'PUT' : 'POST';
  call(`${base}/pages`, method, { build_type: 'workflow' }, 'Pages qua Actions');
  call(`${base}/environments/github-pages`, 'PUT', { deployment_branch_policy: { protected_branches: false, custom_branch_policies: true } }, 'environment github-pages');
  const policies = gh(`${base}/environments/github-pages/deployment-branch-policies`).data?.branch_policies ?? [];
  if (!policies.some((p) => p.name === 'main')) call(`${base}/environments/github-pages/deployment-branch-policies`, 'POST', { name: 'main', type: 'branch' }, 'chỉ deploy từ main');
}

function applySettings() {
  const base = `repos/${config.owner}/${config.repo}`;
  call(base, 'PATCH', { has_issues: true, has_projects: true, delete_branch_on_merge: true }, 'cài đặt repo');
  call(`${base}/actions/permissions`, 'PUT', { enabled: true, allowed_actions: 'all' }, 'bật Actions');
  call(`${base}/actions/permissions/workflow`, 'PUT', { default_workflow_permissions: 'read', can_approve_pull_request_reviews: false }, 'quyền GITHUB_TOKEN');
  if (stack().deploy?.type === 'pages') applyPages(base);
  if (!gh(`${base}/labels/repo`).ok) call(`${base}/labels`, 'POST', { name: 'repo', color: 'ededed' }, 'nhãn repo');
  if (config.visibility === 'public') {
    call(base, 'PATCH', { security_and_analysis: { secret_scanning: { status: 'enabled' }, secret_scanning_push_protection: { status: 'enabled' } } }, 'secret scanning');
  }
}

function applyBoard() {
  const title = `${config.repo}-template`;
  let board = findBoard(config, title);
  if (!board) {
    const created = run('gh', ['project', 'create', '--owner', config.owner, '--title', title, '--format', 'json']);
    board = json(created.stdout) ?? stop(`Không tạo được board: ${created.out}`);
  }
  const field = statusField(config, board.number) ?? stop('Board không có field Status.');
  if (!STATUSES.every((s) => field.options.some((o) => o.name === s))) {
    const options = STATUSES.map((name, i) => `{name: "${name}", color: ${['GRAY', 'YELLOW', 'PURPLE', 'GREEN'][i]}, description: ""}`).join(', ');
    const result = run('gh', ['api', 'graphql', '-F', `field=${field.id}`, '-f', `query=mutation($field: ID!) { updateProjectV2Field(input: { fieldId: $field, singleSelectOptions: [${options}] }) { clientMutationId } }`]);
    if (!result.ok) stop(result.out);
  }
  console.log(`✔ Board mẫu: ${board.url}`);
}

function applyRuleset() {
  need('first-pr'); // CodeQL phải chạy một lần trước khi ruleset đòi kết quả của nó
  const base = `repos/${config.owner}/${config.repo}/rulesets`;
  const found = gh(base).data?.find((r) => r.name === 'main');
  call(found ? `${base}/${found.id}` : base, found ? 'PUT' : 'POST', {
    name: 'main',
    target: 'branch',
    enforcement: 'active',
    bypass_actors: [{ actor_id: 5, actor_type: 'RepositoryRole', bypass_mode: 'always' }],
    conditions: { ref_name: { include: ['~DEFAULT_BRANCH'], exclude: [] } },
    rules: [
      { type: 'deletion' },
      { type: 'non_fast_forward' },
      { type: 'pull_request', parameters: { required_approving_review_count: 0, dismiss_stale_reviews_on_push: false, require_code_owner_review: false, require_last_push_approval: false, required_review_thread_resolution: true } },
      ...(stack().codeql?.length ? [{ type: 'code_scanning', parameters: { code_scanning_tools: [{ tool: 'CodeQL', alerts_threshold: 'errors', security_alerts_threshold: 'high_or_higher' }] } }] : []),
    ],
  }, 'ruleset main');
}

function applyMcp(id) {
  const server = catalog.mcps.find((m) => m.id === id) ?? stop(`Không có MCP "${id}". Xem: setup.mjs catalog`);
  const file = json(read('.mcp.json'), { mcpServers: {} });
  file.mcpServers[id] = server.server;
  write('.mcp.json', `${JSON.stringify(file, null, 2)}\n`);
  console.log(`✔ .mcp.json có ${id}. Xác thực: ${server.auth}. Sau đó mở lại Claude Code, chấp nhận server, kiểm tra /mcp.`);
}

function apply([what, id]) {
  if (what === 'github-settings') { need('claude-code'); applySettings(); }
  else if (what === 'template-board') { need('github-settings'); applyBoard(); }
  else if (what === 'ruleset') applyRuleset();
  else if (what === 'mcp') { need('token'); applyMcp(id); }
  else if (what === 'smoke') {
    need('ruleset');
    write(smokePath, smokeSpec(config));
    console.log(`✔ ${smokePath}. Commit trên nhánh chore/setup-smoke rồi push. Không merge.`);
  } else stop('apply github-settings | template-board | ruleset | mcp <id> | smoke');
}

function probePrompt([kind]) {
  if (!['cloud', 'laptop'].includes(kind)) stop('probe-prompt cloud | laptop');
  const where = kind === 'cloud' ? 'Chạy thread này trên cloud' : 'Chạy thread này trên laptop của tôi (Work locally)';
  console.log(`${where}. Kiểm tra thiết lập: từ origin/main tạo nhánh claude/sdlc-probe-${kind} (trong worktree riêng nếu đang ở laptop), thêm đúng một file .sdlc-probe.json với nội dung {"nonce":"${config.nonce}","remote":"<giá trị biến môi trường CLAUDE_CODE_REMOTE, để chuỗi rỗng nếu không có>"}, commit "repo: setup probe" rồi push. Không mở pull request.`);
}

const commands = {
  language: () => setLanguage(args),
  status,
  catalog: () => console.log(JSON.stringify(catalog, null, 2)),
  config: setConfig,
  render: () => {
    need('repo');
    const result = render(config, args[0] === '--force' ? args.slice(1) : []);
    console.log(`Tạo ${result.created.length}, đã giống ${result.same.length}.`);
    if (result.conflicts.length) console.log(`File đã có và khác mẫu, KHÔNG ghi đè:\n  ${result.conflicts.join('\n  ')}`);
  },
  apply: () => apply(args),
  verify: () => verify(args[0]),
  confirm: () => confirm(args),
  'probe-prompt': () => probePrompt(args),
};

await (commands[command] ?? status)();
