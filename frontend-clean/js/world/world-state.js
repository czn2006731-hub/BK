// 《小王子》3D 世界 · 全局状态机（纯逻辑模块）
// 契约：ARCHITECTURE §3.1 / §4；本文件禁止引用 document 与 THREE，必须能在 Node vm 中加载测试。
(function (root) {
    'use strict';

    var STORAGE_KEY = 'bookemu_world_xiaowangzi_v1';
    var SCHEMA_VERSION = 1;
    var SCENES = ['galaxy', 'b612', 'earth'];
    var FLAG_KEYS = ['roseWatered', 'baobabPulled', 'pilotHelped', 'foxTamed', 'snakeHeard'];

    // choiceId → 所属交互点与结算 effects。
    // 数据与 GDD §4 八张交互点表 / §5.1 映射逐条对齐；空 effects 为合法纯叙事结算（架构裁决 1）。
    var CHOICE_RESOLUTIONS = {
        water: { pointId: 'b612_rose', effects: { roseWatered: 1 } },
        ignore: { pointId: 'b612_rose', effects: { roseWatered: 0 } },
        pluck: { pointId: 'b612_rose', effects: { roseWatered: -1 } },
        pull: { pointId: 'b612_baobab', effects: { baobabPulled: true } },
        leave: { pointId: 'b612_baobab', effects: { baobabPulled: false } },
        sweep_careful: { pointId: 'b612_volcano', effects: {} },
        sweep_quick: { pointId: 'b612_volcano', effects: {} },
        watch_44: { pointId: 'b612_telescope', effects: {} },
        walk_away: { pointId: 'b612_telescope', effects: {} },
        help: { pointId: 'earth_pilot', effects: { pilotHelped: true } },
        decline: { pointId: 'earth_pilot', effects: { pilotHelped: false } },
        tame: { pointId: 'earth_fox', effects: { foxTamed: true } },
        free: { pointId: 'earth_fox', effects: { foxTamed: false } },
        listen: { pointId: 'earth_snake', effects: { snakeHeard: true } },
        refuse: { pointId: 'earth_snake', effects: { snakeHeard: false } },
        go_back: { pointId: 'earth_well', effects: {} },
        keep_walking: { pointId: 'earth_well', effects: {} }
    };

    // v1 旧档保留已浇水结果，仍可继续布置挡风屏。
    function normalizeHome(data, watered) {
        var h = data || {};
        var stage = watered ? 4 : ([0, 1, 2, 3].includes(h.stage) ? h.stage : 0);
        var placed = stage === 4 && [1, 2, 3].includes(h.placed) ? h.placed : 0;
        return {
            stage: stage, placed: placed,
            carrying: stage === 4 && [1, 2].includes(h.carrying) && !(h.carrying & placed) ? h.carrying : 0,
            roots: h.roots === true || h.route === true, route: h.route === true,
            sunsets: Number.isSafeInteger(h.sunsets) && h.sunsets > 0 ? h.sunsets : 0
        };
    }

    function homeProgress(state) {
        return normalizeHome(state.home, state.flags.roseWatered === 1);
    }

    function homeAction(state, action) {
        var h = homeProgress(state);
        var steps = ['can', 'fill', 'uncover', 'pour'];
        if (action === steps[h.stage] && h.stage < 4) {
            h.stage++;
        } else if (action === 'roots' && !h.roots) h.roots = true;
        else if (action === 'observe' && h.roots && !h.route) h.route = true;
        else if (action === 'sunset') h.sunsets++;
        else if (h.stage === 4 && (action === 'left' || action === 'right')) {
            var bit = action === 'left' ? 1 : 2;
            if (h.carrying || (h.placed & bit)) return state;
            h.carrying = bit;
        } else if (action === 'place' && h.carrying) {
            h.placed |= h.carrying;
            h.carrying = 0;
        } else return state;
        var next = Object.assign({}, state, { home: h, updatedAt: Date.now() });
        if (!next.startedAt) next.startedAt = next.updatedAt;
        if (action === 'pour') return choose(next, 'water');
        save(next);
        return next;
    }

    /** 返回初始存档状态（全新对象，避免引用共享） */
    function initial() {
        return {
            schemaVersion: SCHEMA_VERSION,
            scene: 'galaxy',
            home: normalizeHome(),
            flags: { roseWatered: null, baobabPulled: null, pilotHelped: null, foxTamed: null, snakeHeard: null },
            visited: { b612: false, earth: false },
            usedInteractions: [],
            startedAt: 0,
            updatedAt: 0
        };
    }

    /** 安全取得 localStorage；环境缺失或被禁用时返回 null，绝不抛错 */
    function getStorage() {
        try {
            if (typeof localStorage === 'undefined' || localStorage === null) return null;
            return localStorage;
        } catch (err) {
            return null;
        }
    }

    /**
     * 读取存档。JSON 损坏、schemaVersion 不符或结构异常一律返回 null（视为无存档）。
     * 合法存档缺失的扩展键按 initial() 浅合并补齐（架构 §8 扩展预留）。
     */
    function load() {
        var storage = getStorage();
        if (!storage) return null;
        var raw;
        try {
            raw = storage.getItem(STORAGE_KEY);
        } catch (err) {
            return null;
        }
        if (raw === null || raw === undefined || raw === '') return null;
        var data;
        try {
            data = JSON.parse(raw);
        } catch (err) {
            return null;
        }
        if (!data || typeof data !== 'object' || data.schemaVersion !== SCHEMA_VERSION) return null;

        var base = initial();
        data.scene = SCENES.indexOf(data.scene) >= 0 ? data.scene : base.scene;
        data.flags = (data.flags && typeof data.flags === 'object') ? data.flags : {};
        FLAG_KEYS.forEach(function (key) {
            if (!Object.prototype.hasOwnProperty.call(data.flags, key)) data.flags[key] = null;
        });
        data.visited = (data.visited && typeof data.visited === 'object') ? data.visited : {};
        data.visited.b612 = data.visited.b612 === true;
        data.visited.earth = data.visited.earth === true;
        data.usedInteractions = Array.isArray(data.usedInteractions)
            ? data.usedInteractions.filter(function (id) { return typeof id === 'string'; })
            : [];
        data.home = homeProgress(data);
        data.startedAt = typeof data.startedAt === 'number' ? data.startedAt : 0;
        data.updatedAt = typeof data.updatedAt === 'number' ? data.updatedAt : 0;
        return data;
    }

    /** 写入存档；存储不可用时静默失败，不阻断游戏流程 */
    function save(state) {
        var storage = getStorage();
        if (!storage) return;
        try {
            storage.setItem(STORAGE_KEY, JSON.stringify(state));
        } catch (err) {
            /* 配额溢出/隐私模式：忽略，本局状态仍在内存中有效 */
        }
    }

    /** 清除单存档 */
    function clear() {
        var storage = getStorage();
        if (!storage) return;
        try {
            storage.removeItem(STORAGE_KEY);
        } catch (err) {
            /* 同 save 的容错策略 */
        }
    }

    /**
     * 纯函数式抉择结算：不修改入参，返回应用抉择后的新状态并持久化。
     * 未知 choiceId 时返回等价克隆（不抛错）；空 effects 仍记录 usedInteractions 与时间戳（裁决 1）。
     * @param {object} state 当前状态
     * @param {string} choiceId GDD 数据表中的选项 id
     * @returns {object} 结算后的新状态
     */
    function choose(state, choiceId) {
        var current = state || initial();
        var next = {
            schemaVersion: SCHEMA_VERSION,
            scene: SCENES.indexOf(current.scene) >= 0 ? current.scene : 'galaxy',
            flags: {},
            visited: { b612: current.visited && current.visited.b612 === true,
                       earth: current.visited && current.visited.earth === true },
            usedInteractions: Array.isArray(current.usedInteractions) ? current.usedInteractions.slice() : [],
            startedAt: typeof current.startedAt === 'number' ? current.startedAt : 0,
            updatedAt: typeof current.updatedAt === 'number' ? current.updatedAt : 0
        };
        FLAG_KEYS.forEach(function (key) {
            next.flags[key] = current.flags && (key in current.flags) ? current.flags[key] : null;
        });

        var resolution = CHOICE_RESOLUTIONS[choiceId];
        if (resolution) {
            Object.keys(resolution.effects).forEach(function (key) {
                if (FLAG_KEYS.indexOf(key) >= 0) next.flags[key] = resolution.effects[key];
            });
            if (next.usedInteractions.indexOf(resolution.pointId) < 0) {
                next.usedInteractions.push(resolution.pointId);
            }
            var now = (typeof Date !== 'undefined' && typeof Date.now === 'function') ? Date.now() : 0;
            if (!next.startedAt) next.startedAt = now;
            next.updatedAt = now;
        }
        if (current.garden) next.garden = current.garden;
        next.home = normalizeHome(current.home, next.flags.roseWatered === 1);
        save(next);
        return next;
    }

    /** 当前所在场景标识：'galaxy' | 'b612' | 'earth' */
    function currentPlanet(state) {
        if (state && SCENES.indexOf(state.scene) >= 0) return state.scene;
        return 'galaxy';
    }

    /**
     * 结局判定（架构 §4.2 权威规则，严格相等语义）。
     * 前提：地球水井（earth_well）已完成最终抉择；未到水井一律返回 null。
     * @returns {'gardener'|'friend'|'traveler'|null}
     */
    function endingOf(state) {
        if (!state || !Array.isArray(state.usedInteractions) ||
            state.usedInteractions.indexOf('earth_well') < 0) {
            return null;
        }
        var flags = state.flags || {};
        if (flags.roseWatered === 1 && flags.baobabPulled === true &&
            flags.foxTamed === true && flags.snakeHeard === false) {
            return 'gardener';
        }
        if (flags.foxTamed === true && flags.pilotHelped === true) {
            return 'friend';
        }
        return 'traveler';
    }

    root.WorldState = {
        STORAGE_KEY: STORAGE_KEY,
        SCHEMA_VERSION: SCHEMA_VERSION,
        initial: initial,
        load: load,
        save: save,
        clear: clear,
        choose: choose,
        homeProgress: homeProgress,
        homeAction: homeAction,
        currentPlanet: currentPlanet,
        endingOf: endingOf
    };
})(typeof window !== 'undefined' ? window : this);
