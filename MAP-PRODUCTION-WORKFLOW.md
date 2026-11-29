# Forest Path map production workflow

Use the existing Wildwood bridge and sentinel crossing to prove the production handoff. It already has an editable Blender scene, a playable browser route, authored gate and reward placement, and an Unreal capture. Fallswood stays available as the small gameplay design pilot. These two references let us practice the handoff without rebuilding either map.

## Tool responsibilities

| Stage | Tool | Output and review |
| --- | --- | --- |
| Plan the encounter | ChatGPT and the project owner | One short brief with the player’s goal, route, decision, payoff and an existing art reference. For Wildwood, use the locked bridge, sentinel fight and opened east-bank route. |
| Shape the playable map | Blender 5.2 | Edit the terrain, crossing, camera and landmark footprints in `Wildwood.blend`. Export the artwork, walk mask, foreground depth and landmark coordinates from the same camera. Review the route at player scale. |
| Render an alternate art pass | Unreal Engine 5.8 | Import Blender’s geometry and placements. Use the installed terrain, foliage, materials and lighting to render the same crossing. Compare it with the Blender/painted version for route clarity, style and repeatable authoring. Adopt the Unreal output where it improves the scene. |
| Integrate gameplay | Codex or Copilot in the existing editor | Take one well-defined coding task at a time on an isolated development branch. Connect the selected artwork and coordinates to the existing gate, navigation, combat and reward systems. Verify both states of the crossing, save/reload and returning to the area. |
| Handle routine drafts and checks | Ollama with local Qwen through the CLI or OpenCode | Try `qwen3-coder:30b` on a small read-only task such as turning the crossing brief into test cases. Try `qwen3-vl:8b` on a pair of small map screenshots for a first-pass route readability review. Compare the output against the existing tests or human review before assigning repeat work. |

Choose one coding agent for each change and use Git commits plus the encounter brief to hand work off. That keeps Blender and Unreal responsible for art and terrain, the game responsible for movement and combat, and local AI available for repetitive work. The browser stays the delivery platform.

## Existing handoff and current evidence

- Blender source lives in the neighboring `Review-game/art-source/wildwood/Wildwood.blend`. Its README documents `tools/blender/wildwood.py`, `export_game.py` and `package_preview.py` for the browser export.
- The compatible Unreal runner lives in `Review-game-river-valley/tools/map-factory/render-wildwood.ps1`. It launches the Blender exporter, then passes the scene JSON and FBX geometry to Unreal. For a reproducible comparison, supply the exact `.blend` path and keep the new capture with its input manifest.
- Ran the existing Blender exporter against the current Wildwood scene using Blender 5.2.1. It exported ground, brook, foam, bridge, landmark meshes and **1,906 scene placements** into `Review-game-product/work/workflow-wildwood/`. It reported excluding 62 scenery pieces from the bridge approaches. The original scene was read without saving changes to it.
- The existing runner opened Blender and Unreal 5.8 in the background and produced a fresh 3600 × 2400 `Wildwood-Unreal.png` from the same `.blend` file. The browser review script compressed the capture into 24 WebP tiles totaling 1,439,750 bytes. The comparison used an isolated packaged preview under `work/site/`.
- Ollama started with local application access. Qwen3-Coder 30B drafted five checks in 68 seconds, including startup. Its initial draft confused approaching the sentinel with defeating it and omitted an explicit check that the locked bridge rejects the route. The draft also grouped the reward and repeat-visit assertions into one line. Use local Qwen for suggestions with review. This trial did not establish a time saving. Copilot and OpenCode connections and the vision-model trial remain unverified.

## Wildwood bridge decision

Chrome loaded the painted and Unreal versions at 768 × 600. A test save put the party at the same crossing in both versions. Both correctly blocked the east route before the sentinel was cleared and supplied a route after clearance. Screenshots are in `Review-game-river-valley/work/map-factory/wildwood-unreal/`, including `painted-bridge-open.png`, `unreal-bridge-open.png` and the whole-map `Wildwood-comparison.png`.

The Unreal version aligned the bridge deck and party at the crossing, but the painted scene had clearer approaches, richer stone and bank detail, and a closer match to the existing characters and watermill artwork. Keep the painted valley for the playable pass. The verified export and Unreal runner remain available for future art studies where a new piece of geometry or lighting warrants a comparison.

