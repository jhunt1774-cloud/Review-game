# Forest Path product baseline · 2026-11-28

The first release target is the four-encounter Forest Quest and its teacher assignment flow. The repository-root `index.html` is the current game. `forest-path/` contains the older transfer package, and `wildwood.html` is another playable route. GitHub `main` and this branch’s starting point matched at `44e5f3b3f184dc33c18b6821e9ee805ae65a47ae`. Use `dev/forest-path-product-baseline` in the separate `Review-game-product` checkout. The existing `Review-game` checkout has uncommitted gameplay and art work on `dev/party-enemy-combat-motion`.

## Classroom release audit

| Area | Existing behavior and next check |
| --- | --- |
| Renderer | Canvas 2D draws 2400 × 1600 terrain and a separate viewport-sized actor layer. Painted maps, dynamic props, movement and navigation already work together. The terrain canvas alone represents about 14.6 MiB at four bytes per pixel, before overlays, decoded images or browser copies. Measure cold-load requests, frame pacing and memory on the target Chromebook before changing resolution or re-encoding art. |
| Gameplay | The forest route has four required encounters, optional patrols and preparation, a Guardian finale, assisted defense and device-local save/restore. Run a timed student session from assignment link through the first fight and a second session through the finale. Record where students hesitate and whether the 10–15 minute target holds. |
| Teacher dashboard | Built-in and saved sets, staged imports, draft preview, assignment files and share links already exist. PDF and DOCX readers ship locally. Reports are exported from the browser that recorded attempts, so teachers should test the managed-device download flow. Teacher access is a shared UI code, and assignment fragments carry the question pool and answer keys. Use the current flow for formative practice. |
| Network and accounts | The root package starts locally and excludes the historical cloud adapter from the entry page. Students need no game account. Assignment links rely on an HTTPS game address and a retained `#quest=` fragment. Test the actual LMS link, including any rewriting, and bring an assignment file as the fallback. Check managed-browser storage, downloads, reload and save recovery. |
| Packaging | `node tools/build-pages.cjs` produced 789 files totaling 208,495,291 bytes before the change. This is the entire published package, including old entry points and media, and does not represent bytes downloaded at startup. Profile actual traffic first. Existing CI deploys the tested `main` commit after the classroom checks succeed. |

### Teacher improvement

Editing the published game address invalidates the visible student link and cancels any pending result. Creating a newer link supersedes an older request. Draft changes continue to invalidate link generation. CI now runs the teacher smoke test against the packaged `/Review-game/` path. It covers the address change and regeneration and writes its screenshots under `work/teacher-smoke/`. The dashboard used a three-column question-card layout at desktop width and stacked filters at 390 px without page overflow. The narrow layout needs scrolling to reach the question cards.

## Existing map art and local Unreal inventory

Reviewed the shipped 1536 × 1024 `assets/forest-map.webp` (704,914 bytes), the browser gameplay reference, and the saved 1200 × 800 `ForestPath_Mossgate_ArtPass.png` (3,090,912 bytes) from the existing map prototype. The painted map’s bright continuous trails, blue water, stepped cliffs and silhouette landmarks make the route easy to read. The render has richer foliage texture and shadows, but its intermittent trail and predominantly olive palette make the route and arch harder to distinguish. This compares the same forest-gate motif at different coverage, using a delivery WebP and a raw review PNG, so file sizes are not a format or performance comparison. The existing export record reports a separate 24-tile Unreal WebP bundle at 827,660 tile bytes. Its recorded desktop timing is historical. Use the existing painted 2D maps for the classroom release. A later art pass would need to match the painted map at game scale and align the walkable route and collision before a playable comparison.

The saved full-route Unreal diagnostic `capture-review.png` shows a legible trail, bridge and river layout at whole-map scale. Its straight shore, geometric trails and scattered tree clusters still read as a layout study beside the painted map. Reuse it as a route and collision reference if the Unreal work resumes.

`FantasyRPG.uproject` and local `Content` were readable. The project contains Valley Pass, the original forest and Aetheria levels, plus Mossgate and Whispering Hollow study and art-pass maps. Relevant packs include Black Alder (280 `.uasset` files), European Hornbeam (378), Rain Forest (726), Interactive Spruce Forest (361), Paragon Kwang (1,599), and the Environment folder (57, including Poly Haven material and mesh groups). These counts include pack dependencies. The separate `Saved/AssetPackSources` contains the Dark Ruins sample. The `Review-game-map-factory` worktree already holds recipes, saved captures, collision data and package-load reports. No live Unreal editor connection was exposed, so the comparison uses saved captures and file inventory. No new render or migration is needed for the current release target.

## Licensing audit

