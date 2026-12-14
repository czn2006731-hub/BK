// 《小王子》3D 资产管线 · 程序化几何库（零依赖，Node 运行）
// 职责：生成基础图元、变换、平滑法线、黏土质感扰动，供 build.js 组装模型。
// 坐标规范：Y 轴向上，-Z 为角色正前方，单位 = 米，原点位于模型脚底中心。
'use strict';

const TAU = Math.PI * 2;

/** 行主序 Rz*Ry*Rx 旋转矩阵 */
function eulerMatrix(rx, ry, rz) {
    const cx = Math.cos(rx), sx = Math.sin(rx);
    const cy = Math.cos(ry), sy = Math.sin(ry);
    const cz = Math.cos(rz), sz = Math.sin(rz);
    return [
        cz * cy, cz * sy * sx - sz * cx, cz * sy * cx + sz * sx,
        sz * cy, sz * sy * sx + cz * cx, sz * sy * cx - cz * sx,
        -sy, cy * sx, cy * cx
    ];
}

/**
 * 对零件施加变换（先缩放，再旋转，再平移）。
 * @param {{positions:number[],indices:number[]}} part 图元零件
 * @param {{pos?:number[],rot?:number[],scale?:number[]}} t 变换
 * @returns {{positions:number[],indices:number[]}} 新零件（不修改入参）
 */
function transformPart(part, t) {
    t = t || {};
    const p = t.pos || [0, 0, 0];
    const r = t.rot || [0, 0, 0];
    const s = t.scale || [1, 1, 1];
    const m = eulerMatrix(r[0], r[1], r[2]);
    const out = new Array(part.positions.length);
    for (let i = 0; i < part.positions.length; i += 3) {
        const x = part.positions[i] * s[0];
        const y = part.positions[i + 1] * s[1];
        const z = part.positions[i + 2] * s[2];
        out[i] = m[0] * x + m[1] * y + m[2] * z + p[0];
        out[i + 1] = m[3] * x + m[4] * y + m[5] * z + p[1];
        out[i + 2] = m[6] * x + m[7] * y + m[8] * z + p[2];
    }
    return { positions: out, indices: part.indices.slice() };
}

/** 确定性伪随机，保证每次构建产物一致 */
function hashNoise(x, y, z) {
    const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453;
    return (s - Math.floor(s)) * 2 - 1;
}

/**
 * 黏土质感扰动：沿顶点相对质心方向做小幅位移，模拟手捏起伏。
 * @param {object} part 零件
 * @param {number} amplitude 位移幅度（米）
 */
function jitter(part, amplitude) {
    const n = part.positions.length / 3;
    let cx = 0, cy = 0, cz = 0;
    for (let i = 0; i < part.positions.length; i += 3) {
        cx += part.positions[i]; cy += part.positions[i + 1]; cz += part.positions[i + 2];
    }
    cx /= n; cy /= n; cz /= n;
    for (let i = 0; i < part.positions.length; i += 3) {
        const dx = part.positions[i] - cx;
        const dy = part.positions[i + 1] - cy;
        const dz = part.positions[i + 2] - cz;
        const len = Math.hypot(dx, dy, dz) || 1;
        const w = hashNoise(part.positions[i] * 7.1, part.positions[i + 1] * 7.1, part.positions[i + 2] * 7.1);
        const k = (amplitude * w) / len;
        part.positions[i] += dx * k;
        part.positions[i + 1] += dy * k;
        part.positions[i + 2] += dz * k;
    }
    return part;
}

/**
 * 计算面积加权平滑法线（黏土需要柔和过渡）。
 * @param {object} part 零件
 * @returns {number[]} 与 positions 等长的法线数组
 */
function computeNormals(part) {
    const pos = part.positions;
    const idx = part.indices;
    const normals = new Array(pos.length).fill(0);
    for (let i = 0; i < idx.length; i += 3) {
        const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3;
        const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2];
        const vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
        const nx = uy * vz - uz * vy;
        const ny = uz * vx - ux * vz;
        const nz = ux * vy - uy * vx;
        normals[a] += nx; normals[a + 1] += ny; normals[a + 2] += nz;
        normals[b] += nx; normals[b + 1] += ny; normals[b + 2] += nz;
        normals[c] += nx; normals[c + 1] += ny; normals[c + 2] += nz;
    }
    for (let i = 0; i < normals.length; i += 3) {
        const len = Math.hypot(normals[i], normals[i + 1], normals[i + 2]) || 1;
        normals[i] /= len; normals[i + 1] /= len; normals[i + 2] /= len;
    }
    return normals;
}

/**
 * 球体（UV 球，极点收拢）。
 * @param {number} radius 半径
 * @param {number} segU 经向分段
 * @param {number} segV 纬向分段
 */
