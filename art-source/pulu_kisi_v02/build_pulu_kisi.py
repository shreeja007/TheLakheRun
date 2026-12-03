"""T069: Sculpted stylized Pulu Kisi v0.2 in Blender 5.3.

Design basis: docs/CHARACTER_RESEARCH.md (D-017, D-019) — gentle white wicker
elephant festival character, stylized and playful.
Preserves the exact 12 node hierarchy and local pivot offsets expected by
src/world/ObstacleManager.ts while consolidating 8 materials -> 1 shared
palette atlas material and removing baked Mat_InkOutline duplicates.

Blender convention: Z-up, front +Y.
glTF export (export_yup=True): Y-up, front -Z.
"""
from __future__ import annotations

import json
import math
from pathlib import Path

import bmesh
import bpy
import numpy as np
from mathutils import Euler, Matrix, Vector

HERE = Path(__file__).resolve().parent
REPO = HERE.parent.parent
OUT_ATLAS = HERE / 'pulu_kisi_atlas.webp'
OUT_BLEND = HERE / 'pulu_kisi_v02.blend'
OUT_GLB = HERE / 'pulu_kisi_v02.glb'
PUBLIC_GLB = REPO / 'public' / 'models' / 'pulu_kisi.glb'

PALETTE = {
    'white_cloth': (0.95, 0.94, 0.91),
    'cream_trim':  (0.90, 0.87, 0.80),
    'crimson':     (0.80, 0.11, 0.17),
    'gold':        (0.96, 0.77, 0.22),
    'brass':       (0.92, 0.75, 0.16),
    'ear_rose':    (0.88, 0.38, 0.45),
    'sclera':      (0.98, 0.98, 0.98),
    'pupil':       (0.08, 0.07, 0.10),
}
NAMES = list(PALETTE.keys())


def swatch_uv(name: str) -> tuple[float, float]:
    idx = NAMES.index(name)
    col = idx % 4
    row = idx // 4
    return ((col + 0.5) / 4.0, (row + 0.5) / 2.0)


def build_palette_image() -> bpy.types.Image:
    w, h = 128, 64
    buf = np.zeros((h, w, 4), dtype=np.float32)
    cw, ch = w // 4, h // 2
    for idx, name in enumerate(NAMES):
        col = idx % 4
        row = idx // 4
        r, g, b = PALETTE[name]
        buf[row * ch:(row + 1) * ch, col * cw:(col + 1) * cw, 0] = r
        buf[row * ch:(row + 1) * ch, col * cw:(col + 1) * cw, 1] = g
        buf[row * ch:(row + 1) * ch, col * cw:(col + 1) * cw, 2] = b
        buf[row * ch:(row + 1) * ch, col * cw:(col + 1) * cw, 3] = 1.0

    img = bpy.data.images.new('PuluKisiAtlas', width=w, height=h, alpha=False)
    img.colorspace_settings.name = 'sRGB'
    img.pixels.foreach_set(buf.ravel())
    img.update()
    bpy.context.scene.render.image_settings.file_format = 'WEBP'
    bpy.context.scene.render.image_settings.quality = 95
    img.save_render(str(OUT_ATLAS))
    bpy.data.images.remove(img)
    packed = bpy.data.images.load(str(OUT_ATLAS))
    packed.name = 'PuluKisiAtlas'
    packed.pack()
    return packed


def make_material(img: bpy.types.Image) -> bpy.types.Material:
    mat = bpy.data.materials.new('Mat_PuluKisiAtlas')
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get('Principled BSDF')
    tex = nt.nodes.new('ShaderNodeTexImage')
    tex.image = img
    tex.interpolation = 'Closest'
    nt.links.new(tex.outputs['Color'], bsdf.inputs['Base Color'])
    bsdf.inputs['Roughness'].default_value = 0.65
    bsdf.inputs['Metallic'].default_value = 0.08
    return mat


def gltf_to_bl(pos: tuple[float, float, float]) -> Vector:
    x, y, z = pos
    return Vector((x, -z, y))


def gltf_rot_to_bl(rot_deg: tuple[float, float, float]) -> Matrix:
    rx, ry, rz = [math.radians(a) for a in rot_deg]
    m_gltf = Euler((rx, ry, rz), 'XYZ').to_matrix().to_4x4()
    P = Matrix((
        (1, 0,  0, 0),
        (0, 0, -1, 0),
        (0, 1,  0, 0),
        (0, 0,  0, 1),
    ))
    return P @ m_gltf @ P.inverted()


