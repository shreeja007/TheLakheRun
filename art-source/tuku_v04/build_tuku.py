"""Sculpted stylized Tuku character v0.4 in Blender 5.3.

Design basis:
- Non-blocky athletic parkour runner proportions inspired by the concept art:
  tapered cropped teal hoodie with folded hood, tailored longline cream hem,
  slim tapered charcoal joggers, contoured sneakers with heel tabs, sculpted hair strands,
  and leather crossbody satchel.
- Preserves exact 13 articulated joint node names and local pivot offsets expected
  by src/runner/PlayerController.ts (src/runner/RigSchema.ts TUKU_RIG_JOINTS)
  and Bazaar outfit material names (Mat_TealJacket, Mat_MaroonScarf, Mat_MarigoldAccent).

Blender convention: Z-up, front +Y, wearer's left +X, wearer's right -X.
glTF export (export_yup=True): Y-up, front -Z, left +X, right -X.
"""
from __future__ import annotations

import json
import math
from pathlib import Path

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector

HERE = Path(__file__).resolve().parent
REPO = HERE.parent.parent
OUT_BLEND = HERE / 'tuku_v04.blend'
OUT_GLB = HERE / 'tuku_v04.glb'
PUBLIC_GLB = REPO / 'public' / 'models' / 'tuku_refined_v03.glb'


def gltf_to_bl(pos: tuple[float, float, float]) -> Vector:
    # Export with export_yup=True maps Blender (x, y, z) -> glTF (x, z, -y)
    # Wait: inverse of glTF (gx, gy, gz) -> Blender (gx, -gz, gy)
    gx, gy, gz = pos
    return Vector((gx, -gz, gy))


def gltf_rot_to_bl(rot_deg: tuple[float, float, float]) -> Matrix:
    rx, ry, rz = [math.radians(a) for a in rot_deg]
    m_gltf = Euler((rx, ry, rz), 'XYZ').to_matrix().to_4x4()
    c = Matrix((
        (1, 0, 0, 0),
        (0, 0, -1, 0),
        (0, 1, 0, 0),
        (0, 0, 0, 1),
    ))
    return c @ m_gltf @ c.inverted()


def make_mat(name: str, hex_str: str, roughness=0.62, metalness=0.04, emission=None) -> bpy.types.Material:
    h = hex_str.lstrip('#')
    r, g, b = [int(h[i:i+2], 16) / 255.0 for i in (0, 2, 4)]
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    mat.diffuse_color = (r, g, b, 1.0)
    bsdf = mat.node_tree.nodes.get('Principled BSDF')
    if bsdf:
        bsdf.inputs['Base Color'].default_value = (r, g, b, 1.0)
        bsdf.inputs['Roughness'].default_value = roughness
        bsdf.inputs['Metallic'].default_value = metalness
        if emission and 'Emission Color' in bsdf.inputs:
            bsdf.inputs['Emission Color'].default_value = (*emission, 1.0)
            bsdf.inputs['Emission Strength'].default_value = 0.25
    return mat


