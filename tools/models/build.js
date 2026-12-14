// 《小王子》3D 资产管线 · 模型构建入口
// 运行：node tools/models/build.js
// 产物：frontend-clean/assets/models/*.glb + manifest.json
// 风格：黏土手办（clay figurine），造型取自 photo/ 参考图；Y 轴向上、-Z 为正面、单位米。
'use strict';

const path = require('path');
const G = require('./geometry');
const { writeGLB } = require('./glb');

const OUT_DIR = path.resolve(__dirname, '../../frontend-clean/assets/models');

/** sRGB 十六进制转 glTF 线性色 */
function linear(hex) {
    const value = hex.replace('#', '');
    const srgb = [0, 2, 4].map(offset => parseInt(value.substr(offset, 2), 16) / 255);
    return srgb.map(c => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)));
}

// 黏土材质板：粗糙度高、金属度为 0，靠色块和体积表达
const MATERIALS = {
    suit: { name: 'clay_suit_green', color: linear('#7CB05A'), roughness: 0.9 },
    suitDark: { name: 'clay_trouser_green', color: linear('#6A9C4C'), roughness: 0.9 },
    gold: { name: 'clay_gold', color: linear('#E8B23C'), roughness: 0.82 },
    skin: { name: 'clay_skin', color: linear('#F3D2B3'), roughness: 0.88 },
    blush: { name: 'clay_blush', color: linear('#E0938F'), roughness: 0.9 },
    dark: { name: 'clay_dark', color: linear('#2E2A28'), roughness: 0.7 },
    rose: { name: 'clay_rose_red', color: linear('#C7323F'), roughness: 0.85 },
    roseDeep: { name: 'clay_rose_deep', color: linear('#A42733'), roughness: 0.85 },
    stem: { name: 'clay_stem_green', color: linear('#4E8B3E'), roughness: 0.9 },
    sand: { name: 'clay_sand_yellow', color: linear('#E0C274'), roughness: 0.95 },
    rock: { name: 'clay_rock_grey', color: linear('#8D7F6C'), roughness: 0.95 },
    fox: { name: 'clay_fox_orange', color: linear('#D96A2B'), roughness: 0.9 },
    cream: { name: 'clay_cream', color: linear('#F4E9D8'), roughness: 0.9 },
    wood: { name: 'clay_wood_brown', color: linear('#8A5A38'), roughness: 0.92 },
    stone: { name: 'clay_stone', color: linear('#9A9488'), roughness: 0.95 },
    lava: { name: 'clay_lava', color: linear('#E85B25'), roughness: 0.6, emissive: [0.55, 0.12, 0.02] },
    metal: { name: 'clay_metal', color: linear('#9FA6AD'), metallic: 0.65, roughness: 0.34 },
    glass: { name: 'clay_glass', color: linear('#CFE9EC'), roughness: 0.08, alpha: 0.2, doubleSided: true },
    jacket: { name: 'clay_pilot_brown', color: linear('#8C6547'), roughness: 0.9 },
    scarfRed: { name: 'clay_scarf_red', color: linear('#B23A34'), roughness: 0.88 },
    snake: { name: 'clay_snake_olive', color: linear('#C8B24A'), roughness: 0.86 },
    white: { name: 'clay_white', color: linear('#F5F2EA'), roughness: 0.9 }
};

// ─── 组装工具 ────────────────────────────────────────────────

/**
 * 创建装配器：收集带材质的零件，最后按材质合并成 primitive。
 */
function createAssembler() {
    const buckets = new Map();
    return {
        /**
         * 添加零件。
         * @param {string} materialKey MATERIALS 键
         * @param {object} primitive geometry.js 图元
         * @param {object} [t] 变换 {pos,rot,scale}
         * @param {number} [clay] 黏土扰动幅度，0 表示不扰动
         */
        add(materialKey, primitive, t, clay) {
            const placed = G.transformPart(primitive, t);
            if (clay) G.jitter(placed, clay);
            if (!buckets.has(materialKey)) buckets.set(materialKey, []);
            buckets.get(materialKey).push(placed);
        },
        /** 输出 GLB 所需的 primitives 数组 */
        build() {
            const primitives = [];
            for (const [materialKey, parts] of buckets) {
                const merged = G.mergeParts(parts);
                primitives.push({
                    material: MATERIALS[materialKey],
                    positions: merged.positions,
                    normals: G.computeNormals(merged),
                    indices: merged.indices
                });
            }
            return primitives;
        }
    };
}

