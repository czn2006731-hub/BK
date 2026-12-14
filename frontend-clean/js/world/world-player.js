// 《小王子》3D 世界 · 第三人称控制器
// 契约：ARCHITECTURE §3.1；支持平面（地球沙漠）与球面（B612，up 对齐法线）两种地表。
// 职责边界：只输出移动/跳跃/交互意图与相机跟随，不创建 UI、不决定剧情。
(function (root) {
    'use strict';

    var MOVE_SPEED = 6;          // GDD §11.1 基准移动速度 u/s
    var CAMERA_DISTANCE = 5.0;   // GDD §11.1 第三人称跟随距离
    var GRAVITY = 12;
    var JUMP_SPEED = 5;
    var MOUSE_SENSITIVITY = 0.0024;
    var PITCH_LIMIT = 1.2;

    /**
     * 创建第三人称控制器。
     * @param {THREE.PerspectiveCamera} camera 跟随相机
     * @param {HTMLElement} domElement 指针锁挂载元素（canvas）
     * @param {function(number,number):number} groundProbe 地面高度回调，禁止全量碰撞遍历
     * @param {object} [options] spherical=true 时按球面法线对齐 up；maxRadius 限制水平活动半径
     * @returns {object} 控制器实例
     */
    function create(camera, domElement, groundProbe, options) {
        options = options || {};
        var spherical = options.spherical === true;
        var maxRadius = typeof options.maxRadius === 'number' ? options.maxRadius : Infinity;
        var probe = typeof groundProbe === 'function' ? groundProbe : function () { return 0; };

        // 玩家化身：基础几何体组合的小王子（球形头 + 锥形金发簇 + 蓝制服 + 飘带金围巾 + 披风）
        // 配色保持 GDD §9.5 基调：制服 #4A6FA5、肤色 #F2D3B0、金 #E8B86B，披风取同系深蓝 #3D5C8A
        var avatar = new THREE.Group();
        var uniform = new THREE.MeshStandardMaterial({ color: '#4A6FA5', roughness: 0.8 });
        var skin = new THREE.MeshStandardMaterial({ color: '#F2D3B0', roughness: 0.8 });
        var gold = new THREE.MeshStandardMaterial({ color: '#E8B86B', roughness: 0.7 });
        var capeMaterial = new THREE.MeshStandardMaterial({ color: '#3D5C8A', roughness: 0.85 });
        /** 生成 castShadow 部件并挂到 avatar，返回 mesh 供进一步调姿 */
        function part(geometry, material, x, y, z) {
            var mesh = new THREE.Mesh(geometry, material);
            mesh.position.set(x, y, z);
            mesh.castShadow = true;
            avatar.add(mesh);
            return mesh;
        }
        part(new THREE.BoxGeometry(0.5, 0.7, 0.32), uniform, 0, 0.85, 0);   // 躯干
        part(new THREE.SphereGeometry(0.24, 16, 12), skin, 0, 1.4, 0);      // 球形头
        // 锥形金发簇：三簇、向后微倾，保持原著金发剪影
        var tuftA = part(new THREE.ConeGeometry(0.1, 0.26, 8), gold, 0, 1.62, 0.02);
        tuftA.rotation.x = -0.35;
        var tuftB = part(new THREE.ConeGeometry(0.08, 0.2, 8), gold, -0.13, 1.57, 0.02);
        tuftB.rotation.z = 0.45; tuftB.rotation.x = -0.2;
        var tuftC = part(new THREE.ConeGeometry(0.08, 0.2, 8), gold, 0.13, 1.57, 0.02);
        tuftC.rotation.z = -0.45; tuftC.rotation.x = -0.2;
        // 手臂：两侧圆柱微外张
        var armGeometry = new THREE.CylinderGeometry(0.07, 0.07, 0.55, 8);
        var armA = part(armGeometry, uniform, -0.33, 0.88, 0); armA.rotation.z = 0.14;
        var armB = part(armGeometry, uniform, 0.33, 0.88, 0); armB.rotation.z = -0.14;
        // 双腿
        var legGeometry = new THREE.CylinderGeometry(0.08, 0.08, 0.55, 8);
        part(legGeometry, uniform, -0.13, 0.3, 0);
        part(legGeometry, uniform, 0.13, 0.3, 0);
        // 金围巾：颈部环绕 + CatmullRom 弯曲 Tube 飘带（枢轴挂颈部，随移动飘动）
        var collar = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.05, 8, 16), gold);
        collar.rotation.x = Math.PI / 2; collar.position.set(0, 1.2, 0);
        collar.castShadow = true; avatar.add(collar);
        var scarfPivot = new THREE.Group();
        scarfPivot.position.set(0, 1.2, 0.1); avatar.add(scarfPivot);
        var scarfCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(0, 0, 0.05), new THREE.Vector3(0.03, -0.05, 0.26),
            new THREE.Vector3(-0.03, -0.22, 0.44), new THREE.Vector3(0.04, -0.44, 0.54)]);
        var scarfTail = new THREE.Mesh(new THREE.TubeGeometry(scarfCurve, 14, 0.05, 6, false), gold);
        scarfTail.castShadow = true; scarfPivot.add(scarfTail);
        // 披风：肩部枢轴 + 薄板，update 中按步态轻摆
        var capePivot = new THREE.Group();
        capePivot.position.set(0, 1.18, 0.19); avatar.add(capePivot);
        var cape = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.62, 0.03), capeMaterial);
        cape.position.set(0, -0.31, 0); cape.castShadow = true; capePivot.add(cape);

        var keys = {};
        var yaw = 0;
        var pitch = 0.35;
        var hop = 0;
        var hopVelocity = 0;
        var walkPhase = 0;
        var inputLocked = false;

        // 契约要求的意图出口：main 每帧读取并在消费后复位 interact
        var input = { moveX: 0, moveZ: 0, jump: false, interact: false };

        function isPointerLocked() {
            return typeof document !== 'undefined' && document.pointerLockElement === domElement;
        }

        function onKeyDown(event) {
            if (inputLocked) return;
            keys[event.code] = true;
            if (event.code === 'KeyE') input.interact = true;
            if (event.code === 'Space') input.jump = true;
        }
        function onKeyUp(event) {
            keys[event.code] = false;
            if (event.code === 'Space') input.jump = false;
        }
        function onMouseMove(event) {
            if (inputLocked || !isPointerLocked()) return;
            yaw -= event.movementX * MOUSE_SENSITIVITY;
            pitch -= event.movementY * MOUSE_SENSITIVITY;
            if (pitch > PITCH_LIMIT) pitch = PITCH_LIMIT;
            if (pitch < -PITCH_LIMIT) pitch = -PITCH_LIMIT;
        }

        // 注册输入监听（P0 修复：处理函数定义后必须真正挂到 window 才生效；
        // 引用保存在闭包内，dispose 中按同一引用逐一移除）
        if (typeof window !== 'undefined' && window.addEventListener) {
            window.addEventListener('keydown', onKeyDown);
            window.addEventListener('keyup', onKeyUp);
            window.addEventListener('mousemove', onMouseMove);
        }

        /** 请求指针锁；浏览器要求用户手势内调用，失败静默（HUD 会持续提示点击） */
        function lock() {
            try {
                if (!isPointerLocked()) domElement.requestPointerLock();
            } catch (err) {
                /* 浏览器拒绝指针锁时保持键盘可用，不阻断流程 */
            }
        }
        function unlock() {
            try {
                if (isPointerLocked()) document.exitPointerLock();
            } catch (err) {
                /* 同 lock 的容错策略 */
            }
        }

        /** 冻结/解冻移动输入（对话框、飞行、结局画面使用） */
        function setInputLocked(locked) {
            inputLocked = locked === true;
            if (inputLocked) {
                keys = {};
                input.moveX = 0;
                input.moveZ = 0;
            }
        }

        var normal = new THREE.Vector3(0, 1, 0);
        var forward = new THREE.Vector3();
        var right = new THREE.Vector3();
        var moveVector = new THREE.Vector3();
        var cameraTarget = new THREE.Vector3();
        var cameraOffset = new THREE.Vector3();

        /** 构建当前法线切平面上的朝向基向量（球面/平面通用） */
        function updateBasis() {
            if (spherical) normal.copy(avatar.position).normalize();
            else normal.set(0, 1, 0);
            // 将世界 -Z 投影到法线切平面作为 yaw=0 时的前方
            forward.set(0, 0, -1).addScaledVector(normal, normal.z).normalize();
            right.crossVectors(forward, normal).normalize();
            forward.applyAxisAngle(normal, yaw);
            right.applyAxisAngle(normal, yaw);
        }

        /**
         * 每帧推进控制器。
         * @param {number} dt 帧间隔秒数
         * @param {number} [surfaceY] 契约保留参数；实际高度统一由 groundProbe 闭式求解
         */
        function update(dt, surfaceY) {
            if (inputLocked) return;
            var step = Math.min(dt, 0.05);
            updateBasis();

            var moveX = 0;
            var moveZ = 0;
            if (keys['KeyW'] || keys['ArrowUp']) moveZ += 1;
            if (keys['KeyS'] || keys['ArrowDown']) moveZ -= 1;
            if (keys['KeyD'] || keys['ArrowRight']) moveX += 1;
            if (keys['KeyA'] || keys['ArrowLeft']) moveX -= 1;
            input.moveX = moveX;
            input.moveZ = moveZ;

            if (moveX !== 0 || moveZ !== 0) {
                moveVector.set(0, 0, 0)
                    .addScaledVector(forward, moveZ)
                    .addScaledVector(right, moveX);
                if (moveVector.lengthSq() > 0) moveVector.normalize().multiplyScalar(MOVE_SPEED * step);
                avatar.position.add(moveVector);
            }

            // 披风与围巾飘带随移动轻摆（纯演出：只调 rotation，不参与碰撞与位移）
            if (moveX !== 0 || moveZ !== 0) walkPhase += step * 9;
            var swing = Math.sin(walkPhase) * 0.14 + ((moveX !== 0 || moveZ !== 0) ? 0.1 : 0);
            capePivot.rotation.x = 0.22 + swing;
            scarfPivot.rotation.x = 0.08 + swing * 0.6;

            // 水平活动半径钳制：B612 限球顶曲面，地球限沙面边界
            var horizontal = Math.sqrt(avatar.position.x * avatar.position.x +
                avatar.position.z * avatar.position.z);
            if (horizontal > maxRadius && horizontal > 0) {
                var scale = maxRadius / horizontal;
                avatar.position.x *= scale;
                avatar.position.z *= scale;
            }

            // 跳跃：沿地表法线方向的简单抛物运动
            if (input.jump && hop === 0) hopVelocity = JUMP_SPEED;
            if (hop > 0 || hopVelocity !== 0) {
                hopVelocity -= GRAVITY * step;
                hop += hopVelocity * step;
                if (hop <= 0) { hop = 0; hopVelocity = 0; }
            }
            var groundY = typeof surfaceY === 'number' ? surfaceY : probe(avatar.position.x, avatar.position.z);
            avatar.position.y = groundY + hop;

            // 化身 up 对齐球面法线，并按 yaw 朝向移动前方
            var align = new THREE.Quaternion().setFromUnitVectors(
                new THREE.Vector3(0, 1, 0), normal);
            var spin = new THREE.Quaternion().setFromAxisAngle(normal, yaw);
            avatar.quaternion.copy(align).multiply(spin);

            // 第三人称相机：目标在化身上方，偏移沿 -forward 抬升 pitch
            cameraTarget.copy(avatar.position).addScaledVector(normal, 1.6);
            cameraOffset.set(0, 0, 0)
                .addScaledVector(forward, -Math.cos(pitch))
                .addScaledVector(normal, Math.sin(pitch))
                .multiplyScalar(CAMERA_DISTANCE);
            camera.position.copy(cameraTarget).add(cameraOffset);
            camera.up.copy(normal);
            camera.lookAt(cameraTarget);
        }

        function dispose() {
            // 与 create 中的注册一一对应，保证重复进入/退出场景不残留监听
            if (typeof window !== 'undefined' && window.removeEventListener) {
                window.removeEventListener('keydown', onKeyDown);
                window.removeEventListener('keyup', onKeyUp);
                window.removeEventListener('mousemove', onMouseMove);
            }
            setInputLocked(true);
            unlock();
            avatar.traverse(function (object) {
                if (object.geometry) object.geometry.dispose();
                if (object.material) object.material.dispose();
            });
        }

        return {
            object: avatar,
            input: input,
            position: avatar.position,
            lock: lock,
            unlock: unlock,
            update: update,
            dispose: dispose,
            setInputLocked: setInputLocked,
            isPointerLocked: isPointerLocked
        };
    }

    root.WorldPlayer = { create: create };
})(typeof window !== 'undefined' ? window : this);