class PartBuilder:
    def __init__(self, name: str, materials: dict[str, bpy.types.Material]):
        self.name = name
        self.materials = materials
        self.mat_list = list(materials.values())
        self.mat_index = {k: i for i, k in enumerate(materials.keys())}
        self.bm = bmesh.new()

    def _assign(self, faces, mat_key: str, smooth=True):
        idx = self.mat_index[mat_key]
        for f in faces:
            f.smooth = smooth
            f.material_index = idx

    def add_sphere(self, center, radius, scale=(1.0, 1.0, 1.0), rot=(0, 0, 0), segs=14, rings=10, mat='skin', smooth=True):
        res = bmesh.ops.create_uvsphere(self.bm, u_segments=segs, v_segments=rings, radius=radius)
        verts = res['verts']
        sx, sy, sz = scale
        m = Matrix.Translation(gltf_to_bl(center)) @ gltf_rot_to_bl(rot) @ Matrix.Diagonal((sx, sz, sy, 1.0))
        bmesh.ops.transform(self.bm, matrix=m, verts=verts)
        self._assign({f for v in verts for f in v.link_faces}, mat, smooth)

    def add_capsule_loft(self, slices, segs=14, cap_top=True, cap_bot=True, mat='teal', smooth=True):
        rings_verts = []
        for sl in slices:
            y = sl['y']
            rx = sl['rx']
            rz = sl['rz']
            cx = sl.get('cx', 0.0)
            cz = sl.get('cz', 0.0)
            ring = []
            for i in range(segs):
                th = (i / segs) * math.tau
                gx = cx + math.sin(th) * rx
                gz = cz - math.cos(th) * rz
                ring.append(self.bm.verts.new(gltf_to_bl((gx, y, gz))))
            rings_verts.append(ring)

        faces = []
        for s in range(len(rings_verts) - 1):
            r0, r1 = rings_verts[s], rings_verts[s + 1]
            for i in range(segs):
                ni = (i + 1) % segs
                faces.append(self.bm.faces.new((r0[i], r0[ni], r1[ni], r1[i])))
        if cap_bot:
            c_bot = self.bm.verts.new(gltf_to_bl((slices[0].get('cx', 0.0), slices[0]['y'], slices[0].get('cz', 0.0))))
            for i in range(segs):
                ni = (i + 1) % segs
                faces.append(self.bm.faces.new((c_bot, rings_verts[0][ni], rings_verts[0][i])))
        if cap_top:
            c_top = self.bm.verts.new(gltf_to_bl((slices[-1].get('cx', 0.0), slices[-1]['y'], slices[-1].get('cz', 0.0))))
            for i in range(segs):
                ni = (i + 1) % segs
                faces.append(self.bm.faces.new((c_top, rings_verts[-1][i], rings_verts[-1][ni])))
        self._assign(faces, mat, smooth)

    def add_tube(self, points, radius_fn, segs=10, mat='hair', smooth=True, cap=True):
        rings = []
        n = len(points)
        for idx, pt in enumerate(points):
            p = Vector(pt)
            if idx == 0:
                tangent = (Vector(points[1]) - p).normalized()
            elif idx == n - 1:
                tangent = (p - Vector(points[n - 2])).normalized()
            else:
                tangent = (Vector(points[idx + 1]) - Vector(points[idx - 1])).normalized()
            up = Vector((0, 0, 1)) if abs(tangent.y) > 0.92 else Vector((0, 1, 0))
            side = tangent.cross(up).normalized()
            up2 = side.cross(tangent).normalized()
            r = radius_fn(idx / max(1, n - 1))
            rx = r[0] if isinstance(r, tuple) else r
            ry = r[1] if isinstance(r, tuple) else r
            ring = []
            for s in range(segs):
                th = (s / segs) * math.tau
                world_pt = p + side * (math.cos(th) * rx) + up2 * (math.sin(th) * ry)
                ring.append(self.bm.verts.new(gltf_to_bl(tuple(world_pt))))
            rings.append(ring)

        faces = []
        for k in range(n - 1):
            r0, r1 = rings[k], rings[k + 1]
            for s in range(segs):
                ns = (s + 1) % segs
                faces.append(self.bm.faces.new((r0[s], r0[ns], r1[ns], r1[s])))
        if cap:
            c0 = self.bm.verts.new(gltf_to_bl(points[0]))
            c1 = self.bm.verts.new(gltf_to_bl(points[-1]))
            for s in range(segs):
                ns = (s + 1) % segs
                faces.append(self.bm.faces.new((c0, rings[0][ns], rings[0][s])))
                faces.append(self.bm.faces.new((c1, rings[-1][s], rings[-1][ns])))
        self._assign(faces, mat, smooth)

    def add_rounded_box(self, center, size, rot=(0, 0, 0), bevel_pct=0.22, mat='bag', smooth=True):
        res = bmesh.ops.create_cube(self.bm, size=1.0)
        verts = res['verts']
        sx, sy, sz = size
        bmesh.ops.transform(self.bm, matrix=Matrix.Diagonal((sx, sz, sy, 1.0)), verts=verts)
        edges = list({e for v in verts for e in v.link_edges})
        bmesh.ops.bevel(
            self.bm, geom=edges,
            offset=min(sx, sy, sz) * bevel_pct,
            segments=2, affect='EDGES', clamp_overlap=True
        )
        all_verts = list(self.bm.verts)
        # Only transform newly added verts by building inside a sub-bm
        self._assign({f for f in self.bm.faces if f.material_index == 0 and smooth}, mat, smooth)

    def add_beveled_block(self, center, size, rot=(0, 0, 0), bevel_amt=0.015, segs=2, mat='bag', smooth=True):
        sub = bmesh.new()
        bmesh.ops.create_cube(sub, size=1.0)
        sx, sy, sz = size
        bmesh.ops.transform(sub, matrix=Matrix.Diagonal((sx, sz, sy, 1.0)), verts=sub.verts[:])
        if bevel_amt > 0:
            bmesh.ops.bevel(sub, geom=sub.edges[:], offset=bevel_amt, segments=segs, affect='EDGES', clamp_overlap=True)
        bmesh.ops.transform(sub, matrix=Matrix.Translation(gltf_to_bl(center)) @ gltf_rot_to_bl(rot), verts=sub.verts[:])
        vmap = {}
        for v in sub.verts:
            vmap[v] = self.bm.verts.new(v.co)
        faces = []
        for f in sub.faces:
            nf = self.bm.faces.new([vmap[v] for v in f.verts])
            faces.append(nf)
        sub.free()
        self._assign(faces, mat, smooth)

    def to_object(self, loc_gltf: tuple[float, float, float], parent=None) -> bpy.types.Object:
        bmesh.ops.recalc_face_normals(self.bm, faces=self.bm.faces[:])
        bmesh.ops.triangulate(self.bm, faces=self.bm.faces[:])
        mesh = bpy.data.meshes.new(f'{self.name}_Mesh')
        self.bm.to_mesh(mesh)
        self.bm.free()
        for m in self.mat_list:
            mesh.materials.append(m)
        obj = bpy.data.objects.new(self.name, mesh)
        obj.location = gltf_to_bl(loc_gltf)
        bpy.context.collection.objects.link(obj)
        if parent is not None:
            obj.parent = parent
        return obj


