const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { spawnSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const read = relative => fs.readFileSync(path.join(root, relative), 'utf8');
const html = () => read('index.html');
const scripts = () => [...html().matchAll(/<script\b[^>]*\bsrc="([^"?#]+)(?:[?#][^"]*)?"/g)]
    .map(match => match[1])
    .filter(source => !/^https?:/.test(source))
    .filter(source => !source.startsWith('js/vendor/three/'));

test('入口保留当前的二十一个业务脚本及其加载顺序', () => {
    assert.deepEqual(scripts(), [
        'js/explore-life.js', 'js/bgm.js', 'js/main.js', 'js/book-registry.js', 'js/nebula.js',
        'js/constellation.js', 'js/ai-service.js', 'js/arc-engine.js',
        'js/game.js', 'js/tts.js', 'js/system-panel.js',
        'js/game-data-dune.js', 'js/game-data-fanren.js', 'js/i18n-runtime.js',
        'js/world/world-state.js', 'js/world/star-map.js', 'js/world/world-markers.js', 'js/world/world-scenes.js',
        'js/world/world-player.js', 'js/world/world-home.js', 'js/world/world-main.js'
    ]);
    for (const id of ['login-screen', 'main-screen', 'book-screen', 'game-screen',
        'explore-life-screen', 'fate-trail-overlay', 'system-panel']) {
        assert(html().includes(`id="${id}"`), `缺少界面 ${id}`);
    }
});

test('B612 的场景、状态和界面资源共用发布版本，避免旧脚本与新场景混用', () => {
    const assets = [...html().matchAll(/(?:src|href)="((?:js\/world\/|css\/(?:world-hud|star-map))[^"]+)"/g)]
        .map(match => new URL(match[1], 'http://localhost/'));
    assert.equal(assets.length, 9);
    const versions = assets.map(asset => asset.searchParams.get('v'));
    assert.ok(versions.every(version => version && version === versions[0]));
});

test('HTML、CSS 和脚本引用的本地资源全部存在', () => {
    const refs = [];
    for (const match of html().matchAll(/\b(?:src|href)="([^"?#]+)(?:[?#][^"]*)?"/g)) {
        if (!/^(?:https?:|data:|#)/.test(match[1])) refs.push(match[1]);
    }
    for (const name of fs.readdirSync(path.join(root, 'css'))) {
        for (const match of read(`css/${name}`).matchAll(/url\(\s*['"]?([^\s'"\)]+)['"]?\s*\)/g)) {
            if (!/^(?:https?:|data:|#)/.test(match[1])) refs.push(path.join('css', match[1]));
        }
    }
    for (const source of scripts()) {
        for (const match of read(source).matchAll(/['"]((?:assets|audio)\/[^'"\s]+\.(?:jpg|png|webp|mp3))['"]/g)) {
            refs.push(match[1]);
        }
    }
    for (const relative of refs) assert(fs.existsSync(path.join(root, relative)), `资源缺失：${relative}`);
});

test('精简目录不携带后端、历史前端和未使用的音频', () => {
    for (const relative of ['server', 'server-java', 'src', 'jcef-test', 'temp_upload',
        'js/carousel.js', 'js/social.js', 'js/social_test_half.js', 'css/social.css',
        'audio/bgm/bgm.ncm', 'audio/bgm/doupocangqiong.mp3', 'audio/quotes']) {
        assert(!fs.existsSync(path.join(root, relative)), `不应携带 ${relative}`);
    }
    // 递归统计 js 目录业务脚本（vendor 第三方目录不计入），含 js/world/ 七个模块共 21 个
    function listBusinessScripts(dir) {
        const result = [];
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
            const fullPath = path.join(dir, entry.name);
            if (entry.isDirectory()) {
                if (entry.name === 'vendor') continue;
                result.push(...listBusinessScripts(fullPath));
            } else if (entry.name.endsWith('.js')) {
                result.push(fullPath);
            }
        }
        return result;
    }
    assert.equal(listBusinessScripts(path.join(root, 'js')).length, 21);
});

test('全部交付脚本通过 JavaScript 语法检查', () => {
    for (const source of scripts()) {
        const result = spawnSync(process.execPath, ['--check', path.join(root, source)], { encoding: 'utf8' });
        assert.equal(result.status, 0, `${source}\n${result.stderr}`);
    }
});

test('书籍注册表覆盖全部目录书籍并提供独立初始状态', () => {
    const context = vm.createContext({ window: {}, console });
    vm.runInContext(read('js/book-registry.js'), context);
    const registry = context.window.BookRegistry;
    assert.equal(registry.all().length, 19);
    assert.equal(registry.get('romance.xiaoWangZi').mode, 'world-3d');
    assert.equal(registry.get('xianxia.fanRenXiuXianZhuan').mode, 'arcs');
    assert.equal(registry.get('scifi.shaQiu').mode, 'segments');
    assert.equal(registry.get('scifi.sanTi').mode, 'ai');
    assert.equal(registry.resolve('scifi', '三体').id, 'scifi.sanTi');
    assert.equal(registry.resolve('scifi', '银河帝国').id, 'scifi.jiDi');
    assert.equal(registry.resolve('xianxia', '遮天').id, 'xianxia.zheTian');
    assert.notEqual(registry.initial('scifi.sanTi').cultivation, '炼气期一层');
    assert.equal(registry.initial('xianxia.zheTian').location, '荒古禁地');
    assert.equal(registry.initial('romance.xiYouJi').cultivation, '取经僧人');
});

function loadEngine(storage) {
    const context = vm.createContext({ localStorage: storage, console, setTimeout, clearTimeout,
        document: { getElementById() { return null; } } });
    vm.runInContext(read('js/arc-engine.js'), context);
    return context.ArcEngine;
}

test('实际书籍数据可以进入故事、选择分支、保存恢复并保持槽位隔离', () => {
    const books = {};
    const dataContext = vm.createContext({ window: {}, registerBook(id, data) { books[id] = data; } });
    for (const source of ['js/game-data-dune.js', 'js/game-data-fanren.js']) {
        vm.runInContext(read(source), dataContext);
    }
    const bookId = 'xianxia.fanRenXiuXianZhuan';
    const book = books[bookId];
    assert.equal(book.arcs.length, 3);
    assert.equal(book.arcs.reduce((count, arc) => count + arc.decisionPoints.length, 0), 72);
    assert.equal(books['scifi.shaQiu'].segments.length, 7);

    const values = new Map();
    const storage = { getItem: key => values.get(key) ?? null,
        setItem: (key, value) => values.set(key, String(value)), removeItem: key => values.delete(key) };
    const engine = loadEngine(storage);
    engine.init(bookId);
    engine.setSaveSlotId('test-a');
    engine.loadArcs(book.arcs);
    const start = engine.getCurrentDecisionPoint();
    assert.equal(start.id, book.arcs[0].startDpId);
    engine.updatePlayerState('age', 19);
    engine.updatePlayerState('location', '测试地点');
    engine.addItem('测试道具', '用于验证隔离');
    engine.recordChoice(start, '测试选择', false, '测试结果');
    const branch = book.arcs[0].decisionPoints[1];
    assert.equal(engine.jumpToDp(branch.id).id, branch.id);
    engine.save(bookId);

    const restored = loadEngine(storage);
    restored.init(bookId);
    restored.setSaveSlotId('test-a');
    restored.loadArcs(book.arcs);
    assert.equal(restored.load(bookId), true);
    assert.equal(restored.getCurrentDecisionPoint().id, branch.id);
    assert.equal(restored.getPlayerState().location, '测试地点');
    assert.equal(restored.getChoiceHistory()[0].age, 19);
    assert.equal(restored.getChoiceHistory()[0].isOriginal, false);
    assert.equal(restored.getChoiceHistory()[0].result, '测试结果');
    restored.setSaveSlotId('test-b');
    assert.equal(restored.load(bookId), false);
});

// ─── 《小王子》3D 世界 WorldState 纯逻辑测试组（ARCHITECTURE §4）───
function createWorldStorage(seed) {
    const values = new Map(seed || []);
    return {
        getItem: key => (values.has(key) ? values.get(key) : null),
        setItem: (key, value) => values.set(key, String(value)),
        removeItem: key => values.delete(key)
    };
}

function loadWorldState(storage) {
    const context = vm.createContext({ localStorage: storage, console, JSON, Date });
    vm.runInContext(read('js/world/world-state.js'), context);
    return context.WorldState;
}

test('WorldState 初始状态与坏档/版本不符恢复', () => {
    const storage = createWorldStorage();
    const WorldState = loadWorldState(storage);
    const initial = WorldState.initial();
    assert.equal(initial.schemaVersion, 1);
    assert.equal(initial.scene, 'galaxy');
    assert.equal(initial.usedInteractions.length, 0);
    assert.equal(initial.flags.snakeHeard, null);
    assert.equal(initial.visited.b612, false);
    assert.equal(WorldState.load(), null);

    // 坏 JSON 与 schemaVersion 不符都视为无存档，不得抛错
    storage.setItem(WorldState.STORAGE_KEY, '{不是合法 JSON');
    assert.equal(WorldState.load(), null);
    storage.setItem(WorldState.STORAGE_KEY, JSON.stringify({ schemaVersion: 999 }));
    assert.equal(WorldState.load(), null);

    WorldState.save(initial);
    const restored = WorldState.load();
    assert.equal(restored.scene, 'galaxy');
    assert.equal(restored.flags.roseWatered, null);
    WorldState.clear();
    assert.equal(WorldState.load(), null);
});

test('WorldState choose 写入 flag，空 effects 仍记录 usedInteractions', () => {
    const WorldState = loadWorldState(createWorldStorage());
    const initial = WorldState.initial();
    const watered = WorldState.choose(initial, 'water');
    assert.equal(watered.flags.roseWatered, 1);
    assert.equal(JSON.stringify(watered.usedInteractions), JSON.stringify(['b612_rose']));
    assert.ok(watered.updatedAt > 0);
    assert.equal(initial.flags.roseWatered, null); // 入参不被修改，保持纯函数式

    // 火山两个选项 effects 为空：不写 flag，但交互点仍须入账（架构裁决 1）
    const swept = WorldState.choose(watered, 'sweep_careful');
    assert.equal(swept.flags.roseWatered, 1);
    assert.equal(swept.flags.baobabPulled, null);
    assert.equal(JSON.stringify(swept.usedInteractions),
        JSON.stringify(['b612_rose', 'b612_volcano']));

    // 未知 choiceId 不抛错、不产生结算
    const unknown = WorldState.choose(swept, 'not_a_real_choice');
    assert.equal(JSON.stringify(unknown.usedInteractions), JSON.stringify(swept.usedInteractions));
    assert.equal(WorldState.currentPlanet(unknown), 'galaxy');
});

test('WorldState endingOf 三种结局可复现且未到水井不判结局', () => {
    const WorldState = loadWorldState(createWorldStorage());
    const run = (state, ids) => ids.reduce((s, id) => WorldState.choose(s, id), state);

    // 园丁（GDD §5.3 路径 A）：蛇必须主动拒绝，snakeHeard=false 与 null 严格区分
    let gardener = run(WorldState.initial(), ['water', 'pull', 'tame', 'refuse']);
    assert.equal(WorldState.endingOf(gardener), null);
    gardener = WorldState.choose(gardener, 'go_back');
    assert.equal(gardener.usedInteractions.slice(-1)[0], 'earth_well');
    assert.equal(WorldState.endingOf(gardener), 'gardener');

    // 朋友（路径 B）：园丁条件失败，狐狸驯服且相助飞行员
    let friend = run(WorldState.initial(), ['ignore', 'leave', 'help', 'tame', 'listen']);
    assert.equal(WorldState.endingOf(friend), null);
    friend = WorldState.choose(friend, 'keep_walking');
    assert.equal(WorldState.endingOf(friend), 'friend');

    // 旅人（路径 C）：园丁与朋友均失败，兜底旅人
    let traveler = run(WorldState.initial(), ['pluck', 'leave', 'decline', 'free', 'listen']);
    traveler = WorldState.choose(traveler, 'go_back');
    assert.equal(WorldState.endingOf(traveler), 'traveler');

    // 不做任何交互直接到水井同样兜底旅人；但未到水井前 endingOf 必为 null
    assert.equal(WorldState.endingOf(WorldState.initial()), null);
    const onlyWell = WorldState.choose(WorldState.initial(), 'go_back');
    assert.equal(WorldState.endingOf(onlyWell), 'traveler');
});

test('B612 实际 GLB 节点绑定、交互和跨极移动', async () => {
    const THREE = require('../js/vendor/three/three.min.js');
    const { TextDecoder } = require('node:util');
    const noop = () => {};
    const context = vm.createContext({
        THREE, console, AbortController, TextDecoder, setTimeout, clearTimeout,
        document: { createElement: () => ({ getContext: () => ({
            fillRect: noop,
            createLinearGradient: () => ({ addColorStop: noop }),
            createRadialGradient: () => ({ addColorStop: noop })
        }) }) },
        fetch: async file => ({ ok: true, arrayBuffer: async () => {
            const data = fs.readFileSync(path.join(root, file));
            return data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength);
        } })
    });
    context.self = context;
    const modules = ['vendor/three/loaders/GLTFLoader', 'world/world-markers', 'world/world-scenes', 'world/world-player', 'world/world-home'];
    for (const file of modules) vm.runInContext(read('js/' + file + '.js'), context);
    const level = context.WorldScenes.buildB612();
    const camera = new THREE.PerspectiveCamera();
    const player = context.WorldPlayer.create(camera, {}, level.groundProbe, {
        spherical: true, radius: level.radius, blockers: level.blockers
    });
    player.position.fromArray(level.spawn);
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(level.scene.userData.modelStatus, 'ready');
    assert.equal(player.object.userData.modelStatus, 'ready');
    assert.equal(level.interactables.length, 4);
    for (const entry of level.interactables) {
        assert.ok(entry.position && Math.abs(entry.position.length() - 10) < 0.02, entry.id);
        assert.ok(level.scene.getObjectByName(entry.object.name));
    }
    level.applyFlags({ baobabPulled: true, roseWatered: 1 });
    assert.equal(level.scene.getObjectByName('BaobabSprout').visible, false);
    assert.ok(level.scene.getObjectByName('Rose').scale.x > 1);
    const home = context.WorldHome.create(level, player, camera);
    const world = loadWorldState(createWorldStorage());
    const legacy = world.initial();
    legacy.scene = 'b612';
    legacy.visited.b612 = true;
    delete legacy.home;
    world.save(legacy);
    let state = world.load();
    assert.equal(state.home.stage, 0);
    assert.deepEqual(state.home, world.homeProgress(legacy));
    const spawn = player.position.clone();
    player.press('KeyS', true);
    for (let i = 0; i < 10; i++) {
        player.update(1 / 60);
        home.tick(state.home, 1 / 60);
        home.scan(state);
    }
    player.press('KeyS', false);
    assert.ok(player.position.distanceTo(spawn) > .9, '旧存档进入后能持续移动');
    function walkTo(id) {
        let result = home.scan(state);
        assert.equal(result.focus.id, id);
        home.guide();
        for (let step = 0; player.guiding() && step < 600; step++) {
            player.update(1 / 60);
        }
        assert.equal(player.guiding(), false, '带路未能抵达 ' + id);
        result = home.scan(state);
        assert.equal(result.pending?.id, id);
    }
    home.select('dusk');
    walkTo('chair');
    const before = player.position.clone();
    home.act('chair');
    home.tick(state.home, 6);
    assert.ok(player.position.distanceTo(level.extras.nodes.Chair.position) < 0.6);
    home.stand();
    assert.ok(player.position.distanceTo(before) < 0.001);
    home.select('garden');
    for (const id of ['can', 'fill', 'uncover', 'pour', 'left', 'place', 'right', 'place', 'roots', 'observe']) {
        walkTo(id);
        home.act(id);
        state = world.homeAction(state, id);
        home.tick(state.home, 4);
    }
    assert.equal(state.home.placed, 3);
    assert.equal(state.home.route, true);
    assert.equal(level.extras.nodes.Roots_Telescope.visible, false);
    player.dispose();
    const walker = context.WorldPlayer.create(camera, {}, level.groundProbe, {
        spherical: true, radius: level.radius, blockers: level.blockers
    });
    // 选择无遮挡的大圆，沿经线穿过两个 Z 轴极点并回到起点。
    level.blockers.length = 0;
    walker.position.set(0, 10, 0);
    walker.press('KeyW', true);
    let lowest = 10;
    const last = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < 629; i++) {
        walker.update(1 / 60);
        assert.ok(Math.abs(walker.position.length() - 10) < 1e-6);
        assert.ok(camera.up.dot(last) > 0.999);
        last.copy(camera.up);
        lowest = Math.min(lowest, walker.position.y);
    }
    assert.ok(lowest < -9.99 && walker.position.y > 9.99);
    walker.dispose();
    context.WorldScenes.dispose(level);
});

test('B612 照料、搬运和航路分别存档，不能跳过取水或重复放置', () => {
    const world = loadWorldState(createWorldStorage());
    let state = world.initial();
    const act = action => {
        state = world.homeAction(state, action);
        assert.deepEqual(world.load().home, state.home);
    };
    assert.equal(world.homeAction(state, 'pour'), state);
    assert.equal(world.homeAction(state, 'observe'), state);
    act('roots');
    act('observe');
    assert.equal(state.home.route, true);
    assert.equal(state.flags.roseWatered, null);
    act('can');
    act('fill');
    state = world.choose(state, 'pull');
    assert.equal(world.load().home.stage, 2);
    act('uncover');
    assert.equal(state.flags.roseWatered, null);
    act('pour');
    assert.equal(state.flags.roseWatered, 1);
    act('right');
    act('sunset');
    assert.equal(world.load().home.carrying, 2);
    act('place');
    assert.equal(world.homeAction(state, 'right'), state);
    act('left');
    act('place');
    assert.equal(world.load().home.placed, 3);
    assert.equal(world.load().home.sunsets, 1);
    assert.equal(world.load().home.route, true);
    const legacy = world.initial();
    delete legacy.home;
    legacy.flags.roseWatered = 1;
    world.save(legacy);
    assert.equal(world.load().home.stage, 4);
});
