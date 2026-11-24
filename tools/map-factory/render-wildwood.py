"""Render the existing Wildwood board with Unreal terrain materials and meshes."""
import json
import math
import random
from pathlib import Path

import unreal as ue

HERE = Path(__file__).resolve().parent
OUT = HERE.parents[1] / "work" / "map-factory" / "wildwood-unreal"
scene = json.loads((OUT / "wildwood-scene.json").read_text())
world = ue.EditorLoadingAndSavingUtils.new_blank_map(False)
actors = ue.get_editor_subsystem(ue.EditorActorSubsystem)
asset_tools = ue.AssetToolsHelpers.get_asset_tools()
editing = ue.MaterialEditingLibrary
folder = "/Game/ForestPath/WildwoodPreview"


def import_asset(name, extension, asset_type, options=None):
    task = ue.AssetImportTask()
    task.filename = str(OUT / (name + extension))
    task.destination_path = folder
    task.automated = True
    task.replace_existing = True
    task.save = False
    task.options = options
    asset_tools.import_asset_tasks([task])
    imported = [obj for obj in task.get_objects() if isinstance(obj, asset_type)]
    if len(imported) != 1:
        raise RuntimeError(f"Expected one imported {asset_type.__name__} for {name}: {imported}")
    return imported[0]


def import_mesh(name):
    options = ue.FbxImportUI()
    options.import_as_skeletal = False
    options.import_materials = False
    options.import_textures = False
    options.static_mesh_import_data.combine_meshes = True
    options.static_mesh_import_data.vertex_color_import_option = ue.VertexColorImportOption.REPLACE
    return import_asset(name, ".fbx", ue.StaticMesh, options)


def expression(material, kind, **properties):
    node = editing.create_material_expression(material, kind)
    for key, value in properties.items():
        node.set_editor_property(key, value)
    return node


def texture(material, name):
    path = f"/Game/Environment/PolyHaven/{name}/Textures/T_{name}_Diffuse"
    return expression(material, ue.MaterialExpressionTextureSample, texture=ue.load_asset(path))


def material(name):
    result = ue.new_object(ue.Material, name=name)
    colors = expression(result, ue.MaterialExpressionVertexColor)
    output = colors
    if name == "WildwoodGround":
        grass = texture(result, "forrest_ground_01")
        dirt = texture(result, "brown_mud_leaves_01")
        tint = expression(result, ue.MaterialExpressionConstant3Vector,
                          constant=ue.LinearColor(0.34, 0.49, 0.23, 1))
        mulch = expression(result, ue.MaterialExpressionMultiply)
        editing.connect_material_expressions(grass, "RGB", mulch, "A")
        editing.connect_material_expressions(tint, "", mulch, "B")
        dirt_tint = expression(result, ue.MaterialExpressionConstant3Vector,
                               constant=ue.LinearColor(0.95, 0.77, 0.46, 1))
        dirt_gain = expression(result, ue.MaterialExpressionAdd)
        editing.connect_material_expressions(dirt, "RGB", dirt_gain, "A")
        trail_light = expression(result, ue.MaterialExpressionConstant3Vector,
                                 constant=ue.LinearColor(0.15, 0.100, 0.058, 1))
        editing.connect_material_expressions(trail_light, "", dirt_gain, "B")
        warm_dirt = expression(result, ue.MaterialExpressionMultiply)
        editing.connect_material_expressions(dirt_gain, "", warm_dirt, "A")
        editing.connect_material_expressions(dirt_tint, "", warm_dirt, "B")
        output = expression(result, ue.MaterialExpressionLinearInterpolate)
        rock_path = "/Game/Environment/NordicCliffs/Large/Textures/T_NordicCliff_Large_BaseColor"
        rock_texture = expression(result, ue.MaterialExpressionTextureSample, texture=ue.load_asset(rock_path))
        face_uv = expression(result, ue.MaterialExpressionTextureCoordinate, coordinate_index=1)
        editing.connect_material_expressions(face_uv, "", rock_texture, "UVs")
        banks = expression(result, ue.MaterialExpressionLinearInterpolate)
        shaded_ground = expression(result, ue.MaterialExpressionMultiply)
        glade_gain = expression(result, ue.MaterialExpressionLinearInterpolate, const_a=0.73, const_b=1.18)
        editing.connect_material_expressions(colors, "G", glade_gain, "Alpha")
        editing.connect_material_expressions(mulch, "", shaded_ground, "A")
        editing.connect_material_expressions(glade_gain, "", shaded_ground, "B")
        editing.connect_material_expressions(shaded_ground, "", banks, "A")
        editing.connect_material_expressions(rock_texture, "RGB", banks, "B")
        editing.connect_material_expressions(colors, "B", banks, "Alpha")
        editing.connect_material_expressions(banks, "", output, "A")
        editing.connect_material_expressions(warm_dirt, "", output, "B")
        editing.connect_material_expressions(colors, "R", output, "Alpha")
    if name == "WildwoodBrook":
        ripple_path = "/Game/ParagonKwang/FX/Textures/Water/T_Water_Caustics01"
        ripples = expression(result, ue.MaterialExpressionTextureSample, texture=ue.load_asset(ripple_path))
        output = expression(result, ue.MaterialExpressionLinearInterpolate, const_alpha=0.08)
        editing.connect_material_expressions(colors, "", output, "A")
        editing.connect_material_expressions(ripples, "RGB", output, "B")
    if name == "WildwoodBridge":
        wood_path = "/Game/ParagonKwang/Characters/Global/MaterialLayers/Wood/T_Wood01_D"
        stone_path = "/Game/Environment/NordicCliffs/Large/Textures/T_NordicCliff_Large_BaseColor"
        wood = expression(result, ue.MaterialExpressionTextureSample, texture=ue.load_asset(wood_path))
        stone = expression(result, ue.MaterialExpressionTextureSample, texture=ue.load_asset(stone_path))
        oak = expression(result, ue.MaterialExpressionConstant3Vector,
                         constant=ue.LinearColor(0.26, 0.14, 0.072, 1))
        limestone = expression(result, ue.MaterialExpressionConstant3Vector,
                               constant=ue.LinearColor(0.38, 0.35, 0.27, 1))
        timber = expression(result, ue.MaterialExpressionLinearInterpolate, const_alpha=0.48)
        masonry = expression(result, ue.MaterialExpressionLinearInterpolate, const_alpha=0.52)
        editing.connect_material_expressions(oak, "", timber, "A")
        editing.connect_material_expressions(wood, "RGB", timber, "B")
        editing.connect_material_expressions(limestone, "", masonry, "A")
        editing.connect_material_expressions(stone, "RGB", masonry, "B")
        output = expression(result, ue.MaterialExpressionLinearInterpolate)
        editing.connect_material_expressions(timber, "", output, "A")
        editing.connect_material_expressions(masonry, "", output, "B")
        editing.connect_material_expressions(colors, "R", output, "Alpha")
    editing.connect_material_property(output, "", ue.MaterialProperty.MP_BASE_COLOR)
    if name == "WildwoodFoam":
        result.set_editor_property("two_sided", True)
    roughness = expression(result, ue.MaterialExpressionConstant, r=0.8)
    editing.connect_material_property(roughness, "", ue.MaterialProperty.MP_ROUGHNESS)
    editing.recompile_material(result)
    return result


