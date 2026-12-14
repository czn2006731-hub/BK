# B612 · M3 主体道具
# 玫瑰 / 花盆 / 玻璃罩 / 躺椅 / 浇水壶 / 挡风屏 ×2 / 望远镜 / 猴面包树苗 / 石块 / 草簇
# 依赖：b612_lib.py（同目录）
# 产出：out/b612_m3_props.png（全景）、b612_m3_cluster.png（道具群）、
#       b612_m3_rose.png（玫瑰近景）、b612_m3_telescope.png（望远镜近景）、b612_m3_props.blend
# 用法：node tools/blender/bridge.js exec-file tools/blender/scripts/03_b612_props.py

import sys
import math
import importlib

SCRIPTS_DIR = r"d:\GitHubprogram\bk\tools\blender\scripts"
if SCRIPTS_DIR not in sys.path:
    sys.path.insert(0, SCRIPTS_DIR)

import b612_lib
importlib.reload(b612_lib)
from b612_lib import *  # noqa: E402,F401,F403


# ─── 材质 ────────────────────────────────────────────────────
def build_materials():
    return {
        'sand': make_mat("Clay_Sand", "#E3A855", rough=0.92),
        'rock': make_mat("Clay_VolcanoRock", "#8C7A6B", rough=0.95),
        'lava': make_mat("Lava_Glow", "#FF8A3D", rough=0.55,
                         emit="#FF8A3D", emit_strength=12.0),
        'rose': make_mat("Clay_Rose", "#C8232C", rough=0.85),
        'leaf': make_mat("Clay_Leaf", "#6E8F4A", rough=0.88),
        'clay': make_mat("Clay_Pot", "#C98A63", rough=0.93),
        'soil': make_mat("Clay_Soil", "#5C4632", rough=0.98),
        'wood': make_mat("Clay_Wood", "#A9764F", rough=0.9),
        'cloth': make_mat("Clay_Cloth", "#F0DCC8", rough=0.95),
        'pink': make_mat("Clay_ClothPink", "#E4A69A", rough=0.95),
        'blue': make_mat("Clay_MetalBlue", "#7C93A6", rough=0.6, metal=0.15),
        'brass': make_mat("Clay_Brass", "#C2A05A", rough=0.45, metal=0.45),
        'glass': make_mat("Glass_Dome", "#EAF4FF", rough=0.06, alpha=0.22,
                          transmission=0.9, ior=1.45),
    }


# ─── 玫瑰 ────────────────────────────────────────────────────
def build_rose_pot(M):
    part = Part("RosePot")
    part.add(g_lathe([
        (0.000, 0.000), (0.150, 0.000), (0.165, 0.022), (0.200, 0.250),
        (0.228, 0.330), (0.228, 0.372), (0.202, 0.372), (0.180, 0.330),
        (0.150, 0.250), (0.118, 0.090), (0.000, 0.090),
    ], 32), M['clay'])
    part.add(g_lathe([(0.0, 0.300), (0.186, 0.300),
                      (0.186, 0.342), (0.0, 0.342)], 28), M['soil'])
    return part.build()


POT_SOIL_TOP = 0.30


def build_rose(M):
    part = Part("Rose")

    # 花茎
    part.add(g_lathe([(0.0, 0.0), (0.030, 0.0), (0.026, 0.30),
                      (0.022, 0.55), (0.020, 0.66), (0.0, 0.66)], 14), M['leaf'])

    # 三片叶：抬起、外展、错开方位
    for height, azimuth, length, width, curl, tilt in (
            (0.22, 40.0, 0.20, 0.078, 0.50, 26.0),
            (0.34, 168.0, 0.19, 0.072, 0.55, 30.0),
            (0.46, 286.0, 0.17, 0.066, 0.48, 22.0)):
        leaf = g_petal(length, width, curl, 4, 3)
        leaf = x_rot(leaf, 'X', tilt)
        leaf = x_move(leaf, (0.0, 0.018, 0.0))
        leaf = x_rot(leaf, 'Z', azimuth)
        part.add(x_move(leaf, (0.0, 0.0, height)), M['leaf'])

    # 花头：四层花瓣由外向内收拢
    head_z = 0.66
    for count, base_r, length, width, curl, tilt, twist in (
            (9, 0.030, 0.185, 0.115, 0.40, 22.0, 0.0),
            (7, 0.022, 0.150, 0.098, 0.45, 44.0, 22.0),
            (6, 0.014, 0.118, 0.078, 0.50, 66.0, 41.0),
            (4, 0.008, 0.088, 0.058, 0.55, 82.0, 60.0),
            (3, 0.005, 0.058, 0.042, 0.62, 92.0, 30.0)):
        for i in range(count):
            petal = g_petal(length, width, curl, 4, 3)
            petal = x_rot(petal, 'X', tilt)
            petal = x_move(petal, (0.0, base_r, 0.0))
            petal = x_rot(petal, 'Z', 360.0 * i / count + twist)
            part.add(x_move(petal, (0.0, 0.0, head_z)), M['rose'])

    part.add(x_move(g_sphere(0.046, 16, 10), (0.0, 0.0, head_z)), M['rose'])
    return part.build()


