"""Transfer the authored Wildwood terrain and placements to the Unreal art pass."""
import json
import math
import sys
from pathlib import Path

import bpy
from mathutils.bvhtree import BVHTree
from mathutils import Vector


output = Path(sys.argv[sys.argv.index("--") + 1]).resolve()
output.mkdir(parents=True, exist_ok=True)
scene = bpy.context.scene
ground = next(obj for obj in scene.objects if obj.name.startswith("Continuous slopes"))
deck = [obj for obj in scene.objects if obj.name.split(".")[0] == "Adzed deck plank"]
if len(deck) < 2:
    raise RuntimeError("Cannot locate the existing bridge deck")
deck_centers = sorted(
    (sum((obj.matrix_world @ vertex.co for vertex in obj.data.vertices), Vector((0, 0, 0)))
     / len(obj.data.vertices) for obj in deck), key=lambda point: point.x
)
west, east = [Vector((center.x, center.y)) for center in (deck_centers[0], deck_centers[-1])]
span = east - west
axis = span.normalized()
across = Vector((-axis.y, axis.x))


def crossing_clearance(x, y):
    """Distance to the bridge and both approach rectangles in ground meters."""
    offset = Vector((x, y)) - west
    along = offset.dot(axis)
    cross = abs(offset.dot(across))
    return math.hypot(max(0.0, -along - 2.25, along - span.length - 2.25),
                      max(0.0, cross - 1.25))


track = ground.data.attributes["Worn trail"]
glade = ground.data.attributes["Glade"]
bank = ground.data.attributes["Exposed bank"]
# Keep the original land surface available for placing the new rock walls and
# for lifting trees together with the ground underneath them.
floor = BVHTree.FromPolygons([v.co.copy() for v in ground.data.vertices],
                             [tuple(face.vertices) for face in ground.data.polygons])
terraces = [
    (-11.3, 5.7, 4.1, 3.6, 2.0),
    (-4.9, 8.9, 4.1, 3.9, 2.3),
    (7.3, 6.5, 3.5, 4.6, 2.1),
    (6.0, 11.5, 3.4, 3.9, 2.5),
    (-1.0, -8.1, 3.5, 4.8, 1.7),
]


def smoothstep(low, high, value):
    blend = max(0.0, min(1.0, (value - low) / (high - low)))
    return blend * blend * (3 - 2 * blend)


def terrace_height(x, y, trail, exposed):
    lift = 0.0
    for cx, cy, rx, ry, height in terraces:
        radius = math.hypot((x - cx) / rx, (y - cy) / ry)
        radius += 0.06 * math.sin(x * 4 + y * 2)
        lift = max(lift, height * (1 - smoothstep(0.55, 1.1, radius)))
    return (lift * (1 - smoothstep(0.05, 0.38, trail))
            * (1 - smoothstep(0.45, 0.92, exposed)) * smoothstep(0.0, 0.8, crossing_clearance(x, y)))


def original_ground(x, y):
    point, _, face, _ = floor.ray_cast(Vector((x, y, 12)), Vector((0, 0, -1)))
    if point is None:
        return None
    indices = ground.data.polygons[face].vertices
    trail = sum(track.data[index].value for index in indices) / len(indices)
    exposed = sum(bank.data[index].value for index in indices) / len(indices)
    return point.z, trail, exposed


color = ground.data.color_attributes.new(name="TrailWeight", type="FLOAT_COLOR", domain="POINT")
for vertex in ground.data.vertices:
    weight = track.data[vertex.index].value
    exposed = bank.data[vertex.index].value
    x, y = vertex.co.x, vertex.co.y
    lift = terrace_height(x, y, weight, exposed)
    vertex.co.z += lift
    face = smoothstep(0.35, 0.85, lift) * (1 - smoothstep(1.0, 1.8, lift))
    color.data[vertex.index].color = (weight, glade.data[vertex.index].value,
                                      max(exposed, 0.58 * face), 1)
ground.data.color_attributes.active_color = color
uv = ground.data.uv_layers.new(name="Ground tiling")
for loop in ground.data.loops:
    vertex = ground.data.vertices[loop.vertex_index]
    uv.data[loop.index].uv = (vertex.co.x / 4, vertex.co.y / 4)
ground.data.uv_layers.active = uv


def surface_uv(mesh, name, repeats):
    uv = mesh.uv_layers.new(name=name)
    for face in mesh.polygons:
        direction = max(range(3), key=lambda axis: abs(face.normal[axis]))
        horizontal, vertical = [(1, 2), (0, 2), (0, 1)][direction]
        for index in face.loop_indices:
            point = mesh.vertices[mesh.loops[index].vertex_index].co
            uv.data[index].uv = (point[horizontal] * repeats, point[vertical] * repeats)
    return uv


ground.data.update()
surface_uv(ground.data, "Cliff face tiling", 0.5)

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
        position = list(obj.location)
        x, y, z = position
        if role in {"oak", "alder", "spruce", "fern", "rock"} and (sample := original_ground(x, y)):
            _, trail, exposed = sample
            position[2] += terrace_height(x, y, trail, exposed)
        placements.append({"role": role, "position": position, "width": abs(obj.scale.x)})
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

# Each broken ledge follows the shoulder of a terrace. Sample its footing and
# keep the faces out of the existing road and bridge approaches.
for cx, cy, rx, ry, height in terraces:
    for angle in (-2.65, -2.24, -1.84, -1.45, -1.04, -0.63, -0.23):
        x = cx + 0.89 * rx * math.cos(angle)
        y = cy + 0.89 * ry * math.sin(angle)
        sample = original_ground(x, y)
        if not sample:
            continue
        z, trail, exposed = sample
        if trail > 0.12 or exposed > 0.55:
            continue
        lift = terrace_height(x, y, trail, exposed)
        width = min(rx, ry) * 0.55
        placements.append({"role": "ledge", "position": [x, y, z + lift - 0.38],
                           "width": width, "height": height * 0.85, "yaw": -angle - math.pi / 2})
        placements.append({"role": "fern", "position": [x, y + 0.27, z + lift + height * 0.45],
                           "width": width * 0.57})

for x, y, width, yaw in [(-7.89, 3.03, 1.3, 0.17), (10.13, 4.04, 1.45, 0.52)]:
    sample = original_ground(x, y)
    if sample:
        z, trail, exposed = sample
        placements.append({"role": "stairs", "position": [x, y, z - 0.12],
                           "width": width, "height": 0.67, "yaw": yaw})

# The imported meshes are often wider than their painted references. Reserve
# their footprint out to the edge, including the enlarged tree crowns.
scenery = {"oak", "alder", "spruce", "fern", "rock", "shore", "outcrop", "paving", "ledge", "stairs"}
before_clearance = len(placements)
placements = [item for item in placements if item["role"] not in scenery or
              crossing_clearance(*item["position"][:2]) > item["width"] * 0.85]
print(f"Kept {before_clearance - len(placements)} scenery pieces out of the bridge approaches")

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
        item.color = (1, 0, 0, 1) if stone else (0, 0, 0, 1)
    obj.data.color_attributes.active_color = color
    obj.data.uv_layers.active = surface_uv(obj.data, "Timber and masonry tiling", 0.9)
export_meshes("WildwoodBridge.fbx", bridge)
(output / "wildwood-scene.json").write_text(json.dumps({
    "camera": {"position": list(scene.camera.location), "width": scene.camera.data.ortho_scale},
    "placements": placements,
    "landmarks": cards,
}), encoding="utf-8")
print(f"Exported Wildwood ground and {len(placements)} scene placements")