function sphere(radius, segU = 28, segV = 18) {
    const positions = [];
    const indices = [];
    for (let v = 0; v <= segV; v++) {
        const phi = (v / segV) * Math.PI;
        for (let u = 0; u <= segU; u++) {
            const theta = (u / segU) * TAU;
            positions.push(
                radius * Math.sin(phi) * Math.cos(theta),
                radius * Math.cos(phi),
                radius * Math.sin(phi) * Math.sin(theta));
        }
    }
    const row = segU + 1;
    for (let v = 0; v < segV; v++) {
        for (let u = 0; u < segU; u++) {
            const a = v * row + u, b = a + row;
            if (v !== 0) indices.push(a, b, a + 1);
            if (v !== segV - 1) indices.push(a + 1, b, b + 1);
        }
    }
    return { positions, indices };
}

/**
 * 旋转体：绕 Y 轴旋转剖面。
 * @param {Array<[number,number]>} profile 剖面点 [半径, 高度]，自下而上
 * @param {number} segments 环向分段
 */
function lathe(profile, segments = 32) {
    const positions = [];
    const indices = [];
    const rows = profile.length;
    for (let i = 0; i < rows; i++) {
        const radius = Math.max(profile[i][0], 0);
        const y = profile[i][1];
        for (let s = 0; s <= segments; s++) {
            const theta = (s / segments) * TAU;
            positions.push(radius * Math.cos(theta), y, radius * Math.sin(theta));
        }
    }
    const row = segments + 1;
    for (let i = 0; i < rows - 1; i++) {
        for (let s = 0; s < segments; s++) {
            const a = i * row + s, b = a + row;
            indices.push(a, b, a + 1);
            indices.push(a + 1, b, b + 1);
        }
    }
    return { positions, indices };
}

/**
 * 管体：沿折线路径扫掠圆截面（用于花茎、蛇、围巾）。
 * @param {Array<number[]>} path 路径点
 * @param {number} radius 截面半径
 * @param {number} radialSegments 截面分段
 * @param {{capStart?:boolean,capEnd?:boolean}} [opts]
 */
function tube(path, radius, radialSegments = 10, opts = {}) {
    const positions = [];
    const indices = [];
    const rings = [];
    let prevUp = null;
    for (let i = 0; i < path.length; i++) {
        const cur = path[i];
        const next = path[Math.min(i + 1, path.length - 1)];
        const prev = path[Math.max(i - 1, 0)];
        let tx = next[0] - prev[0], ty = next[1] - prev[1], tz = next[2] - prev[2];
        const tl = Math.hypot(tx, ty, tz) || 1;
        tx /= tl; ty /= tl; tz /= tl;
        // 以世界 Y 为参考构造正交基，退化时切到 X
        let ux = 0, uy = 1, uz = 0;
        if (Math.abs(ty) > 0.95) { ux = 1; uy = 0; }
        let bx = ty * uz - tz * uy, by = tz * ux - tx * uz, bz = tx * uy - ty * ux;
        let bl = Math.hypot(bx, by, bz) || 1;
        bx /= bl; by /= bl; bz /= bl;
        let nx = by * tz - bz * ty, ny = bz * tx - bx * tz, nz = bx * ty - by * tx;
        // 保持相邻环的连续性，避免扭转
        if (prevUp) {
            const dot = nx * prevUp[0] + ny * prevUp[1] + nz * prevUp[2];
            if (dot < 0) { nx = -nx; ny = -ny; nz = -nz; }
        }
        prevUp = [nx, ny, nz];
        const ring = [];
        for (let s = 0; s <= radialSegments; s++) {
            const a = (s / radialSegments) * TAU;
            const ca = Math.cos(a), sa = Math.sin(a);
            const px = cur[0] + (nx * ca + bx * sa) * radius;
            const py = cur[1] + (ny * ca + by * sa) * radius;
            const pz = cur[2] + (nz * ca + bz * sa) * radius;
            ring.push(positions.length / 3);
            positions.push(px, py, pz);
        }
        rings.push(ring);
    }
    for (let i = 0; i < rings.length - 1; i++) {
        for (let s = 0; s < radialSegments; s++) {
            const a = rings[i][s], b = rings[i + 1][s];
            indices.push(a, b, a + 1);
            indices.push(a + 1, b, b + 1);
        }
    }
    if (opts.capStart !== false) {
        const c = positions.length / 3;
        positions.push(path[0][0], path[0][1], path[0][2]);
        for (let s = 0; s < radialSegments; s++) indices.push(c, rings[0][s + 1], rings[0][s]);
    }
    if (opts.capEnd !== false) {
        const last = rings[rings.length - 1];
        const c = positions.length / 3;
        const end = path[path.length - 1];
        positions.push(end[0], end[1], end[2]);
        for (let s = 0; s < radialSegments; s++) indices.push(c, last[s], last[s + 1]);
    }
    return { positions, indices };
}

