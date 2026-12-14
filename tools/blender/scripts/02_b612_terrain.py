# B612 · M2 地形
# 球体手捏起伏（两层位移）+ 三座带火山口的精模火山。
# 依赖：无（自带工具函数，幂等重建）
# 产出：out/b612_m2_terrain.png、out/b612_m2_terrain.blend
# 用法：node tools/blender/bridge.js exec-file tools/blender/scripts/02_b612_terrain.py

import bpy
import bmesh
import math
import os
from mathutils import Vector

R = 10.0
OUT_DIR = r"d:\GitHubprogram\bk\tools\blender\out"
Z_UP = Vector((0.0, 0.0, 1.0))


# ─── 基础工具 ────────────────────────────────────────────────
def clear_scene():
    for obj in list(bpy.data.objects):
        bpy.data.objects.remove(obj, do_unlink=True)
    for coll in (bpy.data.meshes, bpy.data.materials, bpy.data.lights,
                 bpy.data.cameras, bpy.data.textures):
        for block in list(coll):
            if block.users == 0:
                coll.remove(block)


def make_mat(name, rgb, rough=0.9, metal=0.0, alpha=1.0, emission=None, emit_strength=2.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = None
    for node in mat.node_tree.nodes:
        if node.type == 'BSDF_PRINCIPLED':
            bsdf = node
            break
    if bsdf is None:
        bsdf = mat.node_tree.nodes.new('ShaderNodeBsdfPrincipled')
        output = mat.node_tree.nodes.get('Material Output')
        if output is None:
            output = mat.node_tree.nodes.new('ShaderNodeOutputMaterial')
        mat.node_tree.links.new(bsdf.outputs[0], output.inputs[0])
    bsdf.inputs["Base Color"].default_value = (rgb[0], rgb[1], rgb[2], 1.0)
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = metal
    if alpha < 1.0:
        bsdf.inputs["Alpha"].default_value = alpha
        try:
            mat.blend_method = 'BLEND'
        except Exception:
            pass
    if emission is not None:
        for key in ("Emission Color", "Emission"):
            if key in bsdf.inputs:
                bsdf.inputs[key].default_value = (emission[0], emission[1], emission[2], 1.0)
                break
        if "Emission Strength" in bsdf.inputs:
            bsdf.inputs["Emission Strength"].default_value = emit_strength
    return mat


def on_sphere(el_deg, az_deg, radius=R):
    el = math.radians(el_deg)
    az = math.radians(az_deg)
    normal = Vector((
        math.cos(el) * math.sin(az),
        -math.cos(el) * math.cos(az),
        math.sin(el),
    )).normalized()
    return normal, normal * radius


def place(obj, el, az, base_offset=0.0, yaw_deg=0.0):
    normal, point = on_sphere(el, az)
    obj.location = point + normal * base_offset
    obj.rotation_euler = Z_UP.rotation_difference(normal).to_euler()
    if yaw_deg:
        obj.rotation_euler.rotate_axis('Z', math.radians(yaw_deg))
    return obj


def shade_smooth(obj):
    for poly in obj.data.polygons:
        poly.use_smooth = True


def lathe(name, profile, segments=48, smooth=True):
    """把剖面 [(r, z), ...] 绕 Z 轴旋转成网格。r=0 处生成极点。"""
    coords = []
    rings = []
    for radius, z in profile:
        if abs(radius) < 1e-6:
            rings.append(('pole', len(coords)))
            coords.append((0.0, 0.0, z))
        else:
            ring = []
            for i in range(segments):
                angle = 2.0 * math.pi * i / segments
                ring.append(len(coords))
                coords.append((radius * math.cos(angle), radius * math.sin(angle), z))
            rings.append(('ring', ring))

    faces = []
    for index in range(len(rings) - 1):
        kind_a, data_a = rings[index]
        kind_b, data_b = rings[index + 1]
        if kind_a == 'ring' and kind_b == 'ring':
            for i in range(segments):
                j = (i + 1) % segments
                faces.append((data_a[i], data_a[j], data_b[j], data_b[i]))
        elif kind_a == 'pole' and kind_b == 'ring':
            for i in range(segments):
                j = (i + 1) % segments
                faces.append((data_a, data_b[j], data_b[i]))
        elif kind_a == 'ring' and kind_b == 'pole':
            for i in range(segments):
                j = (i + 1) % segments
                faces.append((data_a[i], data_a[j], data_b))

    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(coords, [], faces)
    mesh.validate()
    mesh.update()

    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)

    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()

    if smooth:
        shade_smooth(obj)
    return obj


def apply_modifier(obj, modifier_name):
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.modifier_apply(modifier=modifier_name)


