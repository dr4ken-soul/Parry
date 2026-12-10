"""Audit the saved Parry Blender source without changing it.
Run: blender --background blender/machine-line.blend --python-exit-code 1 --python blender/audit_scene.py
"""
import bpy
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
scene = bpy.context.scene
objects = list(scene.objects)
summary = {
    'blender_version': bpy.app.version_string,
    'object_count': len(objects),
    'objects_by_type': {},
    'mesh_names': sorted(obj.name for obj in objects if obj.type == 'MESH'),
    'text_labels': sorted(obj.data.body for obj in objects if obj.type == 'FONT'),
    'materials': sorted(mat.name for mat in bpy.data.materials if mat.users),
    'camera': {
        'name': scene.camera.name if scene.camera else None,
        'type': scene.camera.data.type if scene.camera else None,
        'ortho_scale': scene.camera.data.ortho_scale if scene.camera else None,
    },
    'lights': [
        {'name': obj.name, 'type': obj.data.type, 'energy': obj.data.energy}
        for obj in objects if obj.type == 'LIGHT'
    ],
    'render': {
        'engine': scene.render.engine,
        'resolution': [scene.render.resolution_x, scene.render.resolution_y],
        'percentage': scene.render.resolution_percentage,
        'samples': scene.cycles.samples,
        'filepath': scene.render.filepath,
    },
    'collections': sorted(collection.name for collection in bpy.data.collections),
}
for obj in objects:
    summary['objects_by_type'][obj.type] = summary['objects_by_type'].get(obj.type, 0) + 1

required_meshes = ['Controller housing', 'Parry gate lintel', 'Actuator rotary joint', 'Command packet 1']
required_labels = ['CONTROLLER', 'GATE  /dev/parry', 'ACTUATORS']
assert all(name in summary['mesh_names'] for name in required_meshes), summary
assert all(label in summary['text_labels'] for label in required_labels), summary
assert summary['object_count'] >= 30, summary
assert len(summary['lights']) == 3, summary
assert summary['camera']['type'] == 'ORTHO', summary
assert summary['render']['engine'] == 'CYCLES', summary
assert summary['render']['resolution'] == [1920, 1080], summary
assert (ROOT / 'public/scene/a5-machine-line.glb').is_file()
assert (ROOT / 'public/scene/a6-machine-line-poster.jpg').is_file()
print(json.dumps(summary, indent=2))
print('BLENDER_SOURCE_AUDIT=PASS')
