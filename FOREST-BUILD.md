# Build and verify Forest Path

The source for the 17-area adventure is the root of [Review-game](https://github.com/jhunt1774-cloud/Review-game) on `main`. The build runs locally and in GitHub Actions with Node 24. The game needs no sign-in or build tools to play.

## Before editing

Run `node tools/forest-version.cjs` in the existing checkout. It reads the Git root, origin, branch, current commit, pending work and GitHub’s main branch. If commits differ, inspect `git status`, fetch the remote and compare history. Keep existing edits. If the checkout is clean and only behind, `git pull --ff-only origin main` updates it without creating a merge. If offline, `--offline` checks the last locally recorded remote commit.

- The main title page is `index.html`. Its **Play adventure** link enters `classroom/quest-preview.html`.
- Teachers use `classroom/teacher.html`. Students use `classroom/student.html` and `classroom/adventure.html`.
- The short quest and classic campaign keep their own saves. Test them when changing shared behavior.
- Edit the source files. The offline copy, browser output, deployment and ZIP files all come from the same builder. The separate Unreal project stays local.

## Build and test

Use Node 24 and Chrome. Run the browser checks sequentially with temporary profiles. The full sequence is in [the classroom workflow](.github/workflows/classroom-checks.yml).

```powershell
node tools/audit-checks.cjs
node tools/build-pages.cjs
node tools/teacher-sets-smoke.cjs
$env:SITE_ROOT='work/site'
$env:SITE_PREFIX='/Review-game/'
node tools/forest-emerald-heart-smoke.cjs
node tools/map-traversal-smoke.cjs
```

The output is in `work/site`. Build-time grouping preserves script order. Text files use LF in builds on both Windows and Linux, keeping bundle URLs identical. The version file identifies the Git commit and a SHA-256 fingerprint covering the sorted release paths and bytes, excluding the version file itself. A preview with pending edits has a null revision. No save records, local paths or usernames are added to the version file.

Additional `tools/roadmap-*.cjs` tests use Playwright and Chrome. Set `PLAYWRIGHT_PACKAGE` to the installed package path if needed. Set `SITE_ROOT` to the built site. Examples include `node tools/roadmap-rates.cjs 1366 --retry` and `node tools/roadmap-heart.cjs 1280`. Keep screenshots and test saves outside the site.

## Verify the release

On a clean, pushed checkout, run `node tools/build-pages.cjs` and `node tools/forest-version.cjs --build`. The latter compares local and remote Git revisions and checks the built files. Pushing to main starts the classroom tests. The existing Pages workflow deploys the tested commit after those checks pass.

Run `node tools/forest-version.cjs --published` once Pages finishes. It compares the revision and local build fingerprint with the [published release](https://jhunt1774-cloud.github.io/Review-game/forest-path-version.json). If a build differs, check the deployment and any local edits before proceeding. The game itself uses no network requests for version checks. Keep the existing Pages address and browser profile to preserve access to saves.
