// Copyright (c) 2026 Trung Luu. All rights reserved. See LICENSE in the repository.
// Thực thi các luật trong .github/projects.json lên GitHub Projects. Chạy bởi .github/workflows/projects.yml.
// App mới chưa có board thì tạo board; không tạo được thì báo lỗi và comment yêu cầu tạo tay.
// Issue và nhãn dùng GITHUB_TOKEN. Board dùng PROJECTS_TOKEN, vì GITHUB_TOKEN không truy cập được Projects.
import { access, readdir, readFile } from 'node:fs/promises';

const env = process.env;
const api = env.GITHUB_API_URL || 'https://api.github.com';
const graphqlUrl = env.GITHUB_GRAPHQL_URL || 'https://api.github.com/graphql';
const repo = env.GITHUB_REPOSITORY;
// Spec mới: docs/specs/NNNNN-ten/spec.md. Thư mục đó còn có intent.md, plan.md, không phải spec.
// Spec cũ: file .md nằm trực tiếp trong docs/superpowers/specs/.
const specDir = 'docs/specs';
const oldSpecDir = 'docs/superpowers/specs';
const isSpec = (path) => /^docs\/(?:specs\/[^/]+\/spec|superpowers\/specs\/[^/]+)\.md$/.test(path);

const config = JSON.parse(await readFile('.github/projects.json', 'utf8'));
const event = env.GITHUB_EVENT_PATH ? JSON.parse(await readFile(env.GITHUB_EVENT_PATH, 'utf8')) : {};

let failed = false;
const log = (text) => console.log(text);
const warn = (text) => console.log(`::warning::${text}`);
const fail = (text) => { failed = true; console.log(`::error::${text}`); };

async function send(method, url, token, body) {
  const res = await fetch(url, {
    method,
    headers: {
      authorization: `Bearer ${token}`,
      accept: 'application/vnd.github+json',
      'user-agent': 'projects-as-code',
    },
    body: body && JSON.stringify(body),
  });
  const data = await res.json().catch(() => null);
  if (res.ok) return data;
  const error = new Error(`${method} ${url}: ${res.status} ${data?.message ?? ''}`);
  error.status = res.status;
  throw error;
}

const rest = (method, path, body) => send(method, `${api}/repos/${repo}${path}`, env.GITHUB_TOKEN, body);

async function graphql(query, variables) {
  const { data, errors } = await send('POST', graphqlUrl, env.PROJECTS_TOKEN, { query, variables });
  if (errors) throw new Error(`GraphQL: ${errors.map((e) => e.message).join('; ')}`);
  return data;
}

async function pages(path) {
  const all = [];
  for (let page = 1; ; page++) {
    const batch = await rest('GET', `${path}${path.includes('?') ? '&' : '?'}per_page=100&page=${page}`);
    all.push(...batch);
    if (batch.length < 100) return all;
  }
}

// ---------- Board ----------

const PROJECTS = `query($owner: String!, $after: String) {
  repositoryOwner(login: $owner) {
    ... on ProjectV2Owner {
      projectsV2(first: 50, after: $after) {
        pageInfo { hasNextPage endCursor }
        nodes {
          id title closed
          field(name: "Status") { ... on ProjectV2SingleSelectField { id options { id name } } }
        }
      }
    }
  }
}`;

const ITEMS = `query($content: ID!) {
  node(id: $content) {
    ... on Issue {
      projectItems(first: 50) {
        nodes {
          project { id }
          fieldValueByName(name: "Status") { ... on ProjectV2ItemFieldSingleSelectValue { name } }
        }
      }
    }
  }
}`;

const OWNER = `query($owner: String!) {
  repositoryOwner(login: $owner) { id }
}`;

// Bản sao giữ field, cột Status, view và workflow của board mẫu, trừ Auto-add.
const COPY = `mutation($project: ID!, $owner: ID!, $title: String!) {
  copyProjectV2(input: { projectId: $project, ownerId: $owner, title: $title }) {
    projectV2 {
      id title url
      field(name: "Status") { ... on ProjectV2SingleSelectField { id options { id name } } }
    }
  }
}`;

const LINK = `mutation($project: ID!, $repository: ID!) {
  linkProjectV2ToRepository(input: { projectId: $project, repositoryId: $repository }) { clientMutationId }
}`;

