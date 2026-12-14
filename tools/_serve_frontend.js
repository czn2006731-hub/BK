// 临时静态服务器（验证完即删）：把 frontend-clean 发布到 http://localhost:8635
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '../frontend-clean');
const types = {
    '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg',
    '.json': 'application/json; charset=utf-8', '.glb': 'model/gltf-binary',
    '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2'
};
http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]);
    if (p === '/') p = '/index.html';
    const f = path.join(root, p);
    fs.readFile(f, (e, d) => {
        if (e) { res.writeHead(404); res.end('not found: ' + p); return; }
        const ext = path.extname(f).toLowerCase();
        res.writeHead(200, { 'Content-Type': types[ext] || 'application/octet-stream' });
        res.end(d);
    });
}).listen(8635, '127.0.0.1', () => console.log('serving ' + root + ' on http://localhost:8635'));
