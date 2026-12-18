class RainCloud extends StructureBase {
  constructor(id, centerPos) {
    super(id, centerPos, {
      boundingRadius: 10.5,
      noCloudRadius: 18.0,
      bridgeTargetRadius: null
    });

    this.poolRadius = 4.65;
    this.waterLocalY = 0.16;
    this.poolFloorLocalY = -0.05;
    this.puddleTriggerRadius = 3.2;

    this.ripples = [];
    this.splashes = [];

    this._splashCooldownLocal = 0;
    this._splashCooldownPartner = 0;
    this._prevLocalPos = new THREE.Vector3();
    this._prevPartnerPos = new THREE.Vector3();
    this._hasPrevLocal = false;
    this._hasPrevPartner = false;
    this._rainRippleTimer = 0;
    this._cloudMatPairs = [];

    this._buildCloudAndPool();
    this._buildWaterEffects();
    this._buildRain();
  }

  _buildCloudAndPool() {
    const puffGeo = new THREE.SphereGeometry(1, 16, 12);
    const topCloudMat = new THREE.MeshToonMaterial({ color: 0xdbe5f0 });
    const rimShadeMat = new THREE.MeshToonMaterial({ color: 0xc1cedd });
    const midGrayMat = new THREE.MeshToonMaterial({ color: 0x9aa8ba });
    const rainGrayMat = new THREE.MeshToonMaterial({ color: 0x768396 });
    const darkRainMat = new THREE.MeshToonMaterial({ color: 0x5d697a });
    this._cloudMatPairs.push(
      { mat: topCloudMat, day: 0xdbe5f0, night: 0x9489c9 },
      { mat: rimShadeMat, day: 0xc1cedd, night: 0x786eae },
      { mat: midGrayMat, day: 0x9aa8ba, night: 0x61588f },
      { mat: rainGrayMat, day: 0x768396, night: 0x4c4575 },
      { mat: darkRainMat, day: 0x5d697a, night: 0x3b355e }
    );

    // 下層の濃い雨雲ベース
    const rainBase = new THREE.Mesh(puffGeo, darkRainMat);
    rainBase.position.set(0, -1.65, 0);
    rainBase.scale.set(7.3, 1.5, 7.3);
    this.group.add(rainBase);
    this.addEllipsoidCollider(0, -1.55, 0, 7.3, 1.4, 7.3);

    // 外周下側の雨雲パフ
    const underCount = 8;
    for (let i = 0; i < underCount; i++) {
      const ang = (i / underCount) * Math.PI * 2 + 0.2;
      const dist = 4.75;
      const r = 2.3 + (i % 2) * 0.3;
      const puff = new THREE.Mesh(puffGeo, i % 2 === 0 ? rainGrayMat : darkRainMat);
      puff.position.set(Math.cos(ang) * dist, -1.14, Math.sin(ang) * dist);
      puff.scale.set(r, r * 0.56, r);
      this.group.add(puff);
    }

    // 中層のつなぎ雲（水たまりの底の下地）
    const midLayer = new THREE.Mesh(puffGeo, midGrayMat);
    midLayer.position.set(0, -0.82, 0);
    midLayer.scale.set(6.4, 0.84, 6.4);
    this.group.add(midLayer);

    // 上面の縁を作る外周の雲リム（ドーナツ状）
    const rimCount = 10;
    const rimDist = 5.3;
    for (let i = 0; i < rimCount; i++) {
      const ang = (i / rimCount) * Math.PI * 2;
      const lx = Math.cos(ang) * rimDist;
      const lz = Math.sin(ang) * rimDist;
      const rx = 2.08 + (i % 2) * 0.18;
      const ry = 1.05 + (i % 3) * 0.08;

      const puff = new THREE.Mesh(puffGeo, i % 2 === 0 ? topCloudMat : rimShadeMat);
      puff.position.set(lx, 0.0, lz);
      puff.scale.set(rx, ry, rx);
      this.group.add(puff);

      this.addEllipsoidCollider(lx, 0.0, lz, rx * 0.96, ry * 0.96, rx * 0.96);
    }

    // 中央の水たまり床（歩ける浅い床）
    this.addCylinderCollider(0, 0, -2.0, this.poolFloorLocalY, 5.3);

    // 中央の水面
    const waterGeo = new THREE.CircleGeometry(this.poolRadius, 32);
    waterGeo.rotateX(-Math.PI / 2);
    const waterMat = new THREE.MeshBasicMaterial({
      color: 0x5cbbe8,
      transparent: true,
      opacity: 0.74
    });
    this.waterMesh = new THREE.Mesh(waterGeo, waterMat);
    this.waterMesh.position.y = this.waterLocalY;
    this.group.add(this.waterMesh);

    // 中央のほのかな光輪（レインランドへの入口の目印）
    const guideGeo = new THREE.RingGeometry(1.65, 2.05, 32);
    guideGeo.rotateX(-Math.PI / 2);
    this.guideRingMat = new THREE.MeshBasicMaterial({
      color: 0xdff7ff,
      transparent: true,
      opacity: 0.52,
      depthWrite: false
    });
    this.guideRing = new THREE.Mesh(guideGeo, this.guideRingMat);
    this.guideRing.position.y = this.waterLocalY + 0.015;
    this.group.add(this.guideRing);
  }

  _buildWaterEffects() {
    this.rippleGeo = new THREE.RingGeometry(0.18, 0.3, 18);
    this.rippleGeo.rotateX(-Math.PI / 2);
    for (let i = 0; i < 10; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xe6f8ff,
        transparent: true,
        opacity: 0,
        depthWrite: false
      });
      const mesh = new THREE.Mesh(this.rippleGeo, mat);
      mesh.visible = false;
      this.group.add(mesh);
      this.ripples.push({ mesh, mat, active: false, age: 0, life: 0.85, maxScale: 2.8 });
    }

    const splashGeo = new THREE.SphereGeometry(0.085, 5, 4);
    for (let i = 0; i < 14; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xffffff : 0xb3eeff,
        transparent: true,
        opacity: 0
      });
      const mesh = new THREE.Mesh(splashGeo, mat);
      mesh.visible = false;
      this.group.add(mesh);
      this.splashes.push({
        mesh,
        mat,
        active: false,
        age: 0,
        life: 0.42,
        vx: 0,
        vy: 0,
        vz: 0
      });
    }
  }

  _buildRain() {
    this.rainCount = 96;
    this.rainTopY = -1.9;
    this.rainBottomY = -30.0;
    this.rainDrops = [];
    this._rainDummy = new THREE.Object3D();

    const rainGeo = new THREE.CylinderGeometry(0.028, 0.028, 1, 5);
    const rainMat = new THREE.MeshBasicMaterial({
      color: 0x5689c4,
      transparent: true,
      opacity: 0.78
    });
    this.rainMesh = new THREE.InstancedMesh(rainGeo, rainMat, this.rainCount);
    this.rainMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

    let seed = 107;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    for (let i = 0; i < this.rainCount; i++) {
      const ang = rand() * Math.PI * 2;
      const dist = Math.sqrt(rand()) * 6.6;
      const rx = Math.cos(ang) * dist;
      const rz = Math.sin(ang) * dist;
      const y = this.rainBottomY + rand() * (this.rainTopY - this.rainBottomY);
      const speed = 18.0 + rand() * 5.5;
      const len = 1.45 + rand() * 0.65;

      this.rainDrops.push({ x: rx, y, z: rz, speed, len });

      this._rainDummy.position.set(rx, y - len * 0.5, rz);
      this._rainDummy.scale.set(1, len, 1);
      this._rainDummy.updateMatrix();
      this.rainMesh.setMatrixAt(i, this._rainDummy.matrix);
    }

    this.rainMesh.instanceMatrix.needsUpdate = true;
    this.group.add(this.rainMesh);
  }

  _spawnRipple(lx, lz, maxScale = 2.6, life = 0.8) {
    for (const r of this.ripples) {
      if (!r.active) {
        r.active = true;
        r.age = 0;
        r.life = life;
        r.maxScale = maxScale;
        r.mesh.position.set(lx, this.waterLocalY + 0.02, lz);
        r.mesh.scale.setScalar(0.45);
        r.mesh.visible = true;
        r.mat.opacity = 0.65;
        return;
      }
    }
  }

  _spawnSplashBurst(lx, lz) {
    let spawned = 0;
    for (const s of this.splashes) {
      if (!s.active) {
        s.active = true;
        s.age = 0;
        s.life = 0.34 + Math.random() * 0.14;
        const ang = Math.random() * Math.PI * 2;
        const spd = 1.2 + Math.random() * 1.3;
        s.vx = Math.cos(ang) * spd;
        s.vy = 2.4 + Math.random() * 1.5;
        s.vz = Math.sin(ang) * spd;
        s.mesh.position.set(lx, this.waterLocalY + 0.05, lz);
        s.mesh.visible = true;
        s.mat.opacity = 0.9;
        spawned++;
        if (spawned >= 4) break;
      }
    }
  }

  _checkWalkerInPool(pos, prevPos, hasPrev, dt, cooldownKey) {
    if (!pos) return false;
    const lx = pos.x - this.position.x;
    const ly = pos.y - this.position.y;
    const lz = pos.z - this.position.z;
    const distCenter = Math.hypot(lx, lz);

    if (distCenter < this.poolRadius - 0.35 && ly >= 0.05 && ly <= 1.05) {
      if (this[cooldownKey] > 0) {
        this[cooldownKey] -= dt;
      }
      if (hasPrev && this[cooldownKey] <= 0) {
        const moved = Math.hypot(pos.x - prevPos.x, pos.z - prevPos.z);
        if (moved > 0.025) {
          this[cooldownKey] = 0.18;
          this._spawnRipple(lx, lz, 2.3, 0.68);
          this._spawnSplashBurst(lx, lz);
        }
      }
      prevPos.copy(pos);
      return true;
    }

    prevPos.copy(pos);
    return false;
  }

  isPlayerInCenterPuddle(playerPos) {
    if (!playerPos) return false;
    const lx = playerPos.x - this.position.x;
    const ly = playerPos.y - this.position.y;
    const lz = playerPos.z - this.position.z;
    return Math.hypot(lx, lz) <= this.puddleTriggerRadius && ly >= -0.2 && ly <= 2.2;
  }

  getSafeSpot(playerPos, radius) {
    const dx = playerPos.x - this.position.x;
    const dz = playerPos.z - this.position.z;
    const len = Math.hypot(dx, dz) || 1;
    const rimDist = 5.2;
    return new THREE.Vector3(
      this.position.x + (dx / len) * rimDist,
      this.position.y + 1.15 + radius + 0.5,
      this.position.z + (dz / len) * rimDist
    );
  }

  update(time, dt, playerPos, partnerPos = null) {
    if (this.guideRingMat) {
      const pulse = 1.0 + Math.sin(time * 2.4) * 0.06;
      this.guideRing.scale.setScalar(pulse);
      this.guideRingMat.opacity = 0.42 + Math.sin(time * 2.4) * 0.14;
    }

    this._rainRippleTimer += dt;
    if (this._rainRippleTimer >= 0.55) {
      this._rainRippleTimer = 0;
      const a = time * 3.7;
      const r = 0.8 + (Math.sin(time * 2.1) * 0.5 + 0.5) * 2.6;
      this._spawnRipple(Math.cos(a) * r, Math.sin(a) * r, 1.5, 0.65);
    }

    this._hasPrevLocal = this._checkWalkerInPool(
      playerPos,
      this._prevLocalPos,
      this._hasPrevLocal,
      dt,
      '_splashCooldownLocal'
    );
    this._hasPrevPartner = this._checkWalkerInPool(
      partnerPos,
      this._prevPartnerPos,
      this._hasPrevPartner,
      dt,
      '_splashCooldownPartner'
    );

    for (const r of this.ripples) {
      if (!r.active) continue;
      r.age += dt;
      const t = r.age / r.life;
      if (t >= 1) {
        r.active = false;
        r.mesh.visible = false;
      } else {
        const s = 0.45 + t * r.maxScale;
        r.mesh.scale.setScalar(s);
        r.mat.opacity = 0.65 * (1 - t);
      }
    }

    for (const s of this.splashes) {
      if (!s.active) continue;
      s.age += dt;
      const t = s.age / s.life;
      if (t >= 1) {
        s.active = false;
        s.mesh.visible = false;
      } else {
        s.vy -= 14.0 * dt;
        s.mesh.position.x += s.vx * dt;
        s.mesh.position.y += s.vy * dt;
        s.mesh.position.z += s.vz * dt;
        s.mat.opacity = 0.9 * (1 - t);
      }
    }

    const span = this.rainTopY - this.rainBottomY;
    for (let i = 0; i < this.rainCount; i++) {
      const drop = this.rainDrops[i];
      drop.y -= drop.speed * dt;
      if (drop.y < this.rainBottomY) {
        drop.y += span;
      }
      const fade = THREE.MathUtils.clamp((drop.y - this.rainBottomY) / 4.0, 0.05, 1.0);
      const curLen = drop.len * fade;

      this._rainDummy.position.set(drop.x, drop.y - curLen * 0.5, drop.z);
      this._rainDummy.scale.set(1, curLen, 1);
      this._rainDummy.updateMatrix();
      this.rainMesh.setMatrixAt(i, this._rainDummy.matrix);
    }
    this.rainMesh.instanceMatrix.needsUpdate = true;
  }

  setNightMode(isNight) {
    super.setNightMode(isNight);
    for (const pair of this._cloudMatPairs) {
      pair.mat.color.setHex(isNight ? pair.night : pair.day);
    }
  }
}