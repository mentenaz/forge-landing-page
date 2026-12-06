# Forge Landing Page — TODO

## Open

- [ ] Winget: follow up on the submission ([PR 468737](https://github.com/microsoft/winget-pkgs/pull/468737)) and, once accepted, add the submission step to the app repo's release workflow.
- [ ] Verify the README's download filenames against a real release.
- [ ] Decide whether "Free and open source" on `/forge-ai` is still true; drop or reword it if not.
- [ ] Remove the remaining `console.log` calls in `signup/topics`, `signup/interview` and `api/github-webhook`.

## Legacy (Tauri Forge)

The previous, Tauri-based Forge is kept as it was, so it can still be seen and tried. It is
not being updated.

- Source: the private `mentenaz/forge` repository.
- Build: `.github/workflows/legacy-release.yml` in this public repository checks that
  source out with `FORGE_RELEASE_TOKEN` and builds it here, so the build uses this
  repository's Actions minutes.
- Publish: the installers go to this repository's GitHub Releases. `/legacy` links to
  them, and `/api/github-webhook` records the release in the `releases` table with
  `product = 'forge-legacy'`.
- Forge Super is separate: it is built and released from
  `mentenaz/mentenaz.Forge.Super` by `build_installers.yml`, then recorded on the site by
  `/api/releases/sync`.

## Deferred

### Nightly builds

Not being built yet. The app already carries a `nightly` channel — product name,
icon, AUMID, data directory and a `+nightly.<build>.<sha>` version — but nothing
produces or publishes it.

Revisit when there are regular testers and a noticeably larger audience. Until
then, the local `.\script\run-isolated.ps1 -Channel nightly` build and the manual
`build_windows_dev` workflow artifact cover testing without adding a scheduled
channel nobody downloads.

When it is revisited, keep this shape:

- A scheduled `nightly-*` tag (daily or weekly), published as a GitHub
  **pre-release** — never `--latest`, so the stable download stays stable.
- No apt `stable`/`edge` publish, no winget submission, no release newsletter.
- Its own `/nightly` page (or a clearly separated section) warning that it may
  break and keeps separate settings and data.
- The same `FORGE_RELEASE_SYNC_SECRET`; the site needs a `channel` on `releases`
  first, or a nightly would replace the stable "latest" on the homepage.