def build_rose_dome(M):
    part = Part("RoseDome")
    part.add(g_lathe([
        (0.462, 0.055), (0.458, 0.120), (0.452, 0.600), (0.440, 0.800),
        (0.408, 0.950), (0.348, 1.070), (0.240, 1.160), (0.120, 1.205),
        (0.000, 1.215),
    ], 44), M['glass'])
    # 陶土底圈
    part.add(g_lathe([(0.397, 0.000), (0.470, 0.000),
                      (0.470, 0.058), (0.397, 0.058)], 44), M['clay'], smooth=False)
    return part.build()


# ─── 躺椅 ────────────────────────────────────────────────────
def build_chair(M):
    part = Part("Chair")
    W, D, seat_h = 0.62, 0.56, 0.34

    for sx in (-1, 1):
        for sy in (-1, 1):
            part.add(g_box(0.055, 0.055, seat_h,
                           (sx * 0.26, sy * 0.20, seat_h * 0.5)), M['wood'], smooth=False)
    for sx in (-1, 1):
        part.add(g_box(0.045, D, 0.05, (sx * 0.285, 0.0, seat_h)), M['wood'], smooth=False)

    # 坐面条板：浅米 / 粉 交替，读作条纹布
    for i in range(5):
        y = -0.20 + i * 0.10
        mat = M['cloth'] if i % 2 == 0 else M['pink']
        part.add(g_box(W, 0.088, 0.045, (0.0, y, seat_h + 0.035)), mat, smooth=False)

    # 靠背：绕坐面后缘向后倾 22°
    for i in range(4):
        z = seat_h + 0.09 + i * 0.115
        mat = M['cloth'] if i % 2 == 0 else M['pink']
        slat = g_box(W, 0.075, 0.100, (0.0, 0.255, z))
        slat = x_rot(slat, 'X', -22.0, pivot=(0.0, 0.24, seat_h + 0.06))
        part.add(slat, mat, smooth=False)

    # 扶手
    for sx in (-1, 1):
        part.add(g_box(0.045, 0.42, 0.045, (sx * 0.305, 0.02, seat_h + 0.22)),
                 M['wood'], smooth=False)
        part.add(g_box(0.045, 0.045, 0.22, (sx * 0.305, 0.21, seat_h + 0.11)),
                 M['wood'], smooth=False)
    return part.build()


# ─── 浇水壶 ──────────────────────────────────────────────────
def build_can(M):
    part = Part("WateringCan")
    part.add(g_lathe([
        (0.000, 0.000), (0.130, 0.000), (0.145, 0.016), (0.150, 0.060),
        (0.148, 0.200), (0.140, 0.234), (0.120, 0.252), (0.000, 0.252),
    ], 24), M['blue'])
    # 壶嘴
    part.add(g_rod((0.0, 0.115, 0.060), (0.0, 0.470, 0.300), 0.046, 0.017, 14), M['blue'])
    # 提手（立起的半环，沿前后方向）
    handle = g_torus(0.118, 0.020, 18, 8, arc=math.pi, closed=False)
    handle = x_rot(handle, 'X', 90.0)
    handle = x_rot(handle, 'Z', 90.0)
    part.add(x_move(handle, (0.0, -0.020, 0.244)), M['blue'])
    return part.build()


# ─── 挡风屏 ──────────────────────────────────────────────────
def build_windbreak(name, M, width=1.35, height=1.25):
    part = Part(name)
    for sx in (-1, 1):
        part.add(x_move(g_cyl(0.042, 0.034, height, 12), (sx * width * 0.5, 0.0, 0.0))
                 , M['wood'])
    part.add(g_box(width * 0.96, 0.022, height * 0.78, (0.0, 0.012, height * 0.52)),
             M['cloth'], smooth=False)
    for i in range(3):
        part.add(g_box(width * 0.96, 0.030, 0.085,
                       (0.0, 0.012, height * 0.30 + i * 0.28)), M['pink'], smooth=False)
    return part.build()


