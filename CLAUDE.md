# WPMozo Addons Lite for Elementor

Instructions for Claude Code sessions in this repository. Keep this file short: feature details belong in `docs/`, not here.

## Before changing code
- Read the relevant documentation in `docs/` first. Feature documents are in `docs/features/`.
- Before changing the review request and email opt-in notice, read `docs/features/review-notice.md`.

## Keep the documentation accurate
- Update the feature document in the same change as the code.
- Never describe planned or untested behaviour as implemented or tested. Record real test results with the date and environment.

## Repository and Git rules
- Work only on the branch the user names for the task. Do not switch branches, merge, rebase, reset, pull, fetch, commit or push unless the user approves it.
- Never discard or overwrite local changes. Never commit `.DS_Store` files or unrelated changes.
- This folder is also the installed plugin of a local WordPress site: checking out another branch changes the running site. Do not change the site, its database, theme or plugins without approval.
- The Pro plugin (`wpmozo-addons-for-elementor`) is a separate repository. Do not read or modify it without approval.
- When something is unclear, ask. Do not fix unrelated issues without approval.

## Releases
WordPress.org releases must not include `docs/`, `CLAUDE.md`, hidden files or empty folders. Follow the release checklist in the relevant feature document.
