class MiniMagicBroom {
  constructor(rainLand) {
    this.rainLand = rainLand;
    this.scene = rainLand.scene;
    this.time = 0;

    // 進行状態: 'idle' | 'intro' | 'flying' | 'goal_talk'
    this.runState = 'idle';
    this.elapsedTime = 0;
    this.introDismissed = false;
    this.finishTimer = 0;
    this.finishRing = null;

    // 飛行制御パラメータ
    this.forwardSpeed = 0;
    this.maxSpeed = 26.0;
    this.maxAltitude = 60.0;
    this.accel = 18.0;
    this.brake = 14.0;
    this.turnYaw = 0;
    this.turnVelocity = 0;
    this.verticalVelocity = 0;
    this.pitchAngle = 0;
    this.rollTilt = 0;

    // カメラ追従
    this.camYaw = 0;
    this.camPitch = 0.26;
    this.camDist = 10.5;
    this.camDragging = false;
    this.camDragTimer = 0;
    this._tmpCamLook = new THREE.Vector3();
    this._tmpCamTarget = new THREE.Vector3();

    // 緑のパーティクル
    this.particles = [];
    this.particleTimer = 0;

    // 輪っか管理
    this.ringDefs = [];
    this.rings = [];
    this.currentRingIndex = 0;
    this.totalRings = 15;

    this._tmpVec1 = new THREE.Vector3();
    this._tmpVec2 = new THREE.Vector3();
    this._tmpQuat = new THREE.Quaternion();

    this._buildBroomMesh();
    this._buildRingCourse();
  }

  _buildBroomMesh() {
    this.broomGroup = new THREE.Group();
    this.broomGroup.visible = false;
    this.scene.add(this.broomGroup);

    const handleMat = new THREE.MeshToonMaterial({ color: 0xd99b4b });
    const outlineMat = new THREE.MeshBasicMaterial({ color: 0x241407, side: THREE.BackSide });
    const bandMat = new THREE.MeshToonMaterial({ color: 0x4a2408 });
    const bristleMat = new THREE.MeshToonMaterial({ color: 0xf5cf3d });

    // 1. 柄（木の棒：前後約3.4m、直径0.16m）
    const handleGeo = new THREE.CylinderGeometry(0.08, 0.08, 3.4, 12);
    handleGeo.rotateX(Math.PI / 2);
    const handleMesh = new THREE.Mesh(handleGeo, handleMat);
    handleMesh.position.set(0, -0.42, 0.1);
    this.broomGroup.add(handleMesh);

    const handleOutline = new THREE.Mesh(handleGeo, outlineMat);
    handleOutline.position.copy(handleMesh.position);
    handleOutline.scale.set(1.18, 1.02, 1.18);
    this.broomGroup.add(handleOutline);

    // 2. ほうきの縛り紐バンド
    const bandGeo = new THREE.CylinderGeometry(0.24, 0.22, 0.22, 12);
    bandGeo.rotateX(Math.PI / 2);
    const bandMesh = new THREE.Mesh(bandGeo, bandMat);
    bandMesh.position.set(0, -0.42, -1.25);
    this.broomGroup.add(bandMesh);

    const bandOutline = new THREE.Mesh(bandGeo, outlineMat);
    bandOutline.position.copy(bandMesh.position);
    bandOutline.scale.set(1.14, 1.1, 1.14);
    this.broomGroup.add(bandOutline);

    // 4. 乗り手用の木製サドル
    const saddleMat = new THREE.MeshToonMaterial({ color: 0x8a4d24 });
    const saddleOutlineMat = new THREE.MeshBasicMaterial({ color: 0x241407, side: THREE.BackSide });
    const saddleGeo = new THREE.SphereGeometry(0.34, 16, 10);
    const saddle = new THREE.Mesh(saddleGeo, saddleMat);
    saddle.position.set(0, -0.08, -0.15);
    saddle.scale.set(1.25, 0.32, 0.75);
    this.broomGroup.add(saddle);

    const saddleOutline = new THREE.Mesh(saddleGeo, saddleOutlineMat);
    saddleOutline.position.copy(saddle.position);
    saddleOutline.scale.copy(saddle.scale).multiplyScalar(1.12);
    this.broomGroup.add(saddleOutline);

    // 3. ギザギザ穂先（後方へ広がるふくらみ＋後端カット）
    const bristleShape = new THREE.Shape();
    bristleShape.moveTo(0, 0.18);
    bristleShape.bezierCurveTo(0.25, 0.45, 0.75, 0.58, 1.35, 0.42);
    bristleShape.lineTo(1.55, 0.62);
    bristleShape.lineTo(1.42, 0.22);
    bristleShape.lineTo(1.68, 0.12);
    bristleShape.lineTo(1.42, -0.05);
    bristleShape.lineTo(1.62, -0.32);
    bristleShape.lineTo(1.35, -0.44);
    bristleShape.bezierCurveTo(0.75, -0.58, 0.25, -0.45, 0, -0.18);
    bristleShape.closePath();

    const bristleGeo = new THREE.ExtrudeGeometry(bristleShape, {
      depth: 0.32,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.06,
      bevelSegments: 2,
      curveSegments: 10
    });
    bristleGeo.center();
    bristleGeo.rotateY(Math.PI / 2);

    const bristleMesh = new THREE.Mesh(bristleGeo, bristleMat);
    bristleMesh.position.set(0, -0.42, -1.95);
    this.broomGroup.add(bristleMesh);

    const bristleOutline = new THREE.Mesh(bristleGeo, outlineMat);
    bristleOutline.position.copy(bristleMesh.position);
    bristleOutline.scale.set(1.08, 1.12, 1.08);
    this.broomGroup.add(bristleOutline);

    // ほうきの水面鏡像用グループ
    this.broomReflGroup = this.broomGroup.clone(true);
    this.broomReflGroup.renderOrder = -2;
    this.broomReflGroup.traverse((child) => {
      if (child.isMesh && child.material) {
        if (child.material.side === THREE.BackSide) {
          child.visible = false;
          return;
        }
        child.material = new THREE.MeshBasicMaterial({
          color: child.material.color ? child.material.color.getHex() : 0xffffff,
          transparent: true,
          opacity: 0.28,
          depthWrite: false,
          depthTest: true,
          side: THREE.BackSide,
          stencilWrite: true,
          stencilRef: 1,
          stencilFunc: THREE.EqualStencilFunc
        });
        child.renderOrder = -2;
      }
    });
    this.scene.add(this.broomReflGroup);
  }