/** 镜像左右件（x 取反） */
function mirror(primitive) {
    return G.transformPart(primitive, { scale: [-1, 1, 1] });
}

// ─── 模型 1：小王子（可玩角色，1.55m） ────────────────────────
function buildLittlePrince() {
    const A = createAssembler();

    // 靴子与腿
    for (const side of [-1, 1]) {
        A.add('dark', G.sphere(0.082, 18, 12), { pos: [side * 0.085, 0.06, -0.02], scale: [1, 0.78, 1.4] }, 0.004);
        A.add('suitDark', G.lathe([[0.062, 0], [0.06, 0.16], [0.055, 0.32]], 16), { pos: [side * 0.085, 0.09, 0] }, 0.004);
    }

    // 连体衣：A 字下摆，黏土褶皱靠扰动
    A.add('suit', G.lathe([
        [0.20, 0.34], [0.215, 0.42], [0.205, 0.55], [0.185, 0.72],
        [0.165, 0.88], [0.148, 1.0], [0.125, 1.06]
    ], 40), null, 0.005);

    // 手臂（微弯）+ 手：肩点外移，避免埋进躯干
    for (const side of [-1, 1]) {
        A.add('suit', G.tube([
            [side * 0.155, 0.98, 0],
            [side * 0.245, 0.79, -0.03],
            [side * 0.272, 0.60, -0.06]
        ], 0.055, 12), null, 0.004);
        A.add('skin', G.sphere(0.052, 16, 12), { pos: [side * 0.275, 0.565, -0.065], scale: [1, 1.1, 0.9] }, 0.003);
    }

    // 围巾：颈环 + 被风吹向侧后方的飘带（参考图关键剪影，避开面部）
    A.add('gold', G.torus(0.115, 0.038, 36, 12), { pos: [0, 1.06, 0], rot: [Math.PI / 2, 0, 0] }, 0.004);
    A.add('gold', G.tube([
        [0.02, 1.02, 0.13], [0.10, 1.05, 0.22], [0.18, 1.10, 0.27],
        [0.27, 1.07, 0.31], [0.36, 1.00, 0.30], [0.44, 0.97, 0.27]
    ], 0.05, 10), { scale: [1, 0.5, 1] }, 0.003);

    // 头
    A.add('skin', G.sphere(0.185, 32, 22), { pos: [0, 1.235, 0], scale: [1, 0.98, 0.96] }, 0.003);
    // 眼睛、腮红、鼻
    for (const side of [-1, 1]) {
        A.add('dark', G.sphere(0.021, 12, 10), { pos: [side * 0.068, 1.255, -0.163] });
        A.add('blush', G.sphere(0.032, 12, 10), { pos: [side * 0.108, 1.205, -0.135], scale: [1, 0.62, 0.35] });
        A.add('skin', G.sphere(0.038, 12, 10), { pos: [side * 0.175, 1.23, 0.01], scale: [0.5, 1, 0.7] });
    }
    A.add('skin', G.sphere(0.024, 12, 10), { pos: [0, 1.222, -0.184], scale: [1, 0.9, 0.8] });

    // 头发：外圈大尖簇 + 内圈补缝小尖簇，避免露头皮
    const hairCount = 11;
    for (let i = 0; i < hairCount; i++) {
        const angle = (i / hairCount) * G.TAU;
        const radius = 0.108 + 0.030 * Math.abs(Math.cos(i * 2.3));
        const height = 0.10 + 0.07 * Math.abs(Math.sin(i * 1.7));
        A.add('gold', G.cone(0.058, height, 12), {
            pos: [Math.cos(angle) * radius, 1.352, Math.sin(angle) * radius],
            rot: [Math.sin(angle) * 0.86, 0, -Math.cos(angle) * 0.86]
        }, 0.003);
    }
    for (let i = 0; i < 9; i++) {
        const angle = (i / 9) * G.TAU + 0.31;
        A.add('gold', G.cone(0.052, 0.10, 10), {
            pos: [Math.cos(angle) * 0.152, 1.302, Math.sin(angle) * 0.152],
            rot: [Math.sin(angle) * 1.05, 0, -Math.cos(angle) * 1.05]
        }, 0.003);
    }
    A.add('gold', G.cone(0.062, 0.175, 12), { pos: [0, 1.425, 0], rot: [0.12, 0, -0.08] }, 0.004);

    return { name: 'little_prince', primitives: A.build() };
}

