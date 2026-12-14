// 主逻辑文件

// 星云数据
const nebulaData = {
    scifi: {
        name: '科幻宇宙',
        colors: ['#4a90e2', '#7b68ee'],
        books: [
            { title: '三体', author: '刘慈欣', desc: '地球文明向宇宙发出的第一声啼鸣，引来三体文明的入侵。在这个宏大的叙事中，人类将面临前所未有的生存危机。' },
            { title: '流浪地球', author: '刘慈欣', desc: '太阳即将毁灭，人类带着地球逃亡，在宇宙中寻找新的家园。一场跨越2500年的星际流浪就此展开。' },
            { title: '基地', author: '艾萨克·阿西莫夫', desc: '银河帝国即将崩溃，一群科学家试图保存人类的知识，以缩短即将到来的黑暗时代。' },
            { title: '沙丘', author: '弗兰克·赫伯特', desc: '在沙漠星球阿拉基斯上，控制着宇宙珍贵香料的家族展开了一场史诗般的权力斗争。' },
            { title: '神经漫游者', author: '威廉·吉布森', desc: '一个被人工智能雇佣的黑客，在赛博空间中展开了一场改变世界的任务。' }
        ]
    },
    xianxia: {
        name: '修仙宇宙',
        colors: ['#f39c12', '#e67e22'],
        books: [
            { title: '凡人修仙传', author: '忘语', desc: '一个普通山村少年韩立，偶入修仙门派，凭借坚韧不拔的意志，一步步踏上修仙巅峰。' },
            { title: '遮天', author: '辰东', desc: '冰冷与黑暗并存的宇宙深处，九具仙尸拉着巨棺划过星空，拉开了一场波澜壮阔的修仙大幕。' },
            { title: '完美世界', author: '辰东', desc: '一粒尘可填海，一根草斩尽日月星辰。少年石昊从大荒走出，踏上追求极致的道路。' },
            { title: '斗破苍穹', author: '天蚕土豆', desc: '萧炎从天才沦为废物，又从废物逆袭成强者，在斗气大陆书写属于自己的传奇。' },
            { title: '仙逆', author: '耳根', desc: '王林逆天而行，以凡人之躯踏入修仙之路，成就一代传奇。' }
        ]
    },
    romance: {
        name: '文学宇宙',
        colors: ['#e74c3c', '#9b59b6'],
        books: [
            { title: '红楼梦', author: '曹雪芹', desc: '以贾宝玉与林黛玉、薛宝钗的爱情悲剧为主线，揭示了贾、史、王、薛四大家族的兴衰。' },
            { title: '西游记', author: '吴承恩', desc: '唐僧师徒四人西天取经，历经九九八十一难。一部充满想象力的神魔小说。' },
            { title: '水浒传', author: '施耐庵', desc: '一百零八将梁山聚义，替天行道。一部充满血性与侠义的英雄史诗。' },
            { title: '三国演义', author: '罗贯中', desc: '东汉末年的群雄逐鹿，魏蜀吴三足鼎立。权谋与武力的较量。' },
            { title: '百年孤独', author: '加西亚·马尔克斯', desc: '布恩迪亚家族七代人的传奇故事，魔幻现实主义的巅峰之作。' }
        ]
    }
};

// 当前状态
let currentScreen = 'login';
let currentNebula = null;
const NEBULA_SCREEN_MAP = { scifi: 'scifi', xianxia: 'xianxia', literature: 'literature' };

