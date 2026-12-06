"""T069: Sculpted stylized Majipa Lakhey character v0.6 in Blender 5.3.

Design basis: docs/CHARACTER_RESEARCH.md (D-017) — stylized, playful guardian
interpretation; never claims cultural authenticity or community endorsement.
Preserves the exact 12 articulated node names and local pivot offsets expected
by src/runner/GuardianController.ts while consolidating 9 materials -> 2,
removing baked Mat_InkOutline duplicates, and cutting triangle count ~3x.

Blender convention: Z-up, front +Y, left +X, right -X.
glTF export (export_yup=True): Y-up, front -Z, left +X, right -X.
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
SRC_ATLAS = REPO / 'art-source' / 'lakhey_cartoon_atlas.png'
OUT_ATLAS = HERE / 'lakhey_v06_atlas.webp'
OUT_BLEND = HERE / 'lakhey_v06.blend'
OUT_GLB = HERE / 'lakhey_v06.glb'
PUBLIC_GLB = REPO / 'public' / 'models' / 'lakhey_blockout_v02.glb'

# Swatches placed inside the unused dark band u=[0.81..0.99], v_bl=[0.16..0.23]
SWATCHES = {
    'hair_red':   (0.56, 0.06, 0.05),
    'hair_black': (0.09, 0.07, 0.08),
    'hair_white': (0.93, 0.90, 0.84),
    'ivory':      (0.98, 0.96, 0.90),
    'gold':       (0.96, 0.74, 0.20),
    'ruby':       (0.88, 0.10, 0.22),
    'turquoise':  (0.06, 0.72, 0.82),
    'ink':        (0.08, 0.07, 0.09),
}
SWATCH_NAMES = list(SWATCHES.keys())

# UV rectangles converted from top-left glTF space (build_lakhey_cartoon_v05.cjs) to Blender bottom-left UV
def uv_top_to_bl(u0: float, vt0: float, u1: float, vt1: float) -> tuple[float, float, float, float]:
    return (u0, 1.0 - vt1, u1, 1.0 - vt0)

UV_FACE_VISAGE    = uv_top_to_bl(0.05, 0.06, 0.45, 0.48)
UV_SKIN_RED       = uv_top_to_bl(0.02, 0.35, 0.08, 0.45)
UV_ROBE_FABRIC    = uv_top_to_bl(0.51, 0.02, 0.67, 0.35)
UV_SKIRT_HEM      = uv_top_to_bl(0.50, 0.37, 1.00, 0.50)
UV_SASH           = uv_top_to_bl(0.69, 0.02, 0.82, 0.36)
UV_MANE           = uv_top_to_bl(0.01, 0.51, 0.30, 0.99)
UV_BOOT_LEATHER   = uv_top_to_bl(0.33, 0.53, 0.48, 0.73)
UV_BOOT_BELLS     = uv_top_to_bl(0.33, 0.89, 0.48, 0.97)
UV_YOKE           = uv_top_to_bl(0.51, 0.51, 0.80, 0.74)
UV_BELT           = uv_top_to_bl(0.51, 0.75, 0.80, 0.85)
UV_MEDALLION      = uv_top_to_bl(0.61, 0.76, 0.70, 0.84)
UV_RIBBON_YELLOW  = uv_top_to_bl(0.81, 0.51, 0.85, 0.76)
UV_RIBBON_BLUE    = uv_top_to_bl(0.85, 0.51, 0.90, 0.76)
UV_RIBBON_PINK    = uv_top_to_bl(0.90, 0.51, 0.95, 0.76)
UV_RIBBON_GREEN   = uv_top_to_bl(0.95, 0.51, 1.00, 0.76)
UV_CHAMARA_HANDLE = uv_top_to_bl(0.51, 0.86, 0.72, 0.94)
UV_CHAMARA_PLUME  = uv_top_to_bl(0.72, 0.86, 1.00, 1.00)


def swatch_uv(name: str) -> tuple[float, float]:
    idx = SWATCH_NAMES.index(name)
    col = idx % 4
    row = idx // 4
    u = 0.815 + (col + 0.5) * (0.175 / 4.0)
    v = 0.165 + (row + 0.5) * (0.065 / 2.0)
    return (u, v)


def build_atlas_image() -> bpy.types.Image:
    src = bpy.data.images.load(str(SRC_ATLAS))
    src.scale(1024, 1024)
    w, h = src.size[0], src.size[1]
    buf = np.array(src.pixels[:], dtype=np.float32).reshape((h, w, 4))

    # Paint crisp 2x4 swatch grid into unused u=[0.81..0.99], v_bl=[0.16..0.23]
    for idx, name in enumerate(SWATCH_NAMES):
        col = idx % 4
        row = idx // 4
        x0 = int((0.815 + col * (0.175 / 4.0)) * w)
        x1 = int((0.815 + (col + 1) * (0.175 / 4.0)) * w)
        y0 = int((0.165 + row * (0.065 / 2.0)) * h)
        y1 = int((0.165 + (row + 1) * (0.065 / 2.0)) * h)
        r, g, b = SWATCHES[name]
        # Convert sRGB swatch to Blender linear pixel space if needed? src.colorspace_settings is sRGB,
        # and Image.pixels stores sRGB values directly when colorspace is sRGB.
        buf[y0:y1, x0:x1, 0] = r
        buf[y0:y1, x0:x1, 1] = g
        buf[y0:y1, x0:x1, 2] = b
        buf[y0:y1, x0:x1, 3] = 1.0

    out_img = bpy.data.images.new('LakheyV06Atlas', width=w, height=h, alpha=False)
    out_img.colorspace_settings.name = 'sRGB'
    out_img.pixels.foreach_set(buf.ravel())
    out_img.update()
    out_img.filepath_raw = str(OUT_ATLAS)
    out_img.file_format = 'WEBP'
    bpy.context.scene.render.image_settings.file_format = 'WEBP'
    bpy.context.scene.render.image_settings.quality = 86
    out_img.save_render(str(OUT_ATLAS))
    # Reload packed WebP so Blender embeds clean compressed image
    bpy.data.images.remove(src)
    bpy.data.images.remove(out_img)
    packed = bpy.data.images.load(str(OUT_ATLAS))
    packed.name = 'LakheyV06Atlas'
    packed.pack()
    return packed


def make_materials(atlas_img: bpy.types.Image) -> tuple[bpy.types.Material, bpy.types.Material]:
    mat_atlas = bpy.data.materials.new('Mat_LakheyAtlas')
    mat_atlas.use_nodes = True
    nt = mat_atlas.node_tree
    bsdf = nt.nodes.get('Principled BSDF')
    tex = nt.nodes.new('ShaderNodeTexImage')
    tex.image = atlas_img
    nt.links.new(tex.outputs['Color'], bsdf.inputs['Base Color'])
    bsdf.inputs['Roughness'].default_value = 0.52
    bsdf.inputs['Metallic'].default_value = 0.08

    # Separate eye glow material so GuardianController can pulse Lakhey's eyes on surge
    mat_eye = bpy.data.materials.new('Mat_LakheyEyeGlow')
    mat_eye.use_nodes = True
    bsdf_e = mat_eye.node_tree.nodes.get('Principled BSDF')
    bsdf_e.inputs['Base Color'].default_value = (1.0, 0.96, 0.88, 1.0)
    bsdf_e.inputs['Roughness'].default_value = 0.20
    bsdf_e.inputs['Emission Color'].default_value = (1.0, 0.25, 0.05, 1.0)
    bsdf_e.inputs['Emission Strength'].default_value = 0.35

    return mat_atlas, mat_eye


def gltf_to_bl(pos: tuple[float, float, float]) -> Vector:
    """Convert glTF (x, y_up, z_back) to Blender (x, -z_front, y_up)."""
    x, y, z = pos
    return Vector((x, -z, y))


def gltf_rot_to_bl(rot_deg: tuple[float, float, float]) -> Matrix:
    """Convert Euler angles authored in glTF XYZ degrees into Blender matrix."""
    rx, ry, rz = [math.radians(a) for a in rot_deg]
    m_gltf = Euler((rx, ry, rz), 'XYZ').to_matrix().to_4x4()
    # Basis P: v_bl = P * v_gltf where (x, y_up, z_back) -> (x, -z_back, y_up)
    P = Matrix((
        (1, 0,  0, 0),
        (0, 0, -1, 0),
        (0, 1,  0, 0),
        (0, 0,  0, 1),
    ))
    return P @ m_gltf @ P.inverted()


class PartBuilder:
    """Builds one articulated mesh object with Blender Z-up coordinates & UV mapping."""

    def __init__(self, name: str, mat_atlas: bpy.types.Material, mat_eye: bpy.types.Material):
        self.name = name
        self.bm = bmesh.new()
        self.uv = self.bm.loops.layers.uv.new('UVMap')
        self.mat_atlas = mat_atlas
        self.mat_eye = mat_eye

    def _assign(self, faces, uv_rect=None, swatch=None, smooth=True, mat_idx=0):
        for f in faces:
            f.smooth = smooth
            f.material_index = mat_idx
            for loop in f.loops:
                if swatch is not None:
                    loop[self.uv].uv = swatch_uv(swatch)
                elif uv_rect is not None:
                    # Keep whatever planar/cylindrical UV is already set or fallback center
                    pass

    def _set_rect_uvs(self, verts_uv_map: dict, faces):
        for f in faces:
            for loop in f.loops:
                if loop.vert in verts_uv_map:
                    loop[self.uv].uv = verts_uv_map[loop.vert]

    def add_sphere(self, center_gltf, radius, scale_gltf=(1, 1, 1), segs=14, rings=10,
                   swatch=None, uv_rect=None, mat_idx=0, smooth=True):
        res = bmesh.ops.create_uvsphere(self.bm, u_segments=segs, v_segments=rings, radius=radius)
        verts = res['verts']
        sx, sy, sz = scale_gltf
        # scale_gltf in glTF axes -> in Blender axes (x, z_front, y_up)
        m = Matrix.Translation(gltf_to_bl(center_gltf)) @ Matrix.Diagonal((sx, sz, sy, 1.0))
        bmesh.ops.transform(self.bm, matrix=m, verts=verts)
        faces = {f for v in verts for f in v.link_faces}
        if swatch or mat_idx != 0:
            self._assign(faces, swatch=swatch, smooth=smooth, mat_idx=mat_idx)
        elif uv_rect is not None:
            u0, v0, u1, v1 = uv_rect
            for f in faces:
                f.smooth = smooth
                f.material_index = mat_idx
                for loop in f.loops:
                    loop[self.uv].uv = ((u0 + u1) * 0.5, (v0 + v1) * 0.5)

    def add_box(self, center_gltf, size_gltf, rot_gltf=(0, 0, 0), swatch=None, uv_rect=None, smooth=False):
        res = bmesh.ops.create_cube(self.bm, size=1.0)
        verts = res['verts']
        sx, sy, sz = size_gltf
        m = Matrix.Translation(gltf_to_bl(center_gltf)) @ gltf_rot_to_bl(rot_gltf) @ Matrix.Diagonal((sx, sz, sy, 1.0))
        bmesh.ops.transform(self.bm, matrix=m, verts=verts)
        faces = {f for v in verts for f in v.link_faces}
        if swatch:
            self._assign(faces, swatch=swatch, smooth=smooth)
        elif uv_rect:
            u0, v0, u1, v1 = uv_rect
            # Map face local projection cleanly
            c = gltf_to_bl(center_gltf)
            for f in faces:
                f.smooth = smooth
                for loop in f.loops:
                    p = loop.vert.co - c
                    u_t = max(0.02, min(0.98, p.x / max(0.01, sx) + 0.5))
                    v_t = max(0.02, min(0.98, p.z / max(0.01, sy) + 0.5))
                    loop[self.uv].uv = (u0 + u_t * (u1 - u0), v0 + v_t * (v1 - v0))

    def add_cylinder(self, center_gltf, r_top, r_bot, height, segs=14, rot_gltf=(0, 0, 0),
                     swatch=None, uv_rect=None, smooth=True, cap=True):
        res = bmesh.ops.create_cone(
            self.bm, cap_ends=cap, cap_tris=False, segments=segs,
            radius1=r_bot, radius2=r_top, depth=height
        )
        verts = res['verts']
        m = Matrix.Translation(gltf_to_bl(center_gltf)) @ gltf_rot_to_bl(rot_gltf)
        bmesh.ops.transform(self.bm, matrix=m, verts=verts)
        faces = {f for v in verts for f in v.link_faces}
        if swatch:
            self._assign(faces, swatch=swatch, smooth=smooth)
        elif uv_rect:
            u0, v0, u1, v1 = uv_rect
            for f in faces:
                f.smooth = smooth
                for loop in f.loops:
                    loop[self.uv].uv = ((u0 + u1) * 0.5, (v0 + v1) * 0.5)

    def add_loft(self, slices, segs=16, cap_top=True, cap_bot=True,
                 swatch=None, uv_rect=None, smooth=True):
        """Loft vertical rings authored in glTF Y-up slices: dict(y, rx, rz, cx=0, cz=0, pleats=0, pdepth=0)."""
        rings_verts = []
        v_map = {}
        n_slices = len(slices)
        for s_idx, sl in enumerate(slices):
            y = sl['y']
            rx = sl['rx']
            rz = sl['rz']
            cx = sl.get('cx', 0.0)
            cz = sl.get('cz', 0.0)
            pleats = sl.get('pleats', 0)
            pdepth = sl.get('pdepth', 0.0)
            ring = []
            for i in range(segs):
                theta = (i / segs) * math.tau
                pleat_off = math.cos(theta * pleats) * pdepth if pleats > 0 else 0.0
                gx = cx + math.sin(theta) * (rx + pleat_off)
                gz = cz - math.cos(theta) * (rz + pleat_off)
                v = self.bm.verts.new(gltf_to_bl((gx, y, gz)))
                ring.append(v)
                v_map[v] = (i / segs, s_idx / max(1, n_slices - 1))
            rings_verts.append(ring)

        created_faces = []
        for s_idx in range(n_slices - 1):
            r0 = rings_verts[s_idx]
            r1 = rings_verts[s_idx + 1]
            for i in range(segs):
                ni = (i + 1) % segs
                f = self.bm.faces.new((r0[i], r0[ni], r1[ni], r1[i]))
                created_faces.append(f)

        if cap_bot and len(rings_verts[0]) >= 3:
            c_bot = self.bm.verts.new(gltf_to_bl((slices[0].get('cx', 0.0), slices[0]['y'], slices[0].get('cz', 0.0))))
            v_map[c_bot] = (0.5, 0.0)
            for i in range(segs):
                ni = (i + 1) % segs
                created_faces.append(self.bm.faces.new((c_bot, rings_verts[0][ni], rings_verts[0][i])))

        if cap_top and len(rings_verts[-1]) >= 3:
            c_top = self.bm.verts.new(gltf_to_bl((slices[-1].get('cx', 0.0), slices[-1]['y'], slices[-1].get('cz', 0.0))))
            v_map[c_top] = (0.5, 1.0)
            for i in range(segs):
                ni = (i + 1) % segs
                created_faces.append(self.bm.faces.new((c_top, rings_verts[-1][i], rings_verts[-1][ni])))

        for f in created_faces:
            f.smooth = smooth
            f.material_index = 0
            for loop in f.loops:
                if swatch:
                    loop[self.uv].uv = swatch_uv(swatch)
                elif uv_rect:
                    u0, v0, u1, v1 = uv_rect
                    ut, vt = v_map.get(loop.vert, (0.5, 0.5))
                    loop[self.uv].uv = (u0 + ut * (u1 - u0), v0 + vt * (v1 - v0))

    def add_planar_panel(self, center_gltf, rx, ry, cz, uv_rect, segs=10):
        """Front-facing curved medallion/yoke panel with clean planar UV mapping."""
        u0, v0, u1, v1 = uv_rect
        verts_grid = []
        for iy in range(5):
            ty = iy / 4.0
            y = center_gltf[1] - ry + 2.0 * ry * ty
            row = []
            for ix in range(segs + 1):
                tx = ix / segs
                x = center_gltf[0] - rx + 2.0 * rx * tx
                curve_z = cz - 0.03 * math.cos((tx - 0.5) * math.pi)
                v = self.bm.verts.new(gltf_to_bl((x, y, curve_z)))
                row.append((v, (u0 + tx * (u1 - u0), v0 + ty * (v1 - v0))))
            verts_grid.append(row)
        for iy in range(4):
            for ix in range(segs):
                v00, uv00 = verts_grid[iy][ix]
                v10, uv10 = verts_grid[iy][ix + 1]
                v11, uv11 = verts_grid[iy + 1][ix + 1]
                v01, uv01 = verts_grid[iy + 1][ix]
                f = self.bm.faces.new((v00, v10, v11, v01))
                f.smooth = True
                f.material_index = 0
                for loop, uv in zip(f.loops, (uv00, uv10, uv11, uv01)):
                    loop[self.uv].uv = uv

    def add_curved_mask(self, uv_rect):
        slices = [
            {'y': -0.075, 'rx': 0.145, 'rz': 0.145, 'cz': -0.08},
            {'y': -0.015, 'rx': 0.172, 'rz': 0.168, 'cz': -0.07},
            {'y':  0.060, 'rx': 0.198, 'rz': 0.190, 'cz': -0.06},
            {'y':  0.140, 'rx': 0.218, 'rz': 0.210, 'cz': -0.06},
            {'y':  0.220, 'rx': 0.218, 'rz': 0.210, 'cz': -0.06},
            {'y':  0.300, 'rx': 0.198, 'rz': 0.190, 'cz': -0.06},
            {'y':  0.410, 'rx': 0.158, 'rz': 0.150, 'cz': -0.05},
        ]
        segs = 18
        grid = []
        for sl in slices:
            row = []
            for i in range(segs + 1):
                theta = ((i / segs) - 0.5) * math.pi * 0.96
                x = math.sin(theta) * sl['rx']
                z = sl['cz'] - math.cos(theta) * sl['rz']
                v = self.bm.verts.new(gltf_to_bl((x, sl['y'], z)))
                # Calibrated onto Quadrant 1 face visage
                u = max(0.04, min(0.46, 0.250 + x * 0.54))
                v_top = max(0.05, min(0.47, 0.268 - (sl['y'] - 0.14) * 0.50))
                row.append((v, (u, 1.0 - v_top)))
            grid.append(row)
        for s in range(len(grid) - 1):
            for i in range(segs):
                v0, uv0 = grid[s][i]
                v1, uv1 = grid[s][i + 1]
                v2, uv2 = grid[s + 1][i + 1]
                v3, uv3 = grid[s + 1][i]
                f = self.bm.faces.new((v0, v1, v2, v3))
                f.smooth = True
                f.material_index = 0
                for loop, uv in zip(f.loops, (uv0, uv1, uv2, uv3)):
                    loop[self.uv].uv = uv

    def add_ribbon_strip(self, points_gltf, width, thickness, uv_rect=None, swatch=None):
        """Build a smooth curved fabric ribbon strip along 3D glTF points."""
        rings = []
        n = len(points_gltf)
        for idx, (cx, cy, cz, flare_deg) in enumerate(points_gltf):
            # Cross-section: gentle thin rounded quad in X/Z
            ang = math.radians(flare_deg)
            dx = math.cos(ang) * (thickness * 0.5)
            dz = math.sin(ang) * (width * 0.5)
            wx = -math.sin(ang) * (thickness * 0.5)
            wz = math.cos(ang) * (width * 0.5)
            pts = [
                (cx - dx - wx, cy, cz - dz - wz),
                (cx + dx - wx, cy, cz + dz - wz),
                (cx + dx + wx, cy, cz + dz + wz),
                (cx - dx + wx, cy, cz - dz + wz),
            ]
            ring = [self.bm.verts.new(gltf_to_bl(p)) for p in pts]
            rings.append(ring)

        faces = []
        for s in range(n - 1):
            r0, r1 = rings[s], rings[s + 1]
            for i in range(4):
                ni = (i + 1) % 4
                faces.append(self.bm.faces.new((r0[i], r0[ni], r1[ni], r1[i])))
        faces.append(self.bm.faces.new((rings[0][3], rings[0][2], rings[0][1], rings[0][0])))
        faces.append(self.bm.faces.new(tuple(rings[-1])))

        for f in faces:
            f.smooth = True
            f.material_index = 0
            for loop in f.loops:
                if swatch:
                    loop[self.uv].uv = swatch_uv(swatch)
                elif uv_rect:
                    u0, v0, u1, v1 = uv_rect
                    loop[self.uv].uv = ((u0 + u1) * 0.5, (v0 + v1) * 0.5)

    def to_object(self, loc_gltf: tuple[float, float, float], parent=None) -> bpy.types.Object:
        bmesh.ops.recalc_face_normals(self.bm, faces=self.bm.faces[:])
        bmesh.ops.triangulate(self.bm, faces=self.bm.faces[:])
        mesh = bpy.data.meshes.new(f'{self.name}_Mesh')
        self.bm.to_mesh(mesh)
        self.bm.free()
        mesh.materials.append(self.mat_atlas)
        mesh.materials.append(self.mat_eye)
        obj = bpy.data.objects.new(self.name, mesh)
        obj.location = gltf_to_bl(loc_gltf)
        bpy.context.collection.objects.link(obj)
        if parent is not None:
            obj.parent = parent
        return obj


def build_torso(mat_atlas, mat_eye) -> bpy.types.Object:
    p = PartBuilder('TorsoRoot', mat_atlas, mat_eye)
    # 1. Sculpted 12-pleat Jama ceremonial skirt (36 segs, smooth fabric pleats)
    p.add_loft([
        {'y': -0.52, 'rx': 0.57, 'rz': 0.39, 'pleats': 12, 'pdepth': 0.028},
        {'y': -0.42, 'rx': 0.51, 'rz': 0.35, 'pleats': 12, 'pdepth': 0.024},
        {'y': -0.28, 'rx': 0.43, 'rz': 0.30, 'pleats': 12, 'pdepth': 0.017},
        {'y': -0.14, 'rx': 0.37, 'rz': 0.26, 'pleats': 12, 'pdepth': 0.010},
        {'y': -0.02, 'rx': 0.33, 'rz': 0.24},
        {'y':  0.05, 'rx': 0.32, 'rz': 0.24},
    ], segs=36, cap_top=False, cap_bot=True, uv_rect=UV_ROBE_FABRIC)

    # Gold Kinari Skirt Border + Piping
    p.add_loft([
        {'y': -0.525, 'rx': 0.575, 'rz': 0.395, 'pleats': 12, 'pdepth': 0.028},
        {'y': -0.425, 'rx': 0.515, 'rz': 0.355, 'pleats': 12, 'pdepth': 0.024},
    ], segs=36, cap_top=False, cap_bot=False, uv_rect=UV_SKIRT_HEM)
    p.add_loft([
        {'y': -0.535, 'rx': 0.578, 'rz': 0.398, 'pleats': 12, 'pdepth': 0.028},
        {'y': -0.520, 'rx': 0.578, 'rz': 0.398, 'pleats': 12, 'pdepth': 0.028},
    ], segs=36, cap_top=False, cap_bot=False, swatch='gold')

    # 2. Kamarbandh Belt + Sunburst Medallion + Patuka Sash
    p.add_loft([
        {'y': -0.055, 'rx': 0.355, 'rz': 0.255},
        {'y':  0.040, 'rx': 0.355, 'rz': 0.255},
    ], segs=20, uv_rect=UV_BELT)
    p.add_cylinder((0, 0.0, -0.265), 0.095, 0.095, 0.035, segs=16, rot_gltf=(90, 0, 0), uv_rect=UV_MEDALLION)
    p.add_sphere((0, 0.0, -0.285), 0.032, segs=10, rings=6, swatch='ruby')
    p.add_box((0, -0.25, -0.325), (0.24, 0.50, 0.022), uv_rect=UV_SASH)
    p.add_box((0, -0.51, -0.325), (0.25, 0.04, 0.026), swatch='gold')

    # 3. Athletic Upper Chest & Fitted Contoured Yoke Mantle (replaces flat signboard panel)
    p.add_loft([
        {'y': 0.02, 'rx': 0.32, 'rz': 0.24},
        {'y': 0.16, 'rx': 0.37, 'rz': 0.26},
        {'y': 0.32, 'rx': 0.43, 'rz': 0.28},
        {'y': 0.46, 'rx': 0.46, 'rz': 0.27},
        {'y': 0.54, 'rx': 0.43, 'rz': 0.25},
    ], segs=24, uv_rect=UV_ROBE_FABRIC)
    # Sculpted curved chest collar mantle wrapping chest front-to-back smoothly
    p.add_loft([
        {'y': 0.25, 'rx': 0.31, 'rz': 0.275, 'cz': -0.02},
        {'y': 0.38, 'rx': 0.41, 'rz': 0.295, 'cz': -0.02},
        {'y': 0.50, 'rx': 0.45, 'rz': 0.280, 'cz': -0.01},
        {'y': 0.545, 'rx': 0.24, 'rz': 0.210, 'cz': -0.02},
    ], segs=22, uv_rect=UV_YOKE)
    p.add_cylinder((0, 0.54, -0.03), 0.18, 0.22, 0.05, segs=18, swatch='gold')

    # Layered Moti Mala pearl + gold garlands & carved ruby chest brooch
    for ring_pts, r_bead, sw in [
        ([(-0.18, 0.46, -0.285), (-0.11, 0.39, -0.305), (0, 0.35, -0.312),
          (0.11, 0.39, -0.305), (0.18, 0.46, -0.285)], 0.020, 'ivory'),
        ([(-0.22, 0.48, -0.265), (-0.14, 0.32, -0.305), (0, 0.25, -0.312),
          (0.14, 0.32, -0.305), (0.22, 0.48, -0.265)], 0.018, 'gold'),
    ]:
        for pt in ring_pts:
            p.add_sphere(pt, r_bead, segs=8, rings=6, swatch=sw)
    p.add_sphere((0, 0.34, -0.318), 0.034, segs=10, rings=6, swatch='gold')
    p.add_sphere((0, 0.34, -0.338), 0.016, segs=8, rings=6, swatch='ruby')

    # Shoulder Pauldrons
    for side in (1, -1):
        p.add_sphere((side * 0.44, 0.48, 0), 0.14, (1.15, 0.70, 1.15), segs=12, rings=8, swatch='gold')
        p.add_sphere((side * 0.44, 0.43, 0), 0.12, (1.10, 0.60, 1.10), segs=10, rings=6, uv_rect=UV_SKIRT_HEM)

    return p.to_object((0, 1.15, 0))


def build_head(mat_atlas, mat_eye) -> bpy.types.Object:
    p = PartBuilder('HeadRoot', mat_atlas, mat_eye)
    # Neck + Skull foundation (all terracotta mask red)
    p.add_loft([
        {'y': -0.16, 'rx': 0.13, 'rz': 0.12, 'cz': -0.04},
        {'y':  0.00, 'rx': 0.12, 'rz': 0.11, 'cz': -0.04},
    ], segs=14, swatch='hair_red')
    p.add_loft([
        {'y': -0.08, 'rx': 0.14, 'rz': 0.14, 'cz': -0.06},
        {'y':  0.04, 'rx': 0.18, 'rz': 0.17, 'cz': -0.06},
        {'y':  0.14, 'rx': 0.20, 'rz': 0.19, 'cz': -0.06},
        {'y':  0.24, 'rx': 0.20, 'rz': 0.19, 'cz': -0.06},
        {'y':  0.34, 'rx': 0.17, 'rz': 0.16, 'cz': -0.05},
        {'y':  0.42, 'rx': 0.10, 'rz': 0.10, 'cz': -0.05},
    ], segs=18, uv_rect=UV_SKIN_RED)

    # Sculpted Curved Face Mask Slice
    p.add_curved_mask(UV_FACE_VISAGE)

    # Expressive Brow Wings + Bulging Eyes (mat_idx=1 for eye glow) + Pupils
    for side in (1, -1):
        p.add_box((side * 0.115, 0.205, -0.245), (0.115, 0.034, 0.036), (-14, 0, -side * 18), swatch='ink')
        p.add_sphere((side * 0.102, 0.138, -0.262), 0.047, (1.0, 0.92, 0.78), segs=12, rings=8, mat_idx=1)
        p.add_sphere((side * 0.096, 0.132, -0.295), 0.023, segs=10, rings=6, swatch='ink')

    # Third Eye (Trinetra)
    p.add_cylinder((0, 0.245, -0.245), 0.004, 0.036, 0.095, segs=10, rot_gltf=(-18, 0, 0), swatch='gold')
    p.add_sphere((0, 0.225, -0.258), 0.017, segs=8, rings=6, swatch='ruby')

    # Contoured Brass Mukut Crown Arch + 3 Ornate Carved Leaf Crests + Gems
    p.add_loft([
        {'y': 0.28, 'rx': 0.20, 'rz': 0.18, 'cz': -0.06},
        {'y': 0.35, 'rx': 0.22, 'rz': 0.19, 'cz': -0.07},
        {'y': 0.41, 'rx': 0.18, 'rz': 0.16, 'cz': -0.06},
    ], segs=18, swatch='gold')
    p.add_loft([
        {'y': 0.38, 'rx': 0.085, 'rz': 0.042, 'cz': -0.22},
        {'y': 0.48, 'rx': 0.065, 'rz': 0.030, 'cz': -0.225},
        {'y': 0.59, 'rx': 0.014, 'rz': 0.012, 'cz': -0.215},
    ], segs=12, swatch='gold')
    p.add_sphere((0, 0.41, -0.258), 0.030, segs=10, rings=6, swatch='ruby')
    for side in (1, -1):
        p.add_loft([
            {'y': 0.35, 'rx': 0.056, 'rz': 0.028, 'cx': side * 0.135, 'cz': -0.19},
            {'y': 0.44, 'rx': 0.042, 'rz': 0.022, 'cx': side * 0.165, 'cz': -0.185},
            {'y': 0.51, 'rx': 0.010, 'rz': 0.010, 'cx': side * 0.185, 'cz': -0.175},
        ], segs=10, swatch='gold')
        p.add_sphere((side * 0.135, 0.365, -0.225), 0.020, segs=8, rings=6, swatch='turquoise')
    for i in range(9):
        px = -0.15 + i * 0.0375
        p.add_sphere((px, 0.305, -0.245), 0.013, segs=6, rings=5, swatch='ivory')

    # Curved Upward Ivory Sabre Fangs + Chin Beard Tuft
    for side in (1, -1):
        p.add_cylinder((side * 0.13, -0.02, -0.275), 0.004, 0.046, 0.19, segs=10, rot_gltf=(168, 0, side * 18), swatch='ivory')
    p.add_cylinder((0, -0.10, -0.20), 0.008, 0.065, 0.16, segs=10, rot_gltf=(35, 0, 0), swatch='ink')

    return p.to_object((0, 1.88, 0))


def build_mane(mat_atlas, mat_eye) -> bpy.types.Object:
    p = PartBuilder('ManeRoot', mat_atlas, mat_eye)
    # Sculpted full billowing yak-hair crown & upper mantle fan (continuous flame silhouette)
    p.add_sphere((0, 0.00, 0.06), 0.27, (1.16, 0.86, 1.04), segs=16, rings=10, swatch='hair_red')
    p.add_loft([
        {'y': -0.68, 'rx': 0.51, 'rz': 0.24, 'cz': 0.17, 'pleats': 9, 'pdepth': 0.032},
        {'y': -0.44, 'rx': 0.47, 'rz': 0.22, 'cz': 0.14, 'pleats': 9, 'pdepth': 0.028},
        {'y': -0.18, 'rx': 0.41, 'rz': 0.19, 'cz': 0.10, 'pleats': 9, 'pdepth': 0.020},
        {'y':  0.03, 'rx': 0.30, 'rz': 0.17, 'cz': 0.05},
        {'y':  0.14, 'rx': 0.20, 'rz': 0.14, 'cz': 0.03},
    ], segs=24, cap_top=True, cap_bot=True, swatch='hair_red')

    def add_lock(phi: float, ring: float, length: float, root_r: float, spread: float, wave: float, sw: str):
        rad = math.radians(phi)
        ox, oz = math.sin(rad), math.cos(rad)
        rx0, rz0 = ox * ring * 1.06, 0.04 + oz * ring
        steps = 6
        slices = []
        for s in range(steps, -1, -1):
            t = s / steps
            flare = spread * math.sin(t * math.pi * 0.62)
            w = wave * math.sin(t * math.pi * 1.8)
            curled_tip = 0.07 * math.pow(t, 2.2)
            slices.append({
                'y': 0.16 - length * t,
                'rx': max(0.008, root_r * (1.0 - 0.85 * t * t)),
                'rz': max(0.006, root_r * 0.64 * (1.0 - 0.85 * t * t)),
                'cx': rx0 + ox * flare + oz * w,
                'cz': rz0 + oz * flare * 0.88 - ox * w * 0.5 + curled_tip,
            })
        p.add_loft(slices, segs=8, cap_top=True, cap_bot=True, swatch=sw)

    # Outer cascading fiery yak-tail flame locks (crimson/dark-umber waves matching fiery concept mane)
    outer_n = 21
    for i in range(outer_n):
        phi = -140.0 + (280.0 * i) / (outer_n - 1)
        back = math.cos(math.radians(phi))
        if back > 0.35 and i % 4 == 2:
            sw = 'hair_black'
        else:
            sw = 'hair_red'
        add_lock(
            phi=phi, ring=0.25, length=0.72 + 0.36 * max(0.0, back) + (i % 3) * 0.04,
            root_r=0.095, spread=0.24 + 0.10 * (1.0 - abs(back)),
            wave=(1 if i % 2 else -1) * 0.045, sw=sw,
        )

    # Inner dark flame depth locks
    inner_n = 11
    for i in range(inner_n):
        phi = -112.0 + (224.0 * i) / (inner_n - 1)
        sw = 'hair_red' if i % 3 == 1 else 'hair_black'
        add_lock(phi=phi, ring=0.17, length=0.62 + (i % 3) * 0.06, root_r=0.078, spread=0.14,
                 wave=(-1 if i % 2 else 1) * 0.032, sw=sw)

    # Flowing curved flame-plume crest waves rising behind mukut (replaces rigid cones)
    for phi_c, len_c, w_c in ((-42, 0.30, -0.04), (-16, 0.36, 0.03), (0, 0.40, 0.0), (16, 0.36, -0.03), (42, 0.30, 0.04)):
        rc = math.radians(phi_c)
        slices_c = []
        for s in range(5):
            t = s / 4.0
            slices_c.append({
                'y': 0.14 + len_c * t,
                'rx': max(0.008, 0.062 * (1.0 - 0.88 * t)),
                'rz': max(0.006, 0.046 * (1.0 - 0.88 * t)),
                'cx': math.sin(rc) * (0.14 + 0.11 * math.sin(t * math.pi * 0.6)) + w_c * math.sin(t * math.pi),
                'cz': 0.06 + 0.09 * t + 0.03 * math.sin(t * math.pi),
            })
        p.add_loft(slices_c, segs=8, cap_top=True, cap_bot=True, swatch='hair_red')

    # Front cascading wavy crimson shoulder tresses (tucked neatly behind cheeks/pauldron rim)
    for side in (1, -1):
        p.add_loft([
            {'y': -0.44, 'rx': 0.038, 'rz': 0.036, 'cx': side * 0.33, 'cz': 0.02},
            {'y': -0.20, 'rx': 0.070, 'rz': 0.064, 'cx': side * 0.31, 'cz': 0.00},
            {'y':  0.08, 'rx': 0.068, 'rz': 0.062, 'cx': side * 0.28, 'cz': -0.02},
        ], segs=12, swatch='hair_red')

    return p.to_object((0, 2.00, 0.10))


def build_arm_cloth(p: PartBuilder, side: int) -> None:
    """Curved multi-ribbon draped striped batik arm cloth instead of flat rigid plank boxes."""
    stripes = [
        ('hair_red', -0.095),
        (UV_RIBBON_YELLOW, -0.048),
        (UV_RIBBON_GREEN, 0.000),
        (UV_RIBBON_BLUE, 0.048),
        (UV_RIBBON_PINK, 0.095),
    ]
    for tex_ref, z_pos in stripes:
        pts = []
        for k in range(5):
            t = k / 4.0
            # Graceful outward drape arc with subtle wind ripple
            y = -0.04 - 0.50 * t
            x = side * (0.135 + 0.085 * math.sin(t * math.pi * 0.65) + 0.012 * math.sin(t * math.pi * 2.0))
            z = z_pos + 0.020 * math.sin(t * math.pi + z_pos * 12.0)
            pts.append((x, y, z, side * (8 + t * 14)))
        if isinstance(tex_ref, str):
            p.add_ribbon_strip(pts, width=0.046, thickness=0.012, swatch=tex_ref)
        else:
            p.add_ribbon_strip(pts, width=0.046, thickness=0.012, uv_rect=tex_ref)


def build_arms(mat_atlas, mat_eye) -> tuple[bpy.types.Object, bpy.types.Object]:
    # Left Arm (+0.46, 1.76, 0) -> LeftElbow (0, -0.34, 0)
    la = PartBuilder('LeftArmRoot', mat_atlas, mat_eye)
    la.add_sphere((0, 0, 0), 0.13, segs=12, rings=8, uv_rect=UV_ROBE_FABRIC)
    la.add_loft([
        {'y': -0.34, 'rx': 0.110, 'rz': 0.110},
        {'y': -0.16, 'rx': 0.118, 'rz': 0.118},
        {'y':  0.00, 'rx': 0.125, 'rz': 0.125},
    ], segs=14, uv_rect=UV_ROBE_FABRIC)
    build_arm_cloth(la, 1)
    left_arm_obj = la.to_object((0.46, 1.76, 0))

    le = PartBuilder('LeftElbowRoot', mat_atlas, mat_eye)
    le.add_sphere((0, 0, 0), 0.11, segs=10, rings=6, uv_rect=UV_ROBE_FABRIC)
    le.add_loft([
        {'y': -0.26, 'rx': 0.098, 'rz': 0.098},
        {'y': -0.15, 'rx': 0.102, 'rz': 0.102},
        {'y':  0.00, 'rx': 0.108, 'rz': 0.108},
    ], segs=14, uv_rect=UV_ROBE_FABRIC)
    le.add_cylinder((0, -0.28, 0), 0.115, 0.120, 0.095, segs=16, swatch='gold')
    # Flowing wrist streamers
    for uv_r, xb, zb, cx, cz in [
        (UV_RIBBON_YELLOW,  0.07,  0.06,  0.05,  0.07),
        (UV_RIBBON_BLUE,    0.07, -0.06,  0.07, -0.05),
        (UV_RIBBON_PINK,   -0.07,  0.06, -0.05,  0.06),
        (UV_RIBBON_GREEN,  -0.07, -0.06, -0.06, -0.07),
    ]:
        le.add_ribbon_strip([
            (xb, -0.28, zb, 0),
            (xb + cx * 0.5, -0.38, zb + cz * 0.5, 10),
            (xb + cx, -0.49, zb + cz, -8),
            (xb + cx * 1.25, -0.58, zb + cz * 1.3, 6),
        ], width=0.042, thickness=0.008, uv_rect=uv_r)
    # Open Guardian Reach Hand
    le.add_loft([
        {'y': -0.38, 'rx': 0.066, 'rz': 0.044, 'cz': -0.010},
        {'y': -0.33, 'rx': 0.062, 'rz': 0.046, 'cz': -0.005},
        {'y': -0.28, 'rx': 0.058, 'rz': 0.044, 'cz':  0.000},
    ], segs=12, uv_rect=UV_SKIN_RED)
    for fx, rot_z, flen in ((0.038, -12, 0.052), (0.012, -3, 0.060), (-0.014, 6, 0.054), (-0.038, 16, 0.044)):
        le.add_cylinder((fx, -0.405, -0.022), 0.013, 0.011, flen, segs=8, rot_gltf=(25, 0, rot_z), uv_rect=UV_SKIN_RED)
        le.add_cylinder((fx, -0.440, -0.036), 0.010, 0.003, 0.030, segs=8, rot_gltf=(40, 0, rot_z), swatch='gold')
    le.add_cylinder((0.062, -0.345, -0.022), 0.014, 0.009, 0.046, segs=8, rot_gltf=(25, 30, -38), uv_rect=UV_SKIN_RED)
    le.to_object((0, -0.34, 0), parent=left_arm_obj)

    # Right Arm (-0.46, 1.76, 0) -> RightElbow (0, -0.34, 0) -> Chamara (0, -0.40, -0.06)
    ra = PartBuilder('RightArmRoot', mat_atlas, mat_eye)
    ra.add_sphere((0, 0, 0), 0.13, segs=12, rings=8, uv_rect=UV_ROBE_FABRIC)
    ra.add_loft([
        {'y': -0.34, 'rx': 0.110, 'rz': 0.110},
        {'y': -0.16, 'rx': 0.118, 'rz': 0.118},
        {'y':  0.00, 'rx': 0.125, 'rz': 0.125},
    ], segs=14, uv_rect=UV_ROBE_FABRIC)
    build_arm_cloth(ra, -1)
    right_arm_obj = ra.to_object((-0.46, 1.76, 0))

    re = PartBuilder('RightElbowRoot', mat_atlas, mat_eye)
    re.add_sphere((0, 0, 0), 0.11, segs=10, rings=6, uv_rect=UV_ROBE_FABRIC)
    re.add_loft([
        {'y': -0.26, 'rx': 0.098, 'rz': 0.098},
        {'y': -0.15, 'rx': 0.102, 'rz': 0.102},
        {'y':  0.00, 'rx': 0.108, 'rz': 0.108},
    ], segs=14, uv_rect=UV_ROBE_FABRIC)
    re.add_cylinder((0, -0.28, 0), 0.115, 0.120, 0.095, segs=16, swatch='gold')
    for uv_r, xb, zb, cx, cz in [
        (UV_RIBBON_YELLOW, -0.07,  0.06, -0.05,  0.07),
        (UV_RIBBON_BLUE,   -0.07, -0.06, -0.07, -0.05),
        (UV_RIBBON_PINK,    0.07,  0.06,  0.05,  0.06),
        (UV_RIBBON_GREEN,   0.07, -0.06,  0.06, -0.07),
    ]:
        re.add_ribbon_strip([
            (xb, -0.28, zb, 0),
            (xb + cx * 0.5, -0.38, zb + cz * 0.5, -10),
            (xb + cx, -0.49, zb + cz, 8),
            (xb + cx * 1.25, -0.58, zb + cz * 1.3, -6),
        ], width=0.042, thickness=0.008, uv_rect=uv_r)
    # Grip Hand around Chāmara handle
    re.add_loft([
        {'y': -0.44, 'rx': 0.060, 'rz': 0.044, 'cx': -0.01, 'cz': -0.040},
        {'y': -0.36, 'rx': 0.065, 'rz': 0.048, 'cx': -0.01, 'cz': -0.032},
        {'y': -0.28, 'rx': 0.058, 'rz': 0.044, 'cx':  0.00, 'cz':  0.000},
    ], segs=12, uv_rect=UV_SKIN_RED)
    for ry in (-0.34, -0.37, -0.40, -0.43):
        re.add_cylinder((0.005, ry, -0.084), 0.013, 0.012, 0.048, segs=8, rot_gltf=(0, 0, 85), uv_rect=UV_SKIN_RED)
    right_elbow_obj = re.to_object((0, -0.34, 0), parent=right_arm_obj)

    ch = PartBuilder('ChamaraRoot', mat_atlas, mat_eye)
    ch.add_cylinder((0, 0.08, 0), 0.024, 0.022, 0.42, segs=12, uv_rect=UV_CHAMARA_HANDLE)
    ch.add_sphere((0, -0.13, 0), 0.040, segs=10, rings=6, swatch='gold')
    ch.add_cylinder((0, 0.28, 0), 0.060, 0.038, 0.065, segs=12, swatch='gold')
    ch.add_loft([
        {'y': 0.28, 'rx': 0.058, 'rz': 0.058, 'cx': 0.00, 'cz': 0.00},
        {'y': 0.42, 'rx': 0.118, 'rz': 0.118, 'cx': 0.015, 'cz': 0.015},
        {'y': 0.58, 'rx': 0.138, 'rz': 0.138, 'cx': 0.03, 'cz': 0.03},
        {'y': 0.72, 'rx': 0.110, 'rz': 0.110, 'cx': 0.045, 'cz': 0.045},
        {'y': 0.84, 'rx': 0.032, 'rz': 0.032, 'cx': 0.055, 'cz': 0.06},
    ], segs=14, uv_rect=UV_CHAMARA_PLUME)
    ch.to_object((0, -0.40, -0.06), parent=right_elbow_obj)

    return left_arm_obj, right_arm_obj


def build_legs(mat_atlas, mat_eye) -> None:
    for side_name, hx in (('Left', 0.20), ('Right', -0.20)):
        thigh = PartBuilder(f'{side_name}LegRoot', mat_atlas, mat_eye)
        thigh.add_sphere((0, 0, 0), 0.12, segs=10, rings=6, uv_rect=UV_ROBE_FABRIC)
        thigh.add_loft([
            {'y': -0.28, 'rx': 0.105, 'rz': 0.105},
            {'y': -0.14, 'rx': 0.112, 'rz': 0.112},
            {'y':  0.00, 'rx': 0.118, 'rz': 0.118},
        ], segs=14, uv_rect=UV_ROBE_FABRIC)
        leg_obj = thigh.to_object((hx, 0.65, 0))

        shin = PartBuilder(f'{side_name}KneeRoot', mat_atlas, mat_eye)
        shin.add_sphere((0, 0, 0), 0.105, segs=10, rings=6, uv_rect=UV_ROBE_FABRIC)
        shin.add_loft([
            {'y': -0.22, 'rx': 0.092, 'rz': 0.092},
            {'y': -0.12, 'rx': 0.098, 'rz': 0.098},
            {'y':  0.00, 'rx': 0.102, 'rz': 0.102},
        ], segs=14, uv_rect=UV_ROBE_FABRIC)
        shin.add_cylinder((0, -0.24, -0.01), 0.115, 0.120, 0.075, segs=14, uv_rect=UV_BOOT_BELLS)
        for i in range(8):
            a = i * math.tau / 8.0
            shin.add_sphere((math.cos(a) * 0.125, -0.24, -0.01 + math.sin(a) * 0.125), 0.016, segs=6, rings=5, swatch='gold')
        shin.add_box((0, -0.31, -0.04), (0.19, 0.13, 0.28), uv_rect=UV_BOOT_LEATHER)
        shin.add_box((0, -0.365, -0.05), (0.20, 0.025, 0.30), swatch='ink')
        shin.add_loft([
            {'y': -0.34, 'rx': 0.065, 'rz': 0.060, 'cz': -0.16},
            {'y': -0.30, 'rx': 0.055, 'rz': 0.050, 'cz': -0.21},
            {'y': -0.25, 'rx': 0.040, 'rz': 0.038, 'cz': -0.24},
            {'y': -0.20, 'rx': 0.018, 'rz': 0.016, 'cz': -0.24},
        ], segs=10, swatch='gold')
        shin.to_object((0, -0.28, 0), parent=leg_obj)


def render_previews() -> None:
    scene = bpy.context.scene
    scene.render.engine = 'BLENDER_WORKBENCH'
    scene.display.shading.light = 'STUDIO'
    scene.display.shading.color_type = 'TEXTURE'
    scene.render.resolution_x = 640
    scene.render.resolution_y = 640
    scene.render.image_settings.file_format = 'PNG'
    if scene.world is None:
        scene.world = bpy.data.worlds.new('World')
    scene.world.use_nodes = True

    cam_data = bpy.data.cameras.new('PreviewCam')
    cam_obj = bpy.data.objects.new('PreviewCam', cam_data)
    bpy.context.collection.objects.link(cam_obj)
    scene.camera = cam_obj

    target = Vector((0.0, 0.0, 1.25))
    views = {
        'preview_front.png': Vector((0.0, 3.6, 1.35)),
        'preview_back.png':  Vector((0.0, -3.6, 1.35)),
        'preview_side.png':  Vector((3.6, 0.0, 1.35)),
        'preview_hero.png':  Vector((2.2, 2.9, 1.65)),
    }
    for fname, loc in views.items():
        cam_obj.location = loc
        direction = target - loc
        cam_obj.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
        scene.render.filepath = str(HERE / fname)
        bpy.ops.render.render(write_still=True)

    bpy.data.objects.remove(cam_obj, do_unlink=True)
    bpy.data.cameras.remove(cam_data)


def main() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    atlas_img = build_atlas_image()
    mat_atlas, mat_eye = make_materials(atlas_img)

    build_torso(mat_atlas, mat_eye)
    build_head(mat_atlas, mat_eye)
    build_mane(mat_atlas, mat_eye)
    build_arms(mat_atlas, mat_eye)
    build_legs(mat_atlas, mat_eye)

    # Save editable .blend first (with packed WebP atlas)
    bpy.ops.wm.save_as_mainfile(filepath=str(OUT_BLEND))

    # Export GLB (no cameras/lights in collection yet)
    bpy.ops.export_scene.gltf(
        filepath=str(OUT_GLB),
        export_format='GLB',
        export_yup=True,
        export_image_format='WEBP',
        export_image_quality=86,
        export_materials='EXPORT',
    )
    PUBLIC_GLB.write_bytes(OUT_GLB.read_bytes())

    # Count mesh triangles
    total_tris = sum(len(o.data.polygons) for o in bpy.data.objects if o.type == 'MESH')
    render_previews()

    provenance = {
        'asset': 'lakhey_v06 / lakhey_blockout_v02.glb',
        'ticket': 'T069',
        'blender_version': bpy.app.version_string,
        'generator': 'art-source/lakhey_v06/build_lakhey.py',
        'source_textures': ['art-source/lakhey_cartoon_atlas.png (project original)'],
        'research_basis': 'docs/CHARACTER_RESEARCH.md (D-017, stylized playful interpretation)',
        'triangles': total_tris,
        'materials': ['Mat_LakheyAtlas', 'Mat_LakheyEyeGlow'],
        'glb_bytes': OUT_GLB.stat().st_size,
        'node_hierarchy': [
            'TorsoRoot', 'HeadRoot', 'ManeRoot',
            'LeftArmRoot/LeftElbowRoot',
            'RightArmRoot/RightElbowRoot/ChamaraRoot',
            'LeftLegRoot/LeftKneeRoot',
            'RightLegRoot/RightKneeRoot',
        ],
    }
    (HERE / 'provenance.json').write_text(json.dumps(provenance, indent=2), encoding='utf-8')
    print(f'LAKHEY_V06_OK tris={total_tris} bytes={OUT_GLB.stat().st_size}')


if __name__ == '__main__':
    main()