// ─── 模型 2：玫瑰（含玻璃罩） ────────────────────────────────
function buildRose() {
    const A = createAssembler();

    // 弯曲花茎
    A.add('stem', G.tube([
        [0, 0, 0], [0.012, 0.10, 0.008], [0.035, 0.20, 0.02], [0.05, 0.29, 0.03]
    ], 0.016, 10), null, 0.002);

    // 叶片：压扁的椭球，带叶脉起伏
    A.add('stem', G.sphere(0.075, 18, 12), { pos: [0.075, 0.17, 0.03], scale: [1, 0.14, 0.52], rot: [0, 0.5, 0.55] }, 0.006);
    A.add('stem', G.sphere(0.06, 16, 12), { pos: [-0.045, 0.12, 0.02], scale: [1, 0.14, 0.5], rot: [0, -0.6, -0.6] }, 0.005);

    // 花瓣：三层同心，逐层外翻
    const petalProfile = [[0.018, 0], [0.055, 0.015], [0.072, 0.05], [0.055, 0.095], [0, 0.12]];
    for (let ring = 0; ring < 3; ring++) {
        const count = 5;
        const tilt = 0.38 + ring * 0.30;
        const ringRadius = 0.022 + ring * 0.016;
        const yBase = 0.285 + ring * 0.032;
        for (let i = 0; i < count; i++) {
            const angle = (i / count) * G.TAU + ring * 0.55;
            const petal = G.lathe(petalProfile, 14);
            A.add(ring === 0 ? 'roseDeep' : 'rose', petal, {
                pos: [0.05 + Math.cos(angle) * ringRadius, yBase, 0.03 + Math.sin(angle) * ringRadius],
                rot: [tilt * Math.sin(angle), -angle, -tilt * Math.cos(angle)],
                scale: [1, 1 - ring * 0.08, 1]
            }, 0.003);
        }
    }
    A.add('roseDeep', G.sphere(0.028, 14, 10), { pos: [0.05, 0.375, 0.03], scale: [1, 0.8, 1] }, 0.002);

    // 玻璃罩（可透明，Godot 导入后建议改为透明材质）
    A.add('glass', G.domeShell(0.34, 0.01, 44, 18), { pos: [0.03, 0, 0.02] });

    return { name: 'rose_glass_dome', primitives: A.build() };
}

