// 《小王子》3D 世界 · 场景与交互点资源模块
// 契约：ARCHITECTURE §3.1/§3.2；GDD §3 场景设计、§4 交互点数据表、§9 几何体与配色。
// 职责边界：只搭建场景与 marker，不读输入、不写存档。
(function (root) {
    'use strict';
    var B612_RADIUS = 10, EARTH_SIZE = 120, EARTH_MAX_RADIUS = 55;

    // ─── GDD §4 交互点完整配置表（台词、坐标、数值逐字采用，不得改写语义）────────────
    var INTERACTIONS = [
        { id: 'b612_rose', planet: 'b612', position: [0, 8.192, 5.736], marker: 'rose', triggerRadius: 2.2,
            prompt: '和玫瑰说话',
            dialog: { speaker: '玫瑰', lines: [
                '你终于来了。你知道吗，在你来到这颗星球以前，我已经独自晒了很久的太阳。',
                '我是全世界独一无二的玫瑰——至少，在这颗小行星上是这样。',
                '晚风有点凉。我的四根刺可以吓唬老虎，却保护不了我自己的花瓣。',
                '……你只是站着看吗？'] },
            choices: [
                { id: 'water', text: '浇一壶清水，再替她挡一挡风', effects: { roseWatered: 1 } },
                { id: 'ignore', text: '什么也不做，默默转身离开', effects: { roseWatered: 0 } },
                { id: 'pluck', text: '摘下一片花瓣，夹进衣襟里', effects: { roseWatered: -1 } } ],
            once: true },
        { id: 'b612_baobab', planet: 'b612', position: [1.769, 3.746, 9.101], marker: 'baobab', triggerRadius: 2.2,
            prompt: '处理猴面包树苗',
            dialog: { speaker: '旁白', lines: [
                '泥土鼓起一小块，两瓣嫩绿的叶子正探头探脑。此刻它看起来无害极了。',
                '可我知道，猴面包树长大以后，根须会撑破整颗小行星。',
                '在它还是树苗的时候动手，是这颗小星球每天最重要的规矩。'] },
            choices: [
                { id: 'pull', text: '趁它还小，连根拔除', effects: { baobabPulled: true } },
                { id: 'leave', text: '留着吧，一株小苗能怎样', effects: { baobabPulled: false } } ],
            once: true },
        { id: 'b612_volcano', planet: 'b612', position: [-4.217, 7.660, -4.851], marker: 'volcano', triggerRadius: 2.0,
            prompt: '清扫火山',
            dialog: { speaker: '旁白', lines: [
                '两座活火山，一座死火山，整齐地立在星球背面。',
                '活火山可以热早餐，死火山也说不定哪天会醒来。',
                '每天早上把它们细细打扫一遍，是我和这颗星球的约定。'] },
            choices: [
                { id: 'sweep_careful', text: '像往常一样，三座都细细扫净', effects: {} },
                { id: 'sweep_quick', text: '随便扫两下，能看见底就行', effects: {} } ],
            once: true },
        { id: 'b612_telescope', planet: 'b612', position: [5.841, 6.820, 4.401], marker: 'telescope', triggerRadius: 2.0,
            prompt: '看一场日落',
            dialog: { speaker: '旁白', lines: [
                '把椅子挪动几步，就能再看一次日落。在 B612 上，一天可以看四十三次日落。',
                '你知道吗，人难过的时候，是会爱上日落的。'] },
            choices: [
                { id: 'watch_44', text: '坐下，看今天的第四十四次日落', effects: {} },
                { id: 'walk_away', text: '记下这个位置，改天再看', effects: {} } ],
            once: true },
        { id: 'earth_pilot', planet: 'earth', position: [8, 0, -6], marker: 'pilot', triggerRadius: 2.8,
            prompt: '帮助坠机的飞行员',
            dialog: { speaker: '飞行员', lines: [
                '我的发动机卡死在沙漠里了。离最近的村镇，还有一千英里。',
                '随身带的水只够撑八天。要么修好它，要么走出去——没有第三种选择。',
                '图纸、扳手、油管，全摊在沙上。你……能帮我递一下扳手吗？'] },
            choices: [
                { id: 'help', text: '蹲下来，陪他一起修发动机', effects: { pilotHelped: true } },
                { id: 'decline', text: '我还要去找水井，只能祝你好运', effects: { pilotHelped: false } } ],
            once: true },
        { id: 'earth_fox', planet: 'earth', position: [-9, 0, 4], marker: 'fox', triggerRadius: 2.5,
            prompt: '靠近狐狸',
            dialog: { speaker: '狐狸', lines: [
                '你好。我是一只狐狸。',
                '对我来说，你还只是一个小男孩，和其他成千上万个小男孩没有什么两样。',
                '但是，如果你驯服了我，我们就互相需要了。你对我而言，将是世界上独一无二的。',
                '驯服需要耐心。你要每天坐得离我近一点，什么也不用说——语言，是误会的源头。',
                '然后，你要在固定的时间来。如果你下午四点来，从三点起，我就开始感到幸福。'] },
            choices: [
                { id: 'tame', text: '每天靠近一点，完成驯服的仪式', effects: { foxTamed: true } },
                { id: 'free', text: '我们都保持自由，这样也很好', effects: { foxTamed: false } } ],
            once: true },
        { id: 'earth_snake', planet: 'earth', position: [3, 0, 10], marker: 'snake', triggerRadius: 2.2,
            prompt: '听蛇说话',
            dialog: { speaker: '蛇', lines: [
                '晚安。在这片沙漠里，你在找谁？',
                '凡是我碰过的人，我都能把他送回他来的地方。',
                '你这么纯洁，又来自一颗那么小的星球……',
                '哪天你想回去了，就来这里找我。我比手指还快，却没有任何人能看见我的来去。'] },
            choices: [
                { id: 'listen', text: '记住他的话，把约定藏进心里', effects: { snakeHeard: true } },
                { id: 'refuse', text: '后退一步，拒绝这个约定', effects: { snakeHeard: false } } ],
            once: true },
        { id: 'earth_well', planet: 'earth', position: [-4, 0, -12], marker: 'well', triggerRadius: 2.5,
            prompt: '在井边做出决定',
            dialog: { speaker: '旁白', lines: [
                '沙漠里的井不只是一口井。它有石头的井沿、轱辘、绳子，还有一桶打上来的、带着星光的水。',
                '飞行员的发动机重新响了，狐狸有了麦田的颜色，蛇的承诺还在沙上发亮。',
                '现在轮到你决定：回那颗很小很小的星球去，还是继续在地球上走一走。'] },
            choices: [
                { id: 'go_back', text: '是时候回去了，玫瑰还在等我', effects: {} },
                { id: 'keep_walking', text: '再走一走，让沙漠陪我一段路', effects: {} } ],
            once: true }
    ];
    function byPlanet(planet) {
        return INTERACTIONS.filter(function (point) { return point.planet === planet; });
    }

    // ─── 通用构建工具 ─────────────────────────────────────────────
    function std(color, options) {
        return new THREE.MeshStandardMaterial(Object.assign(
            { color: color, roughness: 0.85, metalness: 0.05 }, options || {}));
    }
    function makeMesh(geometry, material) {
        var mesh = new THREE.Mesh(geometry, material);
        mesh.castShadow = true; mesh.receiveShadow = true;
        return mesh;
    }
    function cylinder(rTop, rBottom, height, material, segments) {
        return makeMesh(new THREE.CylinderGeometry(rTop, rBottom, height, segments || 12), material);
    }
    function sphere(radius, material, segments) {
        var seg = segments || 16;
        return makeMesh(new THREE.SphereGeometry(radius, seg, Math.max(8, seg / 2)), material);
    }
    function box(width, height, depth, material) { return makeMesh(new THREE.BoxGeometry(width, height, depth), material); }
    function cone(radius, height, material, segments) { return makeMesh(new THREE.ConeGeometry(radius, height, segments || 12), material); }

    // ─── marker 构建已拆分至 world-markers.js（ARCHITECTURE §7 单文件 500 行红线）───
    // GDD §9 几何体映射与配色由 root.WorldMarkers.build(key) 提供，本文件只做场景组装。

    /** 生成天顶→地平线的渐变天幕（BackSide 大球内置 CanvasTexture） */
    function skyDome(topColor, horizonColor, lowColor) {
        var canvas = document.createElement('canvas');
        canvas.width = 4; canvas.height = 256;
        var ctx = canvas.getContext('2d');
        var gradient = ctx.createLinearGradient(0, 0, 0, 256);
        gradient.addColorStop(0, topColor);
        gradient.addColorStop(0.5, horizonColor);
        gradient.addColorStop(1, lowColor);
        ctx.fillStyle = gradient; ctx.fillRect(0, 0, 4, 256);
        var texture = new THREE.CanvasTexture(canvas);
        texture.minFilter = THREE.LinearFilter;
        return new THREE.Mesh(new THREE.SphereGeometry(90, 24, 16),
            new THREE.MeshBasicMaterial({ map: texture, side: THREE.BackSide, fog: false }));
    }

    /** 组装单个场景的交互点邻域表（架构 §7：检测只查本表，不遍历 scene children） */
    function assembleInteractions(scene, planet, placer) {
        var markersById = {}, interactables = [], pulse = [];
        byPlanet(planet).forEach(function (point) {
            var marker = root.WorldMarkers.build(point.marker);
            placer(marker, point);
            scene.add(marker);
            markersById[point.id] = marker;
            interactables.push({ id: point.id, object: marker, label: point.prompt });
            // 关键 marker 呼吸式缩放登记（精修：仅演出，由编排层逐帧驱动，不改交互语义）
            if (marker.userData.pulse) pulse.push({ object: marker, phase: pulse.length * 1.3 });
        });
        return { markersById: markersById, interactables: interactables, pulse: pulse };
    }

    // ─── 星系场景（GDD §3.2）──────────────────────────────────────
    function buildGalaxy() {
        var scene = new THREE.Scene();
        scene.background = new THREE.Color('#0B1030');
        scene.add(new THREE.AmbientLight(0xffffff, 0.35));
        var starLight = new THREE.DirectionalLight('#FFE9B0', 0.9);
        starLight.position.set(8, 12, 6); scene.add(starLight);
        var spin = [];
        // 三层星粒子，密度比 4:2:1；白与暖金约 7:3
        [600, 300, 150].forEach(function (count, layer) {
            var positions = new Float32Array(count * 3);
            var colors = new Float32Array(count * 3);
            var white = new THREE.Color('#FFFFFF'), gold = new THREE.Color('#FFE9B0');
            for (var i = 0; i < count; i++) {
                var radius = 60 + Math.random() * 35;
                var theta = Math.random() * Math.PI * 2;
                var phi = Math.acos(2 * Math.random() - 1);
                positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
                positions[i * 3 + 1] = radius * Math.cos(phi);
                positions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);
                var c = Math.random() < 0.7 ? white : gold;
                colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
            }
            var geometry = new THREE.BufferGeometry();
            geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
            geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
            var points = new THREE.Points(geometry, new THREE.PointsMaterial({
                size: 0.55 + layer * 0.25, vertexColors: true, transparent: true, opacity: 0.9 }));
            scene.add(points); spin.push(points);
        });
        function planetGroup(x, color, glowColor, radius) {
            var group = new THREE.Group();
            group.position.set(x, x > 0 ? -2 : 2, 0);
            group.add(makeMesh(new THREE.SphereGeometry(radius, 24, 18), std(color)));
            group.add(new THREE.Mesh(new THREE.SphereGeometry(radius * 1.32, 20, 14),
                new THREE.MeshBasicMaterial({ color: glowColor, transparent: true, opacity: 0.22,
                    side: THREE.BackSide, depthWrite: false })));
            scene.add(group); spin.push(group);
            // 点击热区大于球体本身；opacity 0 但 visible=true，保证 Raycaster 可命中
            var hit = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.7, 12, 10),
                new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
            hit.position.copy(group.position); scene.add(hit);
            return { group: group, hit: hit };
        }
        var b612 = planetGroup(-30, '#D98E5A', '#FFD9A0', 3.2);
        var earth = planetGroup(30, '#3E7CB1', '#6FB7FF', 3.2);
        var atmosphere = new THREE.Mesh(new THREE.SphereGeometry(3.8, 20, 14),
            new THREE.MeshBasicMaterial({ color: '#6FB7FF', transparent: true, opacity: 0.22,
                side: THREE.BackSide, depthWrite: false }));
        atmosphere.position.copy(earth.group.position); scene.add(atmosphere);
        // 未解锁锁标记（GDD §9.4），显隐由编排层按 visited.b612 切换
        var lockGroup = new THREE.Group();
        var lockBody = box(0.7, 0.55, 0.3, std('#8E8A86'));
        lockBody.position.y = -0.15; lockGroup.add(lockBody);
        var lockBeam = makeMesh(new THREE.TorusGeometry(0.28, 0.07, 8, 18, Math.PI), std('#8E8A86'));
        lockBeam.position.y = 0.18; lockGroup.add(lockBeam);
        lockGroup.position.copy(earth.group.position).add(new THREE.Vector3(0, 4.6, 0));
        scene.add(lockGroup);
        // 六颗装饰暗点：不注册 Raycaster，永不响应点击（架构 §5）
        for (var d = 0; d < 6; d++) {
            var dot = sphere(0.5 + Math.random() * 0.5,
                std('#3A3F55', { emissive: '#15182A', emissiveIntensity: 0.4 }), 10);
            var angle = (d / 6) * Math.PI * 2;
            dot.position.set(Math.cos(angle) * 52, -14 + Math.random() * 28, Math.sin(angle) * 52);
            scene.add(dot);
        }
        return {
            scene: scene,
            interactables: [
                { id: 'b612', object: b612.hit, label: 'B612 小行星' },
                { id: 'earth', object: earth.hit, label: '地球' } ],
            markersById: {}, groundProbe: null, spawn: [0, 0, 0], maxRadius: Infinity,
            extras: { spin: spin, pulse: [], earthLock: lockGroup, planetPositions: {
                b612: b612.group.position.clone(), earth: earth.group.position.clone() } }
        };
    }

    // ─── B612 小行星（GDD §3.3）───────────────────────────────────
    function b612GroundProbe(x, z) {
        // 球面方程闭式解：x² + y² + z² = R²，取上半球（架构 §7 R1 缓解）
        var remain = B612_RADIUS * B612_RADIUS - x * x - z * z;
        return remain > 0 ? Math.sqrt(remain) : 0;
    }
    // 只在当前场景存活时挂载。两个 GLB 均内嵌材质，不依赖外部贴图。
    function loadModel(owner, file, required, ready) {
        var abort = new AbortController();
        owner.userData.cancelLoad = function () { abort.abort(); };
        owner.userData.modelStatus = 'loading';
        fetch('assets/models/' + file, { signal: abort.signal }).then(function (response) {
            if (!response.ok) throw new Error('HTTP ' + response.status);
            return response.arrayBuffer();
        }).then(function (buffer) {
            return new Promise(function (resolve, reject) {
                new THREE.GLTFLoader().parse(buffer, '', resolve, reject);
            });
        }).then(function (gltf) {
            var model = gltf.scene;
            if (abort.signal.aborted) { dispose({ scene: model }); return; }
            var nodes = {};
            required.forEach(function (key) { nodes[key] = model.getObjectByName(key); });
            if (required.some(function (key) { return !nodes[key]; })) {
                dispose({ scene: model });
                throw new Error('模型缺少必要节点');
            }
            model.traverse(function (mesh) {
                if (!mesh.isMesh) return;
                mesh.castShadow = mesh.receiveShadow = true;
                if (mesh.material.name === 'Crystal') {
                    // r128 的透射在无环境贴图时会遮住花朵，用薄层透明玻璃替代。
                    mesh.material.transmission = 0;
                    mesh.material.transparent = true;
                    mesh.material.opacity = 0.13;
                    mesh.material.depthWrite = false;
                    mesh.material.side = THREE.FrontSide;
                    mesh.castShadow = false;
                    mesh.renderOrder = 2;
                }
            });
            ready(model, nodes);
            owner.userData.modelStatus = 'ready';
        }).catch(function (err) {
            if (abort.signal.aborted) return;
            owner.userData.modelStatus = 'fallback';
            console.warn('保留简化模型', file, err);
        });
    }

    function buildB612(registry) {
        var scene = new THREE.Scene();
        var sky = skyDome('#102647', '#254764', '#171939');
        sky.material.map.encoding = THREE.sRGBEncoding;
        scene.add(sky);
        var stars = [];
        for (var i = 0; i < 1900; i++) {
            var v = new THREE.Vector3().setFromSphericalCoords(74, Math.acos(Math.random() * 2 - 1), Math.random() * Math.PI * 2);
            stars.push(v.x, v.y, v.z);
        }
        var field = new THREE.BufferGeometry();
        field.setAttribute('position', new THREE.Float32BufferAttribute(stars, 3));
        scene.add(new THREE.Points(field, new THREE.PointsMaterial({ color: 0xffedc7, size: 0.16 })));
        var fallback = new THREE.Group();
        scene.add(fallback);
        var sun = new THREE.DirectionalLight('#ffdfb2', 0.97);
        sun.position.set(23, 16, 8); sun.castShadow = true;
        sun.shadow.mapSize.set(1024, 1024);
        sun.shadow.normalBias = 0.025;
        sun.shadow.bias = -0.00025;
        sun.shadow.camera.left = -18; sun.shadow.camera.right = 18;
        sun.shadow.camera.top = 18; sun.shadow.camera.bottom = -18;
        scene.add(sun);
        var ambient = new THREE.HemisphereLight('#ffefdb', '#dbc9ff', 0.54);
        scene.add(ambient);
        fallback.add(makeMesh(new THREE.SphereGeometry(B612_RADIUS, 40, 28), std('#D98E5A')));
        for (var i = 0; i < 10; i++) { // 8~12 颗低面数石子
            var angle = Math.random() * Math.PI * 2;
            var radius = 2 + Math.random() * 6;
            var x = Math.cos(angle) * radius, z = Math.sin(angle) * radius;
            var stone = makeMesh(new THREE.DodecahedronGeometry(0.2 + Math.random() * 0.3, 0), std('#C47B4E'));
            stone.position.set(x, b612GroundProbe(x, z) + 0.1, z);
            fallback.add(stone);
        }
        // 曲面边缘暖色夕阳圆盘（带薄光晕）
        var sunset = new THREE.Group();
        var disc = document.createElement('canvas');
        disc.width = disc.height = 256;
        var brush = disc.getContext('2d');
        var glow = brush.createRadialGradient(128, 128, 0, 128, 128, 128);
        glow.addColorStop(0, '#fffce2');
        glow.addColorStop(0.28, '#ffcf75');
        glow.addColorStop(0.29, 'rgba(255,171,76,.6)');
        glow.addColorStop(1, 'rgba(255,126,66,0)');
        brush.fillStyle = glow;
        brush.fillRect(0, 0, 256, 256);
        var halo = new THREE.Sprite(new THREE.SpriteMaterial({
            map: new THREE.CanvasTexture(disc), transparent: true, depthWrite: false, fog: false
        }));
        halo.scale.setScalar(17);
        sunset.add(halo);
        sunset.position.set(21, 33, -31);
        scene.add(sunset);

        var assembled = assembleInteractions(fallback, 'b612', function (marker, point) {
            marker.position.fromArray(point.position).setLength(B612_RADIUS);
            marker.quaternion.setFromUnitVectors(
                new THREE.Vector3(0, 1, 0), marker.position.clone().normalize());
        });
        var anchors = { b612_rose: 'RosePot', b612_baobab: 'BaobabSprout',
            b612_volcano: 'B612_Volcano_A', b612_telescope: 'Telescope' };
        var blockers = [], extras = { spin: [], pulse: assembled.pulse };
        var flags = {};
        function applyFlags(next) {
            flags = next;
            assembled.markersById.b612_baobab.visible = flags.baobabPulled !== true;
            var rose = assembled.markersById.b612_rose;
            rose.scale.setScalar(flags.roseWatered === 1 ? 1.09 : 1);
        }
        loadModel(scene, 'b612_scene.glb', Object.values(anchors).concat([
            'B612_Planet', 'B612_Volcano_B', 'B612_Volcano_C', 'RoseDome', 'Rose', 'Corolla', 'Chair', 'WateringCan', 'Spring',
            'Windbreak_L', 'Windbreak_R', 'Roots_Telescope'
        ]), function (model, nodes) {
            scene.add(model);
            model.updateMatrixWorld(true);
            extras.nodes = nodes;
            fallback.visible = false;
            extras.pulse = [];
            assembled.interactables.forEach(function (entry) {
                var node = nodes[anchors[entry.id]];
                entry.object = node;
                entry.position = node.getWorldPosition(new THREE.Vector3());
                if (entry.id === 'b612_volcano') {
                    // 交互中心放在朝向花园的山脚，避免玩家必须进入山体。
                    entry.position.lerp(nodes.RosePot.position, 0.22).setLength(B612_RADIUS);
                }
                assembled.markersById[entry.id] = node;
            });
            assembled.markersById.b612_rose = nodes.Rose;
            ['B612_Volcano_A', 'B612_Volcano_B', 'B612_Volcano_C', 'RosePot', 'Telescope'].forEach(function (key, i) {
                blockers.push({ center: nodes[key].getWorldPosition(new THREE.Vector3()),
                    radius: [2.33, 2.82, 2.2, 0.8, 0.61][i] });
            });
            applyFlags(flags);
        });
        return {
            applyFlags: applyFlags, blockers: blockers, radius: B612_RADIUS,
            scene: scene, interactables: assembled.interactables,
            markersById: assembled.markersById, groundProbe: b612GroundProbe,
            spawn: new THREE.Vector3(-0.91, 7.11, 6.97).setLength(B612_RADIUS).toArray(),
            extras: extras,
            lighting: { sun: sun, ambient: ambient, sky: sky, sunset: sunset }
        };
    }

    // ─── 地球沙漠（GDD §3.4）──────────────────────────────────────
    function buildEarth(registry) {
        var scene = new THREE.Scene();
        scene.add(skyDome('#9FC3E8', '#F2D9A0', '#F2D9A0'));
        scene.fog = new THREE.Fog('#F2D9A0', 40, 110);
        var sun = new THREE.DirectionalLight('#FFE2B0', 1.1);
        sun.position.set(20, 30, 12); sun.castShadow = true;
        sun.shadow.mapSize.set(1024, 1024);
        sun.shadow.camera.left = -40; sun.shadow.camera.right = 40;
        sun.shadow.camera.top = 40; sun.shadow.camera.bottom = -40;
        scene.add(sun);
        scene.add(new THREE.HemisphereLight('#9FC3E8', '#E8C88E', 0.4));
        var ground = makeMesh(new THREE.PlaneGeometry(EARTH_SIZE, EARTH_SIZE), std('#E8C88E'));
        ground.rotation.x = -Math.PI / 2; scene.add(ground);
        var duneMat = std('#DCB87C');
        for (var i = 0; i < 6; i++) { // 5~7 个半埋压扁沙丘
            var dune = sphere(1, duneMat, 14);
            dune.scale.set(4 + Math.random() * 3, 0.8, 2.5 + Math.random() * 2);
            dune.position.set(-40 + Math.random() * 80, -0.4, -40 + Math.random() * 80);
            scene.add(dune);
        }
        var assembled = assembleInteractions(scene, 'earth', function (marker, point) {
            marker.position.set(point.position[0], 0, point.position[2]);
        });
        return {
            scene: scene, interactables: assembled.interactables,
            markersById: assembled.markersById,
            groundProbe: function () { return 0; },
            spawn: [0, 0, 0], maxRadius: EARTH_MAX_RADIUS,
            extras: { spin: [], pulse: assembled.pulse }
        };
    }

    /**
     * 释放场景句柄本次创建的全部几何/材质/纹理，防显存泄漏（架构 §7）。
     * @param {object} sceneHandle buildGalaxy/buildB612/buildEarth 的返回值
     */
    function dispose(sceneHandle) {
        if (!sceneHandle || !sceneHandle.scene) return;
        if (sceneHandle.scene.userData.cancelLoad) sceneHandle.scene.userData.cancelLoad();
        sceneHandle.scene.traverse(function (object) {
            if (object.geometry) object.geometry.dispose();
            var material = object.material;
            if (Array.isArray(material)) {
                material.forEach(disposeMaterial);
            } else if (material) {
                disposeMaterial(material);
            }
        });
        function disposeMaterial(m) {
            if (m.map) m.map.dispose();
            m.dispose();
        }
    }

    root.WorldScenes = {
        INTERACTIONS: INTERACTIONS, byPlanet: byPlanet,
        buildGalaxy: buildGalaxy, buildB612: buildB612, buildEarth: buildEarth,
        loadModel: loadModel, dispose: dispose, B612_RADIUS: B612_RADIUS
    };
})(typeof window !== 'undefined' ? window : this);