def build_torso(mats) -> bpy.types.Object:
    # TorsoRoot at glTF (0, 0.86, 0)
    p = PartBuilder('TorsoRoot', mats)

    # 1. Athletic tapered pelvis & charcoal trouser top (seamless hip junction)
    p.add_capsule_loft([
        {'y': -0.14, 'rx': 0.145, 'rz': 0.088},
        {'y': -0.04, 'rx': 0.156, 'rz': 0.094},
        {'y':  0.07, 'rx': 0.154, 'rz': 0.092},
    ], segs=18, mat='pants')

    # 2. Longline cream underskirt hem flaring naturally below jacket
    p.add_capsule_loft([
        {'y': -0.025, 'rx': 0.172, 'rz': 0.106, 'cz': 0.004},
        {'y':  0.075, 'rx': 0.168, 'rz': 0.103, 'cz': 0.002},
        {'y':  0.160, 'rx': 0.164, 'rz': 0.100},
    ], segs=18, mat='cream')

    # Front open cream shirt strip
    p.add_capsule_loft([
        {'y': 0.12, 'rx': 0.055, 'rz': 0.030, 'cz': -0.092},
        {'y': 0.34, 'rx': 0.062, 'rz': 0.032, 'cz': -0.098},
        {'y': 0.50, 'rx': 0.045, 'rz': 0.028, 'cz': -0.082},
    ], segs=12, mat='cream')

    # 3. Cropped tailored teal hoodie jacket (natural rounded athletic rib/shoulder silhouette)
    p.add_capsule_loft([
        {'y': 0.105, 'rx': 0.170, 'rz': 0.108, 'cz': 0.004}, # ribbed waist hem
        {'y': 0.155, 'rx': 0.166, 'rz': 0.106, 'cz': 0.004},
        {'y': 0.285, 'rx': 0.172, 'rz': 0.110, 'cz': 0.005},
        {'y': 0.425, 'rx': 0.190, 'rz': 0.116, 'cz': 0.006}, # broad upper chest
        {'y': 0.515, 'rx': 0.165, 'rz': 0.102, 'cz': 0.002}, # shoulder slope
        {'y': 0.555, 'rx': 0.092, 'rz': 0.078, 'cz': -0.004}, # collar ring
    ], segs=20, mat='teal')

    # Smooth sculpted folded hood resting cleanly along upper back & collar
    p.add_capsule_loft([
        {'y': 0.395, 'rx': 0.105, 'rz': 0.038, 'cz': 0.112},
        {'y': 0.440, 'rx': 0.124, 'rz': 0.048, 'cz': 0.114},
        {'y': 0.485, 'rx': 0.118, 'rz': 0.050, 'cz': 0.095},
        {'y': 0.525, 'rx': 0.092, 'rz': 0.048, 'cz': 0.058},
    ], segs=18, mat='teal')
    p.add_capsule_loft([
        {'y': 0.440, 'rx': 0.100, 'rz': 0.036, 'cz': 0.108},
        {'y': 0.500, 'rx': 0.096, 'rz': 0.042, 'cz': 0.086},
    ], segs=16, mat='cream')

    # Jacket collar ribbing & chest zip accent
    p.add_beveled_block((-0.052, 0.31, -0.106), (0.018, 0.34, 0.018), (0, 0, -2), bevel_amt=0.005, mat='cream')
    p.add_beveled_block(( 0.052, 0.31, -0.106), (0.018, 0.34, 0.018), (0, 0,  2), bevel_amt=0.005, mat='cream')

    # Contoured crossbody satchel leather strap wrapping diagonally front & back
    p.add_tube(
        [(0.12, 0.52, -0.06), (0.04, 0.38, -0.116), (-0.06, 0.24, -0.114), (-0.16, 0.11, -0.06)],
        lambda _: (0.022, 0.009), segs=8, mat='bag'
    )
    p.add_tube(
        [(0.12, 0.52, 0.07), (0.04, 0.38, 0.122), (-0.06, 0.24, 0.118), (-0.16, 0.11, 0.08)],
        lambda _: (0.022, 0.009), segs=8, mat='bag'
    )

    return p.to_object((0, 0.86, 0))


