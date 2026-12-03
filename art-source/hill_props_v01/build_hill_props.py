import json
import math
import os
import random
import bpy
import bmesh
import numpy as np
from mathutils import Vector

OUT_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.abspath(os.path.join(OUT_DIR, '..', '..'))
PUBLIC_GLB = os.path.join(REPO_ROOT, 'public', 'models', 'pine_deodar.glb')
ATLAS_PATH = os.path.join(OUT_DIR, 'hill_props_atlas.webp')
BLEND_PATH = os.path.join(OUT_DIR, 'hill_props_v01.blend')
GLB_PATH = os.path.join(OUT_DIR, 'pine_deodar.glb')
PROVENANCE_PATH = os.path.join(OUT_DIR, 'provenance.json')

# Atlas palette tiles (4x2 = 8 stylized painterly patches in one WebP):
# Top row (V in 0.5..1.0): 0=bark dark, 1=bark highlight, 2=pine deep shadow, 3=pine mid frond
# Bottom row (V in 0.0..0.5): 4=pine bright crown tip, 5=moss rock/root, 6=stone ochre, 7=gold cap
PALETTE_RGBA = [
    (0.20, 0.12, 0.07, 1.0),  # 0: dark Himalayan cedar bark
    (0.32, 0.19, 0.11, 1.0),  # 1: sunlit cedar bark ridge
    (0.06, 0.21, 0.12, 1.0),  # 2: deep shaded pine under-bough
    (0.11, 0.34, 0.18, 1.0),  # 3: lush deodar foliage midtone
    (0.19, 0.48, 0.24, 1.0),  # 4: sunlit new-growth pine needles
    (0.24, 0.33, 0.17, 1.0),  # 5: alpine moss base / lichen
    (0.36, 0.36, 0.35, 1.0),  # 6: mountain granite root stone
    (0.84, 0.65, 0.18, 1.0),  # 7: subtle butter-lamp/finial gold
]


def build_atlas(path: str) -> None:
    width, height = 128, 64
    cols, rows = 4, 2
    tile_w = width // cols
    tile_h = height // rows
    rng = np.random.default_rng(20261204)
    img = np.zeros((height, width, 4), dtype=np.float32)

    for idx, rgba in enumerate(PALETTE_RGBA):
        col = idx % cols
        row = idx // cols
        v_cell = 1 - row
        x0, x1 = col * tile_w, (col + 1) * tile_w
        y0, y1 = v_cell * tile_h, (v_cell + 1) * tile_h

        base = np.array(rgba, dtype=np.float32)
        patch = np.tile(base, (tile_h, tile_w, 1))
        yy = np.linspace(0.0, 1.0, tile_h)[:, None, None]
        xx = np.linspace(0.0, 1.0, tile_w)[None, :, None]
        if idx in (0, 1):
            streak = 0.045 * np.sin(xx * 18.0 + yy * 2.0) + rng.normal(0.0, 0.012, (tile_h, tile_w, 1))
        else:
            streak = 0.04 * (yy - 0.5) + rng.normal(0.0, 0.012, (tile_h, tile_w, 1))
        patch[:, :, :3] = np.clip(patch[:, :, :3] + streak, 0.02, 0.98)
        img[y0:y1, x0:x1, :] = patch

    image = bpy.data.images.new('HillPropsAtlas', width=width, height=height, alpha=True)
    image.pixels.foreach_set(img.ravel())
    image.filepath_raw = path
    image.file_format = 'WEBP'
    image.save()


def tile_uv_center(tile_idx: int):
    col = tile_idx % 4
    row = tile_idx // 4
    v_cell = 1 - row
    u = (col + 0.5) / 4.0
    v = (v_cell + 0.5) / 2.0
    return u, v


def add_uv_poly(bm, uv_layer, verts, tile_idx: int):
    u, v = tile_uv_center(tile_idx)
    u_jit = [-0.04, 0.04, 0.04, -0.04]
    v_jit = [-0.04, -0.04, 0.04, 0.04]
    face = bm.faces.new(verts)
    for k, loop in enumerate(face.loops):
        loop[uv_layer].uv = (u + u_jit[k % 4], v + v_jit[k % 4])
    return face


