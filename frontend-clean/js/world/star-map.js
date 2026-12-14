// 《小王子》星图选星界面 · 纯 HTML 渲染层（不依赖 Three.js）
// 背景图：assets/world/star-map.png（取自 photo/09-star-system-layout-v1.png）
// 八星球热点采用当前底图内的归一化中心，y 轴向下。
(function (root) {
    'use strict';

    var PLANETS = [
        { id: 'b612',        name: 'B612 小行星', x: 0.135, y: 0.46, tagline: '玫瑰、火山与猴面包树苗' },
        { id: 'king',        name: '国王星',      x: 0.19, y: 0.815, tagline: '第一位大人' },
        { id: 'vain',        name: '虚荣者星',    x: 0.29, y: 0.20, tagline: '只听得见赞美的人' },
        { id: 'drinker',     name: '酒鬼星',      x: 0.395, y: 0.49, tagline: '为了忘记而喝酒' },
        { id: 'businessman', name: '商人星',      x: 0.56, y: 0.25, tagline: '忙着数天上的星星' },
        { id: 'lamplighter', name: '点灯人星',    x: 0.445, y: 0.835, tagline: '点灯与熄灯的人' },
        { id: 'geographer',  name: '地理学家星',  x: 0.69, y: 0.60, tagline: '记录山川与江河' },
        { id: 'earth',       name: '地球',        x: 0.85, y: 0.23, tagline: '沙漠、狐狸与一口井' }
    ];

    var IMG_W = 1672, IMG_H = 941; // star-map.png 自然尺寸，用于 contain 对齐计算
    // 背景图以 contain 居中渲染；窗口比例 ≠ 图比例时两侧/上下留白，
    // 热点必须相对图的实际渲染区域定位，否则会与背景星球错位。
    function containBox(containerW, containerH) {
        var scale = Math.min(containerW / IMG_W, containerH / IMG_H);
        var w = IMG_W * scale, h = IMG_H * scale;
        return { left: (containerW - w) / 2, top: (containerH - h) / 2, width: w, height: h };
    }

    /** 渲染八星球热点与返回按钮到容器
     *  onSelect(id) 点击星球触发；onExit() 点返回星云触发 */
    function render(container, onSelect, onExit) {
        clear(container);
        container.classList.remove('hidden');
        var box = containBox(container.clientWidth || 1, container.clientHeight || 1);

        var back = document.createElement('button');
        back.type = 'button';
        back.className = 'star-map-back';
        back.textContent = '返回星云';
        back.setAttribute('aria-label', '返回星云');
        back.addEventListener('click', function () {
            if (typeof onExit === 'function') onExit();
        });
        container.appendChild(back);

        PLANETS.forEach(function (p, i) {
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'star-map-planet';
            btn.setAttribute('data-planet', p.id);
            btn.setAttribute('aria-label', p.name);
            // 图片留白不计入热点，窄屏仍保留最小触摸区域。
            var diameter = Math.max(44, box.width * (p.id === 'b612' ? 0.155 : 0.12));
            btn.style.width = btn.style.height = diameter + 'px';
            btn.style.left = (box.left + p.x * box.width) + 'px';
            btn.style.top = (box.top + p.y * box.height) + 'px';
            // 各星球呼吸光圈错开相位，避免同步闪烁
            btn.style.setProperty('--d', (i * 0.41) + 's');
            btn.innerHTML = '<span class="star-map-planet__label">' + p.name + (p.id === 'b612' ? ' · 进入' : '') + '</span>';
            btn.addEventListener('click', function () {
                if (typeof onSelect === 'function') onSelect(p.id);
            });
            container.appendChild(btn);
        });
    }

    /** 显示「旅程制作中」浮层；点返回按钮后调 onBack() */
    function showWip(container, planetId, onBack) {
        hideWip(container);
        var p = null;
        for (var i = 0; i < PLANETS.length; i++) {
            if (PLANETS[i].id === planetId) { p = PLANETS[i]; break; }
        }
        if (!p) return;
        var mask = document.createElement('div');
        mask.className = 'star-map-wip';
        mask.innerHTML =
            '<div class="star-map-wip__card">' +
                '<h2 class="star-map-wip__title">' + p.name + '</h2>' +
                '<p class="star-map-wip__tagline">' + (p.tagline || '') + '</p>' +
                '<p class="star-map-wip__body">这颗星球的旅程正在制作中，敬请期待。</p>' +
                '<button type="button" class="star-map-wip__back">返回星图</button>' +
            '</div>';
        var back = mask.querySelector('.star-map-wip__back');
        back.addEventListener('click', function () {
            hideWip(container);
            if (typeof onBack === 'function') onBack();
        });
        container.appendChild(mask);
    }

    function hideWip(container) {
        var old = container.querySelector('.star-map-wip');
        if (old) old.remove();
    }

    /** 清空容器（含热点与浮层），供销毁或重建时调用 */
    function clear(container) {
        hideWip(container);
        container.innerHTML = '';
    }

    root.StarMap = {
        PLANETS: PLANETS,
        render: render,
        clear: clear,
        showWip: showWip,
        hideWip: hideWip
    };
})(window);
