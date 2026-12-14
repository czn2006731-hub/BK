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

        var rig, elapsed = 0;
        if (spherical) {
            root.WorldScenes.loadModel(avatar, 'little_prince_clay.glb',
                ['LittlePrince', 'Arm_L', 'Arm_R', 'Leg_L', 'Leg_R', 'Scarf'], function (model, nodes) {
                    avatar.children.forEach(function (part) { part.visible = false; });
                    avatar.add(model);
                    rig = nodes;
                });
        }

        var keys = {};
        var yaw = 0;
        var pitch = spherical ? 0.28 : 0.35;
        var heading = spherical ? -0.45 : 0;
        var touch = null;
        var goal = null;
        var desired = new THREE.Vector3();
        var carry = '';
        var seated = false;
        var previousSeat = new THREE.Vector3(), previousRotation = new THREE.Quaternion();
        function turn(dx, dy) {
            yaw -= dx * MOUSE_SENSITIVITY;
            pitch = Math.max(spherical ? -0.19 : -PITCH_LIMIT, Math.min(PITCH_LIMIT, pitch + dy * MOUSE_SENSITIVITY));
        }
        function touchStart(e) {
            if (inputLocked || e.pointerType !== 'touch') return;
            domElement.setPointerCapture(e.pointerId);
            touch = { id: e.pointerId, x: e.clientX, y: e.clientY };
        }
        function touchMove(e) {
            if (!touch || touch.id !== e.pointerId || inputLocked) return;
            turn((e.clientX - touch.x) * 3, (e.clientY - touch.y) * 3);
            touch.x = e.clientX;
            touch.y = e.clientY;
        }
        function clearKeys() {
            keys = {};
            goal = null;
            touch = null;
            input.jump = input.interact = false;
        }
        var hop = 0;
        var hopVelocity = 0;
        var floorHeight = 0;
        var supportProbe = null;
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
            if (event.code === 'KeyE' && !event.repeat) input.interact = true;
            if (/^(Key[WASDQR]|Arrow)/.test(event.code)) goal = null;
            if (event.code === 'Space' && !event.repeat) input.jump = true;
        }
        function onKeyUp(event) {
            keys[event.code] = false;

        }
        function onMouseMove(event) {
            if (inputLocked || !isPointerLocked()) return;
            turn(event.movementX, event.movementY);
        }

        // 注册输入监听（P0 修复：处理函数定义后必须真正挂到 window 才生效；
        // 引用保存在闭包内，dispose 中按同一引用逐一移除）
        if (typeof window !== 'undefined' && window.addEventListener) {
            window.addEventListener('keydown', onKeyDown);
            window.addEventListener('keyup', onKeyUp);
            window.addEventListener('mousemove', onMouseMove);
            window.addEventListener('blur', clearKeys);
            domElement.addEventListener('pointerdown', touchStart);
            domElement.addEventListener('pointermove', touchMove);
        }

        /** 请求指针锁；浏览器要求用户手势内调用，失败静默（HUD 会持续提示点击） */
        function lock() {
            try {
                if (!isPointerLocked() && domElement.requestPointerLock) {
                    var request = domElement.requestPointerLock();
                    if (request) request.catch(function () { /* 可用方向键转向 */ });
                }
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
                clearKeys();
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

        var transport = new THREE.Quaternion();
        var basis = new THREE.Matrix4();
        var back = new THREE.Vector3();
        var previous = new THREE.Vector3();
        var push = new THREE.Vector3();
        var radius = options.radius || root.WorldScenes.B612_RADIUS;
        var blockers = options.blockers || [];
        forward.set(0, 0, -1);

        // 将上一帧切线沿球面平行移动，跨过两极时不重置朝向。
        function updateBasis() {
            if (spherical) {
                previous.copy(normal);
                normal.copy(avatar.position).normalize();
                transport.setFromUnitVectors(previous, normal);
                forward.applyQuaternion(transport);
            }
            if (spherical) heading -= yaw;
            forward.applyAxisAngle(normal, yaw);
            yaw = 0;
            right.crossVectors(forward, normal).normalize();
            forward.crossVectors(normal, right).normalize();
        }

        function projectToSphere() {
            avatar.position.setLength(radius);
            for (var i = 0; i < blockers.length; i++) {
                var b = blockers[i];
                push.subVectors(avatar.position, b.center);
                if (push.lengthSq() < b.radius * b.radius) {
                    if (push.lengthSq() < 1e-8) push.copy(right);
                    avatar.position.copy(b.center).add(push.setLength(b.radius)).setLength(radius);
                }
            }
            avatar.position.setLength(radius + hop);
            updateBasis();
        }

        /**
         * 每帧推进控制器。
         * @param {number} dt 帧间隔秒数
         * @param {number} [surfaceY] 契约保留参数；实际高度统一由 groundProbe 闭式求解
         */
        function update(dt, surfaceY) {
            if (inputLocked) return;
            var step = Math.min(dt, 0.05);
            if (keys.KeyZ) yaw += step * 2;
            if (keys.KeyR) yaw -= step * 2;
            updateBasis();

            var moveX = 0;
            var moveZ = 0;
            if (keys['KeyW'] || keys['ArrowUp']) moveZ += 1;
            if (keys['KeyS'] || keys['ArrowDown']) moveZ -= 1;
            if (keys['KeyD'] || keys['ArrowRight']) moveX += 1;
            if (keys['KeyA'] || keys['ArrowLeft']) moveX -= 1;
            if (goal) {
                if (avatar.position.distanceTo(goal) <= 1.52) goal = null;
                else {
                    desired.copy(goal).addScaledVector(normal, -goal.dot(normal)).normalize();
                    // 花盆或山体挡住最短路线时，沿切线绕开。
                    for (var k = 0; k < blockers.length; k++) {
                        var wall = blockers[k];
                        if (wall.center.distanceTo(goal) < wall.radius + 0.2) continue;
                        push.subVectors(wall.center, avatar.position);
                        if (push.length() > wall.radius + 0.68 || push.dot(desired) <= 0) continue;
                        push.addScaledVector(normal, -push.dot(normal)).normalize();
                        var cross = back.crossVectors(normal, push);
                        desired.copy(cross.multiplyScalar(cross.dot(desired) < 0 ? -1 : 1)).addScaledVector(push, -0.08).normalize();
                        break;
                    }
                    var angle = Math.atan2(-desired.dot(right), desired.dot(forward));
                    yaw = THREE.MathUtils.clamp(angle, -step * 4, step * 4);
                    updateBasis();
                    moveX = desired.dot(right);
                    moveZ = desired.dot(forward);
                }
            }
            input.moveX = moveX;
            input.moveZ = moveZ;

            if (moveX !== 0 || moveZ !== 0) {
                moveVector.set(0, 0, 0)
                    .addScaledVector(forward, moveZ)
                    .addScaledVector(right, moveX);
                if (moveVector.lengthSq() > 0) moveVector.normalize().multiplyScalar(MOVE_SPEED * step * (keys.ShiftLeft || keys.ShiftRight ? 1.45 : 1) * (carry ? .82 : 1));
                avatar.position.add(moveVector);
            }

            var moving = moveX !== 0 || moveZ !== 0;
            elapsed += step;
            if (moving) {
                walkPhase += step * 13;
                heading = Math.atan2(-moveX, moveZ);
            }
            var stride = moving ? Math.sin(walkPhase) * 0.54 : 0;
            if (rig) {
                rig.Leg_L.rotation.x = stride;
                rig.Leg_R.rotation.x = -stride;
                rig.Arm_L.rotation.x = -stride * 0.72;
                rig.Arm_R.rotation.x = stride * 0.72;
                if (carry === 'can') rig.Arm_R.rotation.x = -0.6;
                if (carry === 'screen') rig.Arm_R.rotation.x = rig.Arm_L.rotation.x = -1.25;
                rig.Scarf.rotation.z = Math.sin(elapsed * 3) * 0.09;
                rig.Scarf.rotation.y = moving ? 0.6 : 0.18;
            } else {
                capePivot.rotation.x = 0.22 + stride * 0.25;
                scarfPivot.rotation.x = 0.08 + stride * 0.18;
            }

            // 只有平面沙漠需要水平活动范围限制
            var horizontal = Math.sqrt(avatar.position.x * avatar.position.x +
                avatar.position.z * avatar.position.z);
            if (!spherical && horizontal > maxRadius && horizontal > 0) {
                var scale = maxRadius / horizontal;
                avatar.position.x *= scale;
                avatar.position.z *= scale;
            }

            // 跳跃：沿地表法线方向的简单抛物运动
            floorHeight = supportProbe ? supportProbe(avatar.position, hop) : 0;
            if (input.jump && hop <= floorHeight + .025 && hopVelocity <= 0) {
                hopVelocity = JUMP_SPEED * (carry === 'screen' ? .84 : 1);
            }
            input.jump = false;
            if (hop > 0 || hopVelocity !== 0) {
                hopVelocity -= GRAVITY * step * (hopVelocity > 0 && !keys.Space ? 1.65 : 1);
                hop += hopVelocity * step;
                if (hop <= floorHeight && hopVelocity <= 0) { hop = floorHeight; hopVelocity = 0; }
            }
            if (spherical) projectToSphere();
            else avatar.position.y = probe(avatar.position.x, avatar.position.z) + hop;
            basis.makeBasis(right, normal, back.copy(forward).negate());
            avatar.quaternion.setFromRotationMatrix(basis);
            avatar.rotateY(heading);

            // 第三人称相机：目标在化身上方，偏移沿 -forward 抬升 pitch
            cameraTarget.copy(avatar.position).addScaledVector(normal, spherical ? 1.05 : 1.6);
            cameraOffset.set(0, 0, 0)
                .addScaledVector(forward, -Math.cos(pitch))
                .addScaledVector(normal, Math.sin(pitch))
                .multiplyScalar(CAMERA_DISTANCE);
            // 山体在主角身后时缩短镜距，避免相机穿入山体。
            for (var j = 0; j < blockers.length; j++) {
                var obstacle = blockers[j];
                if (obstacle.radius < 2) continue;
                push.subVectors(obstacle.center, cameraTarget);
                var along = push.dot(cameraOffset) / cameraOffset.length();
                var delta = obstacle.radius * obstacle.radius - push.lengthSq() + along * along;
                if (along > 0 && delta > 0) {
                    cameraOffset.setLength(Math.min(cameraOffset.length(), Math.max(1.35, along - Math.sqrt(delta))));
                }
            }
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
                window.removeEventListener('blur', clearKeys);
                domElement.removeEventListener('pointerdown', touchStart);
                domElement.removeEventListener('pointermove', touchMove);
            }
            setInputLocked(true);
            unlock();
            root.WorldScenes.dispose({ scene: avatar });
        }

        return {
            object: avatar,
            setSupport: function (probe) { supportProbe = probe; },
            guide: function (target) { goal = target; },
            guiding: function () { return !!goal; },
            carry: function (item) { carry = item; },
            pour: function (rose, tilt) {
                if (!seated) {
                    seated = true;
                    previousSeat.copy(avatar.position);
                    previousRotation.copy(avatar.quaternion);
                }
                avatar.position.set(-1.05, 0, .04).applyQuaternion(rose.quaternion).add(rose.position).setLength(radius);
                avatar.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), desired.copy(avatar.position).normalize());
                avatar.rotateY(-Math.PI / 2);
                if (rig) {
                    rig.Leg_L.rotation.x = rig.Leg_R.rotation.x = 0;
                    rig.Arm_R.rotation.x = -1.33 - tilt * .29;
                    rig.Arm_L.rotation.x = -.24;
                    rig.LittlePrince.rotation.set(-.10 * tilt, Math.PI, 0);
                }
            },
            sit: function (chair, time) {
                if (!seated) {
                    seated = true;
                    previousSeat.copy(avatar.position);
                    previousRotation.copy(avatar.quaternion);
                }
                avatar.position.set(0, -0.235, 0.26).applyQuaternion(chair.quaternion).add(chair.position);
                avatar.quaternion.copy(chair.quaternion);
                avatar.rotateY(Math.PI);
                if (rig) {
                    rig.Leg_R.rotation.x = rig.Leg_L.rotation.x = -1.21;
                    rig.Arm_R.rotation.x = rig.Arm_L.rotation.x = -0.64;
                    rig.Scarf.rotation.z = 0.09 * Math.sin(time * 2);
                    rig.LittlePrince.rotation.set(0.12, Math.PI, 0);
                }
            },
            stand: function () {
                if (!seated) return;
                seated = false;
                avatar.position.copy(previousSeat);
                avatar.quaternion.copy(previousRotation);
                if (rig) rig.LittlePrince.rotation.set(0, Math.PI, 0);
            },
            input: input,
            press: function (code, down) {
                if (down) onKeyDown({ code: code });
                else onKeyUp({ code: code });
            },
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