# ─── 望远镜 ──────────────────────────────────────────────────
def build_telescope(M):
    part = Part("Telescope")
    apex = (0.0, 0.0, 0.82)
    for i in range(3):
        a = math.radians(90.0 + 120.0 * i)
        foot = (0.34 * math.cos(a), 0.34 * math.sin(a), 0.0)
        part.add(g_rod(foot, apex, 0.030, 0.022, 10), M['wood'])

    part.add(x_move(g_sphere(0.060, 16, 10), apex), M['brass'])

    # 镜筒朝上坡抬起（局部 -Y 为上坡），玩家从下坡一侧看目镜
    tilt = math.radians(58.0)
    direction = Vector((0.0, -math.cos(tilt), math.sin(tilt)))
    base = Vector(apex) - direction * 0.20
    part.add(g_rod(tuple(base), tuple(base + direction * 0.46), 0.058, 0.064, 20), M['brass'])
    part.add(g_rod(tuple(base + direction * 0.44), tuple(base + direction * 0.62),
                   0.080, 0.078, 20), M['wood'])
    part.add(g_rod(tuple(base - direction * 0.12), tuple(base - direction * 0.05),
                   0.030, 0.036, 12), M['wood'])
    for t in (0.08, 0.32):
        ring = g_rod(tuple(base + direction * t), tuple(base + direction * (t + 0.028)),
                     0.070, 0.070, 16)
        part.add(ring, M['wood'])
    return part.build()


# ─── 猴面包树苗 ──────────────────────────────────────────────
def build_baobab(M):
    part = Part("BaobabSprout")
    bulb = x_scale(g_sphere(0.130, 20, 12), 1.0, 1.0, 1.25)
    part.add(x_move(bulb, (0.0, 0.0, 0.128)), M['clay'])
    part.add(g_lathe([(0.0, 0.215), (0.048, 0.215), (0.036, 0.400), (0.0, 0.400)], 12),
             M['wood'])
    for i in range(5):
        leaf = g_petal(0.225, 0.115, 0.28, 4, 3)
        leaf = x_rot(leaf, 'X', 32.0)
        leaf = x_move(leaf, (0.0, 0.020, 0.0))
        leaf = x_rot(leaf, 'Z', 72.0 * i + 18.0)
        part.add(x_move(leaf, (0.0, 0.0, 0.380)), M['leaf'])
    return part.build()


# ─── 石块与草簇 ──────────────────────────────────────────────
def build_rock(name, size, seed, M):
    random.seed(seed)
    verts, faces = g_sphere(size, 14, 9)
    jitter = 0.20
    baked = []
    for v in verts:
        baked.append((v[0] * (1.0 + random.uniform(-jitter, jitter)),
                      v[1] * (1.0 + random.uniform(-jitter, jitter)),
                      v[2] * (0.62 + random.uniform(-jitter, jitter) * 0.45)))
    lowest = min(v[2] for v in baked)
    part = Part(name)
    part.add(([(v[0], v[1], v[2] - lowest) for v in baked], faces), M['rock'])
    return part.build()


def build_grass(name, scale, seed, M):
    random.seed(seed)
    part = Part(name)
    for i in range(4):
        blade = g_petal(0.17 * scale, 0.022 * scale, 0.95, 4, 1)
        blade = x_rot(blade, 'X', 72.0 + random.uniform(-8.0, 8.0))
        blade = x_rot(blade, 'Z', 90.0 * i + random.uniform(-28.0, 28.0))
        part.add(x_move(blade, (0.0, 0.0, 0.004)), M['leaf'])
    return part.build()


# ─── 贴地吸附 ────────────────────────────────────────────────
def surface_offset(planet, el, az, extra=0.0):
    """沿球面法线射线求实际地表半径，返回相对 R 的基准偏移。"""
    normal, _ = on_sphere(el, az)
    hit, location, _, _ = planet.ray_cast(Vector((0.0, 0.0, 0.0)), normal)
    if not hit:
        return extra
    return location.length - R + extra


