# B612 共享建模工具库
# 约定：1 Blender 单位 = 1 米；星球半径 R；道具原点在底部中心，局部 +Z 指向球外。
# 被 03/04/06/90 各阶段脚本复用；02 自带一份副本，保持独立可运行。

import bpy
import bmesh
import math
import os
import random
from mathutils import Vector, Matrix

R = 10.0
OUT_DIR = r"d:\GitHubprogram\bk\tools\blender\out"
Z_UP = Vector((0.0, 0.0, 1.0))


# ─── 颜色与材质 ──────────────────────────────────────────────
def _srgb_to_linear(c):
    c = c / 255.0
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def hex_rgb(value):
    """'#E3A855' → 线性色三元组（Blender 基色需要线性值）。"""
    value = value.lstrip('#')
    return tuple(_srgb_to_linear(int(value[i:i + 2], 16)) for i in (0, 2, 4))


def make_mat(name, hex_color, rough=0.9, metal=0.0, alpha=1.0,
             emit=None, emit_strength=2.0, transmission=0.0, ior=1.45):
    rgb = hex_rgb(hex_color) if isinstance(hex_color, str) else hex_color
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.use_backface_culling = False

    bsdf = None
    for node in mat.node_tree.nodes:
        if node.type == 'BSDF_PRINCIPLED':
            bsdf = node
            break
    if bsdf is None:
        bsdf = mat.node_tree.nodes.new('ShaderNodeBsdfPrincipled')
        out = mat.node_tree.nodes.get('Material Output')
        if out is None:
            out = mat.node_tree.nodes.new('ShaderNodeOutputMaterial')
        mat.node_tree.links.new(bsdf.outputs[0], out.inputs[0])

    bsdf.inputs["Base Color"].default_value = (rgb[0], rgb[1], rgb[2], 1.0)
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = metal
    if "IOR" in bsdf.inputs:
        bsdf.inputs["IOR"].default_value = ior

    if alpha < 1.0:
        bsdf.inputs["Alpha"].default_value = alpha
        for attr, val in (("surface_render_method", 'BLENDED'),
                          ("blend_method", 'BLEND')):
            try:
                setattr(mat, attr, val)
            except Exception:
                pass
        try:
            mat.show_transparent_back = False
        except Exception:
            pass

    if transmission > 0.0:
        for key in ("Transmission Weight", "Transmission"):
            if key in bsdf.inputs:
                bsdf.inputs[key].default_value = transmission
                break

    if emit is not None:
        er = hex_rgb(emit) if isinstance(emit, str) else emit
        for key in ("Emission Color", "Emission"):
            if key in bsdf.inputs:
                bsdf.inputs[key].default_value = (er[0], er[1], er[2], 1.0)
                break
        if "Emission Strength" in bsdf.inputs:
            bsdf.inputs["Emission Strength"].default_value = emit_strength

    return mat


# ─── 场景与坐标 ──────────────────────────────────────────────
def clear_scene():
    for obj in list(bpy.data.objects):
        bpy.data.objects.remove(obj, do_unlink=True)
    for coll in (bpy.data.meshes, bpy.data.materials, bpy.data.lights,
                 bpy.data.cameras, bpy.data.textures):
        for block in list(coll):
            if block.users == 0:
                coll.remove(block)


def on_sphere(el_deg, az_deg, radius=R):
    """仰角自赤道起算，方位角自 -Y（星球正前）起绕 +Z 逆时针。"""
    el = math.radians(el_deg)
    az = math.radians(az_deg)
    normal = Vector((
        math.cos(el) * math.sin(az),
        -math.cos(el) * math.cos(az),
        math.sin(el),
    )).normalized()
    return normal, normal * radius


def frame_quat(normal):
    """局部 +Z = 球面法线，局部 +X = 水平切向，局部 +Y = 下坡切向（朝向玩家/地平线）。
    显式构造正交架，避免最短弧旋转带来的任意滚转。"""
    z = Vector(normal).normalized()
    x = z.cross(Vector((0.0, 0.0, 1.0)))
    if x.length < 1e-6:
        x = Vector((1.0, 0.0, 0.0))
    x.normalize()
    y = z.cross(x)
    basis = Matrix(((x.x, y.x, z.x),
                    (x.y, y.y, z.y),
                    (x.z, y.z, z.z)))
    return basis.to_quaternion()