class PartBuilder:
    def __init__(self, name: str, mat: bpy.types.Material):
        self.name = name
        self.mat = mat
        self.bm = bmesh.new()
        self.uv = self.bm.loops.layers.uv.new('UVMap')

    def _paint(self, faces, swatch: str, smooth=True):
        u, v = swatch_uv(swatch)
        for f in faces:
            f.smooth = smooth
            for loop in f.loops:
                loop[self.uv].uv = (u, v)

    def add_sphere(self, center_gltf, radius, scale_gltf=(1, 1, 1), segs=14, rings=10, swatch='white_cloth'):
        res = bmesh.ops.create_uvsphere(self.bm, u_segments=segs, v_segments=rings, radius=radius)
        verts = res['verts']
        sx, sy, sz = scale_gltf
        m = Matrix.Translation(gltf_to_bl(center_gltf)) @ Matrix.Diagonal((sx, sz, sy, 1.0))
        bmesh.ops.transform(self.bm, matrix=m, verts=verts)
        self._paint({f for v in verts for f in v.link_faces}, swatch, smooth=True)

    def add_cylinder(self, center_gltf, r_top, r_bot, height, segs=14, rot_gltf=(0, 0, 0), swatch='white_cloth', cap=True):
        res = bmesh.ops.create_cone(self.bm, cap_ends=cap, cap_tris=False, segments=segs,
                                    radius1=r_bot, radius2=r_top, depth=height)
        verts = res['verts']
        m = Matrix.Translation(gltf_to_bl(center_gltf)) @ gltf_rot_to_bl(rot_gltf)
        bmesh.ops.transform(self.bm, matrix=m, verts=verts)
        self._paint({f for v in verts for f in v.link_faces}, swatch, smooth=True)

    def add_box(self, center_gltf, size_gltf, rot_gltf=(0, 0, 0), swatch='white_cloth', smooth=False):
        res = bmesh.ops.create_cube(self.bm, size=1.0)
        verts = res['verts']
        sx, sy, sz = size_gltf
        m = Matrix.Translation(gltf_to_bl(center_gltf)) @ gltf_rot_to_bl(rot_gltf) @ Matrix.Diagonal((sx, sz, sy, 1.0))
        bmesh.ops.transform(self.bm, matrix=m, verts=verts)
        self._paint({f for v in verts for f in v.link_faces}, swatch, smooth=smooth)

    def add_loft_along_pts(self, pts_r, segs=10, swatch='white_cloth', cap_start=True, cap_end=True):
        """Loft circular cross-sections along 3D glTF points [(x, y, z, r), ...]."""
        rings = []
        n = len(pts_r)
        for idx, (px, py, pz, r) in enumerate(pts_r):
            p_cur = Vector(gltf_to_bl((px, py, pz)))
            if idx == 0:
                t = (Vector(gltf_to_bl(pts_r[1][:3])) - p_cur).normalized()
            elif idx == n - 1:
                t = (p_cur - Vector(gltf_to_bl(pts_r[-2][:3]))).normalized()
            else:
                t = (Vector(gltf_to_bl(pts_r[idx + 1][:3])) - Vector(gltf_to_bl(pts_r[idx - 1][:3]))).normalized()
            rot = t.to_track_quat('Z', 'Y').to_matrix().to_4x4()
            ring = []
            for s in range(segs):
                a = s * math.tau / segs
                local = Vector((math.cos(a) * r, math.sin(a) * r, 0.0))
                v = self.bm.verts.new(p_cur + (rot @ local))
                ring.append(v)
            rings.append(ring)

        faces = []
        for k in range(n - 1):
            r0, r1 = rings[k], rings[k + 1]
            for s in range(segs):
                ns = (s + 1) % segs
                faces.append(self.bm.faces.new((r0[s], r0[ns], r1[ns], r1[s])))
        if cap_start:
            c = self.bm.verts.new(gltf_to_bl(pts_r[0][:3]))
            for s in range(segs):
                ns = (s + 1) % segs
                faces.append(self.bm.faces.new((c, rings[0][ns], rings[0][s])))
        if cap_end:
            c = self.bm.verts.new(gltf_to_bl(pts_r[-1][:3]))
            for s in range(segs):
                ns = (s + 1) % segs
                faces.append(self.bm.faces.new((c, rings[-1][s], rings[-1][ns])))
        self._paint(faces, swatch, smooth=True)

    def add_saddle_arc(self, z_min, z_max, r_inner, r_outer, angle_deg, swatch):
        """Curved saddle shell wrapping smoothly over the cylindrical back."""
        arc_segs = 14
        z_segs = 6
        max_a = math.radians(angle_deg)
        outer_grid, inner_grid = [], []
        for zi in range(z_segs + 1):
            z = z_min + (z_max - z_min) * (zi / z_segs)
            o_row, i_row = [], []
            for ai in range(arc_segs + 1):
                a = -max_a + (2.0 * max_a) * (ai / arc_segs)
                ox, oy = math.sin(a) * r_outer, math.cos(a) * r_outer
                ix, iy = math.sin(a) * r_inner, math.cos(a) * r_inner
                o_row.append(self.bm.verts.new(gltf_to_bl((ox, oy, z))))
                i_row.append(self.bm.verts.new(gltf_to_bl((ix, iy, z))))
            outer_grid.append(o_row)
            inner_grid.append(i_row)
        faces = []
        for zi in range(z_segs):
            for ai in range(arc_segs):
                faces.append(self.bm.faces.new((outer_grid[zi][ai], outer_grid[zi][ai + 1],
                                                outer_grid[zi + 1][ai + 1], outer_grid[zi + 1][ai])))
                faces.append(self.bm.faces.new((inner_grid[zi][ai + 1], inner_grid[zi][ai],
                                                inner_grid[zi + 1][ai], inner_grid[zi + 1][ai + 1])))
        for zi in range(z_segs):
            faces.append(self.bm.faces.new((outer_grid[zi][0], inner_grid[zi][0], inner_grid[zi + 1][0], outer_grid[zi + 1][0])))
            faces.append(self.bm.faces.new((inner_grid[zi][-1], outer_grid[zi][-1], outer_grid[zi + 1][-1], inner_grid[zi + 1][-1])))
        for ai in range(arc_segs):
            faces.append(self.bm.faces.new((inner_grid[0][ai], outer_grid[0][ai], outer_grid[0][ai + 1], inner_grid[0][ai + 1])))
            faces.append(self.bm.faces.new((outer_grid[-1][ai], inner_grid[-1][ai], inner_grid[-1][ai + 1], outer_grid[-1][ai + 1])))
        self._paint(faces, swatch, smooth=True)

    def to_object(self, loc_gltf: tuple[float, float, float], parent=None) -> bpy.types.Object:
        bmesh.ops.recalc_face_normals(self.bm, faces=self.bm.faces[:])
        bmesh.ops.triangulate(self.bm, faces=self.bm.faces[:])
        mesh = bpy.data.meshes.new(f'{self.name}_Mesh')
        self.bm.to_mesh(mesh)
        self.bm.free()
        mesh.materials.append(self.mat)
        obj = bpy.data.objects.new(self.name, mesh)
        obj.location = gltf_to_bl(loc_gltf)
        bpy.context.collection.objects.link(obj)
        if parent is not None:
            obj.parent = parent
        return obj