// Thêm một mục đã có trên board thì GitHub trả về chính mục đó.
const ADD = `mutation($project: ID!, $content: ID!) {
  addProjectV2ItemById(input: { projectId: $project, contentId: $content }) { item { id } }
}`;

const SET = `mutation($project: ID!, $item: ID!, $field: ID!, $option: String!) {
  updateProjectV2ItemFieldValue(input: {
    projectId: $project, itemId: $item, fieldId: $field, value: { singleSelectOptionId: $option }
  }) { projectV2Item { id } }
}`;

// ---------- App ----------

// App là thư mục có index.html, ngay trong đó hoặc trong public/. Tên không phải app thì không có board.
const isApp = (name) => !name.startsWith('.') && !config.no_board.includes(name.toLowerCase());

// Khai báo "apps" trong projects.json thì dùng danh sách đó, cho repo có app không nhận ra được qua thư mục.
async function appFolders() {
  if (config.apps) return config.apps.filter(isApp);
  const apps = [];
  for (const entry of await readdir('.', { withFileTypes: true })) {
    if (!entry.isDirectory() || !isApp(entry.name)) continue;
    const found = await Promise.all(
      ['index.html', 'public/index.html'].map((file) => access(`${entry.name}/${file}`).then(() => true, () => false)),
    );
    if (found.includes(true)) apps.push(entry.name);
  }
  return apps;
}

async function specFiles() {
  const list = async (dir) => (await readdir(dir).catch(() => [])).map((name) => `${dir}/${name}`);
  const paths = [...(await list(specDir)).map((folder) => `${folder}/spec.md`), ...(await list(oldSpecDir))];
  const found = await Promise.all(paths.map((path) => access(path).then(() => isSpec(path), () => false)));
  return paths.filter((_, i) => found[i]).sort();
}

async function readSpec(path) {
  return parseSpec(await readFile(path, 'utf8'));
}

// Tên app lấy từ thư mục và từ "app:" của spec, vì spec thường có trước code.
async function appNames() {
  const specApps = await Promise.all((await specFiles()).map(async (path) => (await readSpec(path)).app));
  return [...new Set([...(await appFolders()), ...specApps.filter((app) => app && isApp(app))])];
}

// ---------- Board ----------

const sameName = (a, b) => a.toLowerCase() === b.toLowerCase();
const findBoard = (boards, name) => [...boards.values()].find((b) => sameName(b.name, name));

const projects = []; // board đang mở của owner
let boardsError = env.PROJECTS_TOKEN ? '' : 'Chưa có secret PROJECTS_TOKEN.';

// Board dùng được thì thêm vào boards. Thiếu field hoặc cột Status thì báo lỗi.
function useBoard(boards, name, project) {
  if (!project.field?.options) {
    fail(`Board "${name}" không có field Status dạng chọn một.`);
    return null;
  }
  const options = new Map(project.field.options.map((o) => [o.name.toLowerCase(), o.id]));
  const names = project.field.options.map((o) => o.name).join(', ');
  log(`Board "${name}": Status gồm ${names}.`);
  for (const status of Object.values(config.rules).map((rule) => rule.status).filter(Boolean)) {
    if (!options.has(status.toLowerCase())) fail(`Board "${name}" thiếu Status "${status}". Đang có: ${names}.`);
  }
  const board = { name, id: project.id, field: project.field.id, options };
  boards.set(name.toLowerCase(), board);
  return board;
}

async function loadBoards() {
  const boards = new Map();
  if (boardsError) {
    warn(`${boardsError} Bỏ qua phần board. Xem .github/PROJECTS.md.`);
    return boards;
  }

  try {
    let after = null;
    do {
      const owner = (await graphql(PROJECTS, { owner: config.owner, after })).repositoryOwner;
      const { nodes, pageInfo } = owner.projectsV2;
      projects.push(...nodes.filter((p) => p && !p.closed));
      after = pageInfo.hasNextPage ? pageInfo.endCursor : null;
    } while (after);
  } catch (error) {
    boardsError = `Không đọc được board: ${error.message}`;
    fail(boardsError);
    return boards;
  }

  for (const name of await appNames()) {
    const project = projects.find((p) => sameName(p.title, name));
    if (project) useBoard(boards, name, project);
  }
  return boards;
}

