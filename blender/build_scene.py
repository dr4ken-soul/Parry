"""Author Parry's real machine-line scene, export GLB, and render its poster.

Run: blender --background --factory-startup --python-exit-code 1 --python blender/build_scene.py
No external assets or generation services are used.
"""
from pathlib import Path
import math
import shutil
import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[1]
PUBLIC_SCENE = ROOT / 'public' / 'scene'
PUBLIC_SCENE.mkdir(parents=True, exist_ok=True)

bpy.ops.wm.read_homefile(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
scene.unit_settings.scale_length = 1.0

machine = bpy.data.collections.new('MachineLine')
scene.collection.children.link(machine)


def move_to_machine(obj):
    for collection in list(obj.users_collection):
        collection.objects.unlink(obj)
    machine.objects.link(obj)
    return obj


def material(name, colour, metallic=0.0, roughness=0.5, emission=None):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get('Principled BSDF')
    bsdf.inputs['Base Color'].default_value = (*colour, 1)
    bsdf.inputs['Metallic'].default_value = metallic
    bsdf.inputs['Roughness'].default_value = roughness
    if emission:
        bsdf.inputs['Emission Color'].default_value = (*emission[0], 1)
        bsdf.inputs['Emission Strength'].default_value = emission[1]
    return mat


steel = material('Brushed graphite steel', (0.105, 0.125, 0.145), 0.88, 0.31)
edge = material('Machined edges', (0.25, 0.29, 0.33), 0.92, 0.22)
black = material('Recessed black', (0.014, 0.02, 0.026), 0.55, 0.48)
silver = material('Command alloy', (0.55, 0.64, 0.7), 0.75, 0.24)
red = material('Veto marker', (0.48, 0.035, 0.028), 0.35, 0.3, ((1.0, 0.07, 0.04), 2.2))
green = material('Pass indicator', (0.02, 0.28, 0.12), 0.25, 0.35, ((0.04, 0.8, 0.3), 1.4))

# Fine procedural bump gives the metal a brushed, non-flat surface in both GLB and poster.
for mat in (steel, edge):
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    noise = nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = 185
    noise.inputs['Detail'].default_value = 2
    bump = nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.13
    bump.inputs['Distance'].default_value = 0.035
    links.new(noise.outputs['Fac'], bump.inputs['Height'])
    links.new(bump.outputs['Normal'], nodes.get('Principled BSDF').inputs['Normal'])


def cube(name, location, scale, mat, bevel=0.04):
    bpy.ops.mesh.primitive_cube_add(size=1, location=location)
    obj = move_to_machine(bpy.context.object)
    obj.name = name
    obj.dimensions = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel:
        modifier = obj.modifiers.new('Machined edge radius', 'BEVEL')
        modifier.width = bevel
        modifier.segments = 3
        obj.modifiers.new('Weighted corner normals', 'WEIGHTED_NORMAL')
    obj.data.materials.append(mat)
    return obj


def cylinder(name, location, radius, depth, mat, rotation=(0, 0, 0), vertices=48):
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices, radius=radius, depth=depth, location=location, rotation=rotation)
    obj = move_to_machine(bpy.context.object)
    obj.name = name
    obj.data.materials.append(mat)
    obj.modifiers.new('Edge bevel', 'BEVEL').width = 0.025
    obj.modifiers.new('Weighted normals', 'WEIGHTED_NORMAL')
    return obj


# One physical rail: controller -> gate -> actuator.
cube('Rail bed', (0, 0, 0.15), (11.4, 2.2, 0.3), black, 0.08)
for y in (-0.56, 0.56):
    cube('Precision guide rail', (0, y, 0.43), (10.8, 0.12, 0.16), edge, 0.025)
for x in (-4.8, -2.4, 0, 2.4, 4.8):
    cube('Rail cross tie', (x, 0, 0.3), (0.14, 1.65, 0.16), steel, 0.025)

# Controller module with visible fins and a recessed face.
cube('Controller housing', (-4.15, 0, 1.22), (2.1, 1.8, 1.55), steel, 0.12)
cube('Controller face', (-3.07, 0, 1.22), (0.07, 1.38, 1.08), black, 0.035)
for index in range(6):
    cube('Controller cooling fin', (-4.25, -0.66 + index * 0.26, 2.08), (1.4, 0.08, 0.18), edge, 0.018)
cylinder('Controller status lamp', (-3.01, -0.44, 1.45), 0.065, 0.04, green, (0, math.pi / 2, 0), 24)

# Gate frame: the actual /dev/parry interception point.
for y in (-0.9, 0.9):
    cube('Parry gate upright', (0, y, 1.55), (0.42, 0.34, 2.5), edge, 0.065)
