# Forest Path working copy

Use the existing `jhunt1774-cloud/Review-game` checkout on `main`. Start with `node tools/forest-version.cjs` to compare this checkout with GitHub. If the network is unavailable, `--offline` checks the cached remote. Protect pending edits and inspect any discrepancy before integrating changes.

The root `index.html` opens the 17-area campaign at `classroom/quest-preview.html`. Student assignments use `classroom/adventure.html`. The four-encounter short quest and classic campaign are separate modes. Keep assignment identity, browser save slots and accessible defense intact.

Edit the source in this checkout. Build with `node tools/build-pages.cjs`. Generated output under `work/`, old downloads and extracted archives are not source checkouts. Keep the local Unreal project, user saves and test profiles out of this public repository.

Check both 1280 × 660 and 1366 × 768 for player-facing work. See [FOREST-BUILD.md](FOREST-BUILD.md) for tests. After an authorized push and successful deployment, compare the clean build with GitHub Pages using `node tools/forest-version.cjs --published`.
