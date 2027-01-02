// Builds the static site into _site/: the Home Page plus every folder that has an index.html.
// Usage (from anywhere): node home/build.mjs
import { cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { basename, dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const home = dirname(fileURLToPath(import.meta.url));
const root = dirname(home);
const out = join(root, '_site');

const skip = (name) => name.startsWith('.') || name === 'node_modules';

// The first index.html found on a path wins; anything below it belongs to that app.
async function findApps(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  if (dir !== root && entries.some((e) => e.isFile() && e.name === 'index.html')) return [dir];

  const found = [];
  for (const e of entries) {
    const path = join(dir, e.name);
    if (e.isDirectory() && !skip(e.name) && path !== home && path !== out) {
      found.push(...(await findApps(path)));
    }
  }
  return found;
}

const decode = (text) =>
  text
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .trim();

async function describe(dir) {
  const html = await readFile(join(dir, 'index.html'), 'utf8');
  // "my-app/public" is published as "my-app/".
  const parts = relative(root, dir).split(sep);
  if (parts.length > 1 && basename(dir) === 'public') parts.pop();
  const folder = parts.join('/');

  const meta = html.match(/<meta\s+name=["']description["']\s+content=(["'])([\s\S]*?)\1/i);
  return {
    source: dir,
    folder,
    url: `${parts.map(encodeURIComponent).join('/')}/`,
    title: decode(html.match(/<title>([\s\S]*?)<\/title>/i)?.[1] ?? '') || folder,
    description: decode(meta?.[2] ?? ''),
    lang: html.match(/<html[^>]*\slang=["']([^"']+)["']/i)?.[1] ?? '',
  };
}

await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });

for (const file of ['index.html', 'style.css', 'home.js']) {
  await cp(join(home, file), join(out, file));
}

const apps = await Promise.all((await findApps(root)).map(describe));
apps.sort((a, b) => a.folder.localeCompare(b.folder, 'en', { numeric: true }));

for (const { source, folder } of apps) {
  await cp(source, join(out, folder), {
    recursive: true,
    filter: (path) => path === source || !skip(basename(path)),
  });
}

const manifest = apps.map((app) => ({ ...app, source: undefined })); // JSON.stringify bỏ trường undefined
await writeFile(join(out, 'apps.json'), JSON.stringify(manifest, null, 2) + '\n');

console.log(`Built _site/ with ${apps.length} app(s): ${apps.map((a) => a.folder).join(', ')}`);