  _buildRingCourse() {
    // しろまいまいのいる島 (-48, -42) 付近からスタートし、レインランドを大きく1周して戻ってくる15個の輪っか
    this.ringDefs = [
      { pos: new THREE.Vector3(-48.0, 7.5, -24.0), dir: new THREE.Vector3(0.5, 0.1, 0.85).normalize() },
      { pos: new THREE.Vector3(-24.0, 9.5, -6.0), dir: new THREE.Vector3(0.8, 0.1, 0.55).normalize() },
      { pos: new THREE.Vector3(12.0, 11.5, 6.0), dir: new THREE.Vector3(0.85, 0.05, 0.45).normalize() },
      { pos: new THREE.Vector3(56.0, 12.0, 26.0), dir: new THREE.Vector3(0.7, -0.1, 0.65).normalize() },
      { pos: new THREE.Vector3(92.0, 8.5, 64.0), dir: new THREE.Vector3(0.4, -0.15, 0.9).normalize() },
      { pos: new THREE.Vector3(104.0, 5.5, 112.0), dir: new THREE.Vector3(-0.35, -0.05, 0.92).normalize() },
      { pos: new THREE.Vector3(72.0, 4.2, 148.0), dir: new THREE.Vector3(-0.75, 0.1, 0.65).normalize() },
      { pos: new THREE.Vector3(18.0, 7.5, 168.0), dir: new THREE.Vector3(-0.95, 0.15, 0.2).normalize() },
      { pos: new THREE.Vector3(-42.0, 11.5, 154.0), dir: new THREE.Vector3(-0.85, 0.1, -0.45).normalize() },
      { pos: new THREE.Vector3(-86.0, 13.0, 118.0), dir: new THREE.Vector3(-0.7, -0.05, -0.7).normalize() },
      { pos: new THREE.Vector3(-118.0, 10.5, 68.0), dir: new THREE.Vector3(-0.4, -0.15, -0.9).normalize() },
      { pos: new THREE.Vector3(-128.0, 6.5, 12.0), dir: new THREE.Vector3(-0.1, -0.1, -0.98).normalize() },
      { pos: new THREE.Vector3(-114.0, 4.5, -42.0), dir: new THREE.Vector3(0.35, 0.05, -0.92).normalize() },
      { pos: new THREE.Vector3(-84.0, 6.0, -82.0), dir: new THREE.Vector3(0.75, 0.1, -0.62).normalize() },
      { pos: new THREE.Vector3(-54.0, 7.2, -58.0), dir: new THREE.Vector3(0.65, 0.0, 0.75).normalize() }
    ];
    const courseScale = 1.25;
    const courseOrigin = new THREE.Vector3(-48.0, 0, -34.0);
    for (const ringDef of this.ringDefs) {
      ringDef.pos.x = courseOrigin.x + (ringDef.pos.x - courseOrigin.x) * courseScale;
      ringDef.pos.z = courseOrigin.z + (ringDef.pos.z - courseOrigin.z) * courseScale;
    }
    this.totalRings = this.ringDefs.length;

    // 輪っか3Dメッシュ作成（緑〜黄金の魔法リング）
    this.ringRadius = 6.3;
    const ringGeo = new THREE.TorusGeometry(this.ringRadius, 0.18, 12, 36);
    const innerRingGeo = new THREE.TorusGeometry(this.ringRadius * 0.86, 0.065, 8, 30);
    const discGeo = new THREE.CircleGeometry(this.ringRadius * 0.94, 24);

    this.ringDefs.forEach((def, idx) => {
      const group = new THREE.Group();
      group.position.copy(def.pos);

      // 進行方向に輪を向ける
      const up = new THREE.Vector3(0, 1, 0);
      this._tmpQuat.setFromUnitVectors(new THREE.Vector3(0, 0, 1), def.dir);
      group.quaternion.copy(this._tmpQuat);

      const torusMat = new THREE.MeshBasicMaterial({
        color: 0x38e574,
        transparent: true,
        opacity: 0.95
      });
      const torus = new THREE.Mesh(ringGeo, torusMat);
      group.add(torus);

      const innerMat = new THREE.MeshBasicMaterial({
        color: 0xaefcc6,
        transparent: true,
        opacity: 0.75
      });
      const inner = new THREE.Mesh(innerRingGeo, innerMat);
      group.add(inner);

      const discMat = new THREE.MeshBasicMaterial({
        color: 0x48f582,
        transparent: true,
        opacity: 0.18,
        depthWrite: false,
        side: THREE.DoubleSide
      });
      const disc = new THREE.Mesh(discGeo, discMat);
      group.add(disc);

      group.visible = false;
      this.scene.add(group);

      this.rings.push({
        group,
        torusMat,
        innerMat,
        discMat,
        pos: def.pos.clone(),
        dir: def.dir.clone(),
        passed: false
      });
    });
  }

