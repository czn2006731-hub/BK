// GLB 产物校验：解析容器结构、accessor 边界、索引合法性
'use strict';

const fs = require('fs');
const path = require('path');

const DEFAULT_DIR = path.resolve(__dirname, '../../frontend-clean/assets/models');
const customDir = process.argv[2];
const DIR = customDir ? path.resolve(customDir) : DEFAULT_DIR;
const files = fs.readdirSync(DIR).filter(name => name.endsWith('.glb'));

let failed = 0;

for (const name of files) {
    const buffer = fs.readFileSync(path.join(DIR, name));
    const problems = [];
    if (buffer.readUInt32LE(0) !== 0x46546c67) problems.push('magic 非 glTF');
    if (buffer.readUInt32LE(4) !== 2) problems.push('版本非 2');
    if (buffer.readUInt32LE(8) !== buffer.length) problems.push('header length 与实际不符');

    // 通用 chunk 遍历：不假设 JSON/BIN 的数量与顺序（Blender 导出可能含 padding 或额外 chunk）
    let cursor = 12;
    let json = null;
    let binOffset = -1;
    while (cursor + 8 <= buffer.length) {
        const chunkLength = buffer.readUInt32LE(cursor);
        const chunkType = buffer.readUInt32LE(cursor + 4);
        const chunkStart = cursor + 8;
        if (chunkStart + chunkLength > buffer.length) {
            problems.push('chunk 长度越界');
            break;
        }
        if (chunkType === 0x4e4f534a) {
            json = JSON.parse(buffer.slice(chunkStart, chunkStart + chunkLength).toString('utf8'));
        } else if (chunkType === 0x004e4942) {
            binOffset = chunkStart;
        }
        cursor = chunkStart + chunkLength;
        while (cursor % 4 !== 0) cursor++;
    }
    if (!json) {
        failed++;
        console.log(`FAIL ${name}: 缺少 JSON chunk`);
        continue;
    }
    if (binOffset < 0) problems.push('缺少 BIN chunk');

    const bufferView = json.bufferViews[0];
    if (bufferView.byteOffset % 4 !== 0) problems.push('bufferView 未 4 字节对齐');

    let tris = 0;
    let verts = 0;
    for (const mesh of json.meshes) {
        for (const primitive of mesh.primitives) {
            const pos = json.accessors[primitive.attributes.POSITION];
            const idx = json.accessors[primitive.indices];
            if (!pos || !idx) { problems.push('缺少 POSITION 或 indices'); continue; }
            if (!pos.min || !pos.max) problems.push('POSITION 缺少 min/max');
            verts += pos.count;
            tris += idx.count / 3;
            if (idx.count % 3 !== 0) problems.push('索引数不是 3 的倍数');

            // 校验索引不越界（兼容 uint16 与 uint32）
            const view = json.bufferViews[idx.bufferView];
            const start = binOffset + (view.byteOffset || 0);
            let maxIndex = 0;
            if (idx.componentType === 5123) {
                for (let i = 0; i < idx.count; i++) {
                    const value = buffer.readUInt16LE(start + i * 2);
                    if (value > maxIndex) maxIndex = value;
                }
            } else {
                for (let i = 0; i < idx.count; i++) {
                    const value = buffer.readUInt32LE(start + i * 4);
                    if (value > maxIndex) maxIndex = value;
                }
            }
            if (maxIndex >= pos.count) problems.push(`索引越界 ${maxIndex} >= ${pos.count}`);
        }
    }

    if (problems.length) {
        failed++;
        console.log(`FAIL ${name}: ${problems.join('; ')}`);
    } else {
        console.log(`OK   ${name.padEnd(24)} tris=${String(tris).padStart(6)} verts=${String(verts).padStart(6)} materials=${json.materials.length}`);
    }
}

if (customDir) {
    console.log(`\n仅校验目录：${DIR}（共 ${files.length} 个 glb，未做 manifest 比对）`);
} else {
    const manifest = JSON.parse(fs.readFileSync(path.join(DIR, 'manifest.json'), 'utf8'));
    console.log(`\nmanifest 模型数=${manifest.models.length}，磁盘 glb 数=${files.length}`);
    if (manifest.models.length !== files.length) { failed++; console.log('FAIL manifest 与文件数量不一致'); }
}
console.log(failed === 0 ? '全部通过' : `${failed} 项失败`);
process.exit(failed === 0 ? 0 : 1);