def downhill_cam(name, el, az, distance, lift, height, lens):
    """从下坡一侧观察某点道具的相机：能看清道具正面。"""
    normal, point = on_sphere(el, az)
    x = normal.cross(Vector((0.0, 0.0, 1.0))).normalized()
    y = normal.cross(x)
    cam = add_camera(name, point + y * distance + normal * lift,
                     point + normal * height, lens)
    return cam


def place(obj, el, az, base_offset=0.0, yaw_deg=0.0):
    normal, point = on_sphere(el, az)
    obj.location = point + normal * base_offset
    obj.rotation_euler = frame_quat(normal).to_euler()
    if yaw_deg:
        obj.rotation_euler.rotate_axis('Z', math.radians(yaw_deg))
    return obj


# ─── 几何生成（返回 (verts, faces)，全部在局部空间） ─────────
def g_lathe(profile, segments=32):
    """剖面 [(r, z), ...] 绕 Z 轴旋转；r≈0 处生成极点。"""
    verts = []
    rings = []
    for radius, z in profile:
        if abs(radius) < 1e-6:
            rings.append(('pole', len(verts)))
            verts.append((0.0, 0.0, z))
        else:
            ring = []
            for i in range(segments):
                a = 2.0 * math.pi * i / segments
                ring.append(len(verts))
                verts.append((radius * math.cos(a), radius * math.sin(a), z))
            rings.append(('ring', ring))

    faces = []
    for k in range(len(rings) - 1):
        ka, da = rings[k]
        kb, db = rings[k + 1]
        if ka == 'ring' and kb == 'ring':
            for i in range(segments):
                j = (i + 1) % segments
                faces.append((da[i], da[j], db[j], db[i]))
        elif ka == 'pole' and kb == 'ring':
            for i in range(segments):
                j = (i + 1) % segments
                faces.append((da, db[j], db[i]))
        elif ka == 'ring' and kb == 'pole':
            for i in range(segments):
                j = (i + 1) % segments
                faces.append((da[i], da[j], db))
    return verts, faces


def g_sphere(radius, seg=24, rings=12):
    profile = []
    for i in range(rings + 1):
        a = -math.pi / 2 + math.pi * i / rings
        profile.append((radius * math.cos(a), radius * math.sin(a)))
    return g_lathe(profile, seg)


def g_cyl(r_bottom, r_top, height, seg=20, z0=0.0):
    return g_lathe([(0.0, z0), (r_bottom, z0), (r_top, z0 + height), (0.0, z0 + height)], seg)


