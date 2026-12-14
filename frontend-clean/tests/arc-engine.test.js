const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function createStorage() {
    const values = new Map();
    return {
        getItem(key) { return values.has(key) ? values.get(key) : null; },
        setItem(key, value) { values.set(key, String(value)); },
        removeItem(key) { values.delete(key); }
    };
}

function loadArcEngine(storage) {
    const source = fs.readFileSync(path.join(__dirname, '..', 'js', 'arc-engine.js'), 'utf8');
    const context = {
        localStorage: storage,
        console,
        setTimeout,
        clearTimeout,
        document: { getElementById() { return null; } }
    };
    vm.createContext(context);
    vm.runInContext(source, context, { filename: 'arc-engine.js' });
    return context.ArcEngine;
}

const storage = createStorage();
const engine = loadArcEngine(storage);
const arcs = [{
    arcId: 'demo-arc',
    title: '测试篇章',
    startDpId: 'start',
    decisionPoints: [
        { id: 'start', context: '初始剧情', choices: [{ label: '改写命运', next: 'branch' }] },
        { id: 'branch', context: '分支剧情', choices: [{ label: '继续', next: 'END' }] }
    ]
}];

engine.init('fanren');
engine.setSaveSlotId('test-slot');
engine.loadArcs(arcs);
assert.equal(engine.getCurrentDecisionPoint().id, 'start', 'loads the configured start node');
assert.equal(engine.jumpToDp('branch').id, 'branch', 'jumps to a branch by stable decision-point ID');

engine.updatePlayerState('age', 19);
engine.updatePlayerState('cultivation', '炼气期四层');
engine.updatePlayerState('location', '黄枫谷·丹房');
engine.addItem('神秘小瓶', '催熟灵药');
engine.recordChoice(arcs[0].decisionPoints[1], '继续前行', false, '命运发生变化');

const recorded = engine.getChoiceHistory()[0];
assert.equal(recorded.age, 19, 'captures age at the moment of choice');
assert.equal(recorded.cultivation, '炼气期四层', 'captures cultivation at the moment of choice');
assert.equal(recorded.context, '分支剧情', 'captures the story context for fate-trail review');
assert.equal(recorded.location, '黄枫谷·丹房', 'captures the location at the moment of choice');
assert.equal(Array.from(recorded.items).join(','), '神秘小瓶', 'captures possessions at the moment of choice');
assert.equal(recorded.isOriginal, false, 'preserves canon/divergent classification');

engine.save('fanren');
const reloaded = loadArcEngine(storage);
reloaded.init('fanren');
reloaded.setSaveSlotId('test-slot');
reloaded.loadArcs(arcs);
assert.equal(reloaded.load('fanren'), true, 'loads a saved arc state');
assert.equal(reloaded.getChoiceHistory()[0].age, 19, 'persists fate-trail snapshots');
assert.equal(reloaded.getPlayerState().location, '黄枫谷·丹房', 'persists the current story location');

const isolated = loadArcEngine(storage);
isolated.init('fanren');
isolated.setSaveSlotId('another-slot');
isolated.loadArcs(arcs);
assert.equal(isolated.load('fanren'), false, 'keeps different save slots isolated');

console.log('ArcEngine tests passed: branching, snapshots, persistence, slot isolation.');
