// Copyright (c) 2026 Trung Luu. All rights reserved. See LICENSE in the repository.
// Clean code checks. Every rule only warns. A warning still has to be fixed before the merge (CLAUDE.md).
import { readdirSync, readFileSync } from 'node:fs';
import js from '@eslint/js';
import * as espree from 'espree';
import globals from 'globals';

const warn = (rules) =>
  Object.fromEntries(Object.entries(rules).map(([name, value]) => [name, Array.isArray(value) ? ['warn', ...value.slice(1)] : 'warn']));

// The apps have no modules: the scripts of one app share their top-level names. Read those
// names from the source, so no-undef only reports a name that no script of the app declares.
const names = (node) => {
  if (!node) return [];
  if (node.type === 'Identifier') return [node.name];
  if (node.type === 'ObjectPattern') return node.properties.flatMap((p) => names(p.value ?? p.argument));
  if (node.type === 'ArrayPattern') return node.elements.flatMap(names);
  return names(node.left ?? node.argument);
};

const shared = (dir) => {
  const found = { module: 'readonly', require: 'readonly' }; // engines are also loaded by the Node tests
  const owner = new Map();
  // Two scripts declaring one name break the page, and no lint rule sees across files.
  const claim = (name, file) => {
    if (owner.has(name)) throw new Error(`${dir}: "${name}" is declared in both ${owner.get(name)} and ${file}`);
    owner.set(name, file);
    found[name] = 'writable';
  };
  for (const file of readdirSync(new URL(dir, import.meta.url)).filter((f) => f.endsWith('.js'))) {
    const code = readFileSync(new URL(`${dir}${file}`, import.meta.url), 'utf8');
    for (const node of espree.parse(code, { ecmaVersion: 'latest' }).body) {
      const declared = node.type === 'VariableDeclaration' ? node.declarations : [node];
      for (const name of declared.flatMap((d) => names(d.id))) claim(name, file);
    }
    // Wrapped files publish with "root.Name = api".
    for (const [, name] of code.matchAll(/\b(?:root|window|globalThis)\.([A-Za-z_$][\w$]*)\s*=(?!=)/g)) found[name] = 'writable';
  }
  return found;
};

const apps = ['night-sushi-market/public/', 'shaken-raft-v1/public/', 'shaken-raft-v2/public/', 'unfound-galaxy/'];

export default [
  { ignores: ['_site/**', 'e2e/.*/**', '.claude/worktrees/**', '.github/modernize/**'] },
  { linterOptions: { reportUnusedDisableDirectives: 'warn' } },
  {
    rules: {
      ...warn(js.configs.recommended.rules),
      eqeqeq: ['warn', 'smart'],
      'no-empty': ['warn', { allowEmptyCatch: true }],
      'no-var': 'warn',
      'prefer-const': 'warn',
      complexity: ['warn', 20],
      'max-depth': ['warn', 4],
      'max-params': ['warn', 5],
      'max-lines': ['warn', { max: 400, skipBlankLines: true, skipComments: true }],
      'max-lines-per-function': ['warn', { max: 80, skipBlankLines: true, skipComments: true }],
    },
  },
  // The apps and the Home Page: classic scripts loaded by <script>.
  {
    files: ['*/public/**/*.js', 'unfound-galaxy/**/*.js', 'home/home.js'],
    languageOptions: { sourceType: 'script', globals: globals.browser },
  },
  ...apps.map((dir) => ({
    files: [`${dir}**/*.js`],
    languageOptions: { globals: shared(dir) },
    // A top-level name may be used by another script, and is listed in the globals above.
    rules: { 'no-redeclare': ['warn', { builtinGlobals: false }], 'no-unused-vars': ['warn', { vars: 'local' }] },
  })),
  // Node: tests, build scripts and repo tooling.
  { files: ['*/tests/**/*.js'], languageOptions: { sourceType: 'commonjs', globals: globals.node } },
  { files: ['**/*.mjs'], languageOptions: { sourceType: 'module', globals: globals.node } },
  // UI tests run in Node, and hand functions to the page that use browser names.
  { files: ['e2e/**/*.mjs'], languageOptions: { globals: { ...globals.node, ...globals.browser } } },
];