- [Wildwood credits](WILDWOOD-CREDITS.md) identify the Poly Haven CC0 ground and moss rocks, generated scenery and the recovered Blender bridge. Poly Haven confirms CC0 for assets distributed on its site. Keep the existing provenance and tie the shipped variations to their source records. [Poly Haven asset license](https://polyhaven.com/license)
- The Unreal folders and package load reports establish availability. Before using a new render commercially, record the listing, applicable terms and acquisition evidence for every included pack, especially for Fab, Megascans and any separate Epic content. Retain the original project packages locally. [Fab Standard License](https://www.fab.com/eula?lang=en)
- [Audio credits](AUDIO-CREDITS.txt) list CC0 recordings. `music-data.js` points at `assets/music-suno/`. [Suno credits](SUNO-CREDITS.md) record Pro usage and official downloads, while the inventory links the tracks. Verify track-level rights evidence for the older Woodland Trail recording and reconcile older CC0 credit records against the packaged files. [Suno paid-plan rights](https://help.suno.com/en/articles/9601665) · [Suno guidance on earlier tracks](https://help.suno.com/en/articles/2425729)
- PDF.js and Mammoth license texts are packaged. Keep them with the readers. The [question-bank originality review](ORIGINALITY-REVIEW.md) documents rewritten course-linked material and identifies remaining review limits. Use a final shipped-file inventory to resolve remaining artwork, sound and bank provenance before sale. Signed-in Fab entitlement history and original generation records were outside the available inspection.

## Verification

- Baseline on Windows with Node 24 and headless Chrome. Static audit, Pages package and 21 browser checks passed, covering the campaign, 17 Forest Quest scripts, built-map preview, 10-map traversal and the complete Wildwood quest. Traversal covered 114 destination routes and 12 sealed destinations. The existing gameplay suite writes review screenshots beside the checkout and refreshed those local captures during the baseline run.
- The new teacher regression reached link generation on the baseline package and failed when the old code left the previous request active after the address edit. The updated `/Review-game/` package passed the same regression along with teacher imports, set management, saved-data isolation and assignment activation. The updated package also passed the classroom and forest choices checks, including linked assignment launch and teacher questions in combat.
- Chrome could not start in the restricted execution context. Running the browser checks with local Chrome access resolved that blocker. All browser results are Windows desktop results, including the small viewport checks. The physical Chromebook, managed school network and live LMS remain pilot checks.

## Student startup improvement

Cold-cache Chrome at 1366 × 768 and 1× scale requested the 810,218-byte full-world title illustration. The root game now serves a 960 × 690 WebP of the same illustration at that size. Its 283,576-byte transfer saves 526,642 bytes. The measured title resource bodies dropped from 3,628,226 to 3,101,584 bytes (14.5%) before transport compression. Request count stayed at 138. Chrome chose the original artwork at 2× scale. The title layout and playable maps keep the existing art. The classroom smoke test now checks which map loads and catches an accidental download of both sizes.

### First fight loading

Fast Play now requests the first Mossgate fight’s artwork once the painted map and party are ready. It reuses the same asset cache and retry path as the encounter itself. It queues only the opening encounter and respects the browser’s data-saving preference.

In one before-and-after desktop Chrome run at 250,000 bytes/s and 100 ms simulated latency, the wait for encounter artwork at the gate fell from 4.50 to 1.02 seconds. Before the change, the gate triggered a 697,874-byte battle scene and a 400,034-byte attack animation. Both downloads began before arrival after the change. Time to the first visible map and party was about 41 seconds in both runs. This profile measures desktop Chrome under emulation. The static audit, packaged Fast Play, classroom, linked-assignment choices, and built-map checks passed.

The next performance target is the first playable map. Profile its download and decode costs before changing the art. The title profile also identified 565,749 bytes in `ohio-standards-data.js`. Trace its use by teacher tools and student practice before deferring it, then check that a saved or linked assignment still opens with its original questions.

## Next actionable tasks

1. Run the existing [Chromebook trial](CHROMEBOOK-TRIAL.md) on an HP 11A G8 EE or the actual classroom device. Use a cold cache, the school's network and the real assignment link. Record first playable time and transferred bytes, then compare Standard and Light for the 30 FPS target and defense responsiveness.
2. Have a teacher build and send one assignment through the LMS. On a clean student profile, open the link, complete an encounter, reload, export progress and a practice report, and restore progress. Repeat with a downloaded assignment file. Capture where the managed browser blocks a step.
3. Resolve provenance for the final pilot assets and questions. Use the existing credits and inventories, prioritizing files the pilot actually loads. Keep the default painted art and revisit the Unreal study only if a specific production map need justifies it.
