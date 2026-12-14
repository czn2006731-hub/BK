// 《小王子》3D 资产管线 · glTF 2.0 / GLB 二进制导出器（零依赖）
// 只实现本管线所需子集：单一场景、单网格、按材质分 primitive、PBR 金属粗糙度材质。
'use strict';

const fs = require('fs');
const path = require('path');

const COMPONENT_FLOAT = 5126;
const COMPONENT_UINT = 5125;
const TARGET_ARRAY_BUFFER = 34962;
const TARGET_ELEMENT_ARRAY_BUFFER = 34963;

function align4(value) {
    return (value + 3) & ~3;
}

/**
 * 写出一个 GLB 文件。
 * @param {string} filePath 输出路径
 * @param {{name:string, primitives:Array<{material:object, positions:number[], normals:number[], indices:number[]}>}} model
 * @returns {{bytes:number, tris:number, verts:number}} 写出统计
 */
function writeGLB(filePath, model) {
    const chunks = [];
    let byteLength = 0;
    const bufferViews = [];
    const accessors = [];
    const materials = [];
    const primitives = [];

    const pushBuffer = (buffer, target) => {
        const padding = align4(byteLength) - byteLength;
        if (padding > 0) {
            chunks.push(Buffer.alloc(padding));
            byteLength += padding;
        }
        const view = { buffer: 0, byteOffset: byteLength, byteLength: buffer.length };
        if (target) view.target = target;
        bufferViews.push(view);
        chunks.push(buffer);
        byteLength += buffer.length;
        return bufferViews.length - 1;
    };

    const pushAccessor = (viewIndex, componentType, count, type, extra) => {
        const accessor = { bufferView: viewIndex, componentType, count, type };
        if (extra) Object.assign(accessor, extra);
        accessors.push(accessor);
        return accessors.length - 1;
    };

    let totalTris = 0;
    let totalVerts = 0;

    for (const primitive of model.primitives) {
        const { positions, normals, indices, material } = primitive;

        // POSITION
        const posBuffer = Buffer.alloc(positions.length * 4);
        const min = [Infinity, Infinity, Infinity];
        const max = [-Infinity, -Infinity, -Infinity];
        for (let i = 0; i < positions.length; i += 3) {
            for (let axis = 0; axis < 3; axis++) {
                const value = positions[i + axis];
                if (value < min[axis]) min[axis] = value;
                if (value > max[axis]) max[axis] = value;
            }
        }
        for (let i = 0; i < positions.length; i++) posBuffer.writeFloatLE(positions[i], i * 4);
        const posView = pushBuffer(posBuffer, TARGET_ARRAY_BUFFER);
        const posAccessor = pushAccessor(posView, COMPONENT_FLOAT, positions.length / 3, 'VEC3',
            { min, max });

        // NORMAL
        const normalBuffer = Buffer.alloc(normals.length * 4);
        for (let i = 0; i < normals.length; i++) normalBuffer.writeFloatLE(normals[i], i * 4);
        const normalView = pushBuffer(normalBuffer, TARGET_ARRAY_BUFFER);
        const normalAccessor = pushAccessor(normalView, COMPONENT_FLOAT, normals.length / 3, 'VEC3');

        // INDICES（统一 uint32，Godot 与 Three.js 均支持）
        const indexBuffer = Buffer.alloc(indices.length * 4);
        for (let i = 0; i < indices.length; i++) indexBuffer.writeUInt32LE(indices[i], i * 4);
        const indexView = pushBuffer(indexBuffer, TARGET_ELEMENT_ARRAY_BUFFER);
        const indexAccessor = pushAccessor(indexView, COMPONENT_UINT, indices.length, 'SCALAR');

        const materialIndex = materials.length;
        materials.push(buildMaterial(material));
        primitives.push({
            attributes: { POSITION: posAccessor, NORMAL: normalAccessor },
            indices: indexAccessor,
            material: materialIndex,
            mode: 4
        });

        totalTris += indices.length / 3;
        totalVerts += positions.length / 3;
    }

    const json = {
        asset: { version: '2.0', generator: 'BookRealm LittlePrince Asset Pipeline (procedural clay)' },
        scene: 0,
        scenes: [{ nodes: [0], name: model.name }],
        nodes: [{ mesh: 0, name: model.name }],
        meshes: [{ name: model.name, primitives }],
        materials,
        accessors,
        bufferViews,
        buffers: [{ byteLength }]
    };

    let jsonBuffer = Buffer.from(JSON.stringify(json), 'utf8');
    const jsonPadding = align4(jsonBuffer.length) - jsonBuffer.length;
    if (jsonPadding > 0) {
        jsonBuffer = Buffer.concat([jsonBuffer, Buffer.alloc(jsonPadding, 0x20)]);
    }

    const binPadding = align4(byteLength) - byteLength;
    const binChunks = binPadding > 0 ? chunks.concat([Buffer.alloc(binPadding)]) : chunks;
    const binBuffer = Buffer.concat(binChunks);

    const header = Buffer.alloc(12);
    header.writeUInt32LE(0x46546c67, 0); // 'glTF'
    header.writeUInt32LE(2, 4);
    header.writeUInt32LE(12 + 8 + jsonBuffer.length + 8 + binBuffer.length, 8);

    const jsonHeader = Buffer.alloc(8);
    jsonHeader.writeUInt32LE(jsonBuffer.length, 0);
    jsonHeader.writeUInt32LE(0x4e4f534a, 4); // 'JSON'

    const binHeader = Buffer.alloc(8);
    binHeader.writeUInt32LE(binBuffer.length, 0);
    binHeader.writeUInt32LE(0x004e4942, 4); // 'BIN'

    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, Buffer.concat([header, jsonHeader, jsonBuffer, binHeader, binBuffer]));

    return { bytes: fs.statSync(filePath).size, tris: totalTris, verts: totalVerts };
}

function buildMaterial(spec) {
    const color = spec.color || [0.8, 0.8, 0.8];
    const material = {
        name: spec.name,
        pbrMetallicRoughness: {
            baseColorFactor: [color[0], color[1], color[2], spec.alpha === undefined ? 1 : spec.alpha],
            metallicFactor: spec.metallic === undefined ? 0 : spec.metallic,
            roughnessFactor: spec.roughness === undefined ? 0.86 : spec.roughness
        },
        doubleSided: spec.doubleSided === true
    };
    if (spec.emissive) {
        material.emissiveFactor = spec.emissive;
    }
    if (spec.alpha !== undefined && spec.alpha < 1) {
        material.alphaMode = 'BLEND';
    }
    return material;
}

module.exports = { writeGLB };