// ─── 模型 3：狐狸（坐姿） ────────────────────────────────────
function buildFox() {
    const A = createAssembler();

    // 躯干（坐姿，后身下沉）
    A.add('fox', G.sphere(0.19, 30, 22), { pos: [0, 0.34, 0.03], scale: [1, 1.22, 0.95] }, 0.006);
    // 胸口奶油色：只从躯干前方鼓出，避免整球与表面交错形成穿插环
    A.add('cream', G.sphere(0.120, 22, 16), { pos: [0, 0.40, -0.145], scale: [0.78, 0.95, 0.36] }, 0.004);
    // 头
    A.add('fox', G.sphere(0.148, 30, 22), { pos: [0, 0.66, -0.03], scale: [1.02, 0.98, 1.04] }, 0.004);
    // 吻部：锥体基座埋在头内，尖端朝前
    A.add('cream', G.cone(0.062, 0.15, 16), { pos: [0, 0.635, -0.115], rot: [-Math.PI / 2, 0, 0] }, 0.003);
    A.add('dark', G.sphere(0.021, 12, 10), { pos: [0, 0.638, -0.263] });
    for (const side of [-1, 1]) {
        A.add('dark', G.sphere(0.019, 12, 10), { pos: [side * 0.062, 0.700, -0.135] });
    }

    for (const side of [-1, 1]) {
        // 耳朵：外层皮毛 + 内耳奶油色（内耳基座埋入，尖端露出）
        A.add('fox', G.cone(0.055, 0.17, 14), { pos: [side * 0.082, 0.775, -0.02], rot: [-0.22, 0, side * 0.30] }, 0.002);
        A.add('cream', G.cone(0.030, 0.09, 12), { pos: [side * 0.082, 0.792, -0.048], rot: [-0.26, 0, side * 0.30] }, 0.002);
        // 前腿
        A.add('fox', G.tube([
            [side * 0.072, 0.30, -0.09], [side * 0.074, 0.17, -0.13], [side * 0.076, 0.05, -0.13]
        ], 0.035, 10), null, 0.003);
        A.add('dark', G.sphere(0.040, 14, 10), { pos: [side * 0.076, 0.048, -0.13], scale: [1, 0.65, 1.25] });
        // 后腿：坐姿外侧大腿 + 脚掌
        A.add('fox', G.sphere(0.088, 18, 14), { pos: [side * 0.12, 0.20, 0.09], scale: [0.8, 0.95, 1.3] }, 0.004);
        A.add('dark', G.sphere(0.042, 14, 10), { pos: [side * 0.125, 0.028, 0.02], scale: [1, 0.55, 1.2] });
    }

    // 尾巴：向后上方扬起再回卷，末端奶油色蓬松
    A.add('fox', G.tube([
        [0, 0.18, 0.14], [0.03, 0.30, 0.26], [0.02, 0.44, 0.31], [-0.01, 0.52, 0.26]
    ], 0.055, 12), null, 0.002);
    A.add('cream', G.sphere(0.060, 18, 14), { pos: [-0.01, 0.525, 0.255], scale: [1, 1.05, 1] }, 0.004);

    return { name: 'fox', primitives: A.build() };
}

// ─── 模型 4：猴面包树苗 ─────────────────────────────────────
function buildBaobabSprout() {
    const A = createAssembler();

    A.add('stem', G.lathe([[0.17, 0], [0.11, 0.025], [0.06, 0.04]], 20), null, 0.008);
    A.add('wood', G.lathe([[0.032, 0.02], [0.042, 0.12], [0.034, 0.24], [0.026, 0.30]], 16), null, 0.003);
    for (let i = 0; i < 3; i++) {
        const angle = (i / 3) * G.TAU;
        A.add('suit', G.sphere(0.11, 20, 14), {
            pos: [Math.cos(angle) * 0.075, 0.315, Math.sin(angle) * 0.075],
            scale: [1, 0.16, 0.6],
            rot: [0.35 * Math.sin(angle), -angle, 0.35 * Math.cos(angle)]
        }, 0.007);
    }
    A.add('suit', G.sphere(0.06, 16, 12), { pos: [0, 0.345, 0], scale: [1, 0.35, 1] }, 0.004);

    return { name: 'baobab_sprout', primitives: A.build() };
}

// ─── 模型 5：火山 ───────────────────────────────────────────
function buildVolcano() {
    const A = createAssembler();

    A.add('rock', G.lathe([
        [0.46, 0], [0.40, 0.10], [0.31, 0.20], [0.22, 0.30],
        [0.145, 0.36], [0.125, 0.40], [0.155, 0.42], [0.16, 0.44]
    ], 44), null, 0.014);
    A.add('lava', G.sphere(0.115, 22, 14), { pos: [0, 0.405, 0], scale: [1, 0.28, 1] }, 0.004);

    const rocks = [[0.32, 0.06, 0.18], [-0.28, 0.05, -0.22], [0.05, 0.04, -0.34]];
    for (const [x, y, z] of rocks) {
        A.add('rock', G.sphere(0.055, 14, 10), { pos: [x, y, z], scale: [1, 0.7, 1.1] }, 0.01);
    }

    return { name: 'volcano', primitives: A.build() };
}