  startNewRun(player) {
    this.time = 0;
    this.elapsedTime = 0;
    this.runState = 'intro';
    this.introDismissed = false;
    this.finishTimer = 0;
    this.finishRing = null;
    this.currentRingIndex = 0;

    this.forwardSpeed = 0;
    this.turnVelocity = 0;
    this.verticalVelocity = 0;
    this.rollTilt = 0;
    this.pitchAngle = 0;

    // しろまいまいのあずまや南東の空中に配置
    const startPos = new THREE.Vector3(-48.0, 7.5, -34.0);
    const firstDir = this.ringDefs[0].dir;
    this.turnYaw = Math.atan2(firstDir.x, firstDir.z);
    this.camYaw = this.turnYaw;
    this.camPitch = 0.24;
    this.camDist = 10.5;
    this.camDragging = false;
    this.camDragTimer = 0;

    player.facingYaw = this.turnYaw;
    player.resetTo(startPos);
    player.velocity.set(0, 0, 0);
    player.airJumpsLeft = 0;
    player.setExpression('happy');

    this.broomGroup.position.copy(player.position);
    this.broomGroup.rotation.y = this.turnYaw;
    this.broomGroup.visible = true;

    // 輪っか状態リセット
    for (let i = 0; i < this.rings.length; i++) {
      const r = this.rings[i];
      r.passed = false;
      r.group.visible = false;
      r.group.scale.setScalar(1.0);
    }
    this._updateRingVisibilities();

    // 既存パーティクル消去
    for (const p of this.particles) {
      this.scene.remove(p.mesh);
      p.mesh.geometry.dispose();
      p.mesh.material.dispose();
    }
    this.particles = [];
  }