def build_head(mats) -> bpy.types.Object:
    # HeadRoot at glTF (0, 1.43, 0)
    p = PartBuilder('HeadRoot', mats)

    # Neck
    p.add_capsule_loft([
        {'y': -0.07, 'rx': 0.054, 'rz': 0.052},
        {'y':  0.03, 'rx': 0.048, 'rz': 0.046},
    ], segs=12, mat='skin')

    # Smooth maroon festival collar scarf ring + knot
    p.add_capsule_loft([
        {'y': -0.065, 'rx': 0.108, 'rz': 0.098},
        {'y': -0.025, 'rx': 0.118, 'rz': 0.106},
        {'y':  0.022, 'rx': 0.104, 'rz': 0.094},
    ], segs=18, mat='scarf')
    p.add_sphere((0.082, -0.032, -0.092), 0.028, (1.1, 0.9, 0.9), segs=10, rings=8, mat='scarf')

    # Sculpted jawline + rounded anime head
    p.add_capsule_loft([
        {'y':  0.005, 'rx': 0.048, 'rz': 0.050, 'cz': -0.015}, # chin
        {'y':  0.045, 'rx': 0.082, 'rz': 0.086, 'cz': -0.012},
        {'y':  0.105, 'rx': 0.102, 'rz': 0.104, 'cz': -0.006},
        {'y':  0.170, 'rx': 0.104, 'rz': 0.108, 'cz':  0.000},
        {'y':  0.225, 'rx': 0.082, 'rz': 0.088, 'cz':  0.004},
        {'y':  0.252, 'rx': 0.040, 'rz': 0.042, 'cz':  0.006},
    ], segs=18, mat='skin')

    # Ears
    for side in (-1, 1):
        p.add_sphere((side * 0.102, 0.125, 0.0), 0.022, (0.45, 1.2, 0.8), segs=8, rings=6, mat='skin')

    # Expressive Stylized Eyes, Brows, Nose & Smile
    for side in (-1, 1):
        p.add_sphere((side * 0.042, 0.140, -0.099), 0.019, (1.1, 1.15, 0.5), segs=10, rings=8, mat='eyewhite')
        p.add_sphere((side * 0.041, 0.140, -0.106), 0.011, (0.95, 1.1, 0.45), segs=8, rings=6, mat='eyedark')
        p.add_beveled_block((side * 0.042, 0.175, -0.101), (0.036, 0.010, 0.008), (0, 0, -side * 8), bevel_amt=0.002, mat='hair')
    p.add_sphere((0, 0.115, -0.110), 0.011, (0.9, 1.3, 1.1), segs=8, rings=6, mat='skin')

    # Layered Sculpted Hair Volume: continuous tousled rear cowl + hugging tapered anime locks
    p.add_capsule_loft([
        {'y': 0.055, 'rx': 0.095, 'rz': 0.078, 'cz': 0.044}, # sleek nape taper
        {'y': 0.120, 'rx': 0.114, 'rz': 0.106, 'cz': 0.024},
        {'y': 0.190, 'rx': 0.118, 'rz': 0.118, 'cz': 0.015},
        {'y': 0.244, 'rx': 0.098, 'rz': 0.104, 'cz': 0.010},
        {'y': 0.266, 'rx': 0.050, 'rz': 0.054, 'cz': 0.010},
    ], segs=20, mat='hair')

    # Cohesive hugging layered hair strands blending smoothly across the nape and brow
    strands = [
        # Center & side sculpted back tufts tapering seamlessly into nape
        ([(0.00, 0.245, 0.05), (0.015, 0.19, 0.112), (0.01, 0.11, 0.125), (-0.01, 0.055, 0.108)], 0.034),
        ([(-0.045, 0.235, 0.04), (-0.068, 0.18, 0.102), (-0.082, 0.105, 0.112), (-0.065, 0.055, 0.092)], 0.032),
        ([(0.045, 0.235, 0.04), (0.068, 0.18, 0.102), (0.082, 0.105, 0.112), (0.065, 0.055, 0.092)], 0.032),
        # Sideburns / temporal hair waves hugging temples
        ([(-0.08, 0.21, -0.02), (-0.108, 0.16, -0.04), (-0.104, 0.09, -0.03)], 0.024),
        ([(0.08, 0.21, -0.02), (0.108, 0.16, -0.04), (0.104, 0.09, -0.03)], 0.024),
        # Swept front bangs
        ([(0.015, 0.232, -0.06), (0.048, 0.196, -0.102), (0.068, 0.162, -0.106)], 0.026),
        ([(-0.015, 0.235, -0.06), (-0.048, 0.198, -0.104), (-0.072, 0.165, -0.106)], 0.025),
    ]
    for pts, r0 in strands:
        p.add_tube(pts, lambda t, rr=r0: rr * (1.0 - 0.78 * t), segs=10, mat='hair')

    # Golden festival tika/headband ribbon
    p.add_tube([(-0.08, 0.215, 0.07), (0, 0.235, 0.105), (0.08, 0.215, 0.07)], lambda _: 0.011, segs=8, mat='gold')

    head_obj = p.to_object((0, 1.43, 0))

    # ScarfTailRoot child at (0.07, -0.02, 0.08) draping gracefully outside the collar
    st = PartBuilder('ScarfTailRoot', mats)
    st.add_tube(
        [(0, 0.02, 0.005), (0.015, -0.02, 0.058), (0.012, -0.09, 0.085), (-0.005, -0.15, 0.092)],
        lambda t: (0.026 * (1.0 - 0.30 * t), 0.011), segs=8, mat='scarf'
    )
    st.to_object((0.07, -0.02, 0.08), parent=head_obj)
    return head_obj


