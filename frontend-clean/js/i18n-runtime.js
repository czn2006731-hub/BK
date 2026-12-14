// Runtime localization for UI rendered by legacy modules.
(function() {
    var locale = function() { return localStorage.getItem('bookemu_lang') || 'zh'; };
    var GAME_SCOPE_SELECTORS = [
        '#game-screen',
        '#game-intro',
        '#system-panel',
        '#system-panel-tab',
        '#cyber-toast-container',
        '#map-overlay',
        '#gm-set-overlay',
        '#bag-overlay',
        '#pet-overlay',
        '#combat-overlay',
        '#scroll-overlay',
        '#life-summary-modal',
        '#achievement-toast-banner',
        '#save-overlay',
        '#save-confirm-overlay',
        '#character-overlay',
        '#fate-trail-overlay',
        '#game-dialog-overlay',
        '#death-overlay',
        '.loot-popup',
        '.item-get-overlay',
        '.deviation-notice',
        '.cyber-toast'
    ];
    var rows = [
        ['人物属性','Character','人物属性'], ['储物袋','Inventory','儲物袋'], ['灵宠','Spirit Pets','霊獣'],
        ['法宝','Artifacts','法宝'], ['符宝','Talismans','符宝'], ['丹药','Pills','丹薬'], ['卷轴','Scrolls','巻物'], ['其他','Other','その他'],
        ['这里空无一物','Nothing here','ここには何もありません'], ['选择一个道具查看详情','Select an item to view details','道具を選んで詳細を確認'],
        ['暂无灵宠','No spirit pets','霊獣はいません'], ['选择一只灵宠查看详情','Select a spirit pet to view details','霊獣を選んで詳細を確認'],
        ['年龄：','Age:','年齢：'], ['灵根天赋：','Spiritual Root:','霊根：'], ['修仙境界：','Cultivation:','修仙境界：'], ['生命值：','Health:','生命値：'], ['法力值：','Mana:','法力値：'],
        ['生命','Health','生命'], ['灵力','Mana','霊力'], ['系统提示','System Notice','システム通知'], ['系统确认','Confirmation','確認'], ['系统输入','Input','入力'],
        ['确认','Confirm','確認'], ['取消','Cancel','キャンセル'], ['你死了','You Died','死亡しました'], ['重新挑战','Try Again','再挑戦'], ['返回星辰','Return to Stars','星空へ戻る'],
        ['选择存档','Select Save','セーブを選択'], ['创建存档','Create Save','セーブ作成'], ['是否确认进入该存档？','Enter this save?','このセーブに入りますか？'],
        ['暂无存档','No saves','セーブなし'], ['删除','Delete','削除'], ['进度：','Progress:','進行度：'], ['境界:','Realm:','境界：'], ['年龄:','Age:','年齢：'],
        ['穿越者生平终章与天道结算','Life Chronicle and Final Reckoning','転生者の生涯と天道決算'], ['终局年岁','Final Age','最終年齢'], ['最终成就','Final Realm','最終境界'],
        ['因果偏移度','Fate Deviation','因果偏差'], ['天道评级','Heavenly Rating','天道評価'], ['宿主生平传记简史','Host Chronicle','宿主生涯略伝'],
        ['重开下一世人生','Begin Another Life','次の人生を始める'], ['发布生平至万界朋友圈','Share Life Chronicle','生涯を万界に共有'],
        ['系统功能','SYSTEM MENU','システム機能'], ['角色状态','Status','人物状態'], ['主线任务','Main Quest','メイン任務'], ['成就图鉴','Achievements','実績図鑑'],
        ['随身空间','Inventory','携帯空間'], ['积分商城','Point Shop','ポイント商店'], ['气运转盘','Fortune Draw','運勢抽選'], ['AI终端','AI Terminal','AI端末'],
        ['系统在线','ONLINE','オンライン'], ['宿主名称:','Host:','宿主名：'], ['系统积分','System Points','システムポイント'], ['境界','Realm','境界'], ['气血','Health','気血'],
        ['宿主灵识与气海监控','Host Status Monitor','宿主状態モニター'], ['生命上限 (HP)','Max Health (HP)','最大生命 (HP)'], ['灵力上限 (MP)','Max Mana (MP)','最大霊力 (MP)'],
        ['当前年龄 / 寿元','Age / Lifespan','年齢 / 寿元'], ['天道逆天指数','Fate Deviation','運命偏差'], ['危机预警:','Risk:','危険度：'], ['灵识扫描','Spirit Scan','霊識スキャン'],
        ['灵识扫描报告 (持久保留)','Spirit Scan Report','霊識スキャン報告'], ['当前主线生存契机','Current Main Quest','現在のメイン任務'], ['当前主线','MAIN','メイン'],
        ['进行中','In Progress','進行中'], ['已完成','Completed','完了'], ['盘点任务线索','Review Clues','手掛かり確認'], ['领取完成奖励','Claim Reward','報酬受取'],
        ['凡人逆天道 · 成就全息图鉴','Fatebreaker Achievement Gallery','逆天道・実績図鑑'], ['已点亮成就：','Unlocked:','解除済み：'], ['总获得积分：','Total Points:','獲得ポイント：'],
        ['随身法宝鉴定中心','Artifact Appraisal','法宝鑑定センター'], ['选择待鉴定的法宝','Select an Artifact','鑑定する法宝を選択'], ['系统天道鉴定报告','Appraisal Report','システム鑑定報告'],
        ['系统天道积分商城','System Point Shop','システムポイント商店'], ['兑换','Exchange','交換'], ['逆天改命 · 赛博气运转盘','Fortune Wheel','運勢ルーレット'],
        ['发送指令','Send','送信'], ['向系统输入指令或提问...','Ask the system anything...','システムに質問する...'], ['达成成就！','Achievement Unlocked!','実績解除！'],
        ['当前年岁','Current Age','現在年齢'], ['当前境界','Cultivation','現在境界'], ['大限寿元','Max Lifespan','寿元'], ['当前地点','Location','現在地'],
        ['返回','Back','戻る'], ['开始游戏','Start Game','ゲーム開始'], ['选择一本书开始冒险','Select a book to begin','本を選んで冒険を始める'],
        ['按任意键继续','Press any key to continue','任意のキーで続行'], ['顺应天意','Follow Fate','天命に従う'], ['逆天改命','Defy Fate','運命を変える'],
        ['未知道具','Unknown Item','不明な道具'], ['暂无描述','No description','説明なし'], ['未知来历','Unknown origin','由来不明'], ['来历：','Origin:','由来：'], ['具体作用：','Effect:','効果：'],
        ['查看','View','表示'], ['使用','Use','使用'], ['服用','Consume','服用'], ['暂无可喂食的物品','No suitable food','与えられる物がありません'], ['可喂食的物品','Available Food','与えられる物'],
        ['战斗开始！','Battle Start!','戦闘開始！'], ['基础拳脚','Basic Attack','基本攻撃'], ['无消耗','Free','消費なし'], ['行动','Action','行動'], ['敌人','Enemy','敵'],
        ['正常因果','Normal Fate','正常因果'], ['轻微改命','Slightly Altered','軽微な改変'], ['因果扭曲','Distorted Fate','因果歪曲'], ['未知','Unknown','不明']
    ];
    var keys = { zh:0, en:1, ja:2 };
    var lookup = { zh:{}, en:{}, ja:{} };
    var originalText = new WeakMap();
    var renderedText = new WeakMap();
    var translationCache = {};
    try { translationCache = JSON.parse(localStorage.getItem('bookemu_translation_cache') || '{}'); } catch (e) {}
    var translateTimer = null;
    var activeTranslationController = null;
    rows.forEach(function(row) {
        row.forEach(function(value) {
            lookup.zh[value] = row[0]; lookup.en[value] = row[1]; lookup.ja[value] = row[2];
        });
    });

    function exact(value, lang) {
        if (value == null) return value;
        lang = lang || locale();
        return lookup[lang][String(value).trim()] || value;
    }

    var numerals = {'一':1,'二':2,'三':3,'四':4,'五':5,'六':6,'七':7,'八':8,'九':9,'十':10,'十一':11,'十二':12};
    function term(value, lang) {
        if (value == null) return value;
        lang = lang || locale();
        var raw = String(value);
        var translated = exact(raw, lang);
        if (translated !== raw) return translated;
        var qi = raw.match(/^炼气期(一|二|三|四|五|六|七|八|九|十|十一|十二)层$/);
        if (qi) return lang === 'en' ? 'Qi Refining Lv. ' + numerals[qi[1]] : (lang === 'ja' ? '練気期' + qi[1] + '層' : raw);
        var replace = {
            en:{'炼气期大圆满':'Peak Qi Refining','筑基期初期':'Early Foundation Establishment','筑基期中期':'Mid Foundation Establishment','筑基期后期':'Late Foundation Establishment','结丹期初期':'Early Core Formation','结丹期中期':'Mid Core Formation','元婴期':'Nascent Soul','伪灵根 (五行俱全)':'Pseudo Spiritual Roots (Five Elements)','四行伪灵根 (木水火土·缺金)':'Four-element Pseudo Roots (No Metal)','伪灵根 (四行伪灵根·缺金)':'Four-element Pseudo Roots (No Metal)','神手谷':'God Hand Valley','七玄门':'Seven Mysteries Sect','七玄门·神手谷':'Seven Mysteries Sect · God Hand Valley','彩霞山·神手谷':'Caixia Mountain · God Hand Valley','镜州·彩霞山考核场':'Jingzhou · Caixia Mountain Trial Grounds','七玄门·神手谷山门':'Seven Mysteries Sect · God Hand Valley Gate','苍梧山脉·山脚小镇':'Cangwu Mountains · Foothill Town','黄枫谷·升仙大会广场':'Yellow Maple Valley · Ascension Square','黄枫谷·藏经阁':'Yellow Maple Valley · Scripture Pavilion','黄枫谷·巡逻驻地':'Yellow Maple Valley · Patrol Grounds','黄枫谷·丹房':'Yellow Maple Valley · Pill Hall','血色禁地·荒古废墟':'Bloody Forbidden Land · Ancient Ruins','血色禁地·秘境深处':'Bloody Forbidden Land · Realm Depths','血色禁地':'Bloody Forbidden Land','黄枫谷':'Yellow Maple Valley','乱星海':'Scattered Star Seas'},
            ja:{'炼气期大圆满':'練気期大円満','筑基期初期':'筑基期初期','筑基期中期':'筑基期中期','筑基期后期':'筑基期後期','结丹期初期':'結丹期初期','结丹期中期':'結丹期中期','元婴期':'元嬰期','伪灵根 (五行俱全)':'偽霊根（五行すべて）','四行伪灵根 (木水火土·缺金)':'四属性の偽霊根（金欠如）','伪灵根 (四行伪灵根·缺金)':'四属性の偽霊根（金欠如）','神手谷':'神手谷','七玄门':'七玄門','七玄门·神手谷':'七玄門・神手谷','彩霞山·神手谷':'彩霞山・神手谷','镜州·彩霞山考核场':'鏡州・彩霞山試験場','七玄门·神手谷山门':'七玄門・神手谷山門','苍梧山脉·山脚小镇':'蒼梧山脈・麓の町','黄枫谷·升仙大会广场':'黄楓谷・昇仙大会広場','黄枫谷·藏经阁':'黄楓谷・蔵経閣','黄枫谷·巡逻驻地':'黄楓谷・巡回隊駐屯地','黄枫谷·丹房':'黄楓谷・丹房','血色禁地·荒古废墟':'血色禁地・荒古廃墟','血色禁地·秘境深处':'血色禁地・秘境深部','血色禁地':'血色禁地','黄枫谷':'黄楓谷','乱星海':'乱星海'}
        };
        return (replace[lang] && replace[lang][raw]) || raw;
    }

    function dynamic(value, lang) {
        var text = String(value);
        var trimmed = text.trim();
        var result = term(trimmed, lang);
        if (result !== trimmed) return text.replace(trimmed, result);
        for (var i = 0; i < rows.length; i++) {
            for (var j = 0; j < 3; j++) {
                var source = rows[i][j];
                var at = trimmed.indexOf(source);
                if (at >= 0 && trimmed.length - source.length <= 6 && at <= 4) {
                    result = trimmed.substring(0, at) + rows[i][keys[lang]] + trimmed.substring(at + source.length);
                    return text.replace(trimmed, result);
                }
            }
        }
        if (lang === 'en') {
            result = trimmed.replace(/^(\d+)\s*(岁|歳|yrs)$/, '$1 yrs').replace(/^(?:第\s*(\d+)\s*回合|(\d+)\s*(?:ターン|Turn))$/, function(_, zhTurn, otherTurn) { return 'Turn ' + (zhTurn || otherTurn); }).replace(/^灵力 -(\d+)$/, 'Mana -$1').replace(/^\(\+(\d+)\/(回合|ターン|turn)\)$/, '(+$1/turn)');
        } else if (lang === 'ja') {
            result = trimmed.replace(/^(\d+)\s*(岁|歳|yrs)$/, '$1 歳').replace(/^(?:第\s*(\d+)\s*(?:回合|ターン)|(Turn)\s*(\d+))$/, function(_, numberedTurn, turnWord, englishTurn) { return '第 ' + (numberedTurn || englishTurn) + ' ターン'; }).replace(/^(灵力|Mana) -(\d+)$/, '霊力 -$2').replace(/^\(\+(\d+)\/(回合|ターン|turn)\)$/, '(+$1/ターン)');
        } else {
            result = trimmed.replace(/^(\d+)\s*(岁|歳|yrs)$/, '$1 岁').replace(/^(?:第\s*(\d+)\s*(?:回合|ターン)|Turn\s*(\d+))$/, function(_, numberedTurn, englishTurn) { return '第 ' + (numberedTurn || englishTurn) + ' 回合'; }).replace(/^(霊力|Mana) -(\d+)$/, '灵力 -$2').replace(/^\(\+(\d+)\/(回合|ターン|turn)\)$/, '(+$1/回合)');
        }
        return result === trimmed ? value : text.replace(trimmed, result);
    }

    function needsTranslation(value, lang) {
        var hasHan = /[\u3400-\u9fff]/.test(value);
        var hasKana = /[\u3040-\u30ff]/.test(value);
        var hasLatinWords = /[A-Za-z]{3,}/.test(value);
        if (lang === 'en') return hasHan || hasKana;
        // Japanese source data may contain Chinese fragments mixed with kana. Re-normalize
        // all Han-containing text to Japanese instead of assuming that any kana is enough.
        if (lang === 'ja') return hasHan || hasLatinWords;
        return hasKana || hasLatinWords;
    }

    function translateTextNode(node, lang) {
        if (!node || !node.nodeValue || !node.nodeValue.trim()) return;
        var parent = node.parentElement;
        if (parent && /^(SCRIPT|STYLE|NOSCRIPT)$/.test(parent.tagName)) return;
        if (parent && parent.id === 'sys-points-val') return;
        if (parent && parent.closest('.sys-log--question')) return;
        if (!originalText.has(node) || (renderedText.has(node) && node.nodeValue !== renderedText.get(node))) {
            originalText.set(node, node.nodeValue);
        }
        var source = originalText.get(node);
        var localValue = dynamic(source, lang);
        var target = translationCache[lang + '|' + source] || localValue;
        renderedText.set(node, target);
        if (node.nodeValue !== target) node.nodeValue = target;
    }

    function gameScopeRoots() {
        return GAME_SCOPE_SELECTORS.map(function(selector) { return document.querySelector(selector); }).filter(Boolean);
    }

    function isInsideGameScope(node) {
        var element = node && (node.nodeType === 1 ? node : node.parentElement);
        return !!(element && element.closest && element.closest(GAME_SCOPE_SELECTORS.join(',')));
    }

    function apply(root) {
        root = root || document.body;
        if (!root) return;
        if (root === document || root === document.body || root === document.documentElement) {
            gameScopeRoots().forEach(function(scope) { apply(scope); });
            return;
        }
        if (!isInsideGameScope(root)) {
            if (root.querySelectorAll) {
                GAME_SCOPE_SELECTORS.forEach(function(selector) {
                    root.querySelectorAll(selector).forEach(function(scope) { apply(scope); });
                });
            }
            return;
        }
        var lang = locale();
        if (root.nodeType === 3) { translateTextNode(root, lang); return; }
        var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        var node;
        while ((node = walker.nextNode())) translateTextNode(node, lang);
        if (root.querySelectorAll) {
            root.querySelectorAll('input[placeholder],textarea[placeholder]').forEach(function(el) { el.placeholder = dynamic(el.placeholder, lang); });
            root.querySelectorAll('[title]').forEach(function(el) { el.title = dynamic(el.title, lang); });
            root.querySelectorAll('[aria-label]').forEach(function(el) { el.setAttribute('aria-label', dynamic(el.getAttribute('aria-label'), lang)); });
        }
        scheduleDynamicTranslation();
    }

    function scheduleDynamicTranslation() {
        clearTimeout(translateTimer);
        translateTimer = setTimeout(translateDynamicText, 120);
    }

    function translateDynamicText() {
        var lang = locale();
        if (!document.body) return;
        var nodesByText = {};
        gameScopeRoots().forEach(function(scope) {
            var walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
            var node;
            while ((node = walker.nextNode())) {
                var parent = node.parentElement;
                if (!parent || /^(SCRIPT|STYLE|NOSCRIPT)$/.test(parent.tagName) || parent.id === 'sys-points-val' || parent.closest('.sys-log--question')) continue;
                var source = originalText.get(node) || node.nodeValue;
                var value = source.trim();
                if (!needsTranslation(value, lang) || translationCache[lang + '|' + source]) continue;
                var locallyTranslated = dynamic(source, lang);
                if (locallyTranslated !== source) continue;
                if (!nodesByText[source]) nodesByText[source] = [];
                nodesByText[source].push(node);
            }
        });
        var sources = Object.keys(nodesByText).slice(0, 80);
        if (!sources.length) {
            window.dispatchEvent(new CustomEvent('bookemu:translationcomplete', { detail:{ lang:lang } }));
            return;
        }
        if (activeTranslationController) activeTranslationController.abort();
        activeTranslationController = new AbortController();
        fetch('http://localhost:8080/api/i18n/translate', {
            method:'POST', headers:{'Content-Type':'application/json'},
            body:JSON.stringify({ message:JSON.stringify(sources), playerAction:lang }),
            signal:activeTranslationController.signal
        }).then(function(response) { return response.json(); }).then(function(data) {
            if (!Array.isArray(data.translations) || data.translations.length !== sources.length || locale() !== lang) return;
            sources.forEach(function(source, index) {
                translationCache[lang + '|' + source] = data.translations[index];
                (nodesByText[source] || []).forEach(function(textNode) {
                    if (textNode.isConnected) {
                        renderedText.set(textNode, data.translations[index]);
                        if (textNode.nodeValue !== data.translations[index]) textNode.nodeValue = data.translations[index];
                    }
                });
            });
            try { localStorage.setItem('bookemu_translation_cache', JSON.stringify(translationCache)); } catch (e) {}
            if (Object.keys(nodesByText).length > sources.length) scheduleDynamicTranslation();
            else window.dispatchEvent(new CustomEvent('bookemu:translationcomplete', { detail:{ lang:lang } }));
        }).catch(function() {});
    }

    function translateTexts(texts, lang) {
        lang = lang || locale();
        var values = (texts || []).map(function(text) { return text == null ? '' : String(text); });
        var pending = [];
        var pendingIndexes = [];
        var result = values.map(function(source, index) {
            var localValue = dynamic(source, lang);
            var cached = translationCache[lang + '|' + source];
            if (cached || localValue !== source || !source.trim() || !needsTranslation(source, lang)) return cached || localValue;
            pending.push(source);
            pendingIndexes.push(index);
            return source;
        });
        if (!pending.length) return Promise.resolve(result);
        return fetch('http://localhost:8080/api/i18n/translate', {
            method:'POST', headers:{'Content-Type':'application/json'},
            body:JSON.stringify({ message:JSON.stringify(pending), playerAction:lang })
        }).then(function(response) { return response.json(); }).then(function(data) {
            if (!Array.isArray(data.translations) || data.translations.length !== pending.length) return result;
            pending.forEach(function(source, index) {
                var translated = data.translations[index];
                translationCache[lang + '|' + source] = translated;
                result[pendingIndexes[index]] = translated;
            });
            try { localStorage.setItem('bookemu_translation_cache', JSON.stringify(translationCache)); } catch (e) {}
            return result;
        }).catch(function() { return result; });
    }

    window.BookI18n = { locale:locale, exact:exact, term:term, apply:apply, translateTexts:translateTexts };
    window.addEventListener('bookemu:languagechange', function() { apply(document.body); });
    document.addEventListener('DOMContentLoaded', function() {
        apply(document.body);
        new MutationObserver(function(records) {
            records.forEach(function(record) {
                if (record.type === 'characterData') apply(record.target);
                else record.addedNodes.forEach(apply);
            });
        }).observe(document.body, { childList:true, characterData:true, subtree:true });
    });
})();