def build_pine_mesh():
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new('UVMap')
    rng = random.Random(709)

    # 1. Sculpted Bark Trunk with flared root buttresses (Blender +Z up, height 7.4m)
    rings_z = [0.0, 0.55, 1.6, 3.0, 4.6, 6.2, 7.6]
    rings_r = [0.46, 0.25, 0.21, 0.17, 0.13, 0.08, 0.025]
    rings_sides = 8
    ring_verts = []
    for r_i, (z, rad) in enumerate(zip(rings_z, rings_r)):
        row = []
        sway_x = math.sin(z * 0.55) * 0.06
        sway_y = math.cos(z * 0.42) * 0.04
        for s in range(rings_sides):
            ang = (s / rings_sides) * math.tau + r_i * 0.15
            flute = 1.0 + (0.28 * math.cos(ang * 4.0) if r_i == 0 else (0.07 if s % 2 == 0 else -0.05))
            vx = sway_x + math.cos(ang) * rad * flute
            vy = sway_y + math.sin(ang) * rad * flute
            row.append(bm.verts.new((vx, vy, z)))
        ring_verts.append(row)

    for r_i in range(len(ring_verts) - 1):
        a, b = ring_verts[r_i], ring_verts[r_i + 1]
        for s in range(rings_sides):
            s2 = (s + 1) % rings_sides
            add_uv_poly(bm, uv_layer, (a[s], a[s2], b[s2], b[s]), 0 if (s + r_i) % 2 == 0 else 1)

    # Exposed root stones/moss anchors around base
    for k in range(3):
        ang = k * (math.tau / 3.0) + 0.4
        rx, ry = math.cos(ang) * 0.42, math.sin(ang) * 0.42
        ret = bmesh.ops.create_icosphere(bm, subdivisions=1, radius=0.22)
        for v in ret['verts']:
            v.co.z = max(0.0, v.co.z * 0.55 + 0.08)
            v.co.x = v.co.x * 1.15 + rx
            v.co.y = v.co.y * 1.15 + ry
        for f in bm.faces:
            if all(v in ret['verts'] for v in f.verts):
                u, v = tile_uv_center(5 if k % 2 == 0 else 6)
                for l in f.loops:
                    l[uv_layer].uv = (u, v)

    # 2. 5 Stylized Layered Deodar Pine Bough Tiers (organic drooping scalloped fronds, NOT sterile cones)
    tiers = [
        # (base_z, top_z, outer_r, lobes, tilt_deg, underside_tile, body_tile, tip_tile)
        (2.15, 3.85, 1.92, 9, 3.0, 2, 3, 4),
        (3.35, 5.05, 1.58, 9, -2.5, 2, 3, 4),
        (4.55, 6.20, 1.24, 8, 2.0, 2, 3, 4),
        (5.70, 7.25, 0.90, 7, -1.5, 2, 3, 4),
        (6.75, 8.35, 0.54, 6, 1.0, 3, 4, 4),
    ]

    for t_idx, (z_bot, z_apex, r_out, lobes, tilt_deg, u_tile, b_tile, tip_tile) in enumerate(tiers):
        total_pts = lobes * 2  # alternating projecting frond tip & deep notch
        tilt_rad = math.radians(tilt_deg)
        sway_x = math.sin(z_bot * 0.55) * 0.05
        sway_y = math.cos(z_bot * 0.42) * 0.03

        apex = bm.verts.new((sway_x, sway_y, z_apex))
        belly = bm.verts.new((sway_x, sway_y, z_bot + 0.18))
        mid_ring = []
        rim_ring = []

        phase = t_idx * 0.52 + rng.uniform(-0.15, 0.15)
        for p in range(total_pts):
            is_tip = (p % 2 == 0)
            ang = (p / total_pts) * math.tau + phase
            jitter = rng.uniform(0.92, 1.08)

            # Star-scalloped silhouette: bough frond tips curve out & droop, notches tuck sharply inward
            rad = r_out * (1.06 * jitter if is_tip else 0.56 * jitter)
            rim_z = z_bot + ( -0.14 if is_tip else 0.24 ) + math.sin(ang + t_idx) * 0.07
            # Slight wind sweep
            rx = sway_x + math.cos(ang) * rad
            ry = sway_y + math.sin(ang) * rad
            rim_z += ry * math.sin(tilt_rad) * 0.25
            rim_ring.append(bm.verts.new((rx, ry, rim_z)))

            # Intermediate puffed shoulder ring (~52% radius, arched upward for lush silhouette)
            m_rad = rad * 0.55
            m_z = z_bot + (z_apex - z_bot) * (0.56 if is_tip else 0.62)
            mx = sway_x + math.cos(ang) * m_rad
            my = sway_y + math.sin(ang) * m_rad
            mid_ring.append(bm.verts.new((mx, my, m_z)))

        for p in range(total_pts):
            p2 = (p + 1) % total_pts
            # Upper crown cone (mid -> apex): sunlit bright pine tips on upper tiers
            add_uv_poly(bm, uv_layer, (mid_ring[p], mid_ring[p2], apex), tip_tile if t_idx >= 2 else b_tile)
            # Sweeping frond skirt (rim -> mid): rich midtone & tip highlights
            add_uv_poly(bm, uv_layer, (rim_ring[p], rim_ring[p2], mid_ring[p2], mid_ring[p]), b_tile if (p % 2 == 0) else tip_tile)
            # Shaded underside cap (belly -> rim): deep forest shadow
            add_uv_poly(bm, uv_layer, (rim_ring[p2], rim_ring[p], belly), u_tile)

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new('PineDeodarMesh')
    bm.to_mesh(mesh)
    bm.free()
    # Smooth-ish stylized shading on trunk & boughs while preserving sharp silhouette
    mesh.polygons.foreach_set('use_smooth', [False] * len(mesh.polygons))
    mesh.update()
    return mesh


