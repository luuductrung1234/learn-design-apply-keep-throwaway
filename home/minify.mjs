// Copyright (c) 2026 Trung Luu. All rights reserved. See LICENSE in the repository.
// Minifies the .js and .css files in _site/ in place, so the published code is hard to read.
// Runs after home/build.mjs, in the deploy workflow. Source files are never touched.
// Usage (from anywhere): node home/minify.mjs
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { transform } from 'esbuild';

const out = join(dirname(dirname(fileURLToPath(import.meta.url))), '_site');

// Minifying drops comments, so the copyright line is put back on top.
const copyright = /^(?:\/\/|\/\*)[^\n]*Copyright[^\n]*/;

const entries = await readdir(out, { recursive: true, withFileTypes: true });
let before = 0;
let after = 0;
let count = 0;

for (const entry of entries) {
  const loader = { '.js': 'js', '.css': 'css' }[extname(entry.name)];
  if (!entry.isFile() || !loader) continue;

  const path = join(entry.parentPath, entry.name);
  const source = await readFile(path, 'utf8');
  const header = source.match(copyright)?.[0].replace(/^(?:\/\/|\/\*)\s*|\s*(?:\*\/)?\s*$/g, '');
  // No "format" and no bundling: top-level names stay, because the scripts of an app share them.
  const { code } = await transform(source, {
    loader,
    minify: true,
    charset: 'utf8',
    legalComments: 'none',
    sourcefile: path,
    banner: header ? `/* ${header} */` : '',
  });
  await writeFile(path, code);

  before += Buffer.byteLength(source);
  after += Buffer.byteLength(code);
  count++;
}

if (!count) throw new Error('Nothing to minify. Run node home/build.mjs first.');
console.log(`Minified ${count} files in _site/: ${before} -> ${after} bytes`);
