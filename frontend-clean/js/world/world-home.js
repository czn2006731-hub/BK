// B612 的道具共享球面坐标。只有放稳的姿态进入存档。
(function (root) {
    'use strict';
    const UP = new THREE.Vector3(0, 1, 0);
    const TAU = 2 * Math.PI;
    const DAY = 600;
    const names = { Chair: '躺椅', WateringCan: '水壶', RosePot: '玫瑰', RoseDome: '玻璃罩',
        Windbreak_L: '左挡风屏', Windbreak_R: '右挡风屏', Spring: '泉眼', Telescope: '望远镜',
        BaobabSprout: '猴面包树苗', Board: '木板', B612_Volcano_A: '火山', B612_Volcano_B: '休眠火山',
        B612_Volcano_C: '小火山' };
    function create(level, player, camera, state, save) {
        const n = level.extras.nodes, light = level.lighting, radius = level.radius;
        const h = state.home;
        const data = state.garden ||= {};
        const poses = data.poses ||= {};
        const memory = data.memory ||= {};
        if (!Number.isFinite(data.clock)) data.clock = 0;
        if (typeof data.covered !== 'boolean') data.covered = h.stage < 3;
        if (!Number.isFinite(data.water)) data.water = h.stage === 2 || h.stage === 3 ? 1 : 0;
        const firstVisit = !data.initialized;
        let held = '', angle = 0, seated = false, watchedAbove = false, notice = '', noticeTime = 0;
        let selected = '', destination = 'garden', sinceSave = 0, elapsed = 0, heightOfSun = 0;
        const objects = new Map();
        const up = new THREE.Vector3(), candidate = new THREE.Vector3(), local = new THREE.Vector3();
        const placeRotation = new THREE.Quaternion(), offset = new THREE.Vector3();
        const sunDirection = new THREE.Vector3(), wind = new THREE.Vector3();
        function report(message) { notice = message; noticeTime = 4; }
        function validArray(a, size) { return Array.isArray(a) && a.length === size && a.every(Number.isFinite); }
        function register(id, node, label) {
            const object = { id, node, label, ground: node.position.length() - radius };
            const pose = poses[id];
            if (pose && validArray(pose.p, 3) && validArray(pose.q, 4)) {
                candidate.fromArray(pose.p);
                if (candidate.length() >= radius - .3 && candidate.length() <= radius + 4) {
                    node.position.copy(candidate);
                    node.quaternion.fromArray(pose.q).normalize();
                }
            }
            objects.set(id, object);
        }
        Object.keys(names).forEach(id => { if (n[id]) register(id, n[id], names[id]); });
        n.Chair.parent.traverse(node => {
            if (/^(Rock|Grass)_\d+$/.test(node.name)) register(node.name, node, node.name.startsWith('Rock') ? '石块' : '草簇');
        });
        const board = new THREE.Mesh(new THREE.BoxGeometry(1.15, .16, 1.8), new THREE.MeshStandardMaterial({color: 0xa87950}));
        board.position.copy(n.Chair.position).add(new THREE.Vector3(-1.5, 0, .5)).setLength(radius + .08);
        board.quaternion.setFromUnitVectors(UP, board.position.clone().normalize());
        board.castShadow = true;
        level.scene.add(board);
        register('Board', board, names.Board);
        if (firstVisit && !data.covered) {
            n.RoseDome.position.add(new THREE.Vector3(1.6, 0, 0)).setLength(radius);
            remember('RoseDome');
        }
        if (firstVisit) {
            ['Windbreak_L','Windbreak_R'].forEach((id,i) => {
                if (!(h.placed & (1 << i))) return;
                const panel = n[id];
                panel.position.set(-1.63, 0, i ? 1.08 : -1.07).applyQuaternion(n.RosePot.quaternion).add(n.RosePot.position).setLength(radius);
                panel.quaternion.setFromUnitVectors(UP, panel.position.clone().normalize());
                panel.rotateY(Math.PI / 2);
                remember(id);
            });
            if (h.stage > 0 && h.stage < 4) held = 'WateringCan';
            if (h.carrying) held = h.carrying === 1 ? 'Windbreak_L' : 'Windbreak_R';
        }
        data.initialized = true;
        if (validArray(data.player, 3) && candidate.fromArray(data.player).length() > radius - 1) player.position.copy(candidate).setLength(radius);
        function checkpoint() {
            data.player = player.position.clone().setLength(radius).toArray();
            save();
            sinceSave = 0;
        }
        function remember(id) {
            const node = objects.get(id).node;
            poses[id] = {p: node.position.toArray(), q: node.quaternion.toArray()};
        }
        function height(id) {
            if (id === 'Chair') return .55;
            if (id === 'Board') return .09;
            return id.startsWith('Rock') ? .23 : 0;
        }
        function support(position, feetHeight, ignore) {
            let top = 0;
            for (const {id, node} of objects.values()) {
                const tall = height(id);
                if (!tall || id === held || id === ignore) continue;
                local.copy(position).sub(node.position).applyQuaternion(placeRotation.copy(node.quaternion).invert());
                const width = id === 'Board' ? .58 : id === 'Chair' ? .50 : .26;
                const depth = id === 'Board' ? .89 : width;
                const surface = node.position.length() - radius + tall;
                if (Math.abs(local.x) <= width && Math.abs(local.z) <= depth && surface <= feetHeight + .09) top = Math.max(top, surface);
            }
            return top;
        }
        player.setSupport(support);
        const destinations = {garden:'RosePot', dusk:'Chair', route:'Telescope', sprout:'BaobabSprout', volcano:'B612_Volcano_A', spring:'Spring', can:'WateringCan'};
        function near(item) { return item && item.node.visible && item.node.position.distanceTo(player.position) <= (item.id.startsWith('B612_Volcano') ? 3.3 : 2.55); }
        function nearby() {
            return Array.from(objects.values()).filter(item => item.id !== held && near(item))
                .sort((a,b) => a.node.position.distanceToSquared(player.position) - b.node.position.distanceToSquared(player.position));
        }
        function target() {
            const items = nearby();
            return items.find(item => item.id === selected) || items.find(item => item.id === destinations[destination]) || items[0];
        }
        function select(mode) { destination = mode; selected = ''; player.guide(null); }
        function focus() { return objects.get(destinations[destination]) || objects.get('RosePot'); }
        function guide() { player.guide(player.guiding() ? null : focus().node.position); }
        function effects() {
            const pot = n.RosePot;
            n.Rose.position.copy(pot.position).addScaledVector(up.copy(pot.position).normalize(), .16);
            n.Rose.quaternion.copy(pot.quaternion);
            // 恒定的西风投影到花盆的局部切平面。
            wind.set(1, .12, -.15).addScaledVector(up, -wind.dot(up)).normalize();
            let shelter = data.covered ? 1 : 0;
            for (const id of ['Windbreak_L','Windbreak_R']) {
                if (held === id) continue;
                offset.subVectors(pot.position,n[id].position);
                const along = offset.dot(wind);
                const across = offset.addScaledVector(wind, -along).length();
                if (along > 0 && along < 3.7 && across < 1.65) {
                    const facing = Math.abs(local.set(0,0,1).applyQuaternion(n[id].quaternion).dot(wind));
                    shelter = Math.max(shelter, facing * (1 - across / 2));
                }
            }
            if (data.covered) {
                n.RoseDome.position.copy(n.Rose.position);
                n.RoseDome.quaternion.copy(pot.quaternion);
            }
            n.Rose.rotateZ(Math.sin(elapsed * 3) * (.012 + .09 * (1 - shelter)));
            n.Corolla.scale.setScalar(state.flags.roseWatered === 1 ? 1 : .8);
            n.Roots_Telescope.visible = !h.roots;
            return shelter;
        }
        function landing(item) {
            candidate.set(0, 0, -1.65).applyQuaternion(player.object.quaternion).add(player.position).setLength(radius);
            const surface = support(candidate, player.position.length() - radius + 1, item.id);
            candidate.setLength(radius + item.ground + surface);
            if (level.blockers.some(wall => wall.center !== item.node.position && candidate.distanceTo(wall.center) < wall.radius + .12)) return false;
            return !Array.from(objects.values()).some(other => other !== item && other.node.visible && other.id !== 'RoseDome' && candidate.distanceTo(other.node.position) < .45 && !height(other.id));
        }
        function portable(item) { return item && item.id !== 'Spring' && !item.id.startsWith('B612_Volcano'); }
        function carry() {
            player.guide(null);
            if (held) {
                const item = objects.get(held);
                if (!landing(item)) { report('这里放不下，挪开一步再试。'); return; }
                item.node.position.copy(candidate);
                item.node.quaternion.premultiply(placeRotation.setFromUnitVectors(local.set(0,1,0).applyQuaternion(item.node.quaternion), up.copy(candidate).normalize()));
                remember(held);
                selected = held; held = '';
                report('已放好' + item.label);
            } else {
                const item = target();
                if (!portable(item)) { report('靠近道具，或在附近物件中选择。'); return; }
                if (item.id === 'RosePot' && !memory.invited) { report('先和玫瑰商量，一起去看天空。'); return; }
                if (item.id === 'RoseDome') data.covered = false;
                remember(item.id);
                held = item.id; angle = 0;
                report('搬起' + item.label + ' · 转向后可重新摆放');
            }
            player.carry(held ? held === 'WateringCan' ? 'can' : 'screen' : '');
            effects();
            checkpoint();
        }
        function rotate(direction) { if (held) angle += direction * Math.PI / 8; }
        function actions() {
            const item = target(), actions = [];
            const atRose = near(objects.get('RosePot'));
            if (held === 'WateringCan' && near(objects.get('Spring'))) actions.push(['fill','装满水壶']);
            if (held === 'WateringCan' && atRose) actions.push(['water','给玫瑰浇水']);
            if (held === 'RoseDome' && atRose) actions.push(['cover','给玫瑰盖罩']);
            if (item) {
                if (item.id === 'Chair' && !held) actions.push(['sit','坐在椅子上']);
                if (item.id === 'RosePot' || item.id === 'RoseDome' && atRose) {
                    actions.push(['talk','和玫瑰聊天'],['invite','邀请一起看天空'],['farewell','聊聊远行']);
                    if (data.covered && !held) actions.push(['uncover','揭开玻璃罩']);
                }
                if (item.id === 'Telescope') {
                    if (!h.roots && n.Roots_Telescope.position.distanceTo(n.Telescope.position) < 1) actions.push(['roots','清理镜架旁的树根']);
                    else actions.push(['observe','观察远处灯火']);
                }
                if (item.id === 'BaobabSprout') actions.push(['pull','拔除树苗']);
                if (item.id.startsWith('B612_Volcano')) actions.push(['sweep','清扫火山口']);
            }
            if (!held && portable(item) || held) actions.push(['carry', held ? '放下' + objects.get(held).label : '搬起' + item.label]);
            return actions;
        }
        function act(id) {
            if (!actions().some(action => action[0] === id)) return;
            if (id === 'carry') { carry(); return; }
            player.guide(null);
            switch (id) {
            case 'sit':
                seated = true; watchedAbove = false; player.sit(n.Chair,0); break;
            case 'talk':
                report(memory.parted ? '玫瑰：你若要出发，就来和我道别吧。' : memory.together ? '玫瑰：上次你把椅子搬到我身边，我也看见了那片晚霞。' :
                    data.covered ? '玫瑰：罩子里很安静。你愿意坐一会儿吗？' : state.flags.roseWatered === 1 ? '玫瑰：泥土还湿着。说说你在另一面看见了什么？' : '玫瑰：早安。你听，今晚的风从哪边来？');
                break;
            case 'invite': memory.invited = true; report('玫瑰：我愿意。请托稳花盆，我们一起去。'); break;
            case 'farewell': memory.parted = true; report('玫瑰：临走时，把罩子留在旁边吧。我想见见蝴蝶。'); break;
            case 'cover':
                data.covered = true; held = ''; player.carry('');
                report(memory.parted ? '玫瑰：谢谢，可我还是想透透气。' : '玻璃罩轻轻落下，花瓣安静了。'); break;
            case 'uncover':
                selected = 'RoseDome'; carry(); return;
            case 'fill': data.water = 1; report('水壶装满了。'); break;
            case 'water':
                if (!data.water) report('水壶是空的，可以去泉眼装水。');
                else if (data.covered) report('水落不到根部，先放下水壶揭开罩子。');
                else { data.water = 0; state.flags.roseWatered = 1; h.stage = 4;
                    if (!state.usedInteractions.includes('b612_rose')) state.usedInteractions.push('b612_rose');
                    report('水渗进泥土，玫瑰舒展开花瓣。'); }
                break;
            case 'roots': h.roots = true; report('镜架旁的树根清理好了。'); break;
            case 'observe': h.route = true; report('一明一暗。你发现了点灯人的航路。'); break;
            case 'pull': state.flags.baobabPulled = true; level.applyFlags(state.flags); report('拔出了猴面包树苗。'); break;
            case 'sweep': memory[target().id] = true; report('火山口清扫干净了。'); break;
            }
            effects(); checkpoint();
        }
        function tick(dt) {
            elapsed += dt; sinceSave += dt; noticeTime -= dt;
            data.clock = (data.clock + dt) % DAY;
            const phase = data.clock / DAY * TAU;
            sunDirection.set(Math.cos(phase), -.96 * Math.sin(phase), -.28 * Math.sin(phase)).normalize();
            light.sun.position.copy(sunDirection).multiplyScalar(35);
            light.sunset.position.copy(sunDirection).multiplyScalar(65);
            heightOfSun = player.position.clone().normalize().dot(sunDirection);
            const day = THREE.MathUtils.smoothstep(heightOfSun, -.22, .25);
            light.sky.material.color.setRGB(.28 + day * .72,.30 + day * .68,.48 + day * .52);
            light.ambient.intensity = .44 + day * .37;
            light.sun.color.setRGB(1,.61 + .30 * day,.37 + .43 * day);
            if (held) {
                const node = objects.get(held).node;
                node.position.set(0,.6,-1.1).applyQuaternion(player.object.quaternion).add(player.position);
                node.quaternion.copy(player.object.quaternion); node.rotateY(angle);
            }
            const sheltered = effects();
            if (seated) {
                player.sit(n.Chair, elapsed);
                up.copy(n.Chair.position).normalize();
                const sight = local.copy(sunDirection).addScaledVector(up,-sunDirection.dot(up)).normalize();
                camera.up.copy(up);
                camera.position.copy(n.Chair.position).addScaledVector(up,1.45).addScaledVector(sight,-2.7);
                camera.lookAt(offset.copy(n.Chair.position).addScaledVector(up,1.2).addScaledVector(sight,4));
                if (heightOfSun > .02) watchedAbove = true;
                if (watchedAbove && heightOfSun < -.02) {
                    watchedAbove = false; h.sunsets++;
                    if (n.RosePot.position.distanceTo(n.Chair.position) < 3) memory.together = true;
                    checkpoint();
                }
            }
            if (sinceSave >= 5) checkpoint();
            return sheltered;
        }
        return {select,guide,focus,destination: () => destination,carry,rotate,act,tick,actions,nearby, target,checkpoint,
            pick(id) { selected = id; }, held: () => held, seated: () => seated,
            stand() { if (seated) player.stand(); seated = false; },
            message: () => noticeTime > 0 ? notice : '',
            caption: () => heightOfSun > .12 ? '太阳还在地平线上方' : heightOfSun < -.12 ? '夜色已深，可以起身去追另一处日落' : '暮光正在越过这片土地',
            status: () => held ? '手中 · ' + objects.get(held).label + (held === 'WateringCan' ? data.water ? '（满）' : '（空）' : '') : data.covered ? '玫瑰 · 罩内' : '玫瑰 · 露天' };
    }
    root.WorldHome = {create};
})(typeof window !== 'undefined' ? window : this);

