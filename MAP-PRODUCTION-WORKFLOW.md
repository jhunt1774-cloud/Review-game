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
- Unreal 5.8 is installed, and an earlier `Wildwood-Unreal.png` is present under `Review-game-river-valley/work/map-factory/wildwood-unreal/`. The earlier and current scene manifests differ, so the earlier image is reference material. A matched fresh render and browser review are still required for an art decision.
- Ollama has local manifests for Qwen3 14B, Qwen3-Coder 30B and Qwen3-VL 8B. The runtime failed to start in this session, so no local-model output or timing has been verified. Copilot and OpenCode are available options for the workflow, and their local connection was not verified here.

## First production cycle

1. Keep the current Wildwood bridge, sentinel and east-bank route as the shared scene. Capture the existing browser crossing with the gate closed and open, and record the path and landmark positions.
2. Render the exact same scene through the existing Unreal 5.8 runner. Compare both renders at the browser camera scale. Check whether walking space, the gate, party silhouettes and the destination are easy to read. Record time spent and the sizes of the browser-ready files.
3. Apply the chosen rendering approach to one gameplay change. Reuse the sentinel’s gate and existing rewards to give a clearly marked route consequence. Review the changed route in Chrome before repeating the method on another area.
4. Trial one small Qwen task against the existing browser checks. Keep a short record of correctness and cleanup time. Use it for repeat tasks when it saves time. Pass the job to the coding agent if the local output needs substantial correction.

Use this evidence to choose the workflow before investing in broader map automation or another performance pass on the legacy map.
