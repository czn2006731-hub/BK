// 书籍注册表：书籍 ID、内容模式和初始人物状态的唯一来源。
// mode: arcs = 手写故事弧；segments = 手写线性片段；ai = 通用 AI 人生模拟
(function(root) {
    'use strict';

    var BOOKS = [
        // 科幻宇宙
        { id:'scifi.sanTi', catalogId:'s1', title:'三体', nebula:'scifi', mode:'ai',
          age:28, cultivation:'危机纪年·研究员', location:'红岸基地', spiritRoot:'基因强化', hp:50, maxHp:50, mana:25, maxMana:50 },
        { id:'scifi.liuLangDiQiu', catalogId:'s2', title:'流浪地球', nebula:'scifi', mode:'ai',
          age:24, cultivation:'行星发动机工程师', location:'地下城·北京', spiritRoot:'标准人类', hp:50, maxHp:50, mana:25, maxMana:50 },
        { id:'scifi.jiDi', catalogId:'s3', title:'银河帝国', nebula:'scifi', mode:'ai',
          age:30, cultivation:'心理史学家', location:'川陀·帝国图书馆', spiritRoot:'标准人类', hp:50, maxHp:50, mana:25, maxMana:50 },
        { id:'scifi.shaQiu', catalogId:'s4', title:'沙丘', nebula:'scifi', mode:'segments',
          age:15, cultivation:'厄崔迪家族继承人', location:'卡拉丹·厄崔迪城堡', spiritRoot:'预知基因', hp:50, maxHp:50, mana:25, maxMana:50 },
        { id:'scifi.shenJingYouZhe', catalogId:'s5', title:'神经漫游者', nebula:'scifi', mode:'ai',
          age:32, cultivation:'网络牛仔', location:'千叶城·夜城', spiritRoot:'神经接口', hp:50, maxHp:50, mana:25, maxMana:50 },
        { id:'scifi.niYiShengDeGuShi', catalogId:'s6', title:'你一生的故事', nebula:'scifi', mode:'ai',
          age:35, cultivation:'军方语言学家', location:'蒙大拿军营', spiritRoot:'标准人类', hp:50, maxHp:50, mana:25, maxMana:50 },

        // 修仙宇宙
        { id:'xianxia.douPoCangQiong', catalogId:'x1', title:'斗破苍穹', nebula:'xianxia', mode:'ai',
          age:15, cultivation:'斗之气三段', location:'加玛帝国·乌坦城', spiritRoot:'斗之气', hp:50, maxHp:50, mana:25, maxMana:50 },
        { id:'xianxia.fanRenXiuXianZhuan', catalogId:'x2', title:'凡人修仙传', nebula:'xianxia', mode:'arcs',
          age:16, cultivation:'炼气期一层', location:'七玄门·神手谷', spiritRoot:'伪灵根', hp:50, maxHp:50, mana:25, maxMana:50 },
        { id:'xianxia.zheTian', catalogId:'x3', title:'遮天', nebula:'xianxia', mode:'ai',
          age:18, cultivation:'凡人', location:'荒古禁地', spiritRoot:'荒古圣体', hp:50, maxHp:50, mana:25, maxMana:50 },
        { id:'xianxia.wanMeiShiJie', catalogId:'x4', title:'完美世界', nebula:'xianxia', mode:'ai',
          age:12, cultivation:'搬血境初期', location:'石村', spiritRoot:'荒古圣体', hp:50, maxHp:50, mana:25, maxMana:50 },
        { id:'xianxia.xianNi', catalogId:'x5', title:'仙逆', nebula:'xianxia', mode:'ai',
          age:16, cultivation:'凝气期一层', location:'恒岳派', spiritRoot:'伪灵根', hp:50, maxHp:50, mana:25, maxMana:50 },
        { id:'xianxia.jianLai', catalogId:'x6', title:'剑来', nebula:'xianxia', mode:'ai',
          age:14, cultivation:'炼气士', location:'骊珠洞天', spiritRoot:'剑心', hp:50, maxHp:50, mana:25, maxMana:50 },

        // 文学宇宙
        { id:'romance.hongLouMeng', catalogId:'r1', title:'红楼梦', nebula:'romance', mode:'ai',
          age:14, cultivation:'荣国府公子', location:'贾府·大观园', spiritRoot:'通灵宝玉', hp:40, maxHp:40, mana:10, maxMana:20 },
        { id:'romance.xiYouJi', catalogId:'r2', title:'西游记', nebula:'romance', mode:'ai',
          age:20, cultivation:'取经僧人', location:'大唐·长安', spiritRoot:'凡胎', hp:40, maxHp:40, mana:10, maxMana:20 },
        { id:'romance.shuiHuZhuan', catalogId:'r3', title:'水浒传', nebula:'romance', mode:'ai',
          age:25, cultivation:'梁山好汉', location:'梁山泊', spiritRoot:'凡体', hp:40, maxHp:40, mana:10, maxMana:20 },
        { id:'romance.sanGuoYanYi', catalogId:'r4', title:'三国演义', nebula:'romance', mode:'ai',
          age:22, cultivation:'诸侯幕僚', location:'涿郡', spiritRoot:'凡体', hp:40, maxHp:40, mana:10, maxMana:20 },
        { id:'romance.baiNianGuDu', catalogId:'r5', title:'百年孤独', nebula:'romance', mode:'ai',
          age:19, cultivation:'布恩迪亚家族成员', location:'马孔多', spiritRoot:'凡体', hp:40, maxHp:40, mana:10, maxMana:20 },
        { id:'romance.huoZhe', catalogId:'r6', title:'活着', nebula:'romance', mode:'ai',
          age:20, cultivation:'农家子弟', location:'江南农村', spiritRoot:'凡体', hp:40, maxHp:40, mana:10, maxMana:20 },
        { id:'romance.xiaoWangZi', catalogId:'r7', title:'小王子', nebula:'romance', mode:'world-3d',
          age:16, cultivation:'B612 的主人', location:'B612 小行星', spiritRoot:'童心', hp:50, maxHp:50, mana:25, maxMana:50 }
    ];

    // 目录里出现过、但尚未单独建模的历史书名 → 稳定 ID 片段
    var LEGACY_IDS = {
        '基地': 'jiDi',
        '1984': '1984',
        '美丽新世界': 'MeiLiXinShiJie',
        '时间简史': 'ShiJianJianShi',
        '一念永恒': 'YiNianYongHeng',
        '大主宰': 'DaZhuZai',
        '武动乾坤': 'WuDongQianKun',
        '雪中悍刀行': 'XueZhongHanDaoXing'
    };

    var byId = {};
    var byTitle = {};
    BOOKS.forEach(function(book) {
        byId[book.id] = book;
        byTitle[book.nebula + '|' + book.title] = book;
    });

    function genericInitial() {
        return { age:16, cultivation:'未知', location:'未知', spiritRoot:'未知',
            hp:50, maxHp:50, mana:25, maxMana:50 };
    }

    var api = {
        all: function() { return BOOKS.slice(); },
        get: function(bookId) { return byId[bookId] || null; },
        modeOf: function(bookId) {
            var book = byId[bookId];
            return book ? book.mode : 'ai';
        },
        // 由星云类型和书名解析稳定 bookId；未知书名沿用旧的拼音映射规则
        resolve: function(nebula, title) {
            var known = byTitle[(nebula || '') + '|' + title];
            if (known) return known;
            return {
                id: (nebula || 'unknown') + '.' + (LEGACY_IDS[title] || title),
                title: title,
                nebula: nebula,
                mode: 'ai'
            };
        },
        initial: function(bookId) {
            var book = byId[bookId];
            if (!book) return genericInitial();
            return {
                age: book.age,
                cultivation: book.cultivation,
                location: book.location,
                spiritRoot: book.spiritRoot,
                hp: book.hp,
                maxHp: book.maxHp,
                mana: book.mana,
                maxMana: book.maxMana
            };
        }
    };

    root.BookRegistry = api;
})(typeof window !== 'undefined' ? window : this);