The gameplay pass on `dev/wildwood-bridge-gameplay` (`1be43b0`, based on `46ce731`) turns the sentinel victory into a route choice. **Search the watermill** and **Head toward the Guardian** plot different existing paths. The regular continue action remains available. `node tools/wildwood-bridge-smoke.cjs` uses a saved victory fixture to test both paths, a victory reload and walking onto the east bank. To exercise both art versions, copy only the generated tiles into the packaged test site at `work/site/assets/wildwood-unreal/` and set `WILDWOOD_COMPARE_UNREAL=1`, `SITE_ROOT=work/site` and `SITE_PREFIX=/Review-game/`. The comparison generated 24 requests for the Unreal tiles. The tiles remain in local review output. Static audit, Pages packaging, the bridge check in both art modes and the classroom smoke test passed.

## First production cycle

1. Keep the current Wildwood bridge, sentinel and east-bank route as the shared scene. Capture the existing browser crossing with the gate closed and open, and record the path and landmark positions.
2. Render the exact same scene through the existing Unreal 5.8 runner. Compare both renders at the browser camera scale. Check whether walking space, the gate, party silhouettes and the destination are easy to read. Record time spent and the sizes of the browser-ready files.
3. Apply the chosen rendering approach to one gameplay change. Reuse the sentinel’s gate and existing rewards to give a clearly marked route consequence. Review the changed route in Chrome before repeating the method on another area.
4. Trial one small Qwen task against the existing browser checks. Keep a short record of correctness and cleanup time. Use it for repeat tasks when it saves time. Pass the job to the coding agent if the local output needs substantial correction.

Use this evidence to choose the workflow before investing in broader map automation or another performance pass on the legacy map.

## Second application · Frostpeak

Use `dev/frostpeak-expedition-gameplay` (`1656ad3`) in `Review-game-frostpeak-gameplay` for the playable preview. Its source baseline is `40cfe8d`, and the separate Frostpeak terrain and mine art work remains in `Review-game-frostpeak`. The design handoff is the existing route from the lost journal, past the climbing station, across the timber bridge and up the east switchbacks to the mine.

Blender 5.2.1 rebuilt the editable scene, map WebP and floor JSON using the tracked painting. Both browser assets matched the existing files byte for byte. The exporter verified 20 connected destinations and that the mine approach depends on the bridge. That matched rebuild makes this a Blender-only map pass. Revisit Unreal if a specific mine or crossing art problem calls for an alternate render.

The browser gameplay change gives the mine entrance a survey action that completes the recorded route. Aid remains a separate player choice: keep both potions for the survey or share one to unlock a single treatment. The saved survey can coexist with a later return to the climbers. The existing preview stays independent of the campaign and stops at the mine entrance. The static audit, package build and `tools/frostpeak-walk-smoke.cjs` passed, including mine survey, reload and optional treatment afterward.

### Connecting the mine

The next pass copied the existing Frostpeak mine painting, landmark layout and Blender exporter changes into the gameplay worktree. The first export exposed a floor error: a rectangular fissure blocked a painted ramp. Tapering the fissure toward the lower landing preserved both routes and passed the exporter’s 20-landmark connectivity check. The pass’s WebP and floor JSON still rebuild byte for byte. The mine exports an editable `.blend` and a 627,360-byte WebP plus an 81,052-byte floor and landmark file. The original terrain worktree was left intact.

The packaged walking preview in `2fbe9d5` now enters the mine from the mapped approach. Players follow the western shelter or the eastern hoist, record either clue and survey the sealed vault. The portal returns them to the pass with their aid and survey progress. Chrome passed the full eastern route through reload and return, the alternate western route, the blocked-fissure click, and vault action visibility at 768 × 600. This pass establishes the route between the two maps before adding vault mechanics or campaign combat.

### Prism lock

`015f96b` adds the campaign prism lock’s color sequence to the standalone preview. A surveyed vault door opens the puzzle, including for earlier survey saves. A wrong input resets the attempt. Success illuminates the prism in the existing painting and records the seal in the journal, without adding a new map or generated artwork. The attempted sequence is temporary and the completed seal persists. The existing doorway remains the endpoint of the preview. The packaged Chrome check passed for a wrong attempt, correct alignment, reload, and return to the pass. A separate 768 × 600 check opened the puzzle from an earlier survey save and verified the dialog fit.

### Campaign combat handoff

`50a4b5a` links the aligned vault to the real Prismheart fight through Teacher Playtest. The link preselects Lost Expedition Works and Prismheart after the existing teacher access check. It uses the separate playtest save and the campaign’s current map and combat rules. The new painted Frostpeak maps are still in the walking preview. Chrome verified the link, rejected an incorrect access code, launched the boss fight, applied damage for a correct answer and preserved the campaign and walking-preview saves. The normal classroom check passed as well.