// 页面切换
function switchScreen(screenId) {
    // 暂停/恢复3D场景
    if (currentScreen === 'main' && screenId !== 'main') {
        pauseNebulaScene();
    }

    // 从游戏返回星座界面时，重新初始化场景
    var prevScreen = currentScreen;

    if (currentScreen === 'explore-life' && screenId !== 'explore-life') {
        if (typeof window.destroyExploreLife === 'function') window.destroyExploreLife();
        document.querySelectorAll('.el-modal-overlay.active').forEach(function(modal) {
            modal.classList.remove('active');
        });
    }

    if (screenId === 'explore-life') {
        if (typeof window.initExploreLife === 'function') {
            setTimeout(function() {
                if (currentScreen === 'explore-life') window.initExploreLife();
            }, 100);
        }
    }

    // 销毁星座界面（封面页不销毁）
    if (currentScreen === 'book' && screenId !== 'book' && screenId !== 'book-landing') {
        if (typeof window.destroyConstellation === 'function') {
            window.destroyConstellation();
        }
    }

    // 离开《小王子》3D 世界时释放渲染资源与全部监听
    if (currentScreen === 'game-world' && screenId !== 'game-world') {
        if (typeof window.destroyWorldGame === 'function') {
            window.destroyWorldGame();
        }
    }

    document.querySelectorAll('.screen').forEach(screen => {
        screen.classList.remove('active');
    });
    document.getElementById(`${screenId}-screen`).classList.add('active');
    currentScreen = screenId;

    // 强制触发resize确保canvas尺寸正确（修复IDEA内置浏览器模糊问题）
    setTimeout(function() {
        window.dispatchEvent(new Event('resize'));
    }, 50);

    // 游戏界面星空背景
    if (screenId === 'game') {
        // 星星动画由 game.js/initStarCanvas 管理
    }

    if (screenId === 'main') {
        resumeNebulaScene();
    }

    // 从游戏/封面页回到星座时，重新初始化星座场景
    if (screenId === 'book' && prevScreen !== 'book' && typeof window.initConstellation === 'function') {
        if (currentNebula) window.initConstellation(currentNebula);
    }

    // ── BGM 控制 ──
    if (typeof bgmPlay === 'function') {
        if (screenId === 'login') {
            bgmPause();
        } else {
            bgmPlay();
        }
    }
}

// ── 退出登录 ──
function logoutToLogin() {
    if (typeof bgmPause === 'function') bgmPause();
    if (typeof window.disconnectExploreSocial === 'function') window.disconnectExploreSocial();
    closeAllGlobalMenus();
    switchScreen('login');
}

// ── 全局菜单开关 ──
function toggleGlobalMenu(menuId) {
    var menu = document.getElementById(menuId);
    if (!menu) return;
    var isOpen = menu.classList.contains('open');
    closeAllGlobalMenus();
    if (!isOpen) menu.classList.add('open');
}

function closeAllGlobalMenus() {
    document.querySelectorAll('.global-menu-drop').forEach(function(el) {
        el.classList.remove('open');
    });
}

document.addEventListener('click', function(e) {
    if (!e.target.closest('.global-menu-btn') && !e.target.closest('.global-menu-drop')) {
        closeAllGlobalMenus();
    }
});

// 初始化深空背景


// 登录表单处理
function initLoginForm() {
    const loginForm = document.getElementById('login-form');
    const registerForm = document.getElementById('register-form');
    const showRegister = document.getElementById('show-register');
    const showLogin = document.getElementById('show-login');
    
    showRegister.addEventListener('click', (e) => {
        e.preventDefault();
        loginForm.classList.remove('active');
        registerForm.classList.add('active');
    });
    
    showLogin.addEventListener('click', (e) => {
        e.preventDefault();
        registerForm.classList.remove('active');
        loginForm.classList.add('active');
    });
    
    loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const username = document.getElementById('login-username').value;
        const password = document.getElementById('login-password').value;
        
        if (username && password) {
            localStorage.setItem('bookemu_username', username);
            if (typeof window.setExploreSocialAccount === 'function') {
                window.setExploreSocialAccount(username);
            }
            switchScreen('main');
            initNebulas();
        }
    });
    
    registerForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const username = document.getElementById('register-username').value;
        const password = document.getElementById('register-password').value;
        const confirm = document.getElementById('register-confirm').value;
        
        if (password !== confirm) {
            if (typeof showGameAlert === 'function') {
                showGameAlert('两次密码输入不一致', '注册提示');
            } else {
                alert('两次密码输入不一致');
            }
            return;
        }
        
        if (username && password) {
            // 模拟注册成功，自动切换到登录
            registerForm.classList.remove('active');
            loginForm.classList.add('active');
            if (typeof showGameAlert === 'function') {
                showGameAlert('注册成功，请登录', '注册提示');
            } else {
                alert('注册成功，请登录');
            }
        }
    });
}

// 初始化星云
function initNebulas() {
    initNebulaScene();
}

// 进入星座界面


// 返回按钮
function initBackButton() {
    document.getElementById('back-btn').addEventListener('click', () => {
        window.switchScreen('main');
    });
}

// 初始化
document.addEventListener('DOMContentLoaded', () => {
    initLoginForm();
    initBackButton();
});