// ─── 模型 6：望远镜 ─────────────────────────────────────────
function buildTelescope() {
    const A = createAssembler();

    for (let i = 0; i < 3; i++) {
        const angle = (i / 3) * G.TAU;
        A.add('wood', G.tube([
            [0, 0.0, 0], [Math.cos(angle) * 0.10, 0.22, Math.sin(angle) * 0.10],
            [Math.cos(angle) * 0.17, 0.40, Math.sin(angle) * 0.17]
        ], 0.017, 8), null, 0.002);
    }
    A.add('metal', G.sphere(0.055, 18, 14), { pos: [0, 0.44, 0] }, 0.003);
    // 镜筒：沿 Y 建模后倾斜，指向斜上方
    A.add('metal', G.lathe([[0.062, 0], [0.058, 0.30], [0.045, 0.42], [0.05, 0.46]], 24), {
        pos: [0, 0.46, 0], rot: [-1.05, 0, 0.28]
    }, 0.003);
    A.add('metal', G.torus(0.058, 0.012, 28, 10), { pos: [0, 0.60, 0], rot: [Math.PI / 2 - 1.05, 0, 0] });
    A.add('glass', G.sphere(0.045, 18, 14), { pos: [0, 0.60, 0], scale: [1, 0.25, 1], rot: [-1.05, 0, 0] });

    return { name: 'telescope', primitives: A.build() };
}

// ─── 模型 7：坠机飞行员（跪姿，护目镜+围巾） ─────────────────
function buildPilot() {
    const A = createAssembler();

    A.add('jacket', G.lathe([
        [0.17, 0.30], [0.20, 0.42], [0.19, 0.60], [0.155, 0.74], [0.125, 0.80]
    ], 32), null, 0.006);
    A.add('skin', G.sphere(0.145, 28, 20), { pos: [0, 0.92, -0.01], scale: [1, 1.03, 0.98] }, 0.003);
    // 皮质飞行帽
    A.add('jacket', G.sphere(0.155, 28, 20), { pos: [0, 0.945, 0.005], scale: [1, 0.9, 1] });
    A.add('jacket', G.torus(0.148, 0.022, 32, 10), { pos: [0, 0.885, 0], rot: [Math.PI / 2, 0, 0] }, 0.002);
    // 护目镜：镜框 + 镜片
    for (const side of [-1, 1]) {
        A.add('metal', G.torus(0.048, 0.013, 24, 10), { pos: [side * 0.062, 0.955, -0.115], rot: [1.35, 0, 0] });
        A.add('glass', G.sphere(0.044, 16, 12), { pos: [side * 0.062, 0.955, -0.118], scale: [1, 1, 0.35], rot: [1.35, 0, 0] });
    }
    A.add('metal', G.box(0.035, 0.018, 0.02), { pos: [0, 0.955, -0.12] });
    // 红围巾
    A.add('scarfRed', G.torus(0.115, 0.038, 32, 10), { pos: [0, 0.795, 0], rot: [Math.PI / 2, 0, 0] }, 0.004);
    A.add('scarfRed', G.tube([
        [0.08, 0.79, 0.06], [0.17, 0.74, 0.13], [0.24, 0.66, 0.16], [0.28, 0.57, 0.14]
    ], 0.038, 10), null, 0.005);
    // 手臂：一手撑地
    for (const side of [-1, 1]) {
        const elbow = side > 0 ? [0.26, 0.52, -0.02] : [-0.24, 0.46, -0.10];
        const hand = side > 0 ? [0.30, 0.30, -0.14] : [-0.22, 0.10, -0.22];
        A.add('jacket', G.tube([
            [side * 0.145, 0.76, 0], elbow, hand
        ], 0.048, 10), null, 0.003);
        A.add('skin', G.sphere(0.045, 14, 12), { pos: hand, scale: [1, 0.85, 1] }, 0.002);
    }
    // 跪姿腿
    A.add('jacket', G.tube([[0.09, 0.34, 0.02], [0.13, 0.20, -0.10], [0.13, 0.055, -0.22]], 0.062, 10), null, 0.004);
    A.add('dark', G.sphere(0.07, 16, 12), { pos: [0.13, 0.045, -0.27], scale: [1, 0.65, 1.4] });
    A.add('jacket', G.tube([[-0.09, 0.34, 0.02], [-0.16, 0.22, 0.16], [-0.30, 0.10, 0.24]], 0.062, 10), null, 0.004);
    A.add('dark', G.sphere(0.07, 16, 12), { pos: [-0.34, 0.075, 0.26], scale: [1.4, 0.65, 1] });

    return { name: 'pilot', primitives: A.build() };
}

