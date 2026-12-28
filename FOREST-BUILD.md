# Build and verify Forest Path

The source for the adventure with 17 main areas and two optional maps is the root of [Review-game](https://github.com/jhunt1774-cloud/Review-game) on `main`. The build runs locally and in GitHub Actions with Node 24. The game needs no sign-in or build tools to play.

## Before editing

Run `node tools/forest-version.cjs` in the existing checkout. It reads the Git root, origin, branch, current commit, pending work and GitHub’s main branch. If commits differ, inspect `git status`, fetch the remote and compare history. Keep existing edits. If the checkout is clean and only behind, `git pull --ff-only origin main` updates it without creating a merge. If offline, `--offline` checks the last locally recorded remote commit.

- The main title page is `index.html`. Its **Play adventure** link enters `classroom/quest-preview.html`.
- Teachers use `classroom/teacher.html`. Students use `classroom/student.html` and `classroom/adventure.html`.
- The full adventure includes Millwright’s Yard at Alderwick Mill and Tidebell Cavern on the Sunken Coast. Both use the adventure save. Side stories count separately from the 17 restorations.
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

Additional `tools/roadmap-*.cjs` tests use Playwright and Chrome. Set `PLAYWRIGHT_PACKAGE` to the installed package path if needed. Set `SITE_ROOT` to the built site. Examples include `node tools/roadmap-rates.cjs 1366 --retry` and `node tools/roadmap-heart.cjs 1280`. Run `node tools/roadmap-guild.cjs` for both optional stories, the traveling party and the Guildhall. Keep screenshots and test saves outside the site.

Run `node tools/roadmap-riverlight.cjs` to exercise all 16 hero repair kits, both discovery inputs, hidden parts, save continuity, party changes and the parade at both student resolutions. The four lanterns use existing maps in the full adventure. Keep `riverlight-*.js`, `riverlight.js`, and `assets/riverlight/` out of assignments.

Run `node tools/roadmap-discovery.cjs` for stationary clues, local interactions, wrong turns, all 17 stamp challenges and score checks. Run `node tools/roadmap-locks.cjs` for the five untimed locks. `roadmap-explore.cjs` is a test helper for pointer input. It stays outside the playable site. Keep new objectives readable on their own. A clue should offer evidence without marking a route, solving the puzzle or moving the party.

## Verify the release

On a clean, pushed checkout, run `node tools/build-pages.cjs` and `node tools/forest-version.cjs --build`. The latter compares local and remote Git revisions and checks the built files. Pushing to main starts the classroom tests. The existing Pages workflow deploys the tested commit after those checks pass.

Run `node tools/forest-version.cjs --published` once Pages finishes. It compares the revision and local build fingerprint with the [published release](https://jhunt1774-cloud.github.io/Review-game/forest-path-version.json). If a build differs, check the deployment and any local edits before proceeding. The game itself uses no network requests for version checks. Keep the existing Pages address and browser profile to preserve access to saves.
