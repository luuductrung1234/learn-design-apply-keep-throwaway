// Copyright (c) 2026 Trung Luu. All rights reserved. See LICENSE in the repository.
// Thực thi các luật trong .github/projects.json lên GitHub Projects. Chạy bởi .github/workflows/projects.yml.
// Issue và nhãn dùng GITHUB_TOKEN. Board dùng PROJECTS_TOKEN, vì GITHUB_TOKEN không truy cập được Projects.
import { readdir, readFile } from 'node:fs/promises';

const env = process.env;
const api = env.GITHUB_API_URL || 'https://api.github.com';
const graphqlUrl = env.GITHUB_GRAPHQL_URL || 'https://api.github.com/graphql';
const repo = env.GITHUB_REPOSITORY;
const specDir = 'docs/superpowers/specs';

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

// Thêm một mục đã có trên board thì GitHub trả về chính mục đó.
const ADD = `mutation($project: ID!, $content: ID!) {
  addProjectV2ItemById(input: { projectId: $project, contentId: $content }) { item { id } }
}`;

const SET = `mutation($project: ID!, $item: ID!, $field: ID!, $option: String!) {
  updateProjectV2ItemFieldValue(input: {
    projectId: $project, itemId: $item, fieldId: $field, value: { singleSelectOptionId: $option }
  }) { projectV2Item { id } }
}`;

async function loadBoards() {
  const boards = new Map();
  if (!env.PROJECTS_TOKEN) {
    warn('Chưa có secret PROJECTS_TOKEN nên bỏ qua phần board. Xem .github/PROJECTS.md.');
    return boards;
  }

  const projects = [];
  let after = null;
  do {
    const owner = (await graphql(PROJECTS, { owner: config.owner, after })).repositoryOwner;
    const { nodes, pageInfo } = owner.projectsV2;
    projects.push(...nodes.filter((p) => p && !p.closed));
    after = pageInfo.hasNextPage ? pageInfo.endCursor : null;
  } while (after);

  const wanted = Object.values(config.rules).map((rule) => rule.status).filter(Boolean);
  for (const name of config.boards) {
    const project = projects.find((p) => p.title.toLowerCase() === name.toLowerCase());
    if (!project) {
      warn(`Không thấy board "${name}" của ${config.owner}.`);
      continue;
    }
    if (!project.field?.options) {
      fail(`Board "${name}" không có field Status dạng chọn một.`);
      continue;
    }
    const options = new Map(project.field.options.map((o) => [o.name.toLowerCase(), o.id]));
    const names = project.field.options.map((o) => o.name).join(', ');
    log(`Board "${name}": Status gồm ${names}.`);
    for (const status of wanted) {
      if (!options.has(status.toLowerCase())) fail(`Board "${name}" thiếu Status "${status}". Đang có: ${names}.`);
    }
    boards.set(name, { name, id: project.id, field: project.field.id, options });
  }
  return boards;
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
  const board = [...boards.values()].find((b) => b.name.toLowerCase() === app.toLowerCase());
  if (!board || issue.state === 'closed') return;
  if (!isNew && (await itemsOf(issue)).some((i) => i.project.id === board.id && i.fieldValueByName)) return;
  await setStatus(board, issue, status);
}

async function syncSpecs(boards) {
  const rule = config.rules.spec_added;
  if (!rule) return;
  const files = await readdir(specDir).catch(() => []);
  for (const file of files.filter((f) => f.endsWith('.md')).sort()) {
    const path = `${specDir}/${file}`;
    const { app, title, tasks } = parseSpec(await readFile(path, 'utf8'));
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
    const isNew = !parent;
    parent ??= await createIssue(app, title ?? file, `Tạo tự động từ spec: [${path}](${url})\n\n${marker}`);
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

async function onPullRequest(boards) {
  const pr = event.pull_request;
  const merged = event.action === 'closed';
  if (merged ? !pr.merged : pr.state !== 'open') return;
  const rule = merged ? config.rules.pr_merged : config.rules.pr_opened;
  if (!rule) return;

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
} else if (boards.size && name === 'pull_request') {
  await onPullRequest(boards);
} else if (boards.size && name === 'issues' && event.action === 'labeled' && config.rules.issue_labeled) {
  // Nhãn trùng tên board thì issue lên board đó. Nhãn khác, ví dụ "repo", không khớp board nào.
  await place(boards, event.label.name, event.issue, false, config.rules.issue_labeled.status);
} else if (boards.size && name === 'issues' && event.action === 'closed' && config.rules.issue_closed) {
  await move(boards, event.issue, config.rules.issue_closed.status);
}

if (failed) process.exitCode = 1;
