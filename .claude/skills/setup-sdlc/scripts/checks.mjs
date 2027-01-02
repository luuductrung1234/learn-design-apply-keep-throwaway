// Copyright (c) 2026 Trung Luu. All rights reserved. See LICENSE in the repository.
// Các bước thiết lập và cách kiểm chứng từng bước. Thứ tự trong STEPS là thứ tự bắt buộc.
// check(ctx) trả về danh sách { name, ok, detail } (máy kiểm tra được) và { key, ask } (developer phải xác nhận).
import { existsSync, readdirSync } from 'node:fs';
import { catalog, gh, json, read, run, smokePath, stack, templateFiles } from './lib.mjs';

const auto = (name, ok, detail = '') => ({ name, ok: Boolean(ok), detail });
const manual = (key, ask) => ({ key, ask });

const repoPath = (config) => `repos/${config.owner}/${config.repo}`;
const onMain = (config, path) => gh(`${repoPath(config)}/contents/${path}?ref=main`);
const decode = (content) => Buffer.from(content ?? '', 'base64').toString('utf8');
const envValue = (name) => read('.env').match(new RegExp(`^[ \\t]*(?:export[ \\t]+)?${name}[ \\t]*=(.*)$`, 'm'))?.[1].replace(/["' \t\r]/g, '') ?? '';

function tools() {
  const version = (cmd) => run(cmd, ['--version']);
  const node = Number(process.versions.node.split('.')[0]);
  const scopes = run('gh', ['api', '-i', 'user']).out.match(/^x-oauth-scopes:(.*)$/im)?.[1] ?? '';
  return [
    auto('git', version('git').ok),
    auto('Node.js >= 22', node >= 22, process.versions.node),
    auto('npm', version('npm').ok),
    auto('Claude Code CLI', version('claude').ok, 'cần lệnh `claude` trong PATH'),
    auto('gh đã đăng nhập', run('gh', ['auth', 'status']).ok, 'chạy: gh auth login'),
    ...['repo', 'workflow', 'project'].map((s) => auto(`gh có scope ${s}`, new RegExp(`\\b${s}\\b`).test(scopes), `chạy: gh auth refresh -h github.com -s ${s}`)),
  ];
}

const CONFIG_KEYS = ['tracker', 'tasks', 'owner', 'repo', 'visibility', 'projectName', 'description', 'holder', 'year', 'app', 'reviewer', 'language'];

function config({ config: c }) {
  const supported = (list, id) => catalog[list].some((item) => item.id === id && item.supported);
  return [
    ...CONFIG_KEYS.map((key) => auto(`config ${key}`, c[key], `chạy: setup.mjs config ${key}=...`)),
    auto('repo tracker được hỗ trợ', supported('repoTrackers', c.tracker), c.tracker),
    auto('task tracker được hỗ trợ', supported('taskTrackers', c.tasks), c.tasks),
    auto('tên app hợp lệ', /^[a-z][a-z0-9-]*$/.test(c.app ?? '') && !['repo', 'docs'].includes(c.app), 'chữ thường, số, gạch ngang'),
    auto('visibility', ['public', 'private'].includes(c.visibility), 'public hoặc private'),
  ];
}

function repo({ config: c }) {
  const info = gh(repoPath(c));
  const origin = run('git', ['remote', 'get-url', 'origin']).stdout.trim();
  const list = [
    auto('repo tồn tại trên GitHub', info.ok, info.error),
    auto('bạn có quyền admin', info.data?.permissions?.admin),
    auto('visibility khớp', info.data && info.data.private === (c.visibility === 'private')),
    auto('origin trỏ đúng repo', new RegExp(`github\\.com[:/]${c.owner}/${c.repo}(\\.git)?$`, 'i').test(origin), origin),
    auto('nhánh mặc định là main', info.data?.default_branch === 'main', info.data?.default_branch),
    auto('main đã có commit trên GitHub', gh(`${repoPath(c)}/commits/main`).ok, 'cần một commit đầu tiên trên main'),
  ];
  if (c.visibility === 'private') {
    list.push(manual('private-plan', 'Repo private: gói GitHub của bạn có Pages, ruleset và code scanning cho repo private không? Gói Free thì không.'));
  }
  return list;
}

function scaffold({ config: c }) {
  const files = templateFiles(c);
  const missing = files.filter((f) => !existsSync(f.target)).map((f) => f.target);
  const unfilled = files.filter((f) => /\{\{[A-Z_]+\}\}/.test(read(f.target))).map((f) => f.target);
  return [
    auto(`đủ ${files.length} file`, !missing.length, missing.join(', ')),
    auto('không còn chỗ trống {{...}}', !unfilled.length, unfilled.join(', ')),
    auto('.env bị git bỏ qua', run('git', ['check-ignore', '-q', '.env']).ok),
  ];
}

// Ngôn ngữ CodeQL và build mode được phép. Nguồn: docs.github.com, "CodeQL code scanning for compiled languages".
const CODEQL = {
  actions: ['none'], 'javascript-typescript': ['none'], python: ['none'], ruby: ['none'], rust: ['none'],
  'c-cpp': ['none', 'autobuild', 'manual'], csharp: ['none', 'autobuild', 'manual'], 'java-kotlin': ['none', 'autobuild', 'manual'],
  go: ['autobuild', 'manual'], swift: ['autobuild', 'manual'],
};
const trivial = (command) => /^\s*(true|:|exit 0|echo( .*)?)?\s*$/.test(command ?? '');
const codeqlOn = () => (stack().codeql?.length ?? 0) > 0;
const workflowFiles = () => (existsSync('.github/workflows') ? readdirSync('.github/workflows').map((f) => `.github/workflows/${f}`) : []);

function stackStep({ config: c }) {
  const s = stack();
  const commands = s.commands ?? {};
  const apps = json(read('.github/projects.json'))?.apps ?? [];
  const codeql = s.codeql ?? null;
  const deploy = s.deploy ?? {};
  const marked = [...workflowFiles(), 'CLAUDE.md', 'docs/sdlc-profile.md', '.claude/claude-project.md'].filter((f) => read(f).includes('STACK:'));
  const list = [
    auto('apps trong projects.json có app đầu tiên', apps.includes(c.app), apps.join(', ')),
    auto('tên app hợp lệ', apps.every((a) => /^[a-z][a-z0-9-]*$/.test(a) && !['repo', 'docs'].includes(a)), apps.join(', ')),
    auto('lệnh lint', !trivial(commands.lint), 'khai báo commands.lint trong .github/sdlc.json'),
    auto('lệnh unit test', !trivial(commands.unit), 'khai báo commands.unit trong .github/sdlc.json'),
    auto('codeql hợp lệ', Array.isArray(codeql) && codeql.every((l) => CODEQL[l.language]?.includes(l['build-mode'])), 'xem references/stack.md'),
    auto('repo public thì CodeQL quét ít nhất actions', c.visibility !== 'public' || codeql?.some((l) => l.language === 'actions')),
    auto('deploy hợp lệ', ['none', 'pages', 'other'].includes(deploy.type) && (deploy.type === 'none' || existsSync(`.github/workflows/${deploy.workflow}`)), 'type none|pages|other; khác none thì workflow phải có trong .github/workflows'),
    auto('đã điền hết chỗ đánh dấu STACK:', !marked.length, marked.join(', ')),
    auto('có file thực thi trong checks.yml', read('.github/workflows/checks.yml').includes('.github/scripts/run.mjs'), 'CI phải chạy lệnh qua run.mjs'),
    manual('stack', 'Developer đã chọn công nghệ, cấu trúc app, cách deploy và đồng ý với code khởi tạo.'),
  ];
  if (trivial(commands.e2e)) list.push(manual('no-e2e', 'Dự án không có test end-to-end: developer xác nhận và nêu lý do.'));
  return list;
}

function local() {
  const step = (name) => {
    const result = run('node', ['.github/scripts/run.mjs', name], { timeout: 600_000 });
    return auto(name, result.ok, result.out.split('\n').slice(-15).join('\n'));
  };
  return [
    ...['setup', 'lint', 'unit', 'build', 'e2e'].filter((name) => stack().commands?.[name]).map(step),
    manual('tests-real', 'Đầu ra của `node .github/scripts/run.mjs unit e2e` cho thấy có bài test thật đã chạy (số bài), và lint được cấu hình để cảnh báo cũng làm nó hỏng hoặc được đọc.'),
  ];
}

async function token({ config: c }) {
  const value = envValue('GITHUB_PAT');
  let status = 0;
  let push = false;
  if (value) {
    const res = await fetch(`https://api.github.com/${repoPath(c)}`, { headers: { authorization: `Bearer ${value}`, 'user-agent': 'setup-sdlc' }, redirect: 'error' }).catch(() => null);
    status = res?.status ?? 0;
    push = res?.ok && (await res.json()).permissions?.push;
  }
  return [
    auto('.env có GITHUB_PAT', value, 'developer tự điền vào .env, không dán vào chat'),
    auto('.env không bị theo dõi', !run('git', ['ls-files', '--error-unmatch', '.env']).ok),
    auto('GITHUB_PAT đọc được repo', status === 200, `GitHub trả ${status}`),
    auto('GITHUB_PAT được push', push),
  ];
}

function mcp({ config: c }) {
  const chosen = (c.mcps ?? '').split(',').filter(Boolean);
  const servers = json(read('.mcp.json'))?.mcpServers ?? {};
  const listing = run('claude', ['mcp', 'list'], { timeout: 120_000 }).out.split('\n');
  return [
    auto('đã chọn MCP', chosen.includes('github'), 'chạy: setup.mjs config mcps=github,... (github bắt buộc)'),
    ...chosen.flatMap((id) => {
      const known = catalog.mcps.find((m) => m.id === id);
      const line = listing.find((l) => l.startsWith(`${id}:`)) ?? '';
      return [
        auto(`${id}: có trong catalog`, known),
        auto(`${id}: khai báo trong .mcp.json`, JSON.stringify(servers[id]) === JSON.stringify(known?.server), `chạy: setup.mjs apply mcp ${id}`),
        auto(`${id}: đã kết nối`, /✔|✓/.test(line), line || 'không thấy trong `claude mcp list`'),
        manual(`tool-${id}`, `${id}: Claude gọi thử một tool (${known?.tryIt}) và ghi kết quả`),
      ];
    }),
  ];
}

function claudeCode() {
  const hook = JSON.stringify(json(read('.claude/settings.json'))?.hooks?.SessionStart ?? []);
  const tokens = json(read('.claude/tokens.json'))?.tokens ?? [];
  const skills = ['capture-intent', 'write-spec', 'write-plan', 'build-slice', 'change-requirement', 'create-pull-request', 'follow-up-pr', 'split-work', 'grill-me-to-capture-intent', 'onboard-project'];
  const checked = run('node', ['.claude/scripts/check-tokens.mjs']);
  return [
    auto('hook kiểm tra token', hook.includes('check-tokens.mjs')),
    auto('đủ skill SDLC', skills.every((s) => existsSync(`.claude/skills/${s}/SKILL.md`))),
    auto('ngày hết hạn của mọi token', tokens.length && tokens.every((t) => t.expires), 'điền "expires" trong .claude/tokens.json ("YYYY-MM-DD" hoặc "never")'),
    auto('check-tokens chạy được', checked.ok && !/không chạy được|chưa khai báo/.test(checked.out), checked.out),
    manual('trust', 'Developer đã mở Claude Code trong repo, chấp nhận tin cậy thư mục và thấy /capture-intent trong danh sách lệnh'),
  ];
}

// Những mục chỉ có khi dự án khai báo trong .github/sdlc.json.
function stackSettings(get) {
  const { deploy = {}, secrets = [], variables = [] } = stack();
  const names = (path, key) => (get(path)?.[key] ?? []).map((item) => item.name);
  const list = [];
  if (deploy.type === 'pages') {
    const policies = get('/environments/github-pages/deployment-branch-policies')?.branch_policies ?? [];
    list.push(
      auto('Pages dùng GitHub Actions', get('/pages')?.build_type === 'workflow'),
      auto('environment github-pages chỉ nhận main', policies.length === 1 && policies[0].name === 'main'),
    );
  }
  if (secrets.length) {
    const found = names('/actions/secrets', 'secrets');
    list.push(...secrets.map((s) => auto(`secret ${s}`, found.includes(s), `developer tự chạy: gh secret set ${s}`)));
  }
  if (variables.length) {
    const found = names('/actions/variables', 'variables');
    list.push(...variables.map((v) => auto(`variable ${v}`, found.includes(v), `gh variable set ${v}`)));
  }
  return list;
}

function githubSettings({ config: c }) {
  const get = (path) => gh(`${repoPath(c)}${path}`).data;
  const info = get('');
  const actions = get('/actions/permissions');
  const workflow = get('/actions/permissions/workflow');
  const scanning = info?.security_and_analysis ?? {};
  const list = [
    auto('Issues và Projects bật', info?.has_issues && info?.has_projects),
    auto('tự xoá nhánh sau merge', info?.delete_branch_on_merge),
    auto('Actions bật', actions?.enabled),
    auto('GITHUB_TOKEN mặc định chỉ đọc', workflow?.default_workflow_permissions === 'read'),
    auto('CodeQL default setup tắt (dùng workflow)', get('/code-scanning/default-setup')?.state !== 'configured'),
    auto('nhãn repo', get('/labels/repo')),
    ...stackSettings(get),
  ];
  if (c.visibility === 'public') {
    list.push(auto('secret scanning và push protection', scanning.secret_scanning?.status === 'enabled' && scanning.secret_scanning_push_protection?.status === 'enabled'));
  }
  return list;
}

export function findBoard(config, title) {
  const result = run('gh', ['project', 'list', '--owner', config.owner, '--format', 'json', '--limit', '100']);
  return json(result.stdout)?.projects?.find((p) => p.title.toLowerCase() === title.toLowerCase());
}

export const statusField = (config, number) =>
  json(run('gh', ['project', 'field-list', String(number), '--owner', config.owner, '--format', 'json']).stdout)?.fields?.find((f) => f.name === 'Status');

export const STATUSES = ['Backlog', 'In progress', 'In review', 'Done'];

function board({ config: c, done }) {
  const title = `${c.repo}-template`;
  const template = findBoard(c, title);
  const options = template ? statusField(c, template.number)?.options?.map((o) => o.name) ?? [] : [];
  const secrets = gh(`${repoPath(c)}/actions/secrets`).data?.secrets ?? [];
  const list = [
    auto(`board mẫu "${title}"`, template, 'chạy: setup.mjs apply template-board'),
    auto('cột Status', STATUSES.every((s) => options.includes(s)), options.join(', ')),
    auto('secret PROJECTS_TOKEN', secrets.some((s) => s.name === 'PROJECTS_TOKEN'), 'developer tự chạy: gh secret set PROJECTS_TOKEN'),
    manual('board-workflows', `Trên board mẫu (${template?.url ?? title}): ⋯ > Workflows, tắt "Item added to project" và "Auto-add to project". GitHub không có API cho việc này.`),
  ];
  if (!done('e2e-board') && findBoard(c, c.app)) {
    list.push(manual('board-name', `Owner đã có board tên "${c.app}" (có thể của repo khác). Xác nhận dùng chung, hoặc đổi tên app.`));
  }
  return list;
}

const runs = (config, query) => gh(`${repoPath(config)}/actions/runs?per_page=20&${query}`).data?.workflow_runs ?? [];

const lastOnMain = (config, file) => gh(`${repoPath(config)}/actions/workflows/${file}/runs?branch=main&per_page=1`).data?.workflow_runs?.[0]?.conclusion;

async function firstPr({ config: c }) {
  const pr = gh(`${repoPath(c)}/pulls?state=closed&head=${c.owner}:chore/sdlc-setup&per_page=5`).data?.find((p) => p.merged_at);
  const checks = pr ? gh(`${repoPath(c)}/commits/${pr.head.sha}/check-runs?per_page=100`).data?.check_runs ?? [] : [];
  const bad = checks.filter((run_) => !['success', 'skipped', 'neutral'].includes(run_.conclusion));
  const names = checks.map((run_) => run_.name);
  const { deploy = {} } = stack();
  const list = [
    auto('PR chore/sdlc-setup đã merge', pr, 'mở PR từ nhánh chore/sdlc-setup, developer review và merge'),
    auto('check của PR đều qua', checks.length && !bad.length, bad.map((r) => `${r.name}: ${r.conclusion ?? r.status}`).join(', ')),
    auto('có Lint, Unit tests, E2E tests', ['Lint', 'Unit tests', 'E2E tests'].every((n) => names.includes(n)), names.join(', ')),
  ];
  if (codeqlOn()) {
    list.push(
      auto('PR có chạy CodeQL', names.some((n) => n.startsWith('Analyze')), names.join(', ')),
      auto('CodeQL trên main thành công', lastOnMain(c, 'codeql.yml') === 'success'),
    );
  }
  if (deploy.type && deploy.type !== 'none') list.push(auto('deploy trên main thành công', lastOnMain(c, deploy.workflow) === 'success', deploy.workflow));
  if (deploy.url) {
    const status = await fetch(deploy.url, { cache: 'no-store' }).then((r) => r.status).catch(() => 0);
    list.push(auto('địa chỉ deploy trả lời', status >= 200 && status < 300, `${deploy.url}: ${status}`));
  }
  return list;
}

function ruleset({ config: c }) {
  const all = gh(`${repoPath(c)}/rulesets`);
  if (c.visibility === 'private' && !all.ok && /403|upgrade/i.test(all.error)) {
    return [manual('no-ruleset', 'Gói GitHub không có ruleset cho repo private. Developer xác nhận chấp nhận main không được bảo vệ.')];
  }
  const found = all.data?.find((r) => r.name === 'main');
  const detail = found && gh(`${repoPath(c)}/rulesets/${found.id}`).data;
  const rule = (type) => detail?.rules?.find((r) => r.type === type);
  return [
    auto('ruleset "main" đang bật', detail?.enforcement === 'active', 'chạy: setup.mjs apply ruleset'),
    auto('chặn xoá và force-push', rule('deletion') && rule('non_fast_forward')),
    auto('phải qua PR và resolve hết thread', rule('pull_request')?.parameters.required_review_thread_resolution),
    ...(codeqlOn() ? [auto('CodeQL chặn merge', rule('code_scanning')?.parameters.code_scanning_tools.some((t) => t.tool === 'CodeQL'))] : []),
  ];
}

function e2eBoard({ config: c }) {
  const issues = gh(`${repoPath(c)}/issues?state=all&labels=${c.app}&per_page=100`).data ?? [];
  const parent = issues.find((i) => i.body?.includes(`<!-- spec: ${smokePath} -->`));
  const subs = parent ? gh(`${repoPath(c)}/issues/${parent.number}/sub_issues`).data ?? [] : [];
  const items = parent ? json(run('gh', ['api', 'graphql', '-F', `id=${parent.node_id}`, '-f', 'query=query($id: ID!) { node(id: $id) { ... on Issue { projectItems(first: 20) { nodes { project { title } } } } } }']).stdout)?.data?.node?.projectItems?.nodes ?? [] : [];
  const last = runs(c, 'event=push').find((r) => r.name === 'Projects board');
  return [
    auto('workflow Projects board chạy thành công', last?.conclusion === 'success', last?.html_url ?? 'chưa có lượt chạy: push spec thử'),
    auto('tạo issue từ spec', parent, parent?.html_url),
    auto('tạo sub-issue', subs.length),
    auto(`tạo board "${c.app}"`, findBoard(c, c.app)),
    auto('issue nằm trên board', items.some((i) => i.project.title.toLowerCase() === c.app), 'PROJECTS_TOKEN thiếu quyền hoặc hết hạn nếu không đạt'),
  ];
}

function probe(config_, kind) {
  const branch = `claude/sdlc-probe-${kind}`;
  const file = gh(`${repoPath(config_)}/contents/.sdlc-probe.json?ref=${branch}`);
  const data = json(decode(file.data?.content));
  const right = data?.nonce === config_.nonce && (kind === 'cloud' ? data.remote === 'true' : data.remote !== 'true');
  return auto(`thread ${kind === 'cloud' ? 'cloud' : 'trên laptop'} đã đọc repo và push được`, right, right ? '' : `chưa thấy bằng chứng ở nhánh ${branch}; xem setup.mjs probe-prompt ${kind}`);
}

function claudeProject({ config: c }) {
  return [
    probe(c, 'cloud'),
    probe(c, 'laptop'),
    manual('project', `Đã tạo Claude Project tại https://claude.ai/code/projects và thêm repo ${c.owner}/${c.repo}`),
    manual('github-app', 'Claude GitHub App được cấp quyền cho repo này (https://github.com/settings/installations). Token người dùng không đọc được danh sách này.'),
    manual('onboarding', 'Thread đầu tiên của Project đã chạy skill onboard-project và báo cáo mục đã đặt, mục còn chờ.'),
    manual('instructions', 'Project settings > General > Project instructions khớp khối chữ trong .claude/claude-project.md. Claude không đọc được cài đặt của Project.'),
    manual('ui-settings', 'Đã đặt model, cloud environment, thông báo và Remote Control theo bảng "Chỉ người dùng đặt được" trong .claude/claude-project.md.'),
  ];
}

function handover({ config: c }) {
  const main = (path) => decode(onMain(c, path).data?.content);
  const tokens = json(main('.claude/tokens.json'))?.tokens ?? [];
  const mcps = Object.keys(json(main('.mcp.json'))?.mcpServers ?? {});
  return [
    auto('docs/GETTING-STARTED.md trên main', main('docs/GETTING-STARTED.md')),
    auto('.mcp.json trên main đủ MCP', (c.mcps ?? '').split(',').every((id) => mcps.includes(id)), mcps.join(', ')),
    auto('ngày hết hạn token trên main', tokens.length && tokens.every((t) => t.expires)),
    auto('trạng thái thiết lập trên main', main('.claude/sdlc-setup.json')),
    auto('đã dọn nhánh thử', ['claude/sdlc-probe-cloud', 'claude/sdlc-probe-laptop', 'chore/setup-smoke'].every((b) => !gh(`${repoPath(c)}/branches/${b}`).ok), 'xoá nhánh thử sau khi developer đồng ý'),
    auto('issue thử đã đóng', !(gh(`${repoPath(c)}/issues?state=open&labels=${c.app}&per_page=100`).data ?? []).some((i) => i.body?.includes(smokePath))),
  ];
}

const language = ({ config: c }) => [auto('ngôn ngữ / language', ['vi', 'en'].includes(c.language), 'chạy: setup.mjs language vi|en')];

export const STEPS = [
  ['language', 'Ngôn ngữ / Language', language],
  ['tools', 'Công cụ trên máy', tools],
  ['config', 'Chọn tracker và hồ sơ dự án', config],
  ['repo', 'Repo GitHub', repo],
  ['scaffold', 'Tạo file: quy tắc, skill, workflow, test', scaffold],
  ['stack', 'Công nghệ của dự án: app, lệnh, test, CI, deploy', stackStep],
  ['local', 'Chạy lệnh của dự án trên máy', local],
  ['token', 'GITHUB_PAT trong .env', token],
  ['mcp', 'MCP server', mcp],
  ['claude-code', 'Claude Code', claudeCode],
  ['github-settings', 'Cài đặt GitHub: Actions, secrets, variables, bảo mật, deploy', githubSettings],
  ['board', 'Board mẫu và secret PROJECTS_TOKEN', board],
  ['first-pr', 'PR đầu tiên, CI và deploy', firstPr],
  ['ruleset', 'Bảo vệ nhánh main', ruleset],
  ['e2e-board', 'Thử spec thành issue và board', e2eBoard],
  ['claude-project', 'Claude Project: cloud và laptop', claudeProject],
  ['handover', 'Bàn giao', handover],
].map(([id, title, check]) => ({ id, title, check }));
