// 《小王子》3D 世界 · 交互点 marker 精修模块
// 契约：ARCHITECTURE §3.1；GDD §9 几何体组合建议与 §9.5 配色总表逐字采用，只做精细化。
// 职责边界：自包含经典脚本，只输出 THREE 几何组合；不读输入、不写存档、不碰 HUD。
// 拆分原因：ARCHITECTURE §7 单文件 500 行红线——精修后的 marker 构建代码自 world-scenes 迁出。
(function (root) {
    'use strict';

    // ─── 构建工具（与 world-scenes 相同约定：MeshStandardMaterial + 投影/接收阴影）───
    function std(color, options) {
        return new THREE.MeshStandardMaterial(Object.assign(
            { color: color, roughness: 0.85, metalness: 0.05 }, options || {}));
    }
    function makeMesh(geometry, material) {
        var mesh = new THREE.Mesh(geometry, material);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        return mesh;
    }
    function cylinder(rTop, rBottom, height, material, segments) {
        return makeMesh(new THREE.CylinderGeometry(rTop, rBottom, height, segments || 12), material);
    }
    function sphere(radius, material, segments) {
        var seg = segments || 16;
        return makeMesh(new THREE.SphereGeometry(radius, seg, Math.max(8, seg / 2)), material);
    }
    function box(width, height, depth, material) {
        return makeMesh(new THREE.BoxGeometry(width, height, depth), material);
    }
    function cone(radius, height, material, segments) {
        return makeMesh(new THREE.ConeGeometry(radius, height, segments || 12), material);
    }
    /** 沿控制点生成弯管（花茎、狐尾、蛇身等曲线件）；points 为 [x,y,z] 数组 */
    function tube(points, radius, material, segments) {
        var curve = new THREE.CatmullRomCurve3(points.map(function (p) {
            return new THREE.Vector3(p[0], p[1], p[2]);
        }));
        return makeMesh(new THREE.TubeGeometry(curve, segments || 24, radius, 8, false), material);
    }
    function place(mesh, x, y, z) {
        mesh.position.set(x, y, z);
        return mesh;
    }

    // ─── GDD §9.2 / §9.3 marker 精修（剪影与配色基调不变，仅加细节）───────────
    var BUILDERS = {
        // 玫瑰：弧形花茎 + 双层花瓣 + 花心 + 四根刺 + 微发光玻璃罩
        rose: function () {
            var g = new THREE.Group();
            g.add(tube([[0, 0, 0], [0.05, 0.4, 0.02], [-0.04, 0.8, 0.05], [0, 1.15, 0]],
                0.055, std('#4E8A4F')));
            var petalMat = std('#D95766', { roughness: 0.6 });
            for (var i = 0; i < 5; i++) {
                var angle = (i / 5) * Math.PI * 2;
                var outer = sphere(0.17, petalMat, 10);
                outer.scale.set(1, 0.72, 1); // 压扁成瓣
                g.add(place(outer, Math.cos(angle) * 0.19, 1.24, Math.sin(angle) * 0.19));
                var inner = sphere(0.12, petalMat, 10);
                inner.scale.set(1, 0.8, 1);
                var innerAngle = angle + Math.PI / 5; // 内层交错半格，层次更饱满
                g.add(place(inner, Math.cos(innerAngle) * 0.1, 1.33, Math.sin(innerAngle) * 0.1));
            }
            g.add(place(sphere(0.1, petalMat, 10), 0, 1.38, 0)); // 花心
            var thornMat = std('#6B5A3B');
            for (var t = 0; t < 4; t++) {
                var thorn = cone(0.03, 0.16, thornMat, 6);
                var ta = (t / 4) * Math.PI * 2;
                thorn.rotation.z = Math.cos(ta) * 0.9;
                thorn.rotation.x = Math.sin(ta) * 0.9;
                g.add(place(thorn, Math.cos(ta) * 0.09, 0.35 + t * 0.2, Math.sin(ta) * 0.09));
            }
            var glass = makeMesh(new THREE.SphereGeometry(0.62, 20, 14),
                std('#BFE3F0', { transparent: true, opacity: 0.22, roughness: 0.1,
                    emissive: '#BFE3F0', emissiveIntensity: 0.18 }));
            glass.castShadow = false; // 罩体不投影，避免花瓣被自身阴影压暗
            glass.position.y = 1.05;
            g.add(glass);
            g.userData.pulse = true; // 呼吸式缩放，由编排层逐帧驱动
            return g;
        },
        // 猴面包树苗：泥斑 + 短茎 + 加大压扁双子叶
        baobab: function () {
            var g = new THREE.Group();
            var soil = makeMesh(new THREE.CircleGeometry(0.75, 16), std('#8A5A3B'));
            soil.rotation.x = -Math.PI / 2;
            soil.position.y = 0.02;
            g.add(soil);
            g.add(place(cylinder(0.06, 0.1, 0.5, std('#7FB069'), 8), 0, 0.27, 0));
            var leafMat = std('#7FB069', { roughness: 0.7 });
            [[-0.24, -0.35], [0.24, 0.35]].forEach(function (cfg) {
                var leaf = sphere(0.3, leafMat, 12);
                leaf.scale.set(1, 0.45, 0.72); // 压扁椭球模拟嫩叶
                leaf.rotation.z = cfg[1];
                g.add(place(leaf, cfg[0], 0.62, 0));
            });
            return g;
        },
        // 火山群：两活一死；活山口 emissive 熔岩 + HDR 熔岩盘面（供 bloom 溢出克制光晕）
        volcano: function () {
            var g = new THREE.Group();
            var specs = [
                { x: -0.9, scale: 0.8, active: true },
                { x: 0.2, scale: 1.0, active: true },
                { x: 1.1, scale: 0.65, active: false }];
            specs.forEach(function (spec) {
                g.add(place(cone(0.55 * spec.scale + 0.2, 1.3 * spec.scale, std('#B56A4A')),
                    spec.x, 0.65 * spec.scale, 0));
                var crater = cylinder(0.16 * spec.scale, 0.2 * spec.scale, 0.12,
                    spec.active
                        ? std('#E8854A', { emissive: '#E8854A', emissiveIntensity: 1.2 })
                        : std('#5A4A42'), 10);
                g.add(place(crater, spec.x, 1.28 * spec.scale, 0));
                if (spec.active) {
                    // MeshBasicMaterial 颜色超 1.0，亮度越过 bloom 阈值形成小面积熔岩光
                    var lavaMat = new THREE.MeshBasicMaterial({ color: '#FFB066' });
                    lavaMat.color.multiplyScalar(1.6);
                    var lava = new THREE.Mesh(new THREE.CircleGeometry(0.13 * spec.scale, 10), lavaMat);
                    lava.rotation.x = -Math.PI / 2;
                    lava.position.set(spec.x, 1.35 * spec.scale, 0);
                    g.add(lava);
                }
            });
            return g;
        },
        // 望远镜：三脚架 + 底座 + 倾斜对准曲面边缘夕阳的镜筒（含金色前环与目镜）
        telescope: function () {
            var g = new THREE.Group();
            var wood = std('#9C7A55');
            for (var i = 0; i < 3; i++) {
                var leg = cylinder(0.03, 0.03, 1.3, wood, 6);
                var a = (i / 3) * Math.PI * 2;
                place(leg, Math.cos(a) * 0.28, 0.6, Math.sin(a) * 0.28);
                leg.rotation.z = Math.cos(a) * 0.25;
                leg.rotation.x = Math.sin(a) * 0.25;
                g.add(leg);
            }
            g.add(place(box(0.5, 0.12, 0.5, wood), 0, 1.15, 0));
            // 镜筒舱：先偏航指向夕阳方位，再俯仰仰起（YXZ 序避免万向节歧义）
            var barrel = new THREE.Group();
            barrel.position.set(0, 1.5, 0);
            barrel.rotation.order = 'YXZ';
            barrel.rotation.y = 2.36;  // 对准夕阳所在的曲面边缘方向
            barrel.rotation.x = -0.62; // 仰起约 35°
            g.add(barrel);
            barrel.add(cylinder(0.14, 0.17, 1.15, std('#46566B'), 14));
            barrel.add(place(cylinder(0.18, 0.18, 0.08, std('#E8B86B'), 14), 0, 0.6, 0));  // 前环
            barrel.add(place(cylinder(0.08, 0.08, 0.14, std('#2B2B2B'), 10), 0, -0.62, 0)); // 目镜
            return g;
        },
        // 飞行员与坠机残骸：护目镜 + 金围巾人物；残骸含扭曲螺旋桨，整体倾斜 12°（GDD §9.3）
        pilot: function () {
            var g = new THREE.Group();
            var khaki = std('#C2A878');
            g.add(place(sphere(0.22, std('#E8C9A5'), 12), 0, 1.55, 0));
            // 护目镜：双深色镜片 + 镜桥束带
            var goggleMat = std('#2B2B2B', { roughness: 0.35 });
            var lensA = cylinder(0.07, 0.07, 0.05, goggleMat, 12);
            lensA.rotation.x = Math.PI / 2;
            g.add(place(lensA, -0.09, 1.58, 0.19));
            var lensB = lensA.clone();
            lensB.position.x = 0.09;
            g.add(lensB);
            g.add(place(box(0.3, 0.045, 0.05, goggleMat), 0, 1.58, 0.15));
            // 金围巾：颈部环绕 + 胸前短飘带
            var scarfMat = std('#E8B86B', { roughness: 0.7 });
            var collar = makeMesh(new THREE.TorusGeometry(0.15, 0.05, 8, 14), scarfMat);
            collar.rotation.x = Math.PI / 2;
            g.add(place(collar, 0, 1.32, 0));
            var scarfTail = box(0.12, 0.3, 0.04, scarfMat);
            scarfTail.rotation.z = 0.2;
            g.add(place(scarfTail, 0.14, 1.12, 0.16));
            g.add(place(box(0.42, 0.6, 0.26, khaki), 0, 1.05, 0));
            var armA = cylinder(0.06, 0.06, 0.55, khaki, 8);
            g.add(place(armA, -0.3, 1.05, 0));
            var armB = armA.clone();
            armB.position.x = 0.3;
            g.add(armB);
            var legA = cylinder(0.07, 0.07, 0.55, khaki, 8);
            g.add(place(legA, -0.12, 0.45, 0));
            var legB = legA.clone();
            legB.position.x = 0.12;
            g.add(legB);
            // 坠机残骸：横置机身 + 双机翼 + 扭曲螺旋桨（两桨叶扭转角不同，表现受损形变）
            var wreck = new THREE.Group();
            var fuselage = cylinder(0.35, 0.35, 2.2, std('#E8E0D0'), 14);
            fuselage.rotation.z = Math.PI / 2;
            wreck.add(fuselage);
            var wingMat = std('#9CB3C9');
            var wingA = box(1.4, 0.08, 0.5, wingMat);
            wreck.add(place(wingA, 0, 0, 0.9));
            var wingB = wingA.clone();
            wingB.position.z = -0.9;
            wreck.add(wingB);
            var hub = cylinder(0.06, 0.06, 0.14, std('#8E8A86'), 10);
            hub.rotation.z = Math.PI / 2; // 桨轴对齐横置机身
            wreck.add(place(hub, -1.2, 0, 0));
            var bladeMat = std('#6E6A66');
            var bladeA = box(0.03, 0.62, 0.12, bladeMat);
            bladeA.rotation.set(0.7, 0.15, 0);
            wreck.add(place(bladeA, -1.28, 0.28, 0));
            var bladeB = box(0.03, 0.62, 0.12, bladeMat);
            bladeB.rotation.set(-0.3, -0.12, 0);
            wreck.add(place(bladeB, -1.28, -0.28, 0));
            wreck.position.set(2.2, 0.45, 0.6);
            wreck.rotation.z = THREE.MathUtils.degToRad(12);
            g.add(wreck);
            return g;
        },
        // 狐狸：坐姿椭球身体 + 尖耳 + 吻部 + 卷尾（Tube 绕到体侧，奶白尾尖）
        fox: function () {
            var g = new THREE.Group();
            var orange = std('#E0914C');
            var cream = std('#F3E4CF');
            var body = sphere(0.42, orange, 16);
            body.scale.set(0.85, 0.78, 1.2); // 后坐椭球躯干
            g.add(place(body, 0, 0.42, -0.08));
            var chest = sphere(0.26, cream, 12);
            chest.scale.set(0.7, 0.9, 0.6);
            g.add(place(chest, 0, 0.42, 0.3));
            g.add(place(sphere(0.24, orange, 14), 0, 0.86, 0.32));
            var snout = cone(0.11, 0.3, orange, 10);
            snout.rotation.x = Math.PI / 2;
            g.add(place(snout, 0, 0.82, 0.58));
            g.add(place(sphere(0.05, std('#2B2B2B'), 8), 0, 0.82, 0.74)); // 鼻尖
            var earA = cone(0.09, 0.3, orange, 8);
            earA.rotation.z = 0.18;
            g.add(place(earA, -0.13, 1.08, 0.3));
            var earB = cone(0.09, 0.3, orange, 8);
            earB.rotation.z = -0.18;
            g.add(place(earB, 0.13, 1.08, 0.3));
            // 坐姿前腿直立
            g.add(place(cylinder(0.05, 0.06, 0.42, orange, 8), -0.12, 0.21, 0.32));
            g.add(place(cylinder(0.05, 0.06, 0.42, orange, 8), 0.12, 0.21, 0.32));
            // 卷尾：从身后绕至体侧的 CatmullRom 弯管 + 奶白尾尖
            g.add(tube([[0, 0.3, -0.55], [-0.3, 0.18, -0.75], [-0.62, 0.14, -0.45],
                [-0.68, 0.16, 0.05], [-0.5, 0.18, 0.35]], 0.085, orange, 28));
            g.add(place(sphere(0.1, cream, 10), -0.48, 0.2, 0.42));
            g.userData.pulse = true;
            return g;
        },
        // 蛇：S 形 Tube 蛇身（头部微抬）+ 微发光金色眼点；旁置无叶枯树
        snake: function () {
            var g = new THREE.Group();
            g.add(tube([[-0.9, 0.12, 0], [-0.4, 0.12, 0.35], [0.1, 0.12, 0.1],
                [0.5, 0.12, 0.4], [0.82, 0.14, 0.18], [0.95, 0.3, 0.15]], 0.08, std('#7C8B86'), 32));
            var eyeMat = std('#E8C25A', { emissive: '#E8C25A', emissiveIntensity: 1.2 });
            g.add(place(sphere(0.045, eyeMat, 8), 0.97, 0.36, 0.22));
            g.add(place(sphere(0.045, eyeMat, 8), 0.97, 0.36, 0.08));
            var bark = std('#5C4A3C');
            g.add(place(cylinder(0.12, 0.18, 2.4, bark, 8), -1.5, 1.2, -0.6));
            var branchA = cylinder(0.05, 0.08, 1.1, bark, 6);
            place(branchA, -1.2, 2.1, -0.6);
            branchA.rotation.z = 0.7;
            g.add(branchA);
            var branchB = cylinder(0.04, 0.07, 0.9, bark, 6);
            place(branchB, -1.8, 1.9, -0.6);
            branchB.rotation.z = -0.8;
            g.add(branchB);
            g.userData.pulse = true;
            return g;
        },
        // 水井：双层井壁 + 微光井水 + 木顶架（人字顶）+ 手摇柄 + 绳桶 + 半圈石墙
        well: function () {
            var g = new THREE.Group();
            var stone = std('#B7AE9E');
            var wood = std('#8A6A4A');
            g.add(place(cylinder(0.8, 0.9, 0.9, stone, 18), 0, 0.45, 0));
            var innerWall = cylinder(0.66, 0.66, 0.5, std('#8E8878', { roughness: 0.95 }), 18);
            g.add(place(innerWall, 0, 0.7, 0));
            // 井水微光：呼应"带着星光的水"，克制的自发光
            var water = cylinder(0.62, 0.62, 0.08,
                std('#3E6B89', { emissive: '#3E6B89', emissiveIntensity: 0.35 }), 18);
            g.add(place(water, 0, 0.86, 0));
            // 木顶架：双立柱 + 人字斜顶 + 横梁
            g.add(place(box(0.12, 1.5, 0.12, wood), -0.95, 1.35, 0));
            g.add(place(box(0.12, 1.5, 0.12, wood), 0.95, 1.35, 0));
            g.add(place(box(2.3, 0.14, 0.18, wood), 0, 2.05, 0));
            var roofA = box(1.3, 0.08, 0.7, wood);
            roofA.rotation.z = 0.5;
            g.add(place(roofA, -0.45, 2.38, 0));
            var roofB = box(1.3, 0.08, 0.7, wood);
            roofB.rotation.z = -0.5;
            g.add(place(roofB, 0.45, 2.38, 0));
            // 手摇柄：横梁轴杆 + 摇臂 + 握把
            var metal = std('#6E6A66');
            var axle = cylinder(0.04, 0.04, 0.5, metal, 8);
            axle.rotation.z = Math.PI / 2;
            g.add(place(axle, 0, 1.85, 0));
            g.add(place(box(0.06, 0.3, 0.06, metal), 0.28, 1.72, 0));
            var grip = cylinder(0.03, 0.03, 0.18, wood, 8);
            grip.rotation.x = Math.PI / 2;
            g.add(place(grip, 0.28, 1.57, 0.1));
            // 绳与水桶
            g.add(place(cylinder(0.02, 0.02, 1.0, std('#D8C9A8'), 6), 0, 1.35, 0));
            g.add(place(cylinder(0.16, 0.13, 0.3, std('#9C7A55'), 10), 0, 0.78, 0));
            // 半圈矮石墙（栖居感，GDD §3.4）
            for (var i = 0; i < 5; i++) {
                var wall = box(0.55, 0.5, 0.3, stone);
                var angle = Math.PI * 0.15 + (i / 4) * Math.PI * 0.7;
                wall.position.set(Math.cos(angle) * 1.7, 0.25, Math.sin(angle) * 1.7);
                wall.rotation.y = -angle;
                g.add(wall);
            }
            g.userData.pulse = true;
            return g;
        }
    };

    root.WorldMarkers = {
        /**
         * 按 marker 键构建几何组合（GDD §9 映射表）。
         * @param {string} key 交互点数据表中的 marker 字段
         * @returns {THREE.Group} marker 组合；未知键返回空组，保证场景构建不被阻断
         */
        build: function (key) {
            var builder = BUILDERS[key];
            return builder ? builder() : new THREE.Group();
        },
        /** 是否存在指定 marker 键的构建器 */
        has: function (key) {
            return typeof BUILDERS[key] === 'function';
        }
    };
})(typeof window !== 'undefined' ? window : this);
