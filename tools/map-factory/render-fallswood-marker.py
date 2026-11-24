"""Render a reusable transparent prop from the moss-rock asset installed in Unreal."""
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

source, output = (Path(argument).resolve() for argument in sys.argv[sys.argv.index("--") + 1:])
bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.fbx(filepath=str(source / "rock_moss_set_01_4k.fbx"))
rocks = [obj for obj in bpy.context.scene.objects if obj.type == "MESH"]
rock = next((obj for obj in rocks if "rock01" in obj.name.lower()), rocks[0])
for obj in rocks:
    obj.hide_render = obj != rock
surface = bpy.data.materials.new("Fallswood moss rock")
surface.use_nodes = True
nodes = surface.node_tree.nodes
links = surface.node_tree.links
shader = nodes.get("Principled BSDF")
shader.inputs["Roughness"].default_value = .88
diffuse = nodes.new("ShaderNodeTexImage")
diffuse.image = bpy.data.images.load(str(source / "rock_moss_set_01_diff_4k.jpg"))
grade = nodes.new("ShaderNodeHueSaturation")
grade.inputs["Saturation"].default_value = 1.24
grade.inputs["Value"].default_value = 1.32
links.new(diffuse.outputs["Color"], grade.inputs["Color"])
links.new(grade.outputs["Color"], shader.inputs["Base Color"])
rock.data.materials.clear()
rock.data.materials.append(surface)

corners = [rock.matrix_world @ Vector(v) for v in rock.bound_box]
center = sum(corners, Vector()) / len(corners)
size = max((a - b).length for a in corners for b in corners)
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.samples = 12
scene.cycles.use_denoising = True
scene.render.film_transparent = True
scene.render.resolution_x = scene.render.resolution_y = 256
scene.render.resolution_percentage = 100
scene.render.image_settings.color_mode = "RGBA"
scene.render.filepath = str(output)
scene.world.color = (.32, .38, .28)
scene.view_settings.view_transform = "Standard"
bpy.ops.object.camera_add(location=center + Vector((.18, -1, 1.03)) * size * 2)
camera = bpy.context.object
camera.rotation_euler = (center - camera.location).to_track_quat("-Z", "Y").to_euler()
camera.data.type = "ORTHO"
camera.data.ortho_scale = size * 1.08
scene.camera = camera
for rotation, energy, color in [((.55, -.35, -.28), 3.2, (1, .89, .62)),
                                ((.27, .56, 2.2), .95, (.64, .82, 1))]:
    bpy.ops.object.light_add(type="SUN", rotation=rotation)
    sun = bpy.context.object.data
    sun.energy, sun.color, sun.angle = energy, color, math.radians(14)
bpy.ops.render.render(write_still=True)