def setup_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    world = bpy.data.worlds.new('StudioWorld')
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get('Background')
    if bg:
        bg.inputs[0].default_value = (0.08, 0.11, 0.16, 1.0)
        bg.inputs[1].default_value = 0.7

    build_atlas(ATLAS_PATH)

    mat = bpy.data.materials.new('Mat_HillProps')
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get('Principled BSDF')
    if bsdf:
        bsdf.inputs['Roughness'].default_value = 0.86
        tex_node = nt.nodes.new('ShaderNodeTexImage')
        img = bpy.data.images.load(ATLAS_PATH)
        tex_node.image = img
        tex_node.interpolation = 'Closest'
        nt.links.new(tex_node.outputs['Color'], bsdf.inputs['Base Color'])

    mesh = build_pine_mesh()
    mesh.materials.append(mat)

    obj = bpy.data.objects.new('PineDeodar', mesh)
    scene.collection.objects.link(obj)

    tri_count = sum(max(1, len(p.vertices) - 2) for p in mesh.polygons)

    # Studio cameras & lighting for crisp multi-angle previews (never exported into GLB)
    key = bpy.data.lights.new('KeyLight', type='SUN')
    key.energy = 2.6
    key_obj = bpy.data.objects.new('KeyLight', key)
    key_obj.rotation_euler = (math.radians(48), math.radians(-28), math.radians(32))
    scene.collection.objects.link(key_obj)

    fill = bpy.data.lights.new('FillLight', type='AREA')
    fill.energy = 80.0
    fill.size = 6.0
    fill_obj = bpy.data.objects.new('FillLight', fill)
    fill_obj.location = (-5.5, -6.5, 5.0)
    fill_obj.rotation_euler = (math.radians(65), 0.0, math.radians(-38))
    scene.collection.objects.link(fill_obj)

    cam_data = bpy.data.cameras.new('PreviewCam')
    cam_data.lens = 38.0
    cam_obj = bpy.data.objects.new('PreviewCam', cam_data)
    scene.collection.objects.link(cam_obj)
    scene.camera = cam_obj

    scene.render.engine = 'BLENDER_EEVEE'
    scene.render.resolution_x = 800
    scene.render.resolution_y = 800
    scene.render.image_settings.file_format = 'PNG'

    def aim_and_render(loc, target, out_name):
        cam_obj.location = Vector(loc)
        direction = Vector(target) - cam_obj.location
        cam_obj.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
        scene.render.filepath = os.path.join(OUT_DIR, out_name)
        bpy.ops.render.render(write_still=True)

    aim_and_render((0.0, -13.5, 4.4), (0.0, 0.0, 4.0), 'preview_front.png')
    aim_and_render((9.2, -10.2, 5.2), (0.0, 0.0, 4.1), 'preview_hero.png')

    # Select only PineDeodar for GLB export
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj

    bpy.ops.wm.save_as_mainfile(filepath=BLEND_PATH)

    export_kwargs = dict(
        use_selection=True,
        export_format='GLB',
        export_yup=True,
        export_materials='EXPORT',
        export_image_format='WEBP',
        export_image_quality=85,
        export_lights=False,
        export_cameras=False,
    )
    bpy.ops.export_scene.gltf(filepath=GLB_PATH, **export_kwargs)
    bpy.ops.export_scene.gltf(filepath=PUBLIC_GLB, **export_kwargs)

    glb_bytes = os.path.getsize(PUBLIC_GLB)
    prov = {
        'asset': 'hill_props_v01 / pine_deodar.glb',
        'ticket': 'T070',
        'blender_version': bpy.app.version_string.split(' ')[0],
        'generator': 'art-source/hill_props_v01/build_hill_props.py',
        'research_basis': 'Kathmandu / Himalayan Temple Hill Deodar cedar silhouette (stylized playful interpretation)',
        'triangles': tri_count,
        'materials': ['Mat_HillProps'],
        'glb_bytes': glb_bytes,
    }
    with open(PROVENANCE_PATH, 'w', encoding='utf-8') as f:
        json.dump(prov, f, indent=2)
    print(f'PineDeodar built: {tri_count} tris, {glb_bytes} bytes')


if __name__ == '__main__':
    setup_scene()