# ─── 球体 ────────────────────────────────────────────────────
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

    xs = [v.co.x for v in planet.data.vertices]
    ys = [v.co.y for v in planet.data.vertices]
    zs = [v.co.z for v in planet.data.vertices]
    spans = (max(xs) - min(xs), max(ys) - min(ys), max(zs) - min(zs))
    print("PLANET_SPANS", ["%.4f" % s for s in spans])
    print("PLANET_TRI", len(planet.data.loop_triangles) or len(planet.data.polygons))
    return planet


# ─── 火山 ────────────────────────────────────────────────────
def volcano_profile(base_r, height, bottom=-0.55):
    """从底部中心到火山口底的剖面。底部外扩成裙边，与球面自然衔接。"""
    return [
        (0.00 * base_r, bottom),
        (1.14 * base_r, bottom),                   # 裙边外扩
        (1.06 * base_r, bottom + 0.08 * height),
        (0.98 * base_r, bottom + 0.18 * height),
        (0.88 * base_r, bottom + 0.38 * height),
        (0.72 * base_r, bottom + 0.61 * height),
        (0.56 * base_r, bottom + 0.82 * height),
        (0.47 * base_r, bottom + 0.95 * height),
        (0.40 * base_r, bottom + 1.00 * height),   # 顶缘
        (0.34 * base_r, bottom + 0.90 * height),   # 口内壁
        (0.29 * base_r, bottom + 0.86 * height),   # 口底外缘
        (0.00 * base_r, bottom + 0.85 * height),   # 口底中心
    ]


def build_volcano(name, base_r, height, el, az, rock_mat, lava_mat):
    profile = volcano_profile(base_r, height)
    obj = lathe(name, profile, segments=56)
    obj.data.materials.append(rock_mat)
    shade_smooth(obj)

    place(obj, el, az, base_offset=0.0)

    # 火山口发光岩浆
    crater_z = -0.55 + 0.855 * height
    disc = lathe(name + "_Glow", [(0.0, 0.0), (base_r * 0.27, 0.0), (base_r * 0.27, 0.04), (0.0, 0.04)],
                 segments=32, smooth=False)
    disc.data.materials.append(lava_mat)
    disc.parent = obj
    disc.location = (0.0, 0.0, crater_z + 0.02)

    return obj


# ─── 相机 / 灯光 / 渲染 ──────────────────────────────────────
def look_at(obj, target):
    direction = Vector(target) - obj.location
    obj.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()


def setup_camera():
    bpy.ops.object.camera_add(location=(10.0, -29.0, 32.0))
    cam = bpy.context.object
    cam.name = "Camera"
    cam.data.lens = 65
    look_at(cam, (0.0, 0.0, 0.0))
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


def setup_render():
    scene = bpy.context.scene
    scene.render.resolution_x = 1000
    scene.render.resolution_y = 1000
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'PNG'
    for engine in ('BLENDER_EEVEE_NEXT', 'BLENDER_EEVEE', 'BLENDER_WORKBENCH'):
        try:
            scene.render.engine = engine
            break
        except Exception:
            continue


def render_to(filename):
    os.makedirs(OUT_DIR, exist_ok=True)
    path = os.path.join(OUT_DIR, filename)
    bpy.context.scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
    print("RENDER_OK", path)
    return path


# ─── 主流程 ──────────────────────────────────────────────────
def main():
    clear_scene()
    os.makedirs(OUT_DIR, exist_ok=True)

    m_sand = make_mat("Clay_Sand", (0.88, 0.64, 0.30), rough=0.92)
    m_rock = make_mat("Clay_VolcanoRock", (0.50, 0.43, 0.37), rough=0.95)
    m_lava = make_mat("Lava_Glow", (1.0, 0.48, 0.16), emission=(1.0, 0.42, 0.10), emit_strength=6.0)

    build_planet(m_sand)

    build_volcano("B612_Volcano_A", 2.0, 2.5, 66, 150, m_rock, m_lava)
    build_volcano("B612_Volcano_B", 2.3, 2.9, 72, 182, m_rock, m_lava)
    build_volcano("B612_Volcano_C", 1.6, 2.0, 60, 214, m_rock, m_lava)

    setup_camera()
    setup_lights()
    setup_world()
    setup_render()
    render_to("b612_m2_terrain.png")

    blend_path = os.path.join(OUT_DIR, "b612_m2_terrain.blend")
    bpy.ops.wm.save_as_mainfile(filepath=blend_path)

    print("SAVED", blend_path)
    print("OBJECTS", sorted(o.name for o in bpy.data.objects))
    total = 0
    for obj in bpy.data.objects:
        if obj.type == 'MESH':
            total += len(obj.data.polygons)
    print("TOTAL_FACES", total)


main()