async function createBoard(name) {
  const template = projects.find((p) => sameName(p.title, config.template));
  if (!template) throw new Error(`không thấy board mẫu "${config.template}"`);
  const owner = (await graphql(OWNER, { owner: config.owner })).repositoryOwner;
  const { copyProjectV2 } = await graphql(COPY, { project: template.id, owner: owner.id, title: name });
  const project = copyProjectV2.projectV2;
  projects.push(project);
  log(`::notice::Đã tạo board "${name}" từ mẫu "${config.template}": ${project.url}`);
  // Liên kết chỉ để board hiện ở tab Projects của repo, nên hỏng cũng không sao.
  try {
    const { node_id } = await rest('GET', '');
    await graphql(LINK, { project: project.id, repository: node_id });
  } catch (error) {
    warn(`Chưa liên kết được board "${name}" với repo: ${error.message}`);
  }
  return project;
}

const attempted = new Set(); // mỗi app chỉ thử tạo và báo một lần trong một lượt chạy

// Trả về board của app, tạo nếu chưa có. Không có được thì báo lỗi và comment vào PR hoặc issue.
async function ensureBoard(boards, name, numbers) {
  const existing = findBoard(boards, name);
  if (existing) return existing;
  if (attempted.has(name.toLowerCase())) return null;
  attempted.add(name.toLowerCase());

  let reason = boardsError;
  if (!reason) {
    const project = projects.find((p) => sameName(p.title, name));
    if (project) return useBoard(boards, name, project);
    try {
      return useBoard(boards, name, await createBoard(name));
    } catch (error) {
      reason = `Không tạo được board: ${error.message}`;
    }
  }
  fail(`App "${name}" chưa có board. ${reason}`);
  await askForBoard(name, reason, await numbers());
  return null;
}

async function askForBoard(name, reason, numbers) {
  const marker = `<!-- board-missing: ${name} -->`;
  const guide = `${env.GITHUB_SERVER_URL || 'https://github.com'}/${repo}/blob/${env.GITHUB_SHA}/.github/PROJECTS.md#tạo-board-bằng-tay`;
  const body = `${marker}
### Cần tạo board cho app \`${name}\`

Workflow **Projects board** không tự tạo được board này.

> ${reason.replace(/\s+/g, ' ')}

Hãy tạo board tên \`${name}\` của \`${config.owner}\` theo [hướng dẫn](${guide}), rồi chạy lại job đã hỏng (**Re-run failed jobs**).`;

  if (!numbers.length) warn(`Không có PR nào để comment yêu cầu tạo board "${name}".`);
  for (const number of numbers) {
    try {
      const comments = await pages(`/issues/${number}/comments`);
      if (comments.some((c) => c.body?.includes(marker))) continue;
      await rest('POST', `/issues/${number}/comments`, { body });
      log(`Comment vào #${number} yêu cầu tạo board "${name}".`);
    } catch (error) {
      warn(`Không comment được vào #${number}: ${error.message}`);
    }
  }
}

// PR của lượt chạy này. Khi push thì tìm PR đang mở của nhánh.
async function currentPullRequests() {
  if (event.pull_request) return [event.pull_request.number];
  if (event.issue) return [event.issue.number];
  const branch = env.GITHUB_REF_NAME;
  if (!branch) return [];
  const head = encodeURIComponent(`${repo.split('/')[0]}:${branch}`);
  const open = await rest('GET', `/pulls?state=open&head=${head}`).catch((error) => {
    warn(`Không tìm được PR của nhánh: ${error.message}`);
    return [];
  });
  return open.map((pr) => pr.number);
}

const itemsOf = async (issue) => (await graphql(ITEMS, { content: issue.node_id })).node.projectItems.nodes;

async function setStatus(board, issue, status) {
  const option = board.options.get(status.toLowerCase());
  if (!option) return; // loadBoards đã báo lỗi
  const { addProjectV2ItemById } = await graphql(ADD, { project: board.id, content: issue.node_id });
  await graphql(SET, { project: board.id, item: addProjectV2ItemById.item.id, field: board.field, option });
  log(`#${issue.number} → "${status}" trên board "${board.name}".`);
}

// Đổi status trên các board đang chứa issue. Chưa nằm trên board nào thì chọn board theo nhãn trùng tên.
async function move(boards, issue, status) {
  const onBoards = new Set((await itemsOf(issue)).map((item) => item.project.id));
  let targets = [...boards.values()].filter((b) => onBoards.has(b.id));
  if (!targets.length) {
    const labels = issue.labels.map((l) => l.name.toLowerCase());
    targets = [...boards.values()].filter((b) => labels.includes(b.name.toLowerCase()));
  }
  if (!targets.length) log(`#${issue.number} không thuộc board nào trong cấu hình.`);
  for (const board of targets) await setStatus(board, issue, status);
}