def build_arms(mats) -> None:
    for side_name, side in (('Left', 1), ('Right', -1)):
        # Upper Arm Root at (side * 0.22, 1.34, 0) - continuous sculpted shoulder dome
        ua = PartBuilder(f'{side_name}ArmRoot', mats)
        ua.add_capsule_loft([
            {'y': -0.225, 'rx': 0.056, 'rz': 0.054, 'cx': side * 0.028},
            {'y': -0.120, 'rx': 0.064, 'rz': 0.060, 'cx': side * 0.016},
            {'y': -0.015, 'rx': 0.068, 'rz': 0.064, 'cx': 0.0},
            {'y':  0.035, 'rx': 0.054, 'rz': 0.052, 'cx': side * -0.010},
            {'y':  0.060, 'rx': 0.022, 'rz': 0.022, 'cx': side * -0.015},
        ], segs=16, mat='teal')
        arm_obj = ua.to_object((side * 0.22, 1.34, 0))

        # Elbow / Forearm Root tucked cleanly inside upper cuff (`rx 0.050 < 0.056` zero sawtooth z-fight)
        fa = PartBuilder(f'{side_name}ElbowRoot', mats)
        fa.add_capsule_loft([
            {'y': -0.205, 'rx': 0.042, 'rz': 0.040}, # tapered jacket cuff
            {'y': -0.175, 'rx': 0.052, 'rz': 0.050}, # ribbed cuff bulge
            {'y': -0.095, 'rx': 0.052, 'rz': 0.050},
            {'y':  0.000, 'rx': 0.050, 'rz': 0.048},
            {'y':  0.030, 'rx': 0.034, 'rz': 0.034},
        ], segs=16, mat='teal')
        # Hand
        fa.add_capsule_loft([
            {'y': -0.295, 'rx': 0.034, 'rz': 0.022, 'cz': -0.010},
            {'y': -0.245, 'rx': 0.040, 'rz': 0.028, 'cz': -0.004},
            {'y': -0.200, 'rx': 0.034, 'rz': 0.026},
        ], segs=12, mat='skin')
        fa.add_sphere((side * -0.028, -0.245, -0.018), 0.014, (0.9, 1.3, 0.9), segs=8, rings=6, mat='skin')
        fa.to_object((side * 0.03, -0.22, 0), parent=arm_obj)


