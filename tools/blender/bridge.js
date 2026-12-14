// Blender MCP 直连客户端（零依赖）
// 用法：
//   node tools/blender/bridge.js ping
//   node tools/blender/bridge.js scene
//   node tools/blender/bridge.js exec "<python 代码>"
//   node tools/blender/bridge.js exec-file <本地 py 文件>
// 说明：Blender 侧需在 N 面板点击 Connect（默认 127.0.0.1:9876）。
'use strict';

const net = require('net');
const fs = require('fs');

const HOST = process.env.BLENDER_MCP_HOST || '127.0.0.1';
const PORT = Number(process.env.BLENDER_MCP_PORT || 9876);
const TIMEOUT_MS = Number(process.env.BLENDER_MCP_TIMEOUT || 120000);

function send(command) {
    return new Promise((resolve, reject) => {
        const socket = net.createConnection({ host: HOST, port: PORT });
        let buffer = '';
        let settled = false;

        const finish = (error, value) => {
            if (settled) return;
            settled = true;
            socket.destroy();
            if (error) reject(error); else resolve(value);
        };

        const timer = setTimeout(() => finish(new Error(`超时 ${TIMEOUT_MS}ms：Blender 未响应`)), TIMEOUT_MS);
        socket.setEncoding('utf8');
        socket.on('connect', () => socket.write(JSON.stringify(command)));
        socket.on('data', chunk => {
            buffer += chunk;
            try {
                const parsed = JSON.parse(buffer);
                clearTimeout(timer);
                finish(null, parsed);
            } catch (error) {
                // 数据还没收全，继续等
            }
        });
        socket.on('error', error => { clearTimeout(timer); finish(error); });
        socket.on('end', () => {
            clearTimeout(timer);
            finish(new Error('连接被 Blender 关闭，且未返回完整 JSON'));
        });
    });
}

async function main() {
    const [action, ...rest] = process.argv.slice(2);

    if (!action || action === 'ping') {
        const result = await send({ type: 'ping' });
        console.log(JSON.stringify(result, null, 2));
        return;
    }

    if (action === 'scene') {
        const result = await send({ type: 'get_scene_info', params: {} });
        console.log(JSON.stringify(result, null, 2));
        return;
    }

    if (action === 'shot') {
        const filepath = rest[0] || 'd:\\GitHubprogram\\bk\\tools\\blender\\out\\viewport.png';
        const result = await send({
            type: 'get_viewport_screenshot',
            params: { max_size: 900, filepath, format: 'png' }
        });
        console.log(JSON.stringify(result, null, 2));
        return;
    }

    if (action === 'call') {
        const [type, paramsJson] = rest;
        if (!type) throw new Error('缺少命令类型');
        const result = await send({ type, params: paramsJson ? JSON.parse(paramsJson) : {} });
        console.log(JSON.stringify(result, null, 2));
        return;
    }

    if (action === 'exec' || action === 'exec-file') {
        const code = action === 'exec'
            ? rest.join(' ')
            : fs.readFileSync(rest[0], 'utf8');
        if (!code) throw new Error('缺少要执行的 Python 代码');
        const result = await send({ type: 'execute_code', params: { code } });
        console.log(JSON.stringify(result, null, 2));
        return;
    }

    throw new Error(`未知动作：${action}（可用：ping / scene / exec / exec-file）`);
}

main().catch(error => {
    console.error(`失败：${error.message}`);
    process.exit(1);
});
