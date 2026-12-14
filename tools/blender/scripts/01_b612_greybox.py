# B612 · M1 灰盒
# 目的：验证球体比例、三火山剪影、各交互件方位与尺度。
# 幂等：每次先清空场景重建。
# 用法：node tools/blender/bridge.js exec-file tools/blender/scripts/01_b612_greybox.py

import bpy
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
    for coll in (bpy.data.meshes, bpy.data.materials, bpy.data.lights, bpy.data.cameras):
        for block in list(coll):
            if block.users == 0:
                coll.remove(block)


def make_mat(name, rgb, rough=0.9, metal=0.0, alpha=1.0, emission=None):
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
        try:
            bsdf.inputs["Emission Color"].default_value = (emission[0], emission[1], emission[2], 1.0)
            bsdf.inputs["Emission Strength"].default_value = 2.0
        except Exception:
            pass
    return mat


def on_sphere(el_deg, az_deg, radius=R):
    """仰角自赤道起算，方位角自 -Y（星球正前）起绕 +Z 逆时针。返回(法线, 球面点)。"""
    el = math.radians(el_deg)
    az = math.radians(az_deg)
    normal = Vector((
        math.cos(el) * math.sin(az),
        -math.cos(el) * math.cos(az),
        math.sin(el),
    )).normalized()
    return normal, normal * radius


def orient(obj, normal):
    obj.rotation_euler = Z_UP.rotation_difference(normal).to_euler()


def place(obj, el, az, base_offset=0.0):
    normal, point = on_sphere(el, az)
    obj.location = point + normal * base_offset
    orient(obj, normal)
    return obj


# ─── 部件 ────────────────────────────────────────────────────
def add_planet(mat):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=32, radius=R)
    obj = bpy.context.object
    obj.name = "B612_Planet"
    obj.data.materials.append(mat)
    bpy.ops.object.shade_smooth()
    return obj


def add_volcano(name, base_r, height, el, az, mat, mouth_mat):
    bpy.ops.mesh.primitive_cone_add(vertices=32, radius1=base_r, radius2=base_r * 0.34, depth=height)
    obj = bpy.context.object
    obj.name = name
    obj.data.materials.append(mat)
    place(obj, el, az, base_offset=height * 0.42)
    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=base_r * 0.30, depth=0.25)
    mouth = bpy.context.object
    mouth.name = name + "_Mouth"
    mouth.data.materials.append(mouth_mat)
    place(mouth, el, az, base_offset=height * 0.42 + height * 0.46)
    return obj


def add_cylinder(name, radius, height, el, az, mat, lift=0.0):
    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=radius, depth=height)
    obj = bpy.context.object
    obj.name = name
    obj.data.materials.append(mat)
    place(obj, el, az, base_offset=height * 0.5 + lift)
    return obj


def add_cube(name, sx, sy, sz, el, az, mat, lift=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1.0)
    obj = bpy.context.object
    obj.name = name
    obj.scale = (sx, sy, sz)
    obj.data.materials.append(mat)
    place(obj, el, az, base_offset=sz * 0.5 + lift)
    return obj


def add_dome(name, radius, el, az, mat):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=16, radius=radius)
    obj = bpy.context.object
    obj.name = name
    obj.data.materials.append(mat)
    place(obj, el, az, base_offset=radius * 0.9)
    bpy.ops.object.shade_smooth()
    return obj


# ─── 相机与灯光 ──────────────────────────────────────────────
def look_at(obj, target):
    direction = Vector(target) - obj.location
    obj.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()


def setup_camera():
    bpy.ops.object.camera_add(location=(11.0, -33.0, 27.0))
    cam = bpy.context.object
    cam.name = "Camera"
    cam.data.lens = 58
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


# ─── 主流程 ──────────────────────────────────────────────────
def main():
    clear_scene()
    os.makedirs(OUT_DIR, exist_ok=True)

    m_sand = make_mat("Clay_Sand", (0.86, 0.62, 0.28))
    m_rock = make_mat("Clay_VolcanoRock", (0.47, 0.40, 0.35))
    m_lava = make_mat("Lava_Glow", (1.0, 0.45, 0.15), emission=(1.0, 0.42, 0.12))
    m_red = make_mat("Block_Rose", (0.74, 0.10, 0.14))
    m_green = make_mat("Block_Sprout", (0.30, 0.52, 0.22))
    m_wood = make_mat("Block_Wood", (0.66, 0.46, 0.30))
    m_cloth = make_mat("Block_Cloth", (0.92, 0.84, 0.76))
    m_metal = make_mat("Block_Metal", (0.45, 0.50, 0.55), rough=0.5, metal=0.6)
    m_glass = make_mat("Block_Glass", (0.85, 0.92, 1.0), rough=0.08, alpha=0.18)
    m_can = make_mat("Block_Can", (0.55, 0.60, 0.60))

    add_planet(m_sand)

    # 三座火山：球顶后方，高低错落（仰角压到 34-42，让剪影露出更多）
    add_volcano("B612_Volcano_A", 3.0, 3.6, 38, 158, m_rock, m_lava)
    add_volcano("B612_Volcano_B", 3.4, 4.2, 44, 182, m_rock, m_lava)
    add_volcano("B612_Volcano_C", 2.5, 2.9, 35, 206, m_rock, m_lava)

    # 玫瑰 + 玻璃罩（正面中央偏上，视觉中心）
    add_cylinder("Block_RoseStem", 0.26, 1.7, 52, 0, m_red)
    add_dome("Block_RoseDome", 1.25, 52, 0, m_glass)

    # 躺椅（玫瑰左侧）
    add_cube("Block_Chair", 1.10, 0.70, 1.20, 50, -34, m_wood)

    # 浇水壶（玫瑰右侧）
    add_cube("Block_WateringCan", 0.65, 0.65, 0.65, 49, 27, m_can)

    # 两片挡风屏（玫瑰下方左右）
    add_cube("Block_Windbreak_L", 1.50, 0.08, 1.30, 32, -21, m_cloth)
    add_cube("Block_Windbreak_R", 1.50, 0.08, 1.30, 30, 30, m_cloth)

    # 望远镜（右侧中部）
    add_cylinder("Block_Telescope", 0.14, 2.0, 42, 78, m_metal)

    # 猴面包树苗（前方偏右）
    add_cube("Block_BaobabSprout", 0.60, 0.60, 1.30, 26, 13, m_green)

    setup_camera()
    setup_lights()
    setup_world()
    setup_render()

    path = os.path.join(OUT_DIR, "b612_m1_greybox.png")
    bpy.context.scene.render.filepath = path
    bpy.ops.render.render(write_still=True)

    names = sorted(o.name for o in bpy.data.objects)
    print("RENDER_OK", path)
    print("OBJECT_COUNT", len(names))
    print("OBJECTS", names)


main()