// ---------- Spec → issue và sub-issue ----------

function parseSpec(text) {
  text = text.replace(/\r/g, '');
  const head = text.match(/^---\n([\s\S]*?)\n---\n/);
  const app = head?.[1].match(/^app:\s*["']?([\w.-]+)["']?\s*$/m)?.[1];
  const tasks = [];
  let title;
  let inTasks = false;
  let inCode = false;
  for (const line of text.slice(head?.[0].length ?? 0).split('\n')) {
    if (/^\s*(```|~~~)/.test(line)) inCode = !inCode;
    if (inCode) continue;
    if (/^#{1,2}\s/.test(line)) {
      title ??= line.match(/^# (.+)/)?.[1].trim();
      inTasks = /^##\s+Tasks\s*$/i.test(line);
    } else if (inTasks) {
      const task = line.match(/^[-*] \[ \] (.+)/)?.[1].trim();
      if (task) tasks.push(task);
    }
  }
  return { app, title, tasks };
}

async function createIssue(app, title, body) {
  const issue = await rest('POST', '/issues', { title: `${app}: ${title}`.slice(0, 250), body, labels: [app] });
  log(`Tạo #${issue.number} "${issue.title}".`);
  return issue;
}

// Issue mới, hoặc chưa có status (ví dụ lần trước thiếu token), thì đặt status ban đầu.
async function place(boards, app, issue, isNew, status) {
  const board = findBoard(boards, app);
  if (!board || issue.state === 'closed') return;
  if (!isNew && (await itemsOf(issue)).some((i) => i.project.id === board.id && i.fieldValueByName)) return;
  await setStatus(board, issue, status);
}

async function syncSpecs(boards) {
  const rule = config.rules.spec_added;
  if (!rule) return;
  for (const path of await specFiles()) {
    const { app, title, tasks } = await readSpec(path);
    if (!app) {
      log(`Bỏ qua ${path}: không có "app:" ở đầu file.`);
      continue;
    }

    await rest('POST', '/labels', { name: app, color: 'ededed' }).catch((error) => {
      if (error.status !== 422) throw error; // 422: nhãn đã có
    });
    const issues = (await pages(`/issues?state=all&labels=${encodeURIComponent(app)}`)).filter((i) => !i.pull_request);
    const find = (marker) => issues.find((i) => i.body?.includes(marker));
    const url = `${env.GITHUB_SERVER_URL || 'https://github.com'}/${repo}/blob/${env.GITHUB_SHA}/${encodeURI(path)}`;

    const marker = `<!-- spec: ${path} -->`;
    let parent = find(marker);
    // Spec chưa có việc nào (chưa qua bước plan) thì chưa tạo issue.
    if (!parent && !tasks.length) {
      log(`Bỏ qua ${path}: "## Tasks" còn trống.`);
      continue;
    }
    const isNew = !parent;
    parent ??= await createIssue(app, title ?? path.replace(/^docs\/(?:superpowers\/)?specs\//, ''), `Tạo tự động từ spec: [${path}](${url})\n\n${marker}`);
    // Không đọc được board thì chỉ báo lỗi với app vừa có issue đầu tiên, vì app cũ có thể đã có board.
    if (isApp(app) && (!boardsError || !issues.length)) await ensureBoard(boards, app, currentPullRequests);
    await place(boards, app, parent, isNew, rule.status);

    if (rule.create !== 'issue+sub-issues' || !tasks.length || parent.state === 'closed') continue;
    const linked = new Set((await pages(`/issues/${parent.number}/sub_issues`)).map((i) => i.id));
    for (const task of tasks) {
      const taskMarker = `<!-- spec-task: ${path} :: ${encodeURIComponent(task)} -->`;
      let child = find(taskMarker);
      const isNewChild = !child;
      child ??= await createIssue(app, task, `Việc trong spec [${path}](${url}), thuộc #${parent.number}.\n\n${taskMarker}`);
      if (!linked.has(child.id)) {
        await rest('POST', `/issues/${parent.number}/sub_issues`, { sub_issue_id: child.id }).catch((error) => {
          if (error.status !== 422) throw error;
          warn(`Không gắn được #${child.number} làm sub-issue của #${parent.number}: ${error.message}`);
        });
      }
      await place(boards, app, child, isNewChild, rule.status);
    }
  }
}

// ---------- Pull request và issue ----------

// "Closes #1" đóng issue khi merge. "Part of #1" và "Refs #1" chỉ liên kết.
// Các nhánh đầu của regex nuốt comment và code, để "#1" trong đó không được tính.
const REFERENCE = /<!--[\s\S]*?(?:-->|$)|```[\s\S]*?(?:```|$)|`[^`\n]*`|\b(close[sd]?|fix(?:es|ed)?|resolve[sd]?|part of|refs?):?\s+#(\d+)/gi;

function references(body) {
  const closing = new Set();
  const partial = new Set();
  for (const [, word, number] of (body ?? '').matchAll(REFERENCE)) {
    if (number) (/^(part|ref)/i.test(word) ? partial : closing).add(Number(number));
  }
  return { closing, partial };
}

// App mới mà PR đem vào: thư mục có index.html được thêm, hoặc spec của app chưa có code.
async function newApps(number) {
  const files = await pages(`/pulls/${number}/files`);
  const apps = new Set();
  for (const { filename, previous_filename, status } of files) {
    const name = filename.match(/^([^/]+)\/(?:public\/)?index\.html$/)?.[1];
    // Chuyển index.html trong cùng một app thì không phải app mới.
    if (name && isApp(name) && ['added', 'renamed', 'copied'].includes(status) && !previous_filename?.startsWith(`${name}/`)) {
      apps.add(name);
    }
  }
  const folders = await appFolders();
  // Repo khai báo "apps": PR sửa projects.json thì đảm bảo mọi app trong danh sách đã có board.
  if (config.apps && files.some((f) => f.filename === '.github/projects.json')) folders.forEach((app) => apps.add(app));
  for (const { filename, status } of files) {
    if (status === 'removed' || !isSpec(filename)) continue;
    const { app } = await readSpec(filename);
    if (app && isApp(app) && !folders.some((f) => sameName(f, app))) apps.add(app);
  }
  return [...apps];
}

async function onPullRequest(boards) {
  const pr = event.pull_request;
  const merged = event.action === 'closed';
  if (merged ? !pr.merged : pr.state !== 'open') return;
  if (!merged) {
    for (const app of await newApps(pr.number)) await ensureBoard(boards, app, currentPullRequests);
  }
  // Push thêm commit chỉ để kiểm tra board, không đổi status của issue.
  const rule = merged ? config.rules.pr_merged : config.rules.pr_opened;
  if (!rule || !boards.size || event.action === 'synchronize') return;

  const { closing, partial } = references(pr.body);
  // Khi merge, issue được "Closes" sẽ đóng và do luật issue_closed xử lý, nên không đụng tới ở đây.
  const numbers = merged ? [...partial].filter((n) => !closing.has(n)) : [...new Set([...closing, ...partial])];
  if (!numbers.length) log('Không có issue nào cần đổi status.');

  for (const number of numbers) {
    const issue = await rest('GET', `/issues/${number}`).catch((error) => {
      if (error.status !== 404 && error.status !== 410) throw error;
      warn(`Không thấy issue #${number}.`);
    });
    if (issue && !issue.pull_request && issue.state === 'open') await move(boards, issue, rule.status);
  }
}

// ---------- Chạy ----------

const boards = await loadBoards();
const name = env.GITHUB_EVENT_NAME;

if (name === 'push' || name === 'workflow_dispatch') {
  await syncSpecs(boards);
} else if (name === 'pull_request') {
  await onPullRequest(boards);
} else if (name === 'issues' && event.action === 'labeled' && config.rules.issue_labeled) {
  // Nhãn là tên app thì issue lên board của app đó. Nhãn khác, ví dụ "repo" hay "bug", bỏ qua.
  const label = event.label.name;
  const app = (await appNames()).find((a) => sameName(a, label));
  if (findBoard(boards, label) || app) {
    await ensureBoard(boards, app ?? label, currentPullRequests);
    await place(boards, label, event.issue, false, config.rules.issue_labeled.status);
  }
} else if (boards.size && name === 'issues' && event.action === 'closed' && config.rules.issue_closed) {
  await move(boards, event.issue, config.rules.issue_closed.status);
}

if (failed) process.exitCode = 1;