  _updateRingVisibilities() {
    for (let i = 0; i < this.rings.length; i++) {
      const r = this.rings[i];
      if (r.passed) {
        r.group.visible = false;
        continue;
      }
      if (i === this.currentRingIndex) {
        // 現在の目標輪っか：はっきり表示＋エメラルドグリーン
        r.group.visible = true;
        r.torusMat.color.setHex(0x38e574);
        r.innerMat.color.setHex(0xaefcc6);
        r.discMat.color.setHex(0x48f582);
        r.torusMat.opacity = 0.95;
        r.innerMat.opacity = 0.75;
        r.discMat.opacity = 0.22;
      } else if (i === this.currentRingIndex + 1) {
        // 次の輪っか：薄く予告表示＋少し青みグリーン
        r.group.visible = true;
        r.torusMat.color.setHex(0x5ee8c2);
        r.innerMat.color.setHex(0xd0faee);
        r.discMat.color.setHex(0x5ee8c2);
        r.torusMat.opacity = 0.38;
        r.innerMat.opacity = 0.25;
        r.discMat.opacity = 0.06;
      } else {
        r.group.visible = false;
      }
    }
  }

  dismissIntro() {
    if (this.runState === 'intro') {
      this.runState = 'flying';
      this.introDismissed = true;
    }
  }

  _spawnGreenTrail(playerPos, dt, speedRatio) {
    this.particleTimer -= dt;
    if (speedRatio > 0.04 && this.particleTimer <= 0) {
      this.particleTimer = THREE.MathUtils.lerp(0.06, 0.02, speedRatio);

      const starGeo = Player._getSharedStarGeo ? Player._getSharedStarGeo() : new THREE.OctahedronGeometry(0.16, 0);
      const palette = [0x42f584, 0x76ff9d, 0xafffd0, 0xfff694];
      const color = palette[Math.floor(Math.random() * palette.length)];

      const mat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });
      const mesh = new THREE.Mesh(starGeo, mat);

      // ほうきの後方穂先から出現
      const backOffset = new THREE.Vector3(
        (Math.random() - 0.5) * 0.45,
        -0.42 + (Math.random() - 0.5) * 0.35,
        -1.85 - Math.random() * 0.4
      );
      backOffset.applyAxisAngle(new THREE.Vector3(1, 0, 0), this.pitchAngle);
      backOffset.applyAxisAngle(new THREE.Vector3(0, 1, 0), this.turnYaw);

      mesh.position.copy(playerPos).add(backOffset);
      const startScale = 0.65 + Math.random() * 0.45;
      mesh.scale.setScalar(startScale);
      this.scene.add(mesh);

