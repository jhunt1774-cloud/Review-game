"""Transfer the authored Wildwood terrain and placements to the Unreal art pass."""
import json
import sys
from pathlib import Path

import bpy


output = Path(sys.argv[sys.argv.index("--") + 1]).resolve()
output.mkdir(parents=True, exist_ok=True)
scene = bpy.context.scene
ground = next(obj for obj in scene.objects if obj.name.startswith("Continuous slopes"))
track = ground.data.attributes["Worn trail"]
glade = ground.data.attributes["Glade"]
bank = ground.data.attributes["Exposed bank"]
color = ground.data.color_attributes.new(name="TrailWeight", type="FLOAT_COLOR", domain="POINT")
for vertex in ground.data.vertices:
    weight = track.data[vertex.index].value
    color.data[vertex.index].color = (weight, glade.data[vertex.index].value,
                                      bank.data[vertex.index].value, 1)
ground.data.color_attributes.active_color = color
uv = ground.data.uv_layers.new(name="Ground tiling")
for loop in ground.data.loops:
    vertex = ground.data.vertices[loop.vertex_index]
    uv.data[loop.index].uv = (vertex.co.x / 4, vertex.co.y / 4)
ground.data.uv_layers.active = uv

def export_meshes(filename, objects):
    bpy.ops.object.select_all(action="DESELECT")
    for obj in objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    bpy.ops.export_scene.fbx(filepath=str(output / filename), use_selection=True,
                             axis_forward="-Y", axis_up="Z", colors_type="LINEAR")


groups = {"wildwood-oak": "oak", "wildwood-sycamore": "alder", "wildwood-conifer": "spruce",
          "map-painted-ferns": "fern", "map-painted-rocks": "rock", "map-painted-gate": "arch",
          "forest-courtyard-v2": "courtyard", "wildwood-watermill": "mill", "map-painted-camp": "camp",
          "map-painted-cave": "cave", "map-painted-ancient-tree": "ancient", "map-painted-moonwell": "moonwell"}
placements = []
cards = []
scene.view_settings.view_transform = "Standard"
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGBA"
for obj in scene.objects:
    role = groups.get(obj.name.split(".")[0])
    if role:
        placements.append({"role": role, "position": list(obj.location), "width": abs(obj.scale.x)})
    key = obj.name.split(".")[0]
    if key == "Shore limestone":
        placements.append({"role": "shore", "position": list(obj.location),
                           "width": 2 * max(obj.scale.x, obj.scale.y)})
    if key == "Outcrop on valley shoulder":
        placements.append({"role": "outcrop", "position": list(obj.location),
                           "width": 2 * max(obj.scale.x, obj.scale.y),
                           "yaw": -obj.rotation_euler.z})
    if key == "Inset trail limestone":
        placements.append({"role": "paving", "position": list(obj.location),
                           "width": 2 * max(obj.scale.x, obj.scale.y),
                           "yaw": -obj.rotation_euler.z})
    if role not in {"camp", "mill", "moonwell", "cave", "courtyard", "ancient"} and key not in {
        "map-detail-2", "map-detail-3", "map-painted-runestone",
        "valley-painted-apples", "valley-painted-press", "valley-painted-timber",
        "valley-painted-quarry", "valley-painted-beacon", "valley-painted-sluice",
        "valley-painted-hoist", "valley-painted-gauge", "map-painted-sign",
    }:
        continue
    name = "Landmark_" + key.replace("-", "_")
    image = next(node.image for node in obj.data.materials[0].node_tree.nodes
                 if node.type == "TEX_IMAGE" and node.image)
    image.save_render(filepath=str(output / (name + "_Color.png")), scene=scene)
    export_meshes(name + ".fbx", [obj])
    cards.append(name)

export_meshes("WildwoodGround.fbx", [ground])
brook = next(obj for obj in scene.objects if obj.name.startswith("Brook |"))
shallows = brook.data.attributes["Shallows"]
water_color = brook.data.color_attributes.new(name="WaterColor", type="FLOAT_COLOR", domain="POINT")
for vertex in brook.data.vertices:
    edge = shallows.data[vertex.index].value
    water_color.data[vertex.index].color = (.01 + .085 * edge, .085 + .19 * edge, .14 + .12 * edge, 1)
brook.data.color_attributes.active_color = water_color
water_uv = brook.data.uv_layers.new(name="Water tiling")
for loop in brook.data.loops:
    vertex = brook.data.vertices[loop.vertex_index]
    water_uv.data[loop.index].uv = (vertex.co.x * 0.55, vertex.co.y * 0.45)
export_meshes("WildwoodBrook.fbx", [brook])
foam = next(obj for obj in scene.objects if obj.name.startswith("Surface glints"))
foam_color = foam.data.color_attributes.new(name="FoamColor", type="FLOAT_COLOR", domain="POINT")
for item in foam_color.data:
    item.color = (.41, .69, .74, 1)
foam.data.color_attributes.active_color = foam_color
export_meshes("WildwoodFoam.fbx", [foam])
bridge = [obj for obj in scene.objects if obj.name.split(".")[0] in {
    "Adzed deck plank", "Longitudinal beam", "Hand rail", "Rail upright", "Pier course",
    "Pier cap", "Parapet block", "Parapet coping", "Laminated arch rib"
}]
for obj in bridge:
    stone = obj.data.materials[0].name.startswith("Mossgate")
    color = obj.data.color_attributes.new(name="BridgeColor", type="FLOAT_COLOR", domain="POINT")
    for item in color.data:
        item.color = (.35, .31, .23, 1) if stone else (.23, .11, .045, 1)
    obj.data.color_attributes.active_color = color
export_meshes("WildwoodBridge.fbx", bridge)
(output / "wildwood-scene.json").write_text(json.dumps({
    "camera": {"position": list(scene.camera.location), "width": scene.camera.data.ortho_scale},
    "placements": placements,
    "landmarks": cards,
}), encoding="utf-8")
print(f"Exported Wildwood ground and {len(placements)} scene placements")