def build_pulu_kisi(mat: bpy.types.Material) -> None:
    root = bpy.data.objects.new('PuluKisiRoot', None)
    bpy.context.collection.objects.link(root)

    # 1. BodyRoot [0, 0.85, 0]
    body = PartBuilder('BodyRoot', mat)
    body.add_cylinder((0, 0, 0), 0.54, 0.54, 1.32, segs=20, rot_gltf=(90, 0, 0), swatch='white_cloth', cap=False)
    body.add_sphere((0, 0, -0.64), 0.54, segs=16, rings=10, swatch='white_cloth')
    body.add_sphere((0, -0.02, 0.64), 0.52, segs=16, rings=10, swatch='white_cloth')
    # Draped curved Jhula saddle cloth + golden brocade border + flank medallions + harness collars
    body.add_saddle_arc(-0.46, 0.50, 0.525, 0.578, 86, 'crimson')
    body.add_saddle_arc(-0.48, -0.42, 0.525, 0.586, 88, 'gold')
    body.add_saddle_arc(0.46, 0.52, 0.525, 0.586, 88, 'gold')
    for sx in (-1, 1):
        body.add_cylinder((sx * 0.575, 0.16, 0.02), 0.13, 0.13, 0.04, segs=14, rot_gltf=(0, 0, 90), swatch='gold')
        body.add_sphere((sx * 0.59, 0.16, 0.02), 0.045, segs=8, rings=6, swatch='crimson')
    body.add_cylinder((0, 0, -0.44), 0.552, 0.552, 0.085, segs=20, rot_gltf=(90, 0, 0), swatch='crimson', cap=False)
    body.add_cylinder((0, -0.02, 0.41), 0.532, 0.532, 0.085, segs=20, rot_gltf=(90, 0, 0), swatch='crimson', cap=False)
    body_obj = body.to_object((0, 0.85, 0), parent=root)

    # 2. HeadRoot [0, 0.28, -0.68] (child of BodyRoot)
    head = PartBuilder('HeadRoot', mat)
    head.add_sphere((0, 0.05, -0.14), 0.42, segs=16, rings=12, swatch='white_cloth')
    for sx in (-1, 1):
        head.add_sphere((sx * 0.16, 0.28, -0.15), 0.22, segs=12, rings=8, swatch='white_cloth')
        # Expressive eyes
        head.add_sphere((sx * 0.31, 0.08, -0.35), 0.082, segs=10, rings=8, swatch='sclera')
        head.add_sphere((sx * 0.35, 0.08, -0.39), 0.046, segs=8, rings=6, swatch='pupil')
        # Soft cloth tusks curving upward
        head.add_loft_along_pts([
            (sx * 0.16, -0.10, -0.35, 0.055),
            (sx * 0.20, -0.17, -0.45, 0.042),
            (sx * 0.22, -0.14, -0.55, 0.020),
        ], segs=8, swatch='cream_trim')
    # Golden ceremonial headband + ruby forehead jewel
    head.add_cylinder((0, 0.23, -0.22), 0.36, 0.38, 0.085, segs=18, rot_gltf=(-16, 0, 0), swatch='gold')
    head.add_sphere((0, 0.23, -0.47), 0.072, segs=10, rings=6, swatch='crimson')
    head_obj = head.to_object((0, 0.28, -0.68), parent=body_obj)

    # 3. TrunkRoot [0, -0.16, -0.44] (child of HeadRoot) — smooth sculpted S-curve
    trunk = PartBuilder('TrunkRoot', mat)
    trunk.add_loft_along_pts([
        (0,  0.02,  0.00, 0.145),
        (0, -0.12, -0.07, 0.118),
        (0, -0.28, -0.14, 0.096),
        (0, -0.42, -0.22, 0.080),
        (0, -0.48, -0.33, 0.068),
        (0, -0.43, -0.43, 0.056),
    ], segs=12, swatch='white_cloth')
    trunk.add_sphere((0, -0.43, -0.45), 0.062, segs=8, rings=6, swatch='crimson')
    trunk.to_object((0, -0.16, -0.44), parent=head_obj)

    # 4. LeftEarRoot [-0.38, 0.08, -0.12] & RightEarRoot [+0.38, 0.08, -0.12]
    for name, sx in (('LeftEarRoot', -1), ('RightEarRoot', 1)):
        ear = PartBuilder(name, mat)
        ear.add_sphere((sx * 0.06, 0.0, 0.03), 0.25, (0.20, 1.08, 0.85), segs=12, rings=8, swatch='white_cloth')
        ear.add_sphere((sx * 0.07, -0.01, 0.00), 0.19, (0.16, 0.94, 0.70), segs=10, rings=6, swatch='ear_rose')
        ear.to_object((sx * 0.38, 0.08, -0.12), parent=head_obj)

    # 5. BellRoot [0, -0.28, -0.22]
    bell = PartBuilder('BellRoot', mat)
    bell.add_cylinder((0, 0.08, 0), 0.022, 0.022, 0.16, segs=8, swatch='crimson')
    bell.add_cylinder((0, -0.06, 0), 0.05, 0.145, 0.18, segs=14, swatch='brass')
    bell.add_cylinder((0, -0.15, 0), 0.155, 0.155, 0.04, segs=14, swatch='brass')
    bell.add_sphere((0, -0.17, 0), 0.04, segs=8, rings=6, swatch='brass')
    bell.to_object((0, -0.28, -0.22), parent=head_obj)

    # 6. TailRoot [0, 0.22, 0.68] (child of BodyRoot)
    tail = PartBuilder('TailRoot', mat)
    tail.add_loft_along_pts([
        (0,  0.00, 0.00, 0.042),
        (0, -0.18, 0.06, 0.032),
        (0, -0.36, 0.12, 0.024),
    ], segs=8, swatch='white_cloth')
    tail.add_sphere((0, -0.38, 0.13), 0.06, segs=8, rings=6, swatch='crimson')
    tail.to_object((0, 0.22, 0.68), parent=body_obj)

    # 7. Four Legs (children of PuluKisiRoot)
    legs = [
        ('FrontLeftLegRoot',  (-0.34, 0.58, -0.48)),
        ('FrontRightLegRoot', ( 0.34, 0.58, -0.48)),
        ('BackLeftLegRoot',   (-0.34, 0.58,  0.48)),
        ('BackRightLegRoot',  ( 0.34, 0.58,  0.48)),
    ]
    for name, loc in legs:
        leg = PartBuilder(name, mat)
        leg.add_sphere((0, 0, 0), 0.175, segs=10, rings=6, swatch='white_cloth')
        leg.add_cylinder((0, -0.26, 0), 0.178, 0.148, 0.52, segs=12, swatch='white_cloth')
        leg.add_cylinder((0, -0.52, 0), 0.148, 0.168, 0.12, segs=12, swatch='white_cloth')
        leg.add_cylinder((0, -0.46, 0), 0.178, 0.178, 0.055, segs=12, swatch='gold')
        leg.to_object(loc, parent=root)