def spawn_mesh(label, mesh, location, yaw=0, scale=1, override=None, height_scale=1):
    actor = actors.spawn_actor_from_class(ue.StaticMeshActor, location, ue.Rotator(yaw=yaw), True)
    actor.set_actor_label(label)
    component = actor.static_mesh_component
    if not component.set_static_mesh(mesh):
        raise RuntimeError(f"Could not place {label}")
    if label in ("oak", "alder", "spruce", "fern"):
        component.set_forced_lod_model(1)
        for slot in range(component.get_num_materials()):
            source = component.get_material(slot)
            if source and ("TwoSided" in source.get_name() or source.get_name().endswith("_leaf")):
                foliage = component.create_dynamic_material_instance(slot, source)
                leaf_tint = ue.LinearColor(0.84, 1.13, 0.43, 1)
                foliage.set_vector_parameter_value("Albedo Tint", leaf_tint)
                foliage.set_vector_parameter_value("Albedo Tint Leaves", leaf_tint)
                if label == "spruce":
                    foliage.set_scalar_parameter_value("Leaf Brightness", 1.22)
    actor.set_actor_scale3d(ue.Vector(scale, scale, scale * height_scale))
    if override:
        for slot in range(component.get_num_materials()):
            component.set_material(slot, override)


for name in ("WildwoodGround", "WildwoodBrook", "WildwoodFoam", "WildwoodBridge"):
    mesh = import_mesh(name)
    bounds = mesh.get_bounding_box()
    ue.log(f"{name} bounds: {bounds}")
    spawn_mesh(name, mesh, ue.Vector(), override=material(name))

for name in dict.fromkeys(scene["landmarks"]):
    mesh = import_mesh(name)
    image = import_asset(name + "_Color", ".png", ue.Texture2D)
    surface = ue.new_object(ue.Material, name=name + "Surface")
    surface.set_editor_property("blend_mode", ue.BlendMode.BLEND_MASKED)
    surface.set_editor_property("two_sided", True)
    surface.set_editor_property("shading_model", ue.MaterialShadingModel.MSM_UNLIT)
    sample = expression(surface, ue.MaterialExpressionTextureSample, texture=image)
    editing.connect_material_property(sample, "RGB", ue.MaterialProperty.MP_EMISSIVE_COLOR)
    editing.connect_material_property(sample, "A", ue.MaterialProperty.MP_OPACITY_MASK)
    editing.recompile_material(surface)
    spawn_mesh(name, mesh, ue.Vector(), override=surface)