// ─── 模型 8：蛇 ─────────────────────────────────────────────
function buildSnake() {
    const A = createAssembler();

    A.add('snake', G.tube([
        [-0.36, 0.045, 0.10], [-0.24, 0.038, -0.10], [-0.10, 0.05, 0.10],
        [0.04, 0.038, -0.10], [0.18, 0.055, 0.06], [0.30, 0.10, -0.02], [0.36, 0.16, -0.06]
    ], 0.042, 12), null, 0.003);
    A.add('snake', G.sphere(0.062, 20, 14), { pos: [0.385, 0.175, -0.075], scale: [1.35, 0.85, 1] }, 0.003);
    A.add('dark', G.sphere(0.014, 10, 8), { pos: [0.415, 0.195, -0.105] });
    A.add('dark', G.sphere(0.014, 10, 8), { pos: [0.405, 0.205, -0.028] });
    A.add('snake', G.cone(0.012, 0.05, 8), { pos: [0.44, 0.16, -0.065], rot: [0, 0, -Math.PI / 2] });

    return { name: 'snake', primitives: A.build() };
}

// ─── 模型 9：沙漠水井 ───────────────────────────────────────
function buildWell() {
    const A = createAssembler();

    A.add('stone', G.lathe([
        [0.36, 0], [0.37, 0.06], [0.35, 0.14], [0.335, 0.20], [0.33, 0.225]
    ], 40), null, 0.012);
    A.add('stone', G.torus(0.345, 0.028, 40, 10), { pos: [0, 0.215, 0] }, 0.008);
    A.add('dark', G.sphere(0.30, 28, 12), { pos: [0, 0.16, 0], scale: [1, 0.16, 1] });

    for (const side of [-1, 1]) {
        A.add('wood', G.lathe([[0.028, 0], [0.024, 0.34], [0.022, 0.42]], 12), { pos: [side * 0.30, 0.2, 0] }, 0.003);
    }
    A.add('wood', G.tube([[-0.34, 0.60, 0], [0, 0.62, 0], [0.34, 0.60, 0]], 0.024, 10), null, 0.003);
    A.add('wood', G.torus(0.30, 0.018, 30, 8), { pos: [0, 0.60, 0], rot: [Math.PI / 2, 0, 0] });
    // 摇柄与吊桶
    A.add('wood', G.tube([[0.30, 0.60, 0], [0.36, 0.60, 0.02], [0.38, 0.50, 0.02]], 0.016, 8), null, 0.002);
    A.add('wood', G.lathe([[0.06, 0], [0.055, 0.09], [0.065, 0.10]], 18), { pos: [0.06, 0.42, 0] }, 0.003);
    A.add('stone', G.tube([[0.06, 0.62, 0], [0.06, 0.52, 0]], 0.006, 6), null, 0);

    return { name: 'well', primitives: A.build() };
}

// ─── 模型 10：B612 小行星（半径 14，含陨坑与岩石） ────────────
function buildPlanetB612() {
    const A = createAssembler();

    const planet = G.sphere(14, 96, 64);
    G.jitter(planet, 0.05);
    G.carveCraters(planet, [
        { dir: [0.6, 0.55, 0.58], radius: 0.22, depth: 0.35 },
        { dir: [-0.55, 0.62, 0.55], radius: 0.16, depth: 0.26 },
        { dir: [0.15, 0.85, -0.5], radius: 0.12, depth: 0.2 },
        { dir: [-0.2, 0.4, 0.9], radius: 0.1, depth: 0.16 }
    ]);
    A.add('sand', planet, null, 0);

    // 小岩石点缀（不影响碰撞：碰撞由球体代理处理）
    const rocks = [[6, 11, 7], [-8, 10, 5], [3, 12, -9]];
    for (const [x, y, z] of rocks) {
        A.add('rock', G.sphere(0.5, 16, 12), { pos: [x, y, z], scale: [1, 0.6, 1.1] }, 0.06);
    }

    return { name: 'planet_b612', primitives: A.build() };
}