# ─── 主流程 ──────────────────────────────────────────────────
def main():
    clear_scene()
    os.makedirs(OUT_DIR, exist_ok=True)
    M = build_materials()

    planet = build_planet(M['sand'])
    build_volcano("B612_Volcano_A", 2.0, 2.2, 55, 138, M['rock'], M['lava'])
    build_volcano("B612_Volcano_B", 2.3, 3.1, 68, 182, M['rock'], M['lava'])
    build_volcano("B612_Volcano_C", 1.6, 1.8, 52, 224, M['rock'], M['lava'])

    # 玫瑰组：同一点位，花盆托着玫瑰，玻璃罩独立
    el, az = 52.0, 0.0
    base = surface_offset(planet, el, az, -0.012)
    place(build_rose_pot(M), el, az, base)
    place(build_rose(M), el, az, base + POT_SOIL_TOP)
    place(build_rose_dome(M), el, az, base)

    place(build_chair(M), 50.0, -34.0, surface_offset(planet, 50.0, -34.0, -0.020), yaw_deg=180.0)
    place(build_can(M), 49.0, 27.0, surface_offset(planet, 49.0, 27.0, -0.010), yaw_deg=-24.0)

    for name, e, a in (("Windbreak_L", 32.0, -21.0), ("Windbreak_R", 30.0, 30.0)):
        place(build_windbreak(name, M), e, a, surface_offset(planet, e, a, -0.050))

    place(build_telescope(M), 42.0, 78.0, surface_offset(planet, 42.0, 78.0, -0.040), yaw_deg=24.0)
    place(build_baobab(M), 26.0, 13.0, surface_offset(planet, 26.0, 13.0, -0.015), yaw_deg=-12.0)

    rocks = ((0.28, 22.0, -8.0, 11), (0.20, 18.0, 45.0, 12), (0.34, 35.0, -55.0, 13),
             (0.16, 15.0, 60.0, 14), (0.24, 28.0, -70.0, 15))
    for index, (size, e, a, seed) in enumerate(rocks, start=1):
        place(build_rock("Rock_%02d" % index, size, seed, M), e, a,
              surface_offset(planet, e, a, -0.045), yaw_deg=seed * 7.0)

    grasses = ((1.0, 24.0, -16.0, 21), (0.9, 20.0, 38.0, 22), (1.1, 38.0, -46.0, 23),
               (0.85, 14.0, 52.0, 24), (1.05, 30.0, -62.0, 25), (0.95, 44.0, 20.0, 26))
    for index, (scale, e, a, seed) in enumerate(grasses, start=1):
        place(build_grass("Grass_%02d" % index, scale, seed, M), e, a,
              surface_offset(planet, e, a, -0.010), yaw_deg=seed * 13.0)

    setup_lights()
    setup_world()
    setup_render(1000)

    wide = setup_camera()
    cluster = add_camera("Cam_Cluster", (2.0, -18.0, 14.0), (1.0, -6.5, 7.0), 55.0)

    details = (
        ("b612_m3_rose.png", "Cam_Rose", (0.9, -9.6, 8.6), (0.0, -6.15, 8.30), 70.0),
        ("b612_m3_chair.png", "Cam_Chair", (-3.2, -9.6, 8.0), (-3.60, -5.33, 7.95), 80.0),
        ("b612_m3_can.png", "Cam_Can", (3.3, -9.9, 7.9), (2.98, -5.85, 7.70), 80.0),
        ("b612_m3_windbreak.png", "Cam_Windbreak", (-1.0, -11.2, 6.6), (-3.04, -7.92, 5.60), 58.0),
        ("b612_m3_telescope.png", "Cam_Telescope", (4.9, -5.0, 8.4), (7.27, -1.55, 7.15), 80.0),
        ("b612_m3_baobab.png", "Cam_Baobab", (2.6, -12.4, 4.8), (2.02, -8.76, 4.65), 80.0),
    )
    cams = [(name, add_camera(cam_name, loc, target, lens))
            for name, cam_name, loc, target, lens in details]

    render_to("b612_m3_props.png", wide)
    render_to("b612_m3_cluster.png", cluster)
    for name, cam in cams:
        render_to(name, cam)

    blend_path = os.path.join(OUT_DIR, "b612_m3_props.blend")
    bpy.ops.wm.save_as_mainfile(filepath=blend_path)
    print("SAVED", blend_path)
    print("OBJECTS", sorted(o.name for o in bpy.data.objects))
    report()


main()