cube('Parry gate lintel', (0, 0, 2.72), (0.48, 2.15, 0.36), steel, 0.065)
cube('Parry gate sill', (0, 0, 0.56), (0.5, 2.1, 0.18), steel, 0.04)
cube('Deflection vane', (0.03, -0.28, 1.15), (0.14, 0.78, 0.84), silver, 0.035).rotation_euler.x = math.radians(-18)
cylinder('Veto gate lamp', (-0.28, -0.9, 2.25), 0.095, 0.08, red, (0, math.pi / 2, 0), 32)

# Actuator head and joint, aligned to the same rail.
cylinder('Actuator rotary joint', (3.65, 0, 1.15), 0.72, 0.82, steel, (math.pi / 2, 0, 0), 64)
cylinder('Actuator spindle', (4.45, 0, 1.15), 0.27, 1.0, edge, (0, math.pi / 2, 0), 48)
cube('Actuator end effector', (5.0, 0, 1.15), (0.34, 0.8, 0.8), black, 0.08)
for y in (-0.31, 0.31):
    cube('Actuator jaw', (5.35, y, 1.15), (0.62, 0.14, 0.28), silver, 0.035)

# Static packet geometry is exported; runtime packets animate separately in R3F.
for index, x in enumerate((-2.8, -1.6, 1.4)):
    cube(f'Command packet {index + 1}', (x, 0, 0.82), (0.28, 0.16, 0.16), red if index == 2 else silver, 0.025)

# Raking industrial lighting, with one restrained veto accent.
world = bpy.data.worlds.new('Dark instrument world')
scene.world = world
world.use_nodes = True
world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.025, 0.035, 0.05, 1)
world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.32


def area_light(name, location, energy, colour, size, target=(0, 0, 0.6)):
    bpy.ops.object.light_add(type='AREA', location=location)
    light = bpy.context.object
    light.name = name
    light.data.energy = energy
    light.data.color = colour
    light.data.shape = 'DISK'
    light.data.size = size
    light.rotation_euler = (Vector(target) - light.location).to_track_quat('-Z', 'Y').to_euler()


area_light('Large metal key', (-4, -5, 8), 1550, (0.8, 0.9, 1.0), 7)
area_light('Raking rim', (4, 4, 6), 1900, (0.65, 0.78, 1.0), 5)
area_light('Gate accent', (0, -1.5, 3.8), 110, (1.0, 0.12, 0.08), 2, (0, 0, 1.2))

bpy.ops.object.camera_add(location=(9.5, -14.5, 8.5))
camera = bpy.context.object
camera.name = 'Machine line poster camera'
scene.camera = camera
camera.data.type = 'ORTHO'
camera.data.ortho_scale = 13.8
camera.rotation_euler = (Vector((0, 0, 0.8)) - camera.location).to_track_quat('-Z', 'Y').to_euler()

# Export only the physical scene; poster lettering and camera/lights stay out of the GLB.
for obj in bpy.context.selected_objects:
    obj.select_set(False)
for obj in machine.objects:
    obj.select_set(True)
glb_path = PUBLIC_SCENE / 'a5-machine-line.glb'
bpy.ops.export_scene.gltf(
    filepath=str(glb_path),
    export_format='GLB',
    use_selection=True,
    use_active_scene=True,
    export_apply=True,
    export_animations=False,
    export_yup=True,
)
shutil.copyfile(glb_path, ROOT / 'assets' / 'a5-machine-line.glb')

# Poster-only labels are authored after GLB export.
def poster_text(name, body, location, size, mat):
    bpy.ops.object.text_add(location=location, rotation=(math.pi / 2, 0, 0))
    obj = bpy.context.object
    obj.name = name
    obj.data.body = body
    obj.data.size = size
    obj.data.extrude = 0.002
    obj.data.materials.append(mat)


poster_text('Controller label', 'CONTROLLER', (-4.75, -1.14, 0.48), 0.25, silver)
poster_text('Gate label', 'GATE  /dev/parry', (-0.82, -1.14, 0.48), 0.25, silver)
poster_text('Actuator label', 'ACTUATORS', (3.35, -1.14, 0.48), 0.25, silver)

scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.cycles.samples = 128
# Debian's Blender build lacks OpenImageDenoise; use more Cycles samples instead.
scene.cycles.use_denoising = False
scene.render.resolution_x = 1920
scene.render.resolution_y = 1080
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'JPEG'
scene.render.image_settings.quality = 94
scene.render.filepath = str(PUBLIC_SCENE / 'a6-machine-line-poster.jpg')
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT / 'blender' / 'machine-line.blend'))
bpy.ops.render.render(write_still=True)
shutil.copyfile(PUBLIC_SCENE / 'a6-machine-line-poster.jpg', ROOT / 'assets' / 'a6-machine-line-poster.jpg')
print(f'Exported {glb_path} and rendered {scene.render.filepath}')