def build_legs(mats) -> None:
    for side_name, hx in (('Left', 0.10), ('Right', -0.10)):
        # Thigh Root at (hx, 0.72, 0) - domed hip cap without z-fighting intersection
        th = PartBuilder(f'{side_name}LegRoot', mats)
        th.add_capsule_loft([
            {'y': -0.270, 'rx': 0.072, 'rz': 0.070},
            {'y': -0.140, 'rx': 0.084, 'rz': 0.082},
            {'y':  0.000, 'rx': 0.088, 'rz': 0.084},
            {'y':  0.048, 'rx': 0.068, 'rz': 0.066},
            {'y':  0.072, 'rx': 0.028, 'rz': 0.028},
        ], segs=16, mat='pants')
        leg_obj = th.to_object((hx, 0.72, 0))

        # Knee / Shin / Sneaker Root tucked cleanly inside thigh cuff (`0.064 < 0.072`)
        kn = PartBuilder(f'{side_name}KneeRoot', mats)
        kn.add_capsule_loft([
            {'y': -0.355, 'rx': 0.050, 'rz': 0.050},
            {'y': -0.310, 'rx': 0.058, 'rz': 0.056},
            {'y': -0.180, 'rx': 0.068, 'rz': 0.070, 'cz': 0.008},
            {'y':  0.000, 'rx': 0.064, 'rz': 0.062},
            {'y':  0.036, 'rx': 0.044, 'rz': 0.044},
        ], segs=16, mat='pants')

        # Sculpted tapered athletic sneaker (-0.33 to -0.46 -> flush road height!)
        kn.add_capsule_loft([
            {'y': -0.422, 'rx': 0.058, 'rz': 0.125, 'cz': -0.025},
            {'y': -0.375, 'rx': 0.056, 'rz': 0.118, 'cz': -0.022},
            {'y': -0.340, 'rx': 0.048, 'rz': 0.085, 'cz':  0.004},
        ], segs=16, mat='bag')
        kn.add_capsule_loft([
            {'y': -0.456, 'rx': 0.062, 'rz': 0.132, 'cz': -0.025},
            {'y': -0.420, 'rx': 0.062, 'rz': 0.132, 'cz': -0.025},
        ], segs=16, mat='sole')
        kn.add_beveled_block((0, -0.378, 0.088), (0.046, 0.042, 0.022), bevel_amt=0.006, mat='gold')
        kn.to_object((0, -0.26, 0), parent=leg_obj)