def render_previews() -> None:
    scene = bpy.context.scene
    scene.render.engine = 'BLENDER_WORKBENCH'
    scene.display.shading.light = 'STUDIO'
    scene.display.shading.color_type = 'TEXTURE'
    scene.render.resolution_x = 640
    scene.render.resolution_y = 640
    scene.render.image_settings.file_format = 'PNG'
    cam_data = bpy.data.cameras.new('PreviewCam')
    cam_obj = bpy.data.objects.new('PreviewCam', cam_data)
    bpy.context.collection.objects.link(cam_obj)
    scene.camera = cam_obj

    target = Vector((0.0, 0.0, 0.78))
    views = {
        'preview_front.png': Vector((0.0, 3.2, 1.05)),
        'preview_side.png':  Vector((3.4, 0.0, 0.95)),
        'preview_hero.png':  Vector((2.5, 3.0, 1.55)),
    }
    for fname, loc in views.items():
        cam_obj.location = loc
        cam_obj.rotation_euler = (target - loc).to_track_quat('-Z', 'Y').to_euler()
        scene.render.filepath = str(HERE / fname)
        bpy.ops.render.render(write_still=True)

    bpy.data.objects.remove(cam_obj, do_unlink=True)
    bpy.data.cameras.remove(cam_data)


def main() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    img = build_palette_image()
    mat = make_material(img)
    build_pulu_kisi(mat)

    bpy.ops.wm.save_as_mainfile(filepath=str(OUT_BLEND))
    bpy.ops.export_scene.gltf(
        filepath=str(OUT_GLB),
        export_format='GLB',
        export_yup=True,
        export_image_format='WEBP',
        export_image_quality=95,
        export_materials='EXPORT',
    )
    PUBLIC_GLB.write_bytes(OUT_GLB.read_bytes())

    total_tris = sum(len(o.data.polygons) for o in bpy.data.objects if o.type == 'MESH')
    render_previews()

    provenance = {
        'asset': 'pulu_kisi_v02 / pulu_kisi.glb',
        'ticket': 'T069',
        'blender_version': bpy.app.version_string,
        'generator': 'art-source/pulu_kisi_v02/build_pulu_kisi.py',
        'research_basis': 'docs/CHARACTER_RESEARCH.md (D-017, D-019, stylized playful interpretation)',
        'triangles': total_tris,
        'materials': ['Mat_PuluKisiAtlas'],
        'glb_bytes': OUT_GLB.stat().st_size,
    }
    (HERE / 'provenance.json').write_text(json.dumps(provenance, indent=2), encoding='utf-8')
    print(f'PULU_KISI_V02_OK tris={total_tris} bytes={OUT_GLB.stat().st_size}')


if __name__ == '__main__':
    main()
