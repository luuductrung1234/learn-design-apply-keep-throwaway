# learn-design-apply-keep-throwaway
Applying modern AI SDLC in software development, I learn + design + apply new stuff into my random applications as a AI-Native Software Engineer. Those applications are just drafts, which can be kept or thrown away, it doesn't matter.

The whole workflow, from request to deployment, is drawn in [docs/WORKFLOW.md](docs/WORKFLOW.md) (Vietnamese).

## Using this repo as a template

The [`setup-sdlc`](.claude/skills/setup-sdlc/SKILL.md) skill sets this workflow up in a new, empty repository, step by step, in Vietnamese or English, and checks every step before the next one. It needs Git, Node.js 22, the GitHub CLI and Claude Code. Run this inside the folder of the new repository:

```bash
npx @luuductrung10697/ai-sdlc-v1
```

Then open Claude Code in that folder and type `/setup-sdlc`. The package is built and published by the [`Package`](.github/workflows/package.yml) workflow; until the first publish ([docs/PUBLISHING.md](docs/PUBLISHING.md)), install from a clone of this repository by running `node <clone>/.claude/skills/setup-sdlc/scripts/install.mjs` inside the new folder.

## Home Page and deployment

Live site: https://luuductrung1234.github.io/learn-design-apply-keep-throwaway/

The Home Page in [`home/`](home/) links to every folder in this repo that has an `index.html`. Pushing to `main` builds and deploys it with [GitHub Actions](.github/workflows/deploy-pages.yml).

The published `.js` and `.css` files are minified with [esbuild](https://esbuild.github.io/) ([`home/minify.mjs`](home/minify.mjs)), so they are hard to read in the browser inspector. This is not protection: a browser has to download the code to run it, and this repo is public.

One-time setup: **Settings > Pages > Build and deployment > Source: GitHub Actions**.

Preview locally, unminified (needs Node.js):

```bash
node home/build.mjs
python3 -m http.server 8000 -d _site
# open http://localhost:8000
```

To preview what is actually deployed (minified):

```bash
npm ci --ignore-scripts
npm run build
python3 -m http.server 8000 -d _site
```

### Adding an app

Put it in its own folder with an `index.html` (directly, or in a `public/` subfolder), then commit and push. It shows up automatically.

- The card uses the page's `<title>` and `<meta name="description">`.
- Use relative paths for CSS, JS and images (`style.css`, not `/style.css`), because the site is served under the repo name.
- Everything next to that `index.html` is published. Apps that need their own build step (React, Vite, ...) need that step added to the workflow first.
- All apps share one origin, so give each app its own `localStorage` keys.

## Checks on pull requests

- [CodeQL](.github/workflows/codeql.yml) scans for security and code quality problems (`security-and-quality` queries).
- [Checks](.github/workflows/checks.yml) runs [ESLint](eslint.config.mjs) and each app's tests, and [UI tests](e2e/) that drive every app in a browser. ESLint only warns, so its findings do not block a merge by themselves; they still have to be fixed before merging.

```bash
npm ci --ignore-scripts
npm run lint
npm run test:ui   # uses the installed Google Chrome; see CLAUDE.md
```

## Copyright

Copyright (c) 2026 Trung Luu. All rights reserved.

This repository is public so it can be read and the apps can be played. It is **not** open source: do not copy, modify, redistribute or rehost the code, text, artwork or design, or use them to build a similar app (with or without AI tools), without written permission. See [LICENSE](LICENSE).