/** 立方体盒子（每面独立顶点，保持硬边） */
function box(width, height, depth) {
    const w = width / 2, h = height / 2, d = depth / 2;
    const faces = [
        [[-w, -h, d], [w, -h, d], [w, h, d], [-w, h, d]],
        [[w, -h, -d], [-w, -h, -d], [-w, h, -d], [w, h, -d]],
        [[-w, h, d], [w, h, d], [w, h, -d], [-w, h, -d]],
        [[-w, -h, -d], [w, -h, -d], [w, -h, d], [-w, -h, d]],
        [[w, -h, d], [w, -h, -d], [w, h, -d], [w, h, d]],
        [[-w, -h, -d], [-w, -h, d], [-w, h, d], [-w, h, -d]]
    ];
    const positions = [];
    const indices = [];
    for (const face of faces) {
        const base = positions.length / 3;
        for (const p of face) positions.push(p[0], p[1], p[2]);
        indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
    return { positions, indices };
}

/** 圆环体（用于项圈、井口、护目镜框） */
function torus(majorRadius, minorRadius, segU = 32, segV = 12) {
    const positions = [];
    const indices = [];
    for (let u = 0; u <= segU; u++) {
        const tu = (u / segU) * TAU;
        const cu = Math.cos(tu), su = Math.sin(tu);
        for (let v = 0; v <= segV; v++) {
            const tv = (v / segV) * TAU;
            const r = majorRadius + minorRadius * Math.cos(tv);
            positions.push(r * cu, minorRadius * Math.sin(tv), r * su);
        }
    }
    const row = segV + 1;
    for (let u = 0; u < segU; u++) {
        for (let v = 0; v < segV; v++) {
            const a = u * row + v, b = a + row;
            indices.push(a, b, a + 1, a + 1, b, b + 1);
        }
    }
    return { positions, indices };
}

/** 圆锥（用于头发尖、树冠、尖顶） */
function cone(radius, height, segments = 20) {
    return lathe([[radius, 0], [radius * 0.72, height * 0.55], [0, height]], segments);
}

/**
 * 半球壳（用于玫瑰玻璃罩，带厚度）。
 * @param {number} radius 半径
 * @param {number} thickness 壳厚
 */
function domeShell(radius, thickness, segU = 32, segV = 14) {
    const outer = [];
    const inner = [];
    const indices = [];
    for (let v = 0; v <= segV; v++) {
        const phi = (v / segV) * (Math.PI / 2);
        for (let u = 0; u <= segU; u++) {
            const theta = (u / segU) * TAU;
            const sx = Math.sin(phi) * Math.cos(theta);
            const sy = Math.cos(phi);
            const sz = Math.sin(phi) * Math.sin(theta);
            outer.push(radius * sx, radius * sy, radius * sz);
            inner.push((radius - thickness) * sx, (radius - thickness) * sy, (radius - thickness) * sz);
        }
    }
    const row = segU + 1;
    const offset = outer.length / 3;
    const positions = outer.concat(inner);
    for (let v = 0; v < segV; v++) {
        for (let u = 0; u < segU; u++) {
            const a = v * row + u, b = a + row;
            indices.push(a, a + 1, b, a + 1, b + 1, b);
            const ia = offset + a, ib = offset + b;
            indices.push(ia, ib, ia + 1, ia + 1, ib, ib + 1);
        }
    }
    return { positions, indices };
}

/**
 * 合并同材质零件为一个几何体。
 * @param {Array<{positions:number[],indices:number[]}>} parts
 */
function mergeParts(parts) {
    const positions = [];
    const indices = [];
    let offset = 0;
    for (const part of parts) {
        for (const value of part.positions) positions.push(value);
        for (const index of part.indices) indices.push(index + offset);
        offset += part.positions.length / 3;
    }
    return { positions, indices };
}

/**
 * 在球面上挖陨坑（B612 小行星），写入 positions。
 * @param {object} part 球体零件
 * @param {Array<{dir:number[],radius:number,depth:number}>} craters 陨坑配置
 */
function carveCraters(part, craters) {
    const pos = part.positions;
    for (let i = 0; i < pos.length; i += 3) {
        const len = Math.hypot(pos[i], pos[i + 1], pos[i + 2]) || 1;
        const nx = pos[i] / len, ny = pos[i + 1] / len, nz = pos[i + 2] / len;
        let delta = 0;
        for (const c of craters) {
            const dot = nx * c.dir[0] + ny * c.dir[1] + nz * c.dir[2];
            const angle = Math.acos(Math.max(-1, Math.min(1, dot)));
            if (angle < c.radius) {
                const t = angle / c.radius;
                delta -= c.depth * (1 - t * t) * (1 - t * t);
            }
        }
        if (delta !== 0) {
            pos[i] += nx * delta; pos[i + 1] += ny * delta; pos[i + 2] += nz * delta;
        }
    }
    return part;
}

module.exports = {
    TAU, eulerMatrix, transformPart, hashNoise, jitter, computeNormals,
    sphere, lathe, tube, box, torus, cone, domeShell, mergeParts, carveCraters
};
