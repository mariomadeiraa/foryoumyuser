# 0001 - Plain static HTML/CSS on GitHub Pages, no build step

Status: accepted (spec 001-portfolio-site)

## Context
Solo-developer portfolio, one page now, per-app privacy pages later. Served from GitHub Pages under the project sub-path `/foryoumyuser/`.

## Decision
- Hand-written HTML + one CSS file, no framework, no bundler, no runtime JS required.
- The **repo root's `site/` folder is the published artifact**; deployed with the official `actions/upload-pages-artifact` + `actions/deploy-pages` workflow (not a branch), so tooling/specs/tests never get published.
- All URLs are relative (no leading `/`).
- Dev tooling (tests only) lives in root `package.json` as devDependencies; nothing from it ships.

## Consequences
- Zero build to break; trivial to hand-edit.
- Shared header/footer is duplicated per page (acceptable at 1 + N small pages). Revisit with a tiny generator only if page count exceeds ~6.
- Moving to a custom domain later is a no-op because paths are relative.
- Hard to reverse: the `site/` layout becomes the public URL structure (`/<app>/privacy/`); keep it stable.