def g_box(sx, sy, sz, center=(0.0, 0.0, 0.0)):
    hx, hy, hz = sx * 0.5, sy * 0.5, sz * 0.5
    cx, cy, cz = center
    verts = [
        (cx - hx, cy - hy, cz - hz), (cx + hx, cy - hy, cz - hz),
        (cx + hx, cy + hy, cz - hz), (cx - hx, cy + hy, cz - hz),
        (cx - hx, cy - hy, cz + hz), (cx + hx, cy - hy, cz + hz),
        (cx + hx, cy + hy, cz + hz), (cx - hx, cy + hy, cz + hz),
    ]
    faces = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4),
             (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    return verts, faces


def g_torus(major, minor, maj_seg=20, min_seg=8, arc=2 * math.pi, closed=True):
    verts = []
    faces = []
    rows = []
    count = maj_seg if closed else maj_seg + 1
    for i in range(count):
        ang = arc * i / maj_seg
        ca, sa = math.cos(ang), math.sin(ang)
        row = []
        for j in range(min_seg):
            phi = 2.0 * math.pi * j / min_seg
            rr = major + minor * math.cos(phi)
            row.append(len(verts))
            verts.append((rr * ca, rr * sa, minor * math.sin(phi)))
        rows.append(row)
    limit = len(rows) if closed else len(rows) - 1
    for i in range(limit):
        a = rows[i]
        b = rows[(i + 1) % len(rows)]
        for j in range(min_seg):
            k = (j + 1) % min_seg
            faces.append((a[j], a[k], b[k], b[j]))
    return verts, faces


def g_petal(length, width, curl, seg_u=4, seg_v=3):
    """沿 +Y 展开、向 +Z 卷起的叶片/花瓣面片（两端收圆，中段最宽）。"""
    verts = []
    faces = []
    grid = []
    for i in range(seg_u + 1):
        u = i / seg_u
        half = width * 0.5 * (0.45 + 0.55 * math.sin(math.pi * u) ** 0.6)
        row = []
        for j in range(seg_v + 1):
            v = j / seg_v - 0.5
            row.append(len(verts))
            verts.append((v * 2.0 * half, u * length, curl * (u ** 2) * length))
        grid.append(row)
    for i in range(seg_u):
        for j in range(seg_v):
            faces.append((grid[i][j], grid[i][j + 1], grid[i + 1][j + 1], grid[i + 1][j]))
    return verts, faces


def g_rod(p0, p1, r0, r1=None, seg=12):
    """两点之间的锥形圆柱。"""
    r1 = r0 if r1 is None else r1
    a = Vector(p0)
    b = Vector(p1)
    d = b - a
    length = d.length
    verts, faces = g_lathe([(0.0, 0.0), (r0, 0.0), (r1, length), (0.0, length)], seg)
    quat = Vector((0.0, 0.0, 1.0)).rotation_difference(d.normalized())
    m = quat.to_matrix()
    verts = [tuple(m @ Vector(v) + a) for v in verts]
    return verts, faces


# ─── 几何变换 ────────────────────────────────────────────────
def _map(geom, fn):
    return ([fn(v) for v in geom[0]], geom[1])


def x_move(geom, offset):
    ox, oy, oz = offset
    return _map(geom, lambda v: (v[0] + ox, v[1] + oy, v[2] + oz))


def x_rot(geom, axis, deg, pivot=(0.0, 0.0, 0.0)):
    m = Matrix.Rotation(math.radians(deg), 3, axis)
    px, py, pz = pivot
    return _map(geom, lambda v: tuple(
        m @ Vector((v[0] - px, v[1] - py, v[2] - pz)) + Vector((px, py, pz))))


def x_scale(geom, sx, sy=None, sz=None):
    sy = sx if sy is None else sy
    sz = sx if sz is None else sz
    return _map(geom, lambda v: (v[0] * sx, v[1] * sy, v[2] * sz))


# ─── 网格合并对象 ────────────────────────────────────────────
class Part:
    """把若干几何片段合并成一个对象，支持多材质槽与逐面平滑标记。"""

    def __init__(self, name):
        self.name = name
        self.verts = []
        self.faces = []
        self.face_mat = []
        self.face_smooth = []
        self.mats = []

    def _mat_index(self, material):
        if material is None:
            return 0
        if material not in self.mats:
            self.mats.append(material)
        return self.mats.index(material)

    def add(self, geom, material=None, smooth=True):
        verts, faces = geom
        base = len(self.verts)
        mi = self._mat_index(material)
        self.verts.extend(verts)
        for face in faces:
            self.faces.append(tuple(base + i for i in face))
            self.face_mat.append(mi)
            self.face_smooth.append(smooth)
        return self

    def build(self):
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata(self.verts, [], self.faces)
        mesh.validate(verbose=False)
        mesh.update()

        for material in self.mats:
            mesh.materials.append(material)
        for index, poly in enumerate(mesh.polygons):
            if index < len(self.face_mat):
                poly.material_index = self.face_mat[index]
                poly.use_smooth = self.face_smooth[index]

        bm = bmesh.new()
        bm.from_mesh(mesh)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.to_mesh(mesh)
        bm.free()

        obj = bpy.data.objects.new(self.name, mesh)
        bpy.context.collection.objects.link(obj)
        bpy.context.view_layer.objects.active = obj
        obj.select_set(True)
        return obj


def apply_modifier(obj, modifier_name):
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.modifier_apply(modifier=modifier_name)


def shade_smooth(obj):
    for poly in obj.data.polygons:
        poly.use_smooth = True


# ─── 地形与火山（与 02 一致） ────────────────────────────────
def build_planet(material):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=96, ring_count=64, radius=R)
    planet = bpy.context.object
    planet.name = "B612_Planet"
    planet.data.materials.append(material)

    relief = bpy.data.textures.new("B612_Relief", type='CLOUDS')
    relief.noise_scale = 1.8
    relief.noise_depth = 4
    mod = planet.modifiers.new("Relief", 'DISPLACE')
    mod.texture = relief
    mod.strength = 0.16
    mod.mid_level = 0.5
    apply_modifier(planet, "Relief")

    pinch = bpy.data.textures.new("B612_Pinch", type='VORONOI')
    pinch.noise_scale = 0.55
    mod2 = planet.modifiers.new("Pinch", 'DISPLACE')
    mod2.texture = pinch
    mod2.strength = 0.05
    mod2.mid_level = 0.5
    apply_modifier(planet, "Pinch")

    shade_smooth(planet)
    return planet


