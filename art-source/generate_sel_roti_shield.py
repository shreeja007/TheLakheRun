"""Blender 5.3 script to sculpt the Sel Roti Prasad protective halo ring.

Outputs:
- art-source/sel_roti_shield.blend
- public/models/sel_roti_shield.glb
- art-source/sel_roti_shield_preview.png
"""
import math
from pathlib import Path
import bpy
import bmesh

ROOT = Path(__file__).resolve().parent.parent
BLEND_OUT = ROOT / 'art-source' / 'sel_roti_shield.blend'
GLB_OUT = ROOT / 'public' / 'models' / 'sel_roti_shield.glb'
PREVIEW_OUT = ROOT / 'art-source' / 'sel_roti_shield_preview.png'


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_material(name, base_rgba, emissive_rgba, metallic=0.15, roughness=0.35, alpha=1.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    bsdf = nodes.get('Principled BSDF')
    if bsdf:
        bsdf.inputs['Base Color'].default_value = base_rgba
        bsdf.inputs['Metallic'].default_value = metallic
        bsdf.inputs['Roughness'].default_value = roughness
        if 'Emission Color' in bsdf.inputs:
            bsdf.inputs['Emission Color'].default_value = emissive_rgba
            bsdf.inputs['Emission Strength'].default_value = 0.75
        elif 'Emission' in bsdf.inputs:
            bsdf.inputs['Emission'].default_value = emissive_rgba
        if 'Alpha' in bsdf.inputs:
            bsdf.inputs['Alpha'].default_value = alpha
    return mat


def build_twisted_sel_roti_ring(name, major_r=0.58, minor_r=0.052, major_segs=56, minor_segs=14):
    """Build an organic golden fried-batter Sel Roti torus with gentle surface wave."""
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()

    rings = []
    for i in range(major_segs):
        u = (i / major_segs) * math.tau
        cu, su = math.cos(u), math.sin(u)
        # Subtle organic hand-poured dough waviness around circumference
        radial_wobble = 1.0 + 0.045 * math.sin(u * 5.0) + 0.025 * math.cos(u * 3.0)
        z_wave = 0.014 * math.sin(u * 4.0)
        ring_verts = []
        for j in range(minor_segs):
            v = (j / minor_segs) * math.tau
            cv, sv = math.cos(v), math.sin(v)
            twist_r = minor_r * (1.0 + 0.14 * math.sin(v * 3.0 + u * 6.0))
            r = major_r * radial_wobble + twist_r * cv
            x = r * cu
            y = r * su
            z = twist_r * sv + z_wave
            ring_verts.append(bm.verts.new((x, y, z)))
        rings.append(ring_verts)

    for i in range(major_segs):
        i_next = (i + 1) % major_segs
        for j in range(minor_segs):
            j_next = (j + 1) % minor_segs
            v1 = rings[i][j]
            v2 = rings[i_next][j]
            v3 = rings[i_next][j_next]
            v4 = rings[i][j_next]
            bm.faces.new((v1, v2, v3, v4))

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()

    for poly in mesh.polygons:
        poly.use_smooth = True

    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    # Lay ring horizontal in Y-up (glTF/PlayCanvas Y is Blender Z)
    return obj


def build_diamond_ornament(name, radius=0.06, height=0.11):
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=1, radius=radius)
    for v in bm.verts:
        v.co.z *= (height / radius) * 0.7
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def main():
    reset_scene()

    dough_mat = make_material(
        'SelRoti_GoldenCrust',
        (0.92, 0.56, 0.12, 1.0),
        (0.85, 0.48, 0.08, 1.0),
        metallic=0.08,
        roughness=0.38,
    )
    aura_mat = make_material(
        'Prasad_HaloGlow',
        (1.0, 0.88, 0.34, 1.0),
        (1.0, 0.80, 0.22, 1.0),
        metallic=0.35,
        roughness=0.22,
    )

    root = bpy.data.objects.new('SelRotiShieldRoot', None)
    bpy.context.collection.objects.link(root)

    # Main hollow golden Sel Roti ring
    main_ring = build_twisted_sel_roti_ring('SelRotiTorus', major_r=0.58, minor_r=0.052)
    main_ring.data.materials.append(dough_mat)
    main_ring.parent = root

    # Delicate inner-outer Prasad glow thread orbiting outside the ring
    halo_thread = build_twisted_sel_roti_ring('PrasadHaloRing', major_r=0.68, minor_r=0.015, major_segs=56, minor_segs=8)
    halo_thread.data.materials.append(aura_mat)
    halo_thread.parent = root

    # Four cardinal auspicious marigold/lotus nodes orbiting outer rim
    for k in range(4):
        ang = (k / 4.0) * math.tau
        node = build_diamond_ornament(f'LotusNode_{k}', radius=0.036, height=0.075)
        node.location = (math.cos(ang) * 0.68, math.sin(ang) * 0.68, 0.0)
        node.data.materials.append(aura_mat)
        node.parent = root

    bpy.ops.wm.save_as_mainfile(filepath=str(BLEND_OUT))

    GLB_OUT.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.export_scene.gltf(
        filepath=str(GLB_OUT),
        export_format='GLB',
        use_selection=True,
        export_yup=True,
        export_materials='EXPORT',
    )

    # Render clean studio preview PNG
    cam_data = bpy.data.cameras.new('PreviewCam')
    cam_obj = bpy.data.objects.new('PreviewCam', cam_data)
    bpy.context.collection.objects.link(cam_obj)
    cam_obj.location = (0.0, -1.75, 1.05)
    direction = (-cam_obj.location).normalized()
    cam_obj.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
    bpy.context.scene.camera = cam_obj

    light_data = bpy.data.lights.new('KeyLight', type='SUN')
    light_data.energy = 3.5
    light_obj = bpy.data.objects.new('KeyLight', light_data)
    light_obj.rotation_euler = (0.6, 0.3, -0.5)
    bpy.context.collection.objects.link(light_obj)

    scene = bpy.context.scene
    scene.render.engine = 'BLENDER_WORKBENCH'
    scene.render.resolution_x = 512
    scene.render.resolution_y = 512
    scene.render.film_transparent = True
    scene.render.filepath = str(PREVIEW_OUT)
    bpy.ops.render.render(write_still=True)
    print(f'Exported GLB -> {GLB_OUT} ({GLB_OUT.stat().st_size} bytes)')


if __name__ == '__main__':
    main()
