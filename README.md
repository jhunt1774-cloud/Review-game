# Forest Path · The Emerald Heart

[Play the game](https://jhunt1774-cloud.github.io/Review-game/) · [Check the current release](https://jhunt1774-cloud.github.io/Review-game/forest-path-version.json) · [Build and test](FOREST-BUILD.md)

A middle-school review RPG. The party explores 17 areas, answers questions to attack, and restores the forest one encounter at a time.

## Play and resume

1. Select **Play adventure** or **Continue adventure** on the title screen. **Walk** follows the next objective. You can also use the arrow keys or WASD. **Map** shows all 17 areas.
2. Choose a move and answer with a click or the number keys **1–4**. Hold **Space** to block. Settings includes assisted defense and reduced motion. Sound is optional.
3. After a missed question, read the explanation. A correction keeps the original attempt on your report.
4. On the same device and browser profile, use **Continue adventure**. To change browsers or devices, choose **Settings → Progress backup & restore → Download progress** first. Open the same adventure or assignment before restoring the file.

**More ways to play** contains the four-encounter short quest, classic campaign and classic teacher tools. These modes have separate saves. The older `forest-path/` directory is retained for compatibility.

## Classroom

Use **Teacher mode** to prepare review questions and create an assignment. Share the assignment link or file. Students can load a file through **Join class**. **Download my results** exports a report for a teacher, while **Download progress** exports a playable checkpoint. The browser keeps these records on the device. Keep a copy before clearing browser data or changing sites.

## Development

Use `jhunt1774-cloud/Review-game` on `main` for the game source. The root `index.html` launches `classroom/quest-preview.html`. The integrated assignment route uses `classroom/adventure.html`. The folder `work/site` is generated. See [the release guide](FOREST-BUILD.md) before editing or publishing.

## Earlier release notes

Pacing update: [fast play, compact destination map and restored patrols](FOREST-FAST-PLAY-UPDATE.md).

Enemy update: [attack tells and Guardian binding transitions](FOREST-ENEMY-TELLS-UPDATE.md).

Hero update: [illustrated role selection, portraits and companion voices](FOREST-HERO-UPDATE.md).

Scenery update: [forest atmosphere and Moonwell stair landmarks](FOREST-ATMOSPHERE-UPDATE.md).

Character update: [Rowan, Ilyth, portrait scenes and camp appearances](FOREST-CHARACTER-UPDATE.md). Reward update: [equip newly earned gear after victory](FOREST-REWARD-UPDATE.md).

Adventure update: [encounter twists, teamwork, the ranger and the Guardian rescue](FOREST-ADVENTURE-UPDATE.md), plus a destination marker and a Stop Walking control.

Map update: [painted maps, story connections and traversal](MAP-TRAVERSAL-AUDIT.md) covers clear-path boundaries, safer stair controls, entrance/exit checks and map-aligned narration.

Tactics and story work in [forest tactics, story and visual direction](FOREST-DIRECTION.md) describes the sentinel's armor-opening mechanic, enemy-intent briefing, connected river story and restoration visuals.

## GitHub Pages

`node tools/build-pages.cjs` packages the existing game in `work/site/`, including artwork, audio, question sets and local PDF/Word readers. It excludes developer tools, browser profiles, Git data and original-download backups. No bundler or server is required to play.

Set repository **Settings → Pages → Source** to **GitHub Actions**. Regression checks run on pushes and pull requests. After successful checks for a push to `main`, the Pages workflow deploys that exact tested commit. Feature branches never deploy automatically. Existing branch-based publishing can continue until the source is switched.

The workflow follows GitHub's [custom Pages guidance](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages). School filters must allow the site. Test through its HTTPS address including `/Review-game/`.

## Verification

Use Node 24 and Google Chrome on Windows; no npm packages are needed. Run browser checks sequentially. They use temporary profiles and loopback ports 8137/9237 or 8138/9238. Set `CHROME_PATH` if Chrome is installed elsewhere.

```powershell
node tools/audit-checks.cjs
node tools/build-pages.cjs
node tools/browser-smoke.cjs
$env:SITE_ROOT='work/site'
$env:SITE_PREFIX='/Review-game/'
foreach ($test in Get-ChildItem tools/forest-*-smoke.cjs) {
  node $test.FullName
  if ($LASTEXITCODE) { throw 'Check failed' }
}
```

Published-package checks use the project URL prefix to catch broken asset paths. They cover the full quest, teacher imports, wrong answers, saves/reload, choices, camp healing, upgrades, tactical goals, markers and smaller-screen bounds.

See [FOREST-QUEST.md](FOREST-QUEST.md) for mechanics, [CHROMEBOOK-TRIAL.md](CHROMEBOOK-TRIAL.md) for physical-device checks, and [AUDIT-2026-11-09.md](AUDIT-2026-11-09.md) for earlier test results. The old audio README is preserved in [AMBIENCE-UPDATE-2026-10-24.md](AMBIENCE-UPDATE-2026-10-24.md).
