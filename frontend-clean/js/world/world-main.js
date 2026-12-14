// 《小王子》3D 世界 · 入口编排层
// 契约：ARCHITECTURE §3.1/§5/§6/§7；本文件只做状态机、HUD 绑定、Raycaster、飞行与模块串联，
// 场景细节一律委托 WorldScenes，移动委托 WorldPlayer。
(function () {
    'use strict';
    var FLY_DURATION = 2000;      // GDD §11.1：飞行 tween 限定 1.5~2.5s，取基准 2.0s
    var LINE_DURATION = 2200;     // GDD §6.4：单句台词基准停留 2.2s
    var UNLOCK_HINT = '先回到 B612 看看吧';
    var TOP_COPY = {
        galaxy: { title: '星系 · 选择一颗星球', sub: '选择 B612 开始探索' },
        b612: { title: 'B612 小行星 · 回家的路', sub: 'WASD 移动 · 空格跳跃 · E 互动 · F 返回星图' },
        earth: { title: '地球 · 撒哈拉沙漠', sub: '按 F 飞回星系' } };
    var ENDING_COPY = {
        gardener: { title: '结局 · 星球的园丁', body: '你回到了 B612。玫瑰的四根刺还撑着晚风，猴面包树再也没有机会发芽。你每天清扫火山、挪动椅子看日落，替一朵骄傲的花挡风。真正重要的东西，用眼睛是看不见的——你用日复一日的照料，看见了它。' },
        friend: { title: '结局 · 麦田的颜色', body: '风吹过麦田，金色的浪让你想起狐狸的耳朵。你没有成为最尽职的园丁，却学会了驯服：因为你为朋友花了时间，他才变得独一无二。地球上从此有了一个会想念你的人，和一口会唱歌的井。' },
        traveler: { title: '结局 · 继续赶路的人', body: '沙漠的星光落在肩上，你没有为任何一处停留。旅人也有旅人的真理：每一次相遇都是路过，每一颗星球都只是坐标。只是偶尔，在看见日落的时候，你会想起一朵花、一只狐狸，和一句没有答应的承诺。' }
    };
    var SPEAKER_TONE = { '玫瑰': '#D95766', '狐狸': '#E0914C', '蛇': '#7C8B86', '飞行员': '#C2A878', '旁白': '#8E8A86' };
    // GDD §6.2 五枚状态芯片定义（文案逐字采用）
    var CHIP_DEFS = [
        { key: 'roseWatered', name: '玫瑰', icon: 'flower', text: function (v) {
            return v === 1 ? '玫瑰 · 已浇灌' : v === 0 ? '玫瑰 · 被冷落' : v === -1 ? '玫瑰 · 花瓣被摘' : '玫瑰 · 尚未抉择';
        }, tone: function (v) { return v === 1 ? 'positive' : (v === null ? 'neutral' : 'negative'); } },
        { key: 'baobabPulled', name: '树苗', icon: 'sprout', text: function (v) {
            return v === true ? '猴面包树 · 已拔除' : v === false ? '猴面包树 · 放任生长' : '树苗 · 尚未处理';
        }, tone: function (v) { return v === true ? 'positive' : (v === null ? 'neutral' : 'warning'); } },
        { key: 'pilotHelped', name: '飞行员', icon: 'wrench', text: function (v) {
            return v === true ? '飞行员 · 已相助' : v === false ? '飞行员 · 擦肩而过' : '飞行员 · 尚未结识';
        }, tone: function (v) { return v === true ? 'positive' : (v === null ? 'neutral' : 'negative'); } },
        { key: 'foxTamed', name: '狐狸', icon: 'fox', text: function (v) {
            return v === true ? '狐狸 · 已驯服' : v === false ? '狐狸 · 各自自由' : '狐狸 · 尚未相遇';
        }, tone: function (v) { return v === true ? 'positive' : (v === null ? 'neutral' : 'negative'); } },
        { key: 'snakeHeard', name: '蛇', icon: 'snake', text: function (v) {
            return v === true ? '蛇 · 听信约定' : v === false ? '蛇 · 拒绝约定' : '蛇 · 尚未遇见';
        }, tone: function (v) { return v === true ? 'warning' : (v === false ? 'positive' : 'neutral'); } }
    ];
    var POINT_BY_ID = {};
    var game = null;

    function chipIcon(name) {
        var icons = {
            flower: '<circle cx="12" cy="12" r="3"/><ellipse cx="12" cy="6.5" rx="2.4" ry="3.2"/><ellipse cx="17.5" cy="12" rx="3.2" ry="2.4"/><ellipse cx="12" cy="17.5" rx="2.4" ry="3.2"/><ellipse cx="6.5" cy="12" rx="3.2" ry="2.4"/>',
            sprout: '<path d="M12 21V11"/><path d="M12 12C8 12 6 9 6 6c3.5 0 6 2 6 6z"/><path d="M12 10c0-4 2.5-6 6-6 0 3.5-2.5 6-6 6z"/>',
            wrench: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L4 17l3 3 5.3-5.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-2.4z"/>',
            fox: '<path d="M5 4l3 5h8l3-5-1 8a7 7 0 0 1-12 0z"/><path d="M9 13l3 3 3-3"/>',
            snake: '<path d="M6 5c5 0 5 4 0 6s-5 4 1 6 9 2 11 0"/><circle cx="18" cy="17" r="1.4"/>'
        };
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" ' +
            'stroke-linecap="round" stroke-linejoin="round">' + (icons[name] || '') + '</svg>';
    }

    // ─── 初始化与销毁 ─────────────────────────────────────────────
    window.initWorldGame = function (saveSlot) {
        if (game) return;
        var canvas = document.getElementById('world-canvas');
        var hud = {
            top: document.getElementById('hud-top'), status: document.getElementById('hud-status'),
            prompt: document.getElementById('hud-prompt'), dialog: document.getElementById('hud-dialog'),
            start: document.getElementById('hud-start')
        };
        var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        game = {
            canvas: canvas, hud: hud, renderer: renderer,
            camera: new THREE.PerspectiveCamera(60, 1, 0.1, 300),
            raycaster: new THREE.Raycaster(), clock: new THREE.Clock(),
            rafId: null, listeners: [], timers: [],
            state: window.WorldState.load() || window.WorldState.initial(),
            phase: 'START', sceneName: null, sceneHandle: null, controller: null,
            currentPoint: null, orbitAngle: 0, tween: null, dialog: null,
            starMap: document.getElementById('world-star-map')
        };
        // UnrealBloom 取 GDD §3.2 克制参数（阈值 0.85/强度 0.5/半径 0.4）；composer 只建一次，切场景时重指 renderPass.scene
        game.composer = new THREE.EffectComposer(renderer);
        game.composer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        game.renderPass = new THREE.RenderPass(new THREE.Scene(), game.camera);
        game.composer.addPass(game.renderPass);
        game.composer.addPass(new THREE.UnrealBloomPass(new THREE.Vector2(1, 1), 0.5, 0.4, 0.85));
        on(window, 'resize', handleResize);
        on(window, 'keydown', handleKeyDown);
        on(canvas, 'click', handleCanvasClick);
        game.guide = document.getElementById('home-guide');
        game.cinema = document.getElementById('home-cinema');
        game.caption = document.getElementById('home-caption');
        game.goal = document.getElementById('home-goal');
        game.direction = document.getElementById('home-direction');
        game.actions = Array.from(game.guide.querySelectorAll('[data-home]'));
        game.actions.forEach(function (button) {
            on(button, 'click', function () {
                if (game.phase !== 'SURFACE' || !game.home) return;
                game.home.select(button.dataset.home);
                scanHome();
                button.blur();
            });
        });
        on(document.getElementById('home-walk'), 'click', function (event) {
            if (game.home && game.phase === 'SURFACE') { scanHome(); game.home.guide(); }
            event.currentTarget.blur();
        });
        game.near = document.getElementById('garden-near');
        game.menu = document.getElementById('garden-actions');
        on(game.near, 'change', () => { if (game.home) game.home.pick(game.near.value); game.near.blur(); });
        on(document.getElementById('garden-carry'), 'click', () => { if (game.phase === 'SURFACE' && game.home) game.home.carry(); });
        on(document.getElementById('garden-turn'), 'click', () => { if (game.phase === 'SURFACE' && game.home) game.home.rotate(1); });
        on(game.menu, 'click', event => { if (event.target.dataset.action) interactHome(event.target.dataset.action); });
        on(canvas, 'wheel', event => {
            if (game.phase !== 'SURFACE' || !game.home || !game.home.held()) return;
            event.preventDefault();
            game.home.rotate(Math.sign(event.deltaY));
        }, {passive: false});
        on(window, 'pagehide', () => { if (game.home) game.home.checkpoint(); });
        on(document.getElementById('home-rise'), 'click', leaveSeat);
        var touchPad = document.getElementById('world-touch');
        if (touchPad) {
            on(touchPad, 'pointerdown', function (event) {
                var key = event.target.dataset.key;
                if (!key || game.phase !== 'SURFACE') return;
                event.preventDefault();
                if (key === 'KeyF') { flyBack(); return; }
                event.target.setPointerCapture(event.pointerId);
                game.controller.press(key, true);
            });
            on(touchPad, 'lostpointercapture', function (event) {
                if (game.controller) game.controller.press(event.target.dataset.key, false);
            });
        }
        on(renderer.domElement, 'webglcontextlost', handleContextLost);
        handleResize();
        switchSceneHandle('galaxy');
        refreshTop();
        refreshStatus();
        showStart();
        game.clock.start();
        game.rafId = requestAnimationFrame(frame);
    };
    window.destroyWorldGame = function () {
        if (!game) return;
        cancelAnimationFrame(game.rafId);
        clearHome();
        game.listeners.forEach(function (entry) {
            entry.target.removeEventListener(entry.type, entry.fn, entry.options);
        });
        game.timers.forEach(function (timer) { clearTimeout(timer); });
        if (game.controller) {
            game.sceneHandle.scene.remove(game.controller.object);
            game.controller.dispose();
        }
        window.WorldScenes.dispose(game.sceneHandle);
        // 释放 composer 各 pass（含 UnrealBloomPass 内部 RT/材质）与交换缓冲（架构 §7 防显存泄漏）
        if (game.composer) {
            game.composer.passes.forEach(function (p) { if (typeof p.dispose === 'function') p.dispose(); });
            game.composer.renderTarget1.dispose();
            game.composer.renderTarget2.dispose();
        }
        game.renderer.dispose();
        game.hud.top.parentElement.classList.remove('on-surface');
        ['top', 'status', 'prompt', 'dialog', 'start'].forEach(function (key) {
            if (game.hud[key]) game.hud[key].innerHTML = '';
        });
        hideStarMap();
        game = null;
    };
    function on(target, type, fn, options) {
        target.addEventListener(type, fn, options);
        game.listeners.push({ target: target, type: type, fn: fn, options: options });
    }
    function later(fn, ms) {
        var id = setTimeout(fn, ms);
        game.timers.push(id);
        return id;
    }
    function handleContextLost(event) {
        event.preventDefault();
        game.hud.start.classList.remove('hidden');
        game.hud.start.innerHTML = '<div class="wd-start-card"><h2>渲染上下文丢失</h2>' +
            '<p>WebGL 上下文丢失，请关闭后重新进入《小王子》世界。</p></div>';
    }
    function handleResize() {
        var width = game.canvas.clientWidth || window.innerWidth;
        var height = game.canvas.clientHeight || window.innerHeight;
        game.renderer.setSize(width, height, false);
        if (game.composer) game.composer.setSize(width, height);
        game.camera.aspect = width / height;
        game.camera.updateProjectionMatrix();
        // 窗口比例变化时重算星图热点的 contain 对齐位置
        if (game && game.phase === 'GALAXY' && game.starMap) showStarMap();
    }

    // ─── 星图选星界面（B612 开放，其余星球保留预告）────
    function showStarMap() {
        if (!game.starMap || !window.StarMap) return;
        window.StarMap.render(game.starMap, onSelectPlanet, exitToNebula);
        if (game.state.home && game.state.home.route) {
            var lamp = game.starMap.querySelector('[data-planet="lamplighter"]');
            if (lamp) {
                lamp.classList.add('discovered');
                lamp.querySelector('span').textContent = '点灯人 · 已发现航路';
            }
        }
        game.phase = 'GALAXY';
    }
    function hideStarMap() {
        if (!game.starMap) return;
        game.starMap.classList.add('hidden');
        if (window.StarMap) window.StarMap.clear(game.starMap);
    }
    function onSelectPlanet(planetId) {
        if (!game.starMap || !window.StarMap) return;
        if (planetId === 'b612') {
            hideStarMap();
            enterPlanet(planetId);
            return;
        }
        window.StarMap.showWip(game.starMap, planetId, function () {});
    }
    // 返回星云：切回主界面，main.js 会自动触发 destroyWorldGame 清理
    function exitToNebula() {
        if (typeof window.switchScreen === 'function') window.switchScreen('main');
    }

    // ─── 场景句柄切换与飞行状态机（ARCHITECTURE §5）────────────────
    function switchSceneHandle(name) {
        clearHome();
        hidePrompt();
        if (game.controller) {
            game.controller.dispose();
            game.sceneHandle.scene.remove(game.controller.object);
            game.controller = null;
        }
        if (game.sceneHandle) window.WorldScenes.dispose(game.sceneHandle);
        if (name === 'galaxy') game.sceneHandle = window.WorldScenes.buildGalaxy();
        if (name === 'b612') game.sceneHandle = window.WorldScenes.buildB612(window.WorldScenes.INTERACTIONS);
        if (name === 'earth') game.sceneHandle = window.WorldScenes.buildEarth(window.WorldScenes.INTERACTIONS);
        game.sceneName = name;
        game.renderer.outputEncoding = name === 'b612' ? THREE.sRGBEncoding : THREE.LinearEncoding;
        game.hud.status.hidden = name === 'galaxy';
        if (game.sceneHandle.applyFlags) game.sceneHandle.applyFlags(game.state.flags);
        game.currentPoint = null;
        game.renderPass.scene = game.sceneHandle.scene; // composer 复用，仅重指渲染目标场景
        refreshLockVisibility();
        refreshTop();
        refreshStatus();
    }
    function refreshLockVisibility() {
        if (game.sceneName === 'galaxy' && game.sceneHandle.extras.earthLock) {
            game.sceneHandle.extras.earthLock.visible = !game.state.visited.b612;
        }
    }
    function enterPlanet(planetId) {
        if (game.phase !== 'GALAXY') return;
        // 进入时再次校正内存中的旧进度。旧脚本缺少任务接口时只开放漫游。
        if (planetId === 'b612' && window.WorldState.homeProgress) {
            game.state.home = window.WorldState.homeProgress(game.state);
        }
        switchSceneHandle(planetId);
        var handle = game.sceneHandle;
        var controller = window.WorldPlayer.create(game.camera, game.canvas, handle.groundProbe, {
            spherical: planetId === 'b612', maxRadius: handle.maxRadius,
            radius: handle.radius, blockers: handle.blockers
        });
        game.controller = controller;
        controller.position.fromArray(handle.spawn);
        handle.scene.add(controller.object);
        controller.update(0);
        controller.setInputLocked(true);
        var camera = game.camera;
        var destination = camera.position.clone();
        var rotation = camera.quaternion.clone();
        var distance = 28 / Math.min(1, camera.aspect);
        camera.position.set(0, distance * 0.58, distance * 0.82);
        camera.up.set(0, 1, 0);
        camera.lookAt(0, 1, 0);
        game.phase = 'FLYING';
        game.tween = {
            from: camera.position.clone(), to: destination,
            startRotation: camera.quaternion.clone(), endRotation: rotation,
            elapsed: 0, duration: FLY_DURATION, onComplete: function () {
                controller.setInputLocked(false);
                controller.update(0);
                game.state.scene = planetId;
                game.state.visited[planetId] = true;
                window.WorldState.save(game.state);
                game.phase = 'SURFACE';
                showLockHint();
            }
        };
    }
    function flyBack() {
        if (game.phase !== 'SURFACE') return;
        game.controller.setInputLocked(true);
        switchSceneHandle('galaxy');
        game.state.scene = 'galaxy';
        window.WorldState.save(game.state);
        game.orbitAngle = 0;
        showStarMap();
    }
    // ─── 输入分发（HUD 优先，ARCHITECTURE §2 铁律）─────────────────
    function handleCanvasClick(event) {
        if (game.phase === 'GALAXY') {
            if (game.starMap && !game.starMap.classList.contains('hidden')) return;
            var rect = game.canvas.getBoundingClientRect();
            var pointer = new THREE.Vector2(
                ((event.clientX - rect.left) / rect.width) * 2 - 1,
                -((event.clientY - rect.top) / rect.height) * 2 + 1);
            game.raycaster.setFromCamera(pointer, game.camera);
            var objects = game.sceneHandle.interactables.map(function (item) { return item.object; });
            var hits = game.raycaster.intersectObjects(objects, false);
            if (hits.length === 0) return;
            var targetId = hits[0].object === objects[0]
                ? game.sceneHandle.interactables[0].id
                : game.sceneHandle.interactables[1].id;
            if (targetId === 'earth' && !game.state.visited.b612) {
                showToast(UNLOCK_HINT, 1800);  // 裁决 3：未解锁只出轻提示，不飞行、不锁输入
                return;
            }
            enterPlanet(targetId);
            return;
        }
        if (event.pointerType === 'touch') return;
        if (game.phase === 'SURFACE' && game.controller && !game.controller.isPointerLocked()) {
            game.controller.lock();
            hidePrompt();
        }
    }
    function handleKeyDown(event) {
        if (game.phase === 'SUNSET') {
            if (event.code === 'KeyE' || event.code === 'Escape' || event.code === 'Space') {
                event.preventDefault();
                if (!event.repeat) leaveSeat();
            }
            return;
        }
        if (game.phase === 'SURFACE' && game.home && !event.repeat) {
            if (event.code === 'KeyQ') { game.home.carry(); return; }
            if (event.code === 'KeyX') game.home.rotate(1);
            if (event.code === 'KeyG') { scanHome(); game.home.guide(); }
            if (event.code === 'KeyT') {
                var enabled = game.actions.filter(function (button) { return !button.disabled; });
                var index = enabled.findIndex(function (button) { return button.getAttribute('aria-pressed') === 'true'; });
                game.home.select(enabled[(index + 1) % enabled.length].dataset.home);
            }
        }
        if (game.phase === 'SURFACE' && event.code === 'KeyF') { flyBack(); return; }
        if (game.phase === 'DIALOG' && (event.code === 'Space' || event.code === 'Enter')) {
            event.preventDefault();
            advanceDialog();
        }
    }

    // ─── 主循环 ───────────────────────────────────────────────────
    function frame() {
        game.rafId = requestAnimationFrame(frame);
        var dt = Math.min(game.clock.getDelta(), 0.05);
        game.hud.top.parentElement.classList.toggle('on-surface', game.phase === 'SURFACE');
        if (game.phase === 'GALAXY') {
            game.orbitAngle += dt * 0.08;
            game.camera.position.set(
                Math.cos(game.orbitAngle) * 46, 9 + Math.sin(game.orbitAngle * 0.6) * 3,
                Math.sin(game.orbitAngle) * 46);
            game.camera.up.set(0, 1, 0);
            game.camera.lookAt(0, 0, 0);
            (game.sceneHandle.extras.spin || []).forEach(function (object, index) {
                object.rotation.y += dt * (index % 2 === 0 ? 0.25 : 0.12);
            });
        } else if (game.phase === 'FLYING') {
            updateFlight(dt);
        } else if (game.phase === 'SURFACE') {
            game.controller.update(dt);
            var canPlayHome = game.state.home && window.WorldHome &&
                typeof window.WorldState.homeAction === 'function';
            if (!game.home && canPlayHome && game.sceneHandle.extras.nodes) {
                game.home = window.WorldHome.create(game.sceneHandle, game.controller, game.camera, game.state, () => window.WorldState.save(game.state));
                game.guide.hidden = false;
                refreshStatus();
            }
            if (game.sceneName === 'b612' && !canPlayHome) {
                game.currentPoint = null;
                game.guide.hidden = true;
                showPrompt('可自由移动 · 请刷新页面加载完整任务');
            } else if (game.home) {
                game.home.tick(dt);
                scanHome();
            } else if (game.sceneName === 'b612' && game.sceneHandle.scene.userData.modelStatus === 'loading') {
                showPrompt('正在抵达花园…');
            } else scanNeighborhood();
            // 关键 marker 呼吸式缩放（≤4% 幅度纯演出，不改交互语义与距离检测）
            var pulse = game.sceneHandle.extras.pulse, t = game.clock.elapsedTime;
            for (var pi = 0; pi < pulse.length; pi++) {
                pulse[pi].object.scale.setScalar(1 + Math.sin(t * 2.2 + pulse[pi].phase) * 0.04);
            }
            if (game.controller.input.interact) {
                game.controller.input.interact = false;
                if (game.home) interactHome();
                else if (game.currentPoint) openDialog(game.currentPoint);
            }
        }
        if (game.phase === 'SUNSET') {
            game.home.tick(dt);
            game.caption.textContent = game.home.caption();
        }
        // GLB 顶点色为线性空间，r128 的旧 Bloom 合成链没有最终 sRGB 转换。
        if (game.sceneName === 'b612') game.renderer.render(game.sceneHandle.scene, game.camera);
        else if (game.phase !== 'GALAXY' || !game.starMap || game.starMap.classList.contains('hidden')) game.composer.render();
    }
    function updateFlight(dt) {
        var tween = game.tween;
        tween.elapsed += dt * 1000;
        var progress = Math.min(tween.elapsed / tween.duration, 1);
        var eased = progress < 0.5 ? 2 * progress * progress : 1 - Math.pow(-2 * progress + 2, 2) / 2;
        game.camera.position.lerpVectors(tween.from, tween.to, eased);
        game.camera.quaternion.copy(tween.startRotation).slerp(tween.endRotation, eased);
        if (progress >= 1) { game.tween = null; tween.onComplete(); }
    }
    function clearHome() {
        if (game.home) { game.home.stand(); game.home.checkpoint(); }
        game.nearKey = game.menuKey = null;
        game.home = null;
        game.guide.hidden = game.cinema.hidden = true;
        game.hud.top.parentElement.classList.remove('watching-sunset', 'home-action', 'looking-through');
    }
    function leaveSeat() {
        if (game.phase !== 'SUNSET') return;
        game.home.stand();
        game.hud.top.parentElement.classList.remove('watching-sunset');
        game.cinema.hidden = true;
        game.guide.hidden = false;
        game.controller.setInputLocked(false);
        game.controller.input.interact = false;
        game.phase = 'SURFACE';
        refreshStatus();
    }
    function scanHome() {
        const home = game.home, focus = home.focus(), items = home.nearby(), object = home.target();
        const distance = game.controller.position.distanceTo(focus.node.position);
        game.goal.textContent = focus.label + ' · ' + distance.toFixed(1) + ' m';
        game.direction.textContent = game.controller.guiding() ? '停止带路' : '带路 G';
        const nearKey = items.map(item => item.id).join(',');
        if (game.nearKey !== nearKey) {
            game.nearKey = nearKey;
            game.near.replaceChildren(...items.map(item => new Option(item.label, item.id)));
        }
        if (object) game.near.value = object.id;
        game.near.hidden = !items.length;
        const actions = home.actions();
        const menuKey = actions.map(action => action.join('|')).join(',');
        if (game.menuKey !== menuKey) {
            game.menuKey = menuKey;
            game.menu.replaceChildren(...actions.filter(action => action[0] !== 'carry').map(([id,label]) => {
                const button = document.createElement('button');
                button.type = 'button'; button.dataset.action = id; button.textContent = label;
                return button;
            }));
        }
        document.getElementById('garden-carry').textContent = home.held() ? '放下 Q' : '搬起 Q';
        document.getElementById('garden-turn').hidden = !home.held();
        game.actions.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.home === home.destination())));
        const message = home.message() || (actions.length ? 'E ｜ ' + actions[0][1] : 'WASD 移动 · 空格跳跃');
        showPrompt(message);
        refreshStatus();
    }
    function interactHome(action) {
        if (game.phase !== 'SURFACE' || !game.home) return;
        const home = game.home;
        const first = home.actions()[0];
        if (!action && !first) return;
        home.act(action || first[0]);
        if (home.seated()) {
            game.controller.setInputLocked(true);
            game.controller.unlock();
            game.phase = 'SUNSET';
            game.guide.hidden = true;
            game.cinema.hidden = false;
            game.hud.top.parentElement.classList.add('watching-sunset');
            hidePrompt();
        }
    }

    /** 同场景交互点邻域表检测（≤4 项），禁止遍历 scene children（架构 §7） */
    function scanNeighborhood() {
        if (!game.controller) return;
        var nearest = null, nearestDistance = Infinity;
        game.sceneHandle.interactables.forEach(function (entry) {
            if (game.state.usedInteractions.indexOf(entry.id) >= 0) return;
            var point = POINT_BY_ID[entry.id];
            var distance = game.controller.position.distanceTo(entry.position || entry.object.position);
            if (distance <= point.triggerRadius && distance < nearestDistance) {
                nearest = point;
                nearestDistance = distance;
            }
        });
        game.currentPoint = nearest;
        if (nearest) {
            showPrompt((window.matchMedia('(pointer: coarse)').matches ? '互动 ｜ ' : 'E ｜ ') + nearest.prompt);
        } else if (!game.controller.isPointerLocked()) {
            showLockHint();
        } else {
            hidePrompt();
        }
    }

    // ─── 对话与抉择流程（GDD §6.4 / §8）────────────────────────────
    function openDialog(point) {
        game.phase = 'DIALOG';
        game.controller.setInputLocked(true);
        game.controller.unlock();
        hidePrompt();
        var tone = SPEAKER_TONE[point.dialog.speaker] || '#8E8A86';
        game.dialog = { point: point, lineIndex: 0, choicesShown: false, timer: null, clickFn: advanceDialog };
        game.hud.dialog.classList.remove('hidden');
        game.hud.dialog.innerHTML =
            '<div class="wd-nameplate" style="border-color:' + tone + ';color:' + tone + '">' +
            point.dialog.speaker + '</div><div class="wd-lines" id="wd-lines"></div>' +
            '<div class="wd-choices" id="wd-choices"></div>';
        game.hud.dialog.addEventListener('click', advanceDialog);
        showDialogLine();
    }
    function showDialogLine() {
        var dialog = game.dialog;
        var lineElement = document.getElementById('wd-lines');
        lineElement.innerHTML = '<p>' + dialog.point.dialog.lines[dialog.lineIndex] + '</p>' +
            '<span class="wd-line-hint">点击或空格继续</span>';
        if (dialog.timer) clearTimeout(dialog.timer);
        dialog.timer = later(function () { advanceDialog(); }, LINE_DURATION);
    }
    function advanceDialog() {
        var dialog = game.dialog;
        if (!dialog || dialog.choicesShown) return;
        if (dialog.timer) clearTimeout(dialog.timer);
        if (dialog.lineIndex < dialog.point.dialog.lines.length - 1) {
            dialog.lineIndex += 1;
            showDialogLine();
            return;
        }
        dialog.choicesShown = true;
        var choicesElement = document.getElementById('wd-choices');
        var linesElement = document.getElementById('wd-lines');
        if (linesElement) linesElement.querySelector('.wd-line-hint').style.display = 'none';
        dialog.point.choices.forEach(function (choice) {
            var button = document.createElement('button');
            button.className = 'wd-choice';
            button.textContent = choice.text;
            button.addEventListener('click', function (event) {
                event.stopPropagation();
                submitChoice(choice.id, button);
            });
            choicesElement.appendChild(button);
        });
    }
    function submitChoice(choiceId, clickedButton) {
        var point = game.dialog.point;
        document.querySelectorAll('#wd-choices .wd-choice').forEach(function (button) {
            button.disabled = true;
        });
        clickedButton.classList.add('selected');
        game.state = window.WorldState.choose(game.state, choiceId);
        if (game.sceneHandle.applyFlags) game.sceneHandle.applyFlags(game.state.flags);
        refreshStatus();
        var isWell = point.id === 'earth_well';
        closeDialog();
        if (isWell) { showEnding(window.WorldState.endingOf(game.state)); return; }
        game.phase = 'SURFACE';
        game.controller.setInputLocked(false);
        showLockHint();
    }
    function closeDialog() {
        if (game.dialog) game.hud.dialog.removeEventListener('click', game.dialog.clickFn);
        game.hud.dialog.classList.add('hidden');
        game.hud.dialog.innerHTML = '';
        game.dialog = null;
    }

    // ─── HUD 渲染 ─────────────────────────────────────────────────
    function refreshTop() {
        var copy = TOP_COPY[game.sceneName] || TOP_COPY.galaxy;
        game.hud.top.innerHTML = '<span class="wd-top-title">' + copy.title + '</span>' +
            '<span class="wd-top-sub">' + copy.sub + '</span>';
    }
    function refreshStatus() {
        if (game.home) {
            const status = game.home.status() + (game.state.home.route ? ' · 已发现点灯人航路' : '');
            if (game.hud.status.textContent !== status) game.hud.status.textContent = status;
            return;
        }
        var chips = game.sceneName === 'b612' ? CHIP_DEFS.slice(0, 2) : CHIP_DEFS;
        game.hud.status.innerHTML = chips.map(function (def) {
            var value = game.state.flags[def.key];
            return '<div class="wd-chip is-' + def.tone(value) + '"><span class="wd-chip-icon">' +
                chipIcon(def.icon) + '</span><span class="wd-chip-text">' + def.text(value) + '</span></div>';
        }).join('');
    }
    function showPrompt(text) {
        if (game.hud.prompt.textContent !== text) game.hud.prompt.textContent = text;
        game.hud.prompt.classList.add('visible');
    }
    function hidePrompt() {
        game.hud.prompt.classList.remove('visible', 'toast');
        game.hud.prompt.textContent = '';
    }
    function showToast(text, ms) {
        game.hud.prompt.textContent = text;
        game.hud.prompt.classList.add('visible', 'toast');
        later(function () { hidePrompt(); }, ms);
    }
    function showLockHint() {
        if (game.sceneName === 'galaxy') return;
        showPrompt(window.matchMedia('(pointer: coarse)').matches ? '滑动画面转向' : '点击画面锁定视角 · Z / R 转向');
    }
    function showStart() {
        game.phase = 'START';
        var hasSave = !!window.WorldState.load();
        var buttons = hasSave
            ? '<button class="wd-primary" id="wd-continue">继续旅程</button>' +
              '<button class="wd-secondary" id="wd-restart">重新开始</button>'
            : '<button class="wd-primary" id="wd-start-new">开始旅程</button>';
        game.hud.start.classList.remove('hidden');
        game.hud.start.innerHTML =
            '<div class="wd-start-card"><h1 class="wd-start-title">小王子 · 星间旅途</h1>' +
            '<p class="wd-start-quote">“所有的大人都曾经是小孩，虽然，只有少数的人记得。”</p>' +
            '<div class="wd-start-buttons">' + buttons +
            '<button class="wd-secondary" id="wd-guide">操作指引</button></div>' +
            '<p class="wd-start-foot">Book Realm · 单书记忆 · 进度保存在本机浏览器</p></div>';
        var continueButton = document.getElementById('wd-continue');
        if (continueButton) on(continueButton, 'click', continueJourney);
        var startNew = document.getElementById('wd-start-new');
        if (startNew) on(startNew, 'click', startFresh);
        var restart = document.getElementById('wd-restart');
        if (restart) on(restart, 'click', function () {
            if (window.confirm('确定清除当前旅程进度并重新开始吗？')) startFresh();
        });
        on(document.getElementById('wd-guide'), 'click', showGuide);
    }
    function startFresh() {
        window.WorldState.clear();
        game.state = window.WorldState.initial();
        switchSceneHandle('galaxy');
        refreshStatus();
        game.hud.start.classList.add('hidden');
        game.phase = 'GALAXY';
        showStarMap();
    }
    function continueJourney() {
        game.hud.start.classList.add('hidden');
        if (game.state.scene === 'b612') {
            game.phase = 'GALAXY';
            enterPlanet('b612');
            return;
        }
        switchSceneHandle('galaxy');
        game.phase = 'GALAXY';
        showStarMap();
    }
    function showGuide() {
        var rows = [
            ['W / A / S / D（或方向键）', '在星球表面移动'],
            ['移动鼠标或 Z / R', '转动第三人称视角'],
            ['空格', '跳跃'],
            ['E', '与附近的物件或角色互动'],
            ['Q / X', '搬放附近物件 / 旋转手中物件'],
            ['T / G', '切换目标 / 沿球面带路，再按 G 停止'],
            ['躺椅旁按 E', '坐下看日落，按 E 或 Esc 起身'],
            ['F', '从星球表面飞回星系'],
            ['Esc', '释放鼠标指针'],
            ['鼠标左键', '星系中点击星球降落；对话关闭后点击画面恢复视角控制'] ];
        game.hud.start.innerHTML =
            '<div class="wd-start-card wd-guide-card"><h2>操作指引</h2>' +
            '<table class="wd-guide-table">' + rows.map(function (row) {
                return '<tr><td>' + row[0] + '</td><td>' + row[1] + '</td></tr>';
            }).join('') + '</table>' +
            '<p class="wd-guide-note">对话打开时移动会自动暂停，读完并做出抉择后继续。</p>' +
            '<p class="wd-guide-note">每个相遇只有一次抉择机会，相信你的第一反应——这正是旅程的意义。</p>' +
            '<button class="wd-primary" id="wd-guide-back">返回</button></div>';
        on(document.getElementById('wd-guide-back'), 'click', showStart);
    }
    function showEnding(kind) {
        game.phase = 'ENDING';
        if (game.controller) game.controller.setInputLocked(true);
        var copy = ENDING_COPY[kind] || ENDING_COPY.traveler;
        game.hud.start.classList.remove('hidden');
        game.hud.start.innerHTML =
            '<div class="wd-start-card wd-ending-card"><h2 class="wd-ending-title">' + copy.title + '</h2>' +
            '<p class="wd-ending-body">' + copy.body + '</p><div class="wd-start-buttons">' +
            '<button class="wd-primary" id="wd-ending-restart">重新开始</button>' +
            '<button class="wd-secondary" id="wd-ending-nebula">回到星云</button></div></div>';
        on(document.getElementById('wd-ending-restart'), 'click', function () {
            window.WorldState.clear();
            game.state = window.WorldState.initial();
            switchSceneHandle('galaxy');
            refreshStatus();
            game.hud.start.classList.add('hidden');
            game.phase = 'GALAXY';
        });
        on(document.getElementById('wd-ending-nebula'), 'click', function () {
            if (typeof window.switchScreen === 'function') window.switchScreen('main');
        });
    }

    window.__worldGameDebug = function () { // 冒烟测试只读探针（不改 §3.1 契约接口与帧循环结构）
        var c = game && game.controller;
        return game && { phase: game.phase, scene: game.sceneName, input: c ? c.input : null,
            planetModel: game.sceneHandle.scene.userData.modelStatus,
            playerModel: c && c.object.userData.modelStatus,
            home: game.home && Object.assign({}, game.state.home),
            guiding: c && c.guiding(), sunsetTime: game.home && game.home.elapsed(),
            nearby: game.currentPoint && game.currentPoint.id,
            avatar: c ? c.object.position.toArray() : null, bloomPasses: game.composer ? game.composer.passes.length : 0 };
    };

    window.WorldScenes.INTERACTIONS.forEach(function (point) { POINT_BY_ID[point.id] = point; });
})();