def build_satchel(mats) -> bpy.types.Object:
    # SatchelRoot at (-0.18, 0.95, 0.12)
    p = PartBuilder('SatchelRoot', mats)
    p.add_beveled_block((0, 0.0, 0.018), (0.20, 0.16, 0.115), (0, -8, 0), bevel_amt=0.026, segs=2, mat='bag')
    p.add_beveled_block((0, 0.048, 0.052), (0.205, 0.082, 0.075), (-8, -8, 0), bevel_amt=0.018, segs=2, mat='bag')
    p.add_beveled_block((0, 0.018, 0.086), (0.042, 0.026, 0.018), (0, -8, 0), bevel_amt=0.004, mat='gold')
    return p.to_object((-0.18, 0.95, 0.12))


def render_previews() -> None:
    scene = bpy.context.scene
    scene.render.engine = 'BLENDER_WORKBENCH'
    scene.display.shading.light = 'STUDIO'
    scene.display.shading.color_type = 'MATERIAL'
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

    target = Vector((0.0, 0.0, 0.90))
    views = {
        'tuku_preview_front.png': Vector((0.0, 2.7, 0.95)),
        'tuku_preview_back.png':  Vector((0.0, -2.7, 0.95)),
        'tuku_preview_hero.png':  Vector((1.7, -2.2, 1.30)),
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
    mats = {
        'teal': make_mat('Mat_TealJacket', '#2E7E7A', roughness=0.58),
        'cream': make_mat('Mat_CreamShirt', '#EFE6D5', roughness=0.68),
        'pants': make_mat('Mat_CharcoalPants', '#343B42', roughness=0.65),
        'scarf': make_mat('Mat_MaroonScarf', '#98404B', roughness=0.68),
        'bag': make_mat('Mat_CharcoalBag', '#262A30', roughness=0.52, metalness=0.08),
        'sole': make_mat('Mat_CreamSole', '#EAE3D5', roughness=0.72),
        'gold': make_mat('Mat_MarigoldAccent', '#E9B149', roughness=0.40, metalness=0.22),
        'skin': make_mat('Mat_WarmSkin', '#D29B6D', roughness=0.58),
        'hair': make_mat('Mat_DarkHair', '#141115', roughness=0.46),
        'eyewhite': make_mat('Mat_EyeWhite', '#F8F7F2', roughness=0.35),
        'eyedark': make_mat('Mat_EyeDark', '#161820', roughness=0.30),
    }

    build_torso(mats)
    build_head(mats)
    build_arms(mats)
    build_legs(mats)
    build_satchel(mats)

    bpy.ops.wm.save_as_mainfile(filepath=str(OUT_BLEND))
    bpy.ops.export_scene.gltf(
        filepath=str(OUT_GLB),
        export_format='GLB',
        export_yup=True,
        export_materials='EXPORT',
    )
    PUBLIC_GLB.write_bytes(OUT_GLB.read_bytes())

    total_tris = sum(len(o.data.polygons) for o in bpy.data.objects if o.type == 'MESH')
    render_previews()
    print(f'TUKU_V04_OK tris={total_tris} bytes={OUT_GLB.stat().st_size}')


if __name__ == '__main__':
    main()