`b8f89bf` closes the loop. The linked Prismheart playtest offers **Return to the Frostpeak vault** after victory. Returning adds the result to the existing expedition journal and leaves campaign progress untouched. Chrome verified the last hit through the real question and victory flow, return to the vault, result persistence after reload, and the ordinary classroom path.

### Campaign mine map pilot

The linked Teacher Playtest in `af83ecf` uses the Blender-exported mine WebP and its 300 × 200 walkable floor in Lost Expedition Works. **Explore selected area** walks the new map with the campaign party. Turn off **Open gates and hidden passages** and **Map inspection** to use normal interactions. The miners, hoist, vault lock and boss use the existing campaign systems at landmarks on the new map. The temporary playtest still uses the original battle arena, and the normal campaign still uses its original mine. The standalone preview’s color puzzle and the campaign’s current four-rune lock are separate versions. Chrome verified both ramps, the blocked fissure, the locked vault, walking to and solving the real four-rune lock, and the handoff through boss combat and return. The ordinary classroom test passed. The 768 × 600 review capture is `Review-game-frostpeak-gameplay/work/frostpeak-mine/campaign-mine.png`.

`78f4001` adds the painted pass to that same linked playtest. Use **World 2 · Frostpeak Pass** to begin on the mountain trail, cross the bridge, and enter Lost Expedition Works through the campaign interaction. The existing summit gate stays on the high-pasture spur, leaving the mine entrance approachable. The linked Chrome check covered the summit gate, the trail to the existing mine entrance, loaded mine art, the live campaign rune lock and the boss handoff. The default packaged classroom check passed. This is a development-branch playtest. The normal campaign and production deployment still use their existing maps.

`91b30cb` adds **Walk to Prismheart** to the solved campaign lock. It uses the existing walking and encounter systems. **Step back** remains available for optional exploration. The route test now walks into the real boss encounter, then stages the final HP for the victory and return check. It also checks for reported game errors, which caught an older missing-dialog error during direct mine entry. The packaged Frostpeak, classroom, and Forest Quest character checks passed.

### From playtest to a finished game

Use the existing campaign as the release path. Review each chapter from its ordinary entry through its objective, boss, reward and next destination. Check a wrong answer, retreat or retry, reload during progress, and return after victory. Promote a map after its walking routes, visible landmarks, encounter pacing and reward flow have been exercised through those entry points. Repeat the test on an ordinary player save as maps move out of Teacher Playtest. The playtest can isolate a problem and reproduce it quickly. Its generous party resources make real player balance a separate check. Finish with a whole-campaign run and a Chromebook run using the selected maps and an existing teacher assignment.

The first polish pass (`ddccd15`) completed Prismheart from the ordinary playtest entrance at full HP. Required story encounters had been falling back to the chapter enemy’s data. Prismheart now uses its own name, HP and forge seal, while equipment uses the existing reward path. The phase panel shows hammer attacks, fire spells, or arrows and signals a charge. At 768 × 600 the phase and playtest panels stay clear of the other boss controls. The browser test exercised 793 starting HP, all three phases, 17 answers with one wrong, no potion use, a single seal and charm, and the saved return to the vault. This is a playtest with assisted defense, so ordinary-player balance is still open.

`d3669ad` adds an ordinary campaign regression to the branch’s GitHub checks. It seeds a level-5 campaign save just inside the unlocked vault on the original campaign map with standard gear and three potions. The browser walks into Prismheart, plays all three phases using Guided defense, and checks the reward and mine return through the ordinary Continue button. The run made 17 answers including one wrong, sent 19 timed defense inputs, used zero potions, and ended with all four heroes standing. Reloading the victory screen preserved exactly one seal and charm and the same gold and XP. This is an automated combat check. The new painted maps still use the linked playtest, and the test does not measure human clear times or an entire chapter progression.

### Painted maps in the regular campaign

Use `index.html?maps=frostpeak` from the Frostpeak development build. Players use Start and Continue as usual and have a separate save and backup. The browser check starts from a seeded ordinary level-5 save at the Frostpeak trailhead with earlier encounters and optional discoveries cleared. It follows the painted pass to the mine, solves the four-rune lock, plays all three phases of Prismheart at full health with Guided defense, and checks a single reward and a saved victory. The mine exit uses the painted pass portal coordinates.

Before promoting this map pair, play from the previous region into Frostpeak with a naturally progressed party. Check directions on the east switchbacks, run the miners’ rescue and return, and exercise progression through the summit into the next region. Measure first load and traversal on a school Chromebook through the school network. Use the same route to review walking, combat and interaction motion. That pass gives the map and animation work a shared release target before applying the workflow to another chapter.