      this.particles.push({
        mesh,
        mat,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * 1.8,
          (Math.random() - 0.5) * 1.8,
          (Math.random() - 0.5) * 1.8
        ),
        rotVel: (Math.random() - 0.5) * 14.0,
        age: 0,
        life: 0.55 + Math.random() * 0.25,
        startScale
      });
    }

  }

  _updateParticles(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const particle = this.particles[i];
      particle.age += dt;
      const progress = particle.age / particle.life;
      if (progress >= 1) {
        this.scene.remove(particle.mesh);
        particle.mat.dispose();
        this.particles.splice(i, 1);
      } else {
        particle.mesh.position.addScaledVector(particle.vel, dt);
        particle.mesh.rotation.x += particle.rotVel * dt;
        particle.mesh.rotation.y += particle.rotVel * dt;
        const scale = particle.startScale * (1 - progress * 0.65);
        particle.mesh.scale.setScalar(Math.max(0.01, scale));
        particle.mat.opacity = 0.92 * (1 - progress);
      }
    }
  }

  _spawnRingPassedBurst(centerPos) {
    const starGeo = Player._getSharedStarGeo ? Player._getSharedStarGeo() : new THREE.OctahedronGeometry(0.18, 0);
    const palette = [0x38e574, 0x76ff9d, 0xfff478, 0xffffff];
    for (let i = 0; i < 20; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: palette[i % palette.length],
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });
      const mesh = new THREE.Mesh(starGeo, mat);
      const ang = (i / 20) * Math.PI * 2;
      const spd = 4.5 + Math.random() * 4.5;
      mesh.position.copy(centerPos);
      mesh.scale.setScalar(0.85 + Math.random() * 0.55);
      this.scene.add(mesh);

      this.particles.push({
        mesh,
        mat,
        vel: new THREE.Vector3(Math.cos(ang) * spd, (Math.random() - 0.2) * 5.0, Math.sin(ang) * spd),
        rotVel: (Math.random() - 0.5) * 16.0,
        age: 0,
        life: 0.6 + Math.random() * 0.3,
        startScale: 1.0
      });
    }
  }

  _getFlightMoveInput(controls) {
    const raw = controls.getMoveVector();
    let x = raw.x;
    const y = raw.y;

    // タッチスティック操作時のみ、上下操作中の左右ブレ抑制・デッドゾーン・感度カーブを適用
    if (controls.joyPointerId !== null) {
      const absX = Math.abs(x);
      const absY = Math.abs(y);
      const effectiveDeadX = Math.max(0.20, absY * 0.42);
      if (absX <= effectiveDeadX) {
        x = 0;
      } else {
        const normX = Math.min(1, (absX - effectiveDeadX) / (1 - effectiveDeadX));
        const speedRatio = THREE.MathUtils.clamp(this.forwardSpeed / this.maxSpeed, 0, 1);
        const speedTurnScale = THREE.MathUtils.lerp(0.76, 0.62, speedRatio);
        x = Math.sign(x) * Math.pow(normX, 1.95) * speedTurnScale;
      }
    } else if (x !== 0) {
      const speedRatio = THREE.MathUtils.clamp(this.forwardSpeed / this.maxSpeed, 0, 1);
      const highSpeedT = THREE.MathUtils.smoothstep(speedRatio, 0.50, 1.0);
      const pcTurnScale = THREE.MathUtils.lerp(1.0, 0.78, highSpeedT);
      x *= pcTurnScale;
    }

    return { x, y };
  }

  update(dt, player, controls, sound) {
    this.time += dt;

    if (this.runState === 'flying') {
      this.elapsedTime += dt;
    } else if (this.runState === 'goal_talk') {
      this.elapsedTime += dt;
      this.finishTimer = Math.max(0, this.finishTimer - dt);
    }

    let justPassedRing = false;
    let justFinished = false;
    let finishReady = false;

    // 現在の目標輪っかのパルスアニメーション
    if (this.currentRingIndex < this.rings.length) {
      const curRing = this.rings[this.currentRingIndex];
      const pulse = 1.0 + Math.sin(this.time * 5.5) * 0.05;
      curRing.group.scale.setScalar(pulse);
    }

    if (this.runState === 'goal_talk' && this.finishRing) {
      const progress = THREE.MathUtils.clamp(1 - this.finishTimer / 2.0, 0, 1);
      const fade = 1 - progress;
      this.finishRing.group.visible = progress < 1;
      this.finishRing.group.scale.setScalar(1 + progress * 0.9);
      this.finishRing.torusMat.opacity = 0.95 * fade;
      this.finishRing.innerMat.opacity = 0.75 * fade;
      this.finishRing.discMat.opacity = 0.22 * fade;
    }

    if (this.runState === 'flying') {
      // 1. スピード入力（ボタン長押しで加速、離すと減速停止）
      const speedPressed = controls.isJumpHolding();
      if (speedPressed) {
        this.forwardSpeed = THREE.MathUtils.lerp(this.forwardSpeed, this.maxSpeed, Math.min(1, dt * 4.2));
      } else {
        this.forwardSpeed = THREE.MathUtils.lerp(this.forwardSpeed, 0, Math.min(1, dt * 3.5));
      }

      // 2. スティック・矢印入力（通常操縦型：上＝上昇、下＝下降、左右＝旋回）
      const move = this._getFlightMoveInput(controls);
      const yawTurnRate = 2.4;
      const targetTurnVelocity = -move.x * yawTurnRate;
      this.turnVelocity = THREE.MathUtils.lerp(
        this.turnVelocity,
        targetTurnVelocity,
        Math.min(1, dt * 4.5)
      );
      this.turnYaw += this.turnVelocity * dt;

      const targetPitch = move.y * 0.65; // 上入力で機首を上げ、下入力で機首を下げる
      this.pitchAngle = THREE.MathUtils.lerp(this.pitchAngle, targetPitch, Math.min(1, dt * 7.0));

      const targetRoll = -move.x * 0.42; // 旋回時の傾き
      this.rollTilt = THREE.MathUtils.lerp(this.rollTilt, targetRoll, Math.min(1, dt * 6.5));

      // 移動反映（前進と上下移動を分離）
      const targetVerticalVelocity = -move.y * 8.5; // スティック上＝上昇、下＝下降
      this.verticalVelocity = THREE.MathUtils.lerp(
        this.verticalVelocity,
        targetVerticalVelocity,
        Math.min(1, dt * 4.5)
      );
      player.velocity.set(
        Math.sin(this.turnYaw) * this.forwardSpeed,
        this.verticalVelocity + Math.sin(this.time * 1.6) * 0.35,
        Math.cos(this.turnYaw) * this.forwardSpeed
      );

      player.position.addScaledVector(player.velocity, dt);

      // 3. 地形・水面・外周との当たり判定
      // 水面（y = 0.4）で跳ね返り、水しぶきを発生
      const waterMinY = 0.48;
      if (player.position.y >= this.maxAltitude) {
        player.position.y = this.maxAltitude;
        if (player.velocity.y > 0) {
          player.velocity.y = 0;
          this.verticalVelocity = 0;
        }
      }
      if (player.position.y <= waterMinY) {
        player.position.y = waterMinY;
        if (player.velocity.y < 0) {
          player.velocity.y = Math.abs(player.velocity.y) * 0.4 + 1.2;
        }
        this.pitchAngle = Math.max(0, this.pitchAngle);
      }

      // 雨ランド水面外周からの押し出し
      const rCenter = Math.hypot(player.position.x, player.position.z);
      if (rCenter > 1.0) {
        const theta = Math.atan2(player.position.z, player.position.x);
        const boundR = this.rainLand.getBoundaryRadiusAt(theta) - 1.5;
        if (rCenter > boundR) {
          const nx = player.position.x / rCenter;
          const nz = player.position.z / rCenter;
          player.position.x = nx * boundR;
          player.position.z = nz * boundR;
        }
      }

      // 静的建造物コライダーとの押し出し
      for (const col of this.rainLand.staticColliders) {
        if (col.kind === 'cylinder') {
          if (player.position.y + player.radius <= col.yMin || player.position.y - player.radius >= col.yMax) continue;
          const dx = player.position.x - col.x;
          const dz = player.position.z - col.z;
          const horizDist = Math.hypot(dx, dz);
          if (horizDist < col.r + player.radius && horizDist > 0.001) {
            const pen = col.r + player.radius - horizDist;
            player.position.x += (dx / horizDist) * pen;
            player.position.z += (dz / horizDist) * pen;
          }
        }
      }

      // 4. 輪っかくぐり判定
      if (this.currentRingIndex < this.rings.length) {
        const targetRing = this.rings[this.currentRingIndex];
        const dist = player.position.distanceTo(targetRing.pos);
        if (dist <= this.ringRadius + player.radius * 0.6) {
          targetRing.passed = true;
          this.currentRingIndex++;
          justPassedRing = true;
          this._spawnRingPassedBurst(targetRing.pos);
          if (sound) sound.playRingPass(1.2);

          if (this.currentRingIndex >= this.totalRings) {
            this.runState = 'goal_talk';
            this.finishTimer = 2.0;
            this.finishRing = targetRing;
            justFinished = true;
            if (sound) sound.playRaceFinish(1);
          } else {
            this._updateRingVisibilities();
          }
        }
      }

    } else if (this.runState === 'goal_talk' || this.runState === 'intro') {
      player.velocity.set(0, 0, 0);
    }

    const speedRatio = this.runState === 'flying' ? this.forwardSpeed / this.maxSpeed : 0;
    this._spawnGreenTrail(player.position, dt, speedRatio);
    this._updateParticles(dt);

    if (this.runState === 'goal_talk' && this.finishTimer <= 0) {
      finishReady = true;
    }

    // ほうきメッシュの位置・向きの同期
    player.facingYaw = this.turnYaw;
    this.broomGroup.position.copy(player.position);
    this.broomGroup.position.y -= 0.24;
    this.broomGroup.rotation.set(0, 0, 0);
    this.broomGroup.rotation.order = 'YXZ';
    this.broomGroup.rotation.y = this.turnYaw;
    this.broomGroup.rotation.x = this.pitchAngle;
    this.broomGroup.rotation.z = this.rollTilt;

    // ほうきの水面鏡像同期
    if (this.broomReflGroup) {
      this.broomReflGroup.position.set(
        this.broomGroup.position.x,
        -this.broomGroup.position.y,
        this.broomGroup.position.z
      );
      this.broomReflGroup.rotation.copy(this.broomGroup.rotation);
      this.broomReflGroup.scale.set(1, -1, 1);
    }

    // プレイヤービジュアル更新（影は水面上に表示）
    player.updateVisuals(dt, { y: this.rainLand.floorY, normal: new THREE.Vector3(0, 1, 0) });

    return {
      runState: this.runState,
      currentRings: this.currentRingIndex,
      totalRings: this.totalRings,
      elapsedTime: this.elapsedTime,
      justPassedRing,
      justFinished,
      finishReady
    };
  }

  updateCamera(camera, camLookTarget, player, controls, dt) {
    const camD = controls.consumeCameraDelta();
    if (Math.hypot(camD.x, camD.y) > 0.001) {
      this.camDragging = true;
      this.camDragTimer = 1.4; // 操作をやめてから自動復帰するまでの猶予
      this.camYaw -= camD.x * 0.0055;
      this.camPitch = THREE.MathUtils.clamp(this.camPitch + camD.y * 0.0045, -0.35, 0.95);
    } else if (this.camDragging) {
      this.camDragTimer -= dt;
      if (this.camDragTimer <= 0) {
        this.camDragging = false;
      }
    }

    // ドラッグしていないときは自動で進行方向の後ろから追従
    if (!this.camDragging) {
      const targetYaw = this.turnYaw;
      const diff = Math.atan2(Math.sin(targetYaw - this.camYaw), Math.cos(targetYaw - this.camYaw));
      this.camYaw += diff * Math.min(1, dt * 3.8);

      const targetPitch = 0.22 - this.pitchAngle * 0.28;
      this.camPitch = THREE.MathUtils.lerp(this.camPitch, targetPitch, Math.min(1, dt * 4.2));
    }

    this._tmpCamTarget.set(player.position.x, player.position.y + 0.6, player.position.z);
    camLookTarget.lerp(this._tmpCamTarget, Math.min(1, dt * 10.0));

    const horizDist = Math.cos(this.camPitch) * this.camDist;
    const vertDist = Math.sin(this.camPitch) * this.camDist;

    const camX = camLookTarget.x - Math.sin(this.camYaw) * horizDist;
    const camY = Math.max(0.65, camLookTarget.y + vertDist);
    const camZ = camLookTarget.z - Math.cos(this.camYaw) * horizDist;

    camera.position.set(camX, camY, camZ);
    camera.lookAt(camLookTarget);
  }

  dispose() {
    this.scene.remove(this.broomGroup);
    this.scene.remove(this.broomReflGroup);
    for (const r of this.rings) {
      this.scene.remove(r.group);
    }
    for (const p of this.particles) {
      this.scene.remove(p.mesh);
    }
    this.rings = [];
    this.particles = [];
  }
}