def volcano_profile(base_r, height, bottom=-0.55):
    return [
        (0.00 * base_r, bottom),
        (1.14 * base_r, bottom),
        (1.06 * base_r, bottom + 0.08 * height),
        (0.98 * base_r, bottom + 0.18 * height),
        (0.88 * base_r, bottom + 0.38 * height),
        (0.72 * base_r, bottom + 0.61 * height),
        (0.56 * base_r, bottom + 0.82 * height),
        (0.47 * base_r, bottom + 0.95 * height),
        (0.40 * base_r, bottom + 1.00 * height),
        (0.34 * base_r, bottom + 0.90 * height),
        (0.29 * base_r, bottom + 0.86 * height),
        (0.00 * base_r, bottom + 0.85 * height),
    ]


def build_volcano(name, base_r, height, el, az, rock_mat, lava_mat):
    obj = Part(name)
    obj.add(g_lathe(volcano_profile(base_r, height), 56), rock_mat)
    volcano = obj.build()
    place(volcano, el, az, base_offset=0.0)

    crater_z = -0.55 + 0.855 * height
    glow = Part(name + "_Glow")
    glow.add(g_lathe([(0.0, 0.0), (base_r * 0.27, 0.0),
                      (base_r * 0.27, 0.04), (0.0, 0.04)], 32), lava_mat, smooth=False)
    disc = glow.build()
    disc.parent = volcano
    disc.location = (0.0, 0.0, crater_z + 0.02)
    return volcano


# ─── 灯光 / 相机 / 渲染 ──────────────────────────────────────
def look_at(obj, target):
    direction = Vector(target) - obj.location
    obj.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()


def add_camera(name, location, target, lens=60.0):
    cam_data = bpy.data.cameras.new(name)
    cam_data.lens = lens
    cam = bpy.data.objects.new(name, cam_data)
    bpy.context.collection.objects.link(cam)
    cam.location = location
    look_at(cam, target)
    return cam


def setup_camera():
    cam = add_camera("Camera", (10.0, -29.0, 32.0), (0.0, 0.0, 0.0), 65.0)
    bpy.context.scene.camera = cam
    return cam


def setup_lights():
    bpy.ops.object.light_add(type='AREA', location=(22.0, -26.0, 30.0))
    key = bpy.context.object
    key.name = "Key_Warm"
    key.data.energy = 9000
    key.data.size = 28
    key.data.color = (1.0, 0.85, 0.68)
    look_at(key, (0.0, 0.0, 0.0))

    bpy.ops.object.light_add(type='AREA', location=(-26.0, 18.0, 14.0))
    fill = bpy.context.object
    fill.name = "Fill_Cool"
    fill.data.energy = 3500
    fill.data.size = 30
    fill.data.color = (0.58, 0.74, 1.0)
    look_at(fill, (0.0, 0.0, 0.0))

    bpy.ops.object.light_add(type='AREA', location=(0.0, 4.0, 34.0))
    top = bpy.context.object
    top.name = "Top_Soft"
    top.data.energy = 2500
    top.data.size = 24
    top.data.color = (1.0, 0.94, 0.86)
    look_at(top, (0.0, 0.0, 0.0))


def setup_world():
    scene = bpy.context.scene
    world = bpy.data.worlds.get("World") or bpy.data.worlds.new("World")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs[0].default_value = (0.012, 0.035, 0.065, 1.0)
        bg.inputs[1].default_value = 1.0


def setup_render(res=1000):
    scene = bpy.context.scene
    scene.render.resolution_x = res
    scene.render.resolution_y = res
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'PNG'
    for engine in ('BLENDER_EEVEE_NEXT', 'BLENDER_EEVEE', 'BLENDER_WORKBENCH'):
        try:
            scene.render.engine = engine
            break
        except Exception:
            continue


def render_to(filename, camera=None):
    os.makedirs(OUT_DIR, exist_ok=True)
    if camera is not None:
        bpy.context.scene.camera = camera
    path = os.path.join(OUT_DIR, filename)
    bpy.context.scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
    print("RENDER_OK", path)
    return path


def report():
    total = 0
    lines = []
    for obj in sorted(bpy.data.objects, key=lambda o: o.name):
        if obj.type == 'MESH':
            faces = len(obj.data.polygons)
            total += faces
            lines.append("%-22s %5d faces" % (obj.name, faces))
    print("FACE_REPORT\n" + "\n".join(lines))
    print("TOTAL_FACES", total)
    return total
