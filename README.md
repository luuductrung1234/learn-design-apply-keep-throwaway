# learn-design-apply-keep-throwaway
Applying modern AI SDLC in software development, I learn + design + apply new stuff into my random applications as a AI-Native Software Engineer. Those applications are just drafts, which can be kept or thrown away, it doesn't matter.

The whole workflow, from request to deployment, is drawn in [docs/WORKFLOW.md](docs/WORKFLOW.md) (Vietnamese).

## Home Page and deployment

Live site: https://luuductrung1234.github.io/learn-design-apply-keep-throwaway/

The Home Page in [`home/`](home/) links to every folder in this repo that has an `index.html`. Pushing to `main` builds and deploys it with [GitHub Actions](.github/workflows/deploy-pages.yml).

One-time setup: **Settings > Pages > Build and deployment > Source: GitHub Actions**.

Preview locally (needs Node.js):

```bash
node home/build.mjs
python3 -m http.server 8000 -d _site
# open http://localhost:8000
```

### Adding an app

Put it in its own folder with an `index.html` (directly, or in a `public/` subfolder), then commit and push. It shows up automatically.

- The card uses the page's `<title>` and `<meta name="description">`.
- Use relative paths for CSS, JS and images (`style.css`, not `/style.css`), because the site is served under the repo name.
- Everything next to that `index.html` is published. Apps that need their own build step (React, Vite, ...) need that step added to the workflow first.
- All apps share one origin, so give each app its own `localStorage` keys.

## Copyright

Copyright (c) 2026 Trung Luu. All rights reserved.

This repository is public so it can be read and the apps can be played. It is **not** open source: do not copy, modify, redistribute or rehost the code, text, artwork or design, or use them to build a similar app (with or without AI tools), without written permission. See [LICENSE](LICENSE).