// ─── 模型 11：地球沙漠（半径 60，低模） ─────────────────────
function buildEarthDesert() {
    const A = createAssembler();
    const planet = G.sphere(60, 80, 52);
    G.jitter(planet, 0.45);
    A.add('sand', planet, null, 0);
    return { name: 'planet_earth_desert', primitives: A.build() };
}

// ─── 构建入口 ───────────────────────────────────────────────
const MODELS = [
    { build: buildLittlePrince, collision: 'capsule: r=0.22 h=1.10', pivot: '脚底中心' },
    { build: buildRose, collision: 'cylinder: r=0.34 h=0.34', pivot: '花盆底部中心' },
    { build: buildFox, collision: 'box: 0.42×0.85×0.7', pivot: '脚底中心' },
    { build: buildBaobabSprout, collision: 'cylinder: r=0.16 h=0.34', pivot: '土丘底部中心' },
    { build: buildVolcano, collision: 'cylinder: r=0.46 h=0.44', pivot: '底部中心' },
    { build: buildTelescope, collision: 'cylinder: r=0.2 h=0.6', pivot: '三脚架着地中心' },
    { build: buildPilot, collision: 'box: 0.7×1.0×0.6', pivot: '跪姿最低点' },
    { build: buildSnake, collision: 'box: 0.85×0.2×0.3', pivot: '蛇身最低点' },
    { build: buildWell, collision: 'cylinder: r=0.37 h=0.63', pivot: '井底中心' },
    { build: buildPlanetB612, collision: 'sphere: r=14', pivot: '星球几何中心' },
    { build: buildEarthDesert, collision: 'sphere: r=60', pivot: '星球几何中心' }
];

function bounds(primitives) {
    const min = [Infinity, Infinity, Infinity];
    const max = [-Infinity, -Infinity, -Infinity];
    for (const primitive of primitives) {
        for (let i = 0; i < primitive.positions.length; i += 3) {
            for (let axis = 0; axis < 3; axis++) {
                const value = primitive.positions[i + axis];
                if (value < min[axis]) min[axis] = value;
                if (value > max[axis]) max[axis] = value;
            }
        }
    }
    return { min, max };
}

function main() {
    const manifest = {
        generator: 'tools/models/build.js',
        generatedAt: new Date().toISOString(),
        coordinateSystem: {
            up: '+Y', forward: '-Z', handedness: 'right-handed', unit: 'meter',
            pivotRule: '角色/道具原点在脚底或底部中心；星球原点在几何中心'
        },
        style: 'clay figurine, reference photo/',
        models: []
    };

    for (const entry of MODELS) {
        const model = entry.build();
        const file = path.join(OUT_DIR, `${model.name}.glb`);
        const stats = writeGLB(file, model);
        const box = bounds(model.primitives);
        manifest.models.push({
            file: `${model.name}.glb`,
            name: model.name,
            triangles: stats.tris,
            vertices: stats.verts,
            bytes: stats.bytes,
            materials: model.primitives.map(p => p.material.name),
            bounds: {
                min: box.min.map(v => Number(v.toFixed(3))),
                max: box.max.map(v => Number(v.toFixed(3)))
            },
            recommendedCollision: entry.collision,
            pivot: entry.pivot
        });
        console.log(`${model.name.padEnd(22)} tris=${String(stats.tris).padStart(6)} verts=${String(stats.verts).padStart(6)} ${(stats.bytes / 1024).toFixed(1)}KB`);
    }

    require('fs').writeFileSync(path.join(OUT_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');
    console.log(`\n共 ${manifest.models.length} 个模型，产物目录：${OUT_DIR}`);
}

main();