kit = json.loads((HERE / "forest-kit.json").read_text())
local = kit["fantasyrpg"]
ruins = kit["darkruinsmegascanssample"]
paths = {
    "oak": local["Upland canopy"],
    "alder": "/Game/EuropeanHornbeam/Geometry/SimpleWind/SM_EuropeanHornbeam_Forest_02",
    "spruce": "/Game/PN_interactiveSpruceForest/Meshes/full/high/spruce_full_02",
    "fern": local["Low foliage"], "rock": local["Moss rock"], "shore": local["Moss rock"],
    "outcrop": local["Moss cliff"],
    "ledge": local["Moss cliff"], "stairs": ruins["Stone steps"],
    "paving": "/Game/Environment/PolyHaven/rock_moss_set_01/Meshes/SM_RockMoss_rock_moss_set_01_rock03",
    "arch": ruins["Arch"],
}
meshes = {role: ue.load_asset(path) for role, path in paths.items()}
if any(not isinstance(mesh, ue.StaticMesh) for mesh in meshes.values()):
    raise RuntimeError(f"Missing scene meshes: {[role for role, mesh in meshes.items() if not mesh]}")
randomizer = random.Random(1821)
for item in scene["placements"]:
    role = item["role"]
    mesh = meshes.get(role)
    if not mesh:
        continue
    x, y, z = item["position"]
    bounds = mesh.get_bounding_box()
    size = bounds.max - bounds.min
    reference = max(size.x, size.y) if role != "spruce" else size.z * 0.7
    growth = {"oak": 1.35, "alder": 1.35, "spruce": 1.17}.get(role, 1.0)
    scale = item["width"] * 100 * growth / reference
    yaw = math.degrees(item["yaw"]) if "yaw" in item else (
        0 if role == "arch" else randomizer.uniform(0, 360))
    height_scale = {"oak": 0.76, "alder": 0.76, "outcrop": 1.55, "paving": 0.26,
                    "shore": 0.75}.get(role, 1.0)
    if "height" in item:
        height_scale = item["height"] * 100 / (scale * size.z)
    if role == "outcrop":
        z -= item["width"] * 0.22
    if role == "shore":
        z -= item["width"] * 0.18
    spawn_mesh(role, mesh, ue.Vector(x * 100, -y * 100, z * 100 - bounds.min.z * scale * height_scale),
               yaw, scale, height_scale=height_scale)

for pitch, yaw, intensity, color, cast in [
    (-53, 42, 4.2, (255, 236, 196), True),
    (-67, -128, 2.85, (197, 221, 255), False),
    (-32, -48, 1.15, (171, 221, 199), False),
]:
    light = actors.spawn_actor_from_class(ue.DirectionalLight, ue.Vector(), ue.Rotator(pitch=pitch, yaw=yaw), True)
    light.light_component.set_mobility(ue.ComponentMobility.MOVABLE)
    light.light_component.set_editor_property("intensity", intensity)
    light.light_component.set_editor_property("light_color", ue.Color(*color, 255))
    light.light_component.set_editor_property("cast_shadows", cast)

x, y, z = scene["camera"]["position"]
pitch = -math.degrees(math.atan2(z - 1.8, abs(y)))
capture = actors.spawn_actor_from_class(ue.SceneCapture2D, ue.Vector(x * 100, -y * 100, z * 100),
                                      ue.Rotator(pitch=pitch, yaw=-90), True)
camera = capture.capture_component2d
target = ue.RenderingLibrary.create_render_target2d(world, 3600, 2400, ue.TextureRenderTargetFormat.RTF_RGBA8_SRGB)
for key, value in {
    "texture_target": target, "projection_type": ue.CameraProjectionMode.ORTHOGRAPHIC,
    "ortho_width": scene["camera"]["width"] * 100, "auto_calculate_ortho_planes": False,
    "capture_source": ue.SceneCaptureSource.SCS_FINAL_COLOR_LDR, "capture_every_frame": False,
    "capture_on_movement": False,
}.items():
    camera.set_editor_property(key, value)
settings = camera.get_editor_property("post_process_settings")
for key in ("auto_exposure_min_brightness", "auto_exposure_max_brightness"):
    settings.set_editor_property("override_" + key, True)
    settings.set_editor_property(key, 0.0)
settings.set_editor_property("override_color_gamma", True)
settings.set_editor_property("color_gamma", ue.Vector4(1.12, 1.12, 1.12, 1.0))
camera.set_editor_property("post_process_settings", settings)
ue.SystemLibrary.execute_console_command(world, "r.EyeAdaptationQuality 0")
ue.SystemLibrary.execute_console_command(world, "r.EyeAdaptation.CachedLightingPreExposure 1")
ue.SystemLibrary.execute_console_command(world, "Editor.AsyncAssetCompilationFinishAll")
for _ in range(3):
    camera.capture_scene()
ue.RenderingLibrary.export_render_target(world, target, str(OUT), "Wildwood-Unreal.png")
ue.log("Wildwood Unreal art pass captured")
