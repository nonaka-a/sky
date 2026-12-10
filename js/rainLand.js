class RainLand {
  constructor() {
    this.scene = new THREE.Scene();
    this.time = 0;

    this.baseRadius = 300.0;
    this.waterY = 0.0;
    this.floorY = -0.18;

    this.startPos = new THREE.Vector3(0, 0.62, 18.0);
    this.exitPoint = new THREE.Vector3(16.0, 0.0, -10.0);
    this.exitLightRadius = 4.5;
    this.exitTriggerRadius = 3.8;

    this.staticColliders = [];
    this.rimColliders = [];
    this.skyCoins = [];
    this.transparentCoins = [];
    this.collectedCoins = new Set();
    this.collectedTransparentCoins = new Set();

    this.reflectionPool = new Map();
    this._mirrorMatCache = new Map();

    this.ripples = [];
    this.splashes = [];
    this.rainDrops = [];
    this.lightDust = [];

    this._splashCooldownLocal = 0;
    this._splashCooldownPartner = 0;
    this._prevLocalPos = new THREE.Vector3();
    this._prevPartnerPos = new THREE.Vector3();
    this._hasPrevLocal = false;
    this._hasPrevPartner = false;
    this._ambientRippleTimer = 0;

    this.heartTalking = false;
    this.starTalking = false;
    this.starWaitTimer = 0.05;

    this._tmpNormal = new THREE.Vector3(0, 1, 0);

    this.coinGeo = new THREE.OctahedronGeometry(0.58, 0);
    this.coinGeo.scale(0.92, 1.12, 0.55);
    this.coinMat = new THREE.MeshToonMaterial({ color: 0xffd84d, emissive: 0x422d00 });
    this.transparentCoinMat = new THREE.MeshBasicMaterial({
      color: 0xbef6ff,
      transparent: true,
      opacity: 0.88
    });
    this.transparentGlowMat = new THREE.SpriteMaterial({
      map: this._createGlowTexture('rgba(225, 255, 255, 0.95)', 'rgba(130, 236, 255, 0.45)'),
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    this._createSkyAndLights();
    this._buildIrregularWaterAndRim();
    this._buildOverheadCloudLayer();
    this._buildExitLightPillar();
    this._buildScatteredLandmarks();
    this._buildWhiteMaimai();
    this._buildHeartAndStarBuddies();
    this._buildCoins();
    this._buildWaterEffects();
    this._buildRainSystem();
  }

  _getMirrorMaterial(colorHex, opacity = 0.25, side = THREE.BackSide) {
    const key = `${colorHex}_${opacity}_${side}`;
    let mat = this._mirrorMatCache.get(key);
    if (!mat) {
      mat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity,
        depthWrite: false,
        depthTest: true,
        side,
        stencilWrite: true,
        stencilRef: 1,
        stencilFunc: THREE.EqualStencilFunc
      });
      this._mirrorMatCache.set(key, mat);
    }
    return mat;
  }

  _createMirrorGroup(srcGroup, opacity = 0.24) {
    const refl = new THREE.Group();
    refl.position.set(srcGroup.position.x, -srcGroup.position.y, srcGroup.position.z);
    refl.rotation.copy(srcGroup.rotation);
    refl.scale.set(srcGroup.scale.x, -srcGroup.scale.y, srcGroup.scale.z);
    refl.renderOrder = -2;

    const cloneChildren = (srcParent, dstParent) => {
      for (const child of srcParent.children) {
        if (child.isMesh) {
          const hex = child.material && child.material.color ? child.material.color.getHex() : 0xffffff;
          const mMat = this._getMirrorMaterial(hex, opacity, THREE.BackSide);
          const mMesh = new THREE.Mesh(child.geometry, mMat);
          mMesh.position.copy(child.position);
          mMesh.rotation.copy(child.rotation);
          mMesh.scale.copy(child.scale);
          mMesh.renderOrder = -2;
          dstParent.add(mMesh);
        } else if (child.isGroup || child.type === 'Object3D') {
          const sub = new THREE.Group();
          sub.position.copy(child.position);
          sub.rotation.copy(child.rotation);
          sub.scale.copy(child.scale);
          dstParent.add(sub);
          cloneChildren(child, sub);
        }
      }
    };

    cloneChildren(srcGroup, refl);
    this.scene.add(refl);
    return refl;
  }

  _createBuddyReflection(sourceGroup, opacity = 0.30) {
    const refl = sourceGroup.clone(true);
    refl.renderOrder = -2;
    refl.traverse((child) => {
      if (child.isMesh && child.material) {
        if (child.material.side === THREE.BackSide) {
          child.visible = false;
          return;
        }
        const mat = new THREE.MeshBasicMaterial({
          color: child.material.color ? child.material.color.getHex() : 0xffffff,
          map: child.material.map || null,
          transparent: true,
          opacity,
          depthWrite: false,
          depthTest: true,
          side: THREE.BackSide,
          stencilWrite: true,
          stencilRef: 1,
          stencilFunc: THREE.EqualStencilFunc
        });
        child.material = mat;
        child.renderOrder = -2;
      }
    });
    this.scene.add(refl);
    return refl;
  }

  _syncReflectionTree(sourceObj, targetObj) {
    const count = Math.min(sourceObj.children.length, targetObj.children.length);
    for (let i = 0; i < count; i++) {
      const src = sourceObj.children[i];
      const dst = targetObj.children[i];
      dst.position.copy(src.position);
      dst.rotation.copy(src.rotation);
      dst.scale.copy(src.scale);
      if (src.children.length > 0 && dst.children.length > 0) {
        this._syncReflectionTree(src, dst);
      }
    }
  }

  _createGlowTexture(innerRgba, midRgba) {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    grad.addColorStop(0.0, innerRgba);
    grad.addColorStop(0.45, midRgba);
    grad.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  _createSeabedRuneTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 1024;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#0f1a30';
    ctx.fillRect(0, 0, 1024, 1024);

    const cx = 512;
    const cy = 512;

    ctx.strokeStyle = 'rgba(74, 168, 204, 0.18)';
    ctx.lineWidth = 3;

    const circleRadii = [32, 52, 140, 260, 380, 480];
    for (const r of circleRadii) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(110, 224, 218, 0.14)';
    ctx.beginPath();
    ctx.arc(cx, cy, 32, 0, Math.PI * 2);
    ctx.fill();

    const innerRadius = 52;
    const outerRadius = 480;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * innerRadius, cy + Math.sin(a) * innerRadius);
      ctx.lineTo(cx + Math.cos(a) * outerRadius, cy + Math.sin(a) * outerRadius);
      ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(110, 224, 218, 0.22)';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 8; i++) {
      const a1 = (i / 8) * Math.PI * 2;
      const a2 = ((i + 3) / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a1) * 380, cy + Math.sin(a1) * 380);
      ctx.lineTo(cx + Math.cos(a2) * 380, cy + Math.sin(a2) * 380);
      ctx.stroke();
    }

    const spots = [
      [cx, cy, 90],
      [320, 340, 75],
      [710, 380, 85],
      [420, 690, 70],
      [680, 720, 80]
    ];
    for (const [sx, sy, sr] of spots) {
      const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, sr);
      g.addColorStop(0, 'rgba(110, 224, 235, 0.22)');
      g.addColorStop(0.5, 'rgba(64, 155, 195, 0.08)');
      g.addColorStop(1, 'rgba(15, 26, 48, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(4, 4);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  getBoundaryRadiusAt(theta) {
    return (
      this.baseRadius *
      (1.0 +
        0.14 * Math.sin(2.0 * theta + 0.4) +
        0.09 * Math.cos(3.0 * theta - 0.8) +
        0.06 * Math.sin(5.0 * theta + 1.2) +
        0.04 * Math.cos(7.0 * theta - 0.3))
    );
  }

  _isInsideBoundary(x, z, margin = 0) {
    const r = Math.hypot(x, z);
    if (r < 1.0) return true;
    const theta = Math.atan2(z, x);
    return r <= this.getBoundaryRadiusAt(theta) + margin;
  }

  _createSkyAndLights() {
    const skyGeo = new THREE.SphereGeometry(360, 32, 24);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        topColor: { value: new THREE.Color(0x123d86) },
        midColor: { value: new THREE.Color(0x245aa6) },
        bottomColor: { value: new THREE.Color(0x4d9fe0) }
      },
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 midColor;
        uniform vec3 bottomColor;
        varying vec3 vDir;
        void main() {
          float h = vDir.y;
          vec3 col = mix(midColor, topColor, smoothstep(0.0, 0.55, h));
          col = mix(bottomColor, col, smoothstep(-0.35, 0.08, h));
          gl_FragColor = vec4(col, 1.0);
        }
      `
    });
    this.skyDome = new THREE.Mesh(skyGeo, skyMat);
    this.skyDome.renderOrder = -10;
    this.scene.add(this.skyDome);

    this.scene.fog = new THREE.Fog(0x2b5c9c, 55, 195);

    const hemi = new THREE.HemisphereLight(0xc8dcf2, 0x465b78, 0.88);
    this.scene.add(hemi);

    const dir = new THREE.DirectionalLight(0xeef5ff, 0.52);
    dir.position.set(35, 65, 25);
    this.scene.add(dir);
  }

  _buildIrregularWaterAndRim() {
    const segs = 128;
    const radialRings = 16;

    const floorPositions = [0, this.floorY, 0];
    const waterPositions = [0, this.waterY, 0];
    const floorUvs = [0.5, 0.5];
    const indices = [];

    for (let rIdx = 1; rIdx <= radialRings; rIdx++) {
      const frac = rIdx / radialRings;
      for (let sIdx = 0; sIdx < segs; sIdx++) {
        const theta = (sIdx / segs) * Math.PI * 2;
        const boundR = this.getBoundaryRadiusAt(theta);
        const r = boundR * frac;
        const x = Math.cos(theta) * r;
        const z = Math.sin(theta) * r;
        floorPositions.push(x, this.floorY, z);
        waterPositions.push(x, this.waterY, z);
        floorUvs.push(0.5 + (x / this.baseRadius) * 0.5, 0.5 + (z / this.baseRadius) * 0.5);
      }
    }

    for (let sIdx = 0; sIdx < segs; sIdx++) {
      const next = (sIdx + 1) % segs;
      indices.push(0, 1 + next, 1 + sIdx);
    }
    for (let rIdx = 1; rIdx < radialRings; rIdx++) {
      const ringStart = 1 + (rIdx - 1) * segs;
      const nextRingStart = 1 + rIdx * segs;
      for (let sIdx = 0; sIdx < segs; sIdx++) {
        const next = (sIdx + 1) % segs;
        const a = ringStart + sIdx;
        const b = ringStart + next;
        const c = nextRingStart + sIdx;
        const d = nextRingStart + next;
        indices.push(a, b, d, a, d, c);
      }
    }

    const floorGeo = new THREE.BufferGeometry();
    floorGeo.setAttribute('position', new THREE.Float32BufferAttribute(floorPositions, 3));
    floorGeo.setAttribute('uv', new THREE.Float32BufferAttribute(floorUvs, 2));
    floorGeo.setIndex(indices);
    floorGeo.computeVertexNormals();

    const seabedTex = this._createSeabedRuneTexture();
    const floorMat = new THREE.MeshBasicMaterial({
      map: seabedTex,
      transparent: true,
      opacity: 1.0,
      depthTest: true,
      depthWrite: false
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.renderOrder = -4;
    this.scene.add(floorMesh);

    const waterGeo = new THREE.BufferGeometry();
    waterGeo.setAttribute('position', new THREE.Float32BufferAttribute(waterPositions, 3));
    waterGeo.setIndex(indices);
    waterGeo.computeVertexNormals();

    const waterMat = new THREE.ShaderMaterial({
      transparent: true,
      depthTest: true,
      depthWrite: false,
      stencilWrite: true,
      stencilRef: 1,
      stencilFunc: THREE.AlwaysStencilFunc,
      stencilZPass: THREE.ReplaceStencilOp,
      uniforms: {
        deepColor: { value: new THREE.Color(0x0e4caa) },
        glanceColor: { value: new THREE.Color(0x63c8f1) }
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 deepColor;
        uniform vec3 glanceColor;
        varying vec3 vWorldPos;

        void main() {
          vec3 viewDir = normalize(cameraPosition - vWorldPos);
          float fresnel = 1.0 - clamp(dot(viewDir, vec3(0.0, 1.0, 0.0)), 0.0, 1.0);
          fresnel = pow(fresnel, 2.8);

          vec3 col = mix(deepColor, glanceColor, fresnel * 0.75);
          float alpha = mix(0.52, 0.82, fresnel);
          gl_FragColor = vec4(col, alpha);
        }
      `
    });
    const waterMesh = new THREE.Mesh(waterGeo, waterMat);
    waterMesh.renderOrder = -3;
    this.scene.add(waterMesh);

    const puffGeo = new THREE.SphereGeometry(1, 12, 10);
    const rimCloudLightMat = new THREE.MeshToonMaterial({ color: 0x8fc5f4 });
    const rimCloudMidMat = new THREE.MeshToonMaterial({ color: 0x4e8fd4 });
    const rimCloudDarkMat = new THREE.MeshToonMaterial({ color: 0x24529a });

    const rimCount = 128;
    const dummy = new THREE.Object3D();
    const lightInstances = [];
    const midInstances = [];
    const darkInstances = [];

    for (let i = 0; i < rimCount; i++) {
      const theta = (i / rimCount) * Math.PI * 2;
      const br = this.getBoundaryRadiusAt(theta);
      const cx = Math.cos(theta) * (br + 1.8);
      const cz = Math.sin(theta) * (br + 1.8);

      const rx = 8.4 + (i % 3) * 1.4;
      const ry = 2.6 + (i % 2) * 0.5;
      const rz = 8.4 + ((i + 1) % 3) * 1.4;
      const cy = 0.25 + (i % 2) * 0.25;

      const entry = { x: cx, y: cy, z: cz, sx: rx, sy: ry, sz: rz };
      if (i % 2 === 0) lightInstances.push(entry);
      else midInstances.push(entry);

      this.rimColliders.push({
        cx,
        cy,
        cz,
        rx: rx * 0.96,
        ry: ry * 0.96,
        rz: rz * 0.96
      });

      darkInstances.push({
        x: Math.cos(theta) * (br + 3.0),
        y: -2.6,
        z: Math.sin(theta) * (br + 3.0),
        sx: rx * 1.15,
        sy: 2.8,
        sz: rz * 1.15
      });
    }

    const addInstancedPuffs = (items, mat) => {
      if (items.length === 0) return;
      const inst = new THREE.InstancedMesh(puffGeo, mat, items.length);
      items.forEach((it, idx) => {
        dummy.position.set(it.x, it.y, it.z);
        dummy.scale.set(it.sx, it.sy, it.sz);
        dummy.updateMatrix();
        inst.setMatrixAt(idx, dummy.matrix);
      });
      inst.instanceMatrix.needsUpdate = true;
      this.scene.add(inst);
    };

    addInstancedPuffs(lightInstances, rimCloudLightMat);
    addInstancedPuffs(midInstances, rimCloudMidMat);
    addInstancedPuffs(darkInstances, rimCloudDarkMat);

    const halfDomeGeo = new THREE.SphereGeometry(1, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.5);
    const addRimReflections = (items, colorHex) => {
      if (items.length === 0) return;
      const mat = this._getMirrorMaterial(colorHex, 0.22, THREE.BackSide);
      const inst = new THREE.InstancedMesh(halfDomeGeo, mat, items.length);
      inst.renderOrder = -2;
      items.forEach((it, idx) => {
        dummy.position.set(it.x, -it.y, it.z);
        dummy.scale.set(it.sx, -it.sy, it.sz);
        dummy.updateMatrix();
        inst.setMatrixAt(idx, dummy.matrix);
      });
      inst.instanceMatrix.needsUpdate = true;
      this.scene.add(inst);
    };
    addRimReflections(lightInstances, 0xdbe5f2);
    addRimReflections(midInstances, 0xbac8da);
  }

  _buildOverheadCloudLayer() {
    this.overheadGroup = new THREE.Group();
    this.scene.add(this.overheadGroup);

    const ceilingDisc = new THREE.Mesh(
      new THREE.CircleGeometry(240, 32),
      new THREE.MeshBasicMaterial({ color: 0x163f87, side: THREE.DoubleSide })
    );
    ceilingDisc.rotation.x = Math.PI / 2;
    ceilingDisc.position.y = 96.0;
    this.overheadGroup.add(ceilingDisc);

    const puffGeo = new THREE.SphereGeometry(1, 12, 9);
    const cloudDarkA = new THREE.MeshToonMaterial({ color: 0x24529a });
    const cloudDarkB = new THREE.MeshToonMaterial({ color: 0x3977c4 });

    const dummy = new THREE.Object3D();
    const listA = [];
    const listB = [];

    let seed = 313;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    for (let i = 0; i < 64; i++) {
      const ang = rand() * Math.PI * 2;
      const dist = 10 + Math.sqrt(rand()) * 160;
      const lx = Math.cos(ang) * dist;
      const lz = Math.sin(ang) * dist;
      const ly = 76.0 + rand() * 18.0;
      const sx = 18.0 + rand() * 14.0;
      const sy = 6.0 + rand() * 4.0;
      const sz = 18.0 + rand() * 14.0;
      const item = { x: lx, y: ly, z: lz, sx, sy, sz };
      if (i % 2 === 0) listA.push(item);
      else listB.push(item);
    }

    const addInst = (items, mat) => {
      if (items.length === 0) return;
      const inst = new THREE.InstancedMesh(puffGeo, mat, items.length);
      items.forEach((it, idx) => {
        dummy.position.set(it.x, it.y, it.z);
        dummy.scale.set(it.sx, it.sy, it.sz);
        dummy.updateMatrix();
        inst.setMatrixAt(idx, dummy.matrix);
      });
      inst.instanceMatrix.needsUpdate = true;
      this.overheadGroup.add(inst);
    };

    addInst(listA, cloudDarkA);
    addInst(listB, cloudDarkB);
  }

  _buildExitLightPillar() {
    this.exitLightGroup = new THREE.Group();
    this.exitLightGroup.position.set(this.exitPoint.x, 0, this.exitPoint.z);
    this.scene.add(this.exitLightGroup);

    const beamHeight = 96.0;

    const outerGeo = new THREE.CylinderGeometry(2.8, 5.2, beamHeight, 28, 1, true);
    const outerBeamMat = new THREE.MeshBasicMaterial({
      color: 0xb9efff,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      fog: false
    });
    const outerBeam = new THREE.Mesh(outerGeo, outerBeamMat);
    outerBeam.position.y = beamHeight * 0.5;
    this.exitLightGroup.add(outerBeam);

    const innerGeo = new THREE.CylinderGeometry(1.2, 2.6, beamHeight, 24, 1, true);
    const innerBeamMat = new THREE.MeshBasicMaterial({
      color: 0xe1f9ff,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      fog: false
    });
    const innerBeam = new THREE.Mesh(innerGeo, innerBeamMat);
    innerBeam.position.y = beamHeight * 0.5;
    this.exitLightGroup.add(innerBeam);
    this.exitInnerBeamMat = innerBeamMat;

    const reflOuterMat = new THREE.MeshBasicMaterial({
      color: 0xb9efff,
      transparent: true,
      opacity: 0.12,
      depthWrite: false,
      depthTest: true,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      stencilWrite: true,
      stencilRef: 1,
      stencilFunc: THREE.EqualStencilFunc,
      fog: false
    });
    const reflOuter = new THREE.Mesh(outerGeo, reflOuterMat);
    reflOuter.position.y = -beamHeight * 0.5;
    reflOuter.scale.set(1, -1, 1);
    reflOuter.renderOrder = -2;
    this.exitLightGroup.add(reflOuter);

    const reflInnerMat = new THREE.MeshBasicMaterial({
      color: 0xe1f9ff,
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
      depthTest: true,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      stencilWrite: true,
      stencilRef: 1,
      stencilFunc: THREE.EqualStencilFunc,
      fog: false
    });
    const reflInner = new THREE.Mesh(innerGeo, reflInnerMat);
    reflInner.position.y = -beamHeight * 0.5;
    reflInner.scale.set(1, -1, 1);
    reflInner.renderOrder = -2;
    this.exitLightGroup.add(reflInner);
    this.exitReflInnerMat = reflInnerMat;

    const poolGlowMat = new THREE.MeshBasicMaterial({
      map: this._createGlowTexture('rgba(225, 250, 255, 0.95)', 'rgba(105, 211, 255, 0.5)'),
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const poolGlow = new THREE.Mesh(new THREE.PlaneGeometry(10.5, 10.5), poolGlowMat);
    poolGlow.rotation.x = -Math.PI / 2;
    poolGlow.position.y = this.waterY + 0.02;
    this.exitLightGroup.add(poolGlow);

    this.exitRingMat = new THREE.MeshBasicMaterial({
      color: 0xc9f4ff,
      transparent: true,
      opacity: 0.72,
      depthWrite: false
    });
    this.exitRing = new THREE.Mesh(
      new THREE.RingGeometry(3.45, 3.82, 36),
      this.exitRingMat
    );
    this.exitRing.rotation.x = -Math.PI / 2;
    this.exitRing.position.y = this.waterY + 0.03;
    this.exitLightGroup.add(this.exitRing);

    this.exitWaveMat = new THREE.MeshBasicMaterial({
      color: 0x9deeff,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    this.exitWaveRing = new THREE.Mesh(
      new THREE.RingGeometry(4.2, 4.65, 36),
      this.exitWaveMat
    );
    this.exitWaveRing.rotation.x = -Math.PI / 2;
    this.exitWaveRing.position.y = this.waterY + 0.035;
    this.exitLightGroup.add(this.exitWaveRing);

    const dustGeo = new THREE.OctahedronGeometry(0.14, 0);
    for (let i = 0; i < 18; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xd9f8ff : 0x8edcff,
        transparent: true,
        opacity: 0.8,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const mesh = new THREE.Mesh(dustGeo, mat);
      const ang = (i / 18) * Math.PI * 2;
      const rad = 0.6 + (i % 4) * 0.75;
      const y = (i / 18) * 14.0;
      mesh.position.set(Math.cos(ang) * rad, y, Math.sin(ang) * rad);
      this.exitLightGroup.add(mesh);
      this.lightDust.push({ mesh, mat, ang, rad, y, speed: 1.2 + (i % 3) * 0.45 });
    }
  }

  _addCloudPlatform(cx, cy, cz, rx, ry, rz) {
    const puffGeo = new THREE.SphereGeometry(1, 16, 12);
    const domeGeo = new THREE.SphereGeometry(1, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5);
    const mainMat = new THREE.MeshToonMaterial({ color: 0xeaf2fa });
    const shadeMat = new THREE.MeshToonMaterial({ color: 0xc2d0e0 });

    const g = new THREE.Group();
    g.position.set(cx, cy, cz);
    this.scene.add(g);

    const refl = new THREE.Group();
    refl.position.set(cx, -Math.max(0, cy), cz);
    refl.scale.set(1, -1, 1);
    refl.renderOrder = -2;
    this.scene.add(refl);

    const addPuff = (lx, ly, lz, prx, pry, prz, mat, colorHex) => {
      const m = new THREE.Mesh(puffGeo, mat);
      m.position.set(lx, ly, lz);
      m.scale.set(prx, pry, prz);
      g.add(m);
      this.staticColliders.push({
        kind: 'ellipsoid',
        cx: cx + lx,
        cy: cy + ly,
        cz: cz + lz,
        rx: prx,
        ry: pry,
        rz: prz
      });

      if (cy + ly + pry > 0.05) {
        const rm = new THREE.Mesh(
          cy >= 0 ? puffGeo : domeGeo,
          this._getMirrorMaterial(colorHex, 0.22, THREE.BackSide)
        );
        rm.position.set(lx, cy >= 0 ? ly : 0, lz);
        rm.scale.set(prx, cy >= 0 ? pry : Math.max(0.2, cy + ly + pry), prz);
        rm.renderOrder = -2;
        refl.add(rm);
      }
    };

    addPuff(0, 0, 0, rx, ry, rz, mainMat, 0xeaf2fa);
    addPuff(-rx * 0.55, -0.25, rz * 0.28, rx * 0.56, ry * 0.78, rz * 0.56, shadeMat, 0xc2d0e0);
    addPuff(rx * 0.55, -0.25, -rz * 0.25, rx * 0.56, ry * 0.78, rz * 0.56, shadeMat, 0xc2d0e0);
  }

  _addLanternPillar(cx, baseY, cz, height = 3.0) {
    const postMat = new THREE.MeshToonMaterial({ color: 0xdce6f2 });
    const capMat = new THREE.MeshToonMaterial({ color: 0x7692b3 });
    const glowMat = new THREE.MeshBasicMaterial({ color: 0xfff2a6 });

    const safeBaseY = Math.max(0, baseY);
    const g = new THREE.Group();
    g.position.set(cx, safeBaseY, cz);
    this.scene.add(g);

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 0.35, 10), capMat);
    base.position.y = 0.17;
    g.add(base);

    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, height, 10), postMat);
    post.position.y = height * 0.5;
    g.add(post);

    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 10), glowMat);
    lamp.position.y = height + 0.3;
    g.add(lamp);

    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.48, 8), capMat);
    cap.position.y = height + 0.85;
    g.add(cap);

    this._createMirrorGroup(g, 0.26);

    this.staticColliders.push({
      kind: 'cylinder',
      x: cx,
      z: cz,
      yMin: safeBaseY,
      yMax: safeBaseY + height + 0.9,
      r: 0.38
    });
  }

  _addWaterLilyPad(cx, cz, radius = 3.2, withFlower = false, flowerColor = 0xff9ec7) {
    const padMat = new THREE.MeshToonMaterial({ color: 0x4ca678 });
    const padRimMat = new THREE.MeshToonMaterial({ color: 0x39855e });
    const g = new THREE.Group();
    g.position.set(cx, this.waterY + 0.08, cz);
    this.scene.add(g);

    const disc = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 0.96, 0.22, 24), padMat);
    g.add(disc);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(radius - 0.12, 0.12, 8, 24), padRimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.08;
    g.add(rim);

    if (withFlower) {
      const petalMat = new THREE.MeshToonMaterial({ color: flowerColor });
      const centerMat = new THREE.MeshBasicMaterial({ color: 0xfff099 });
      const fg = new THREE.Group();
      fg.position.set(radius * 0.38, 0.2, -radius * 0.24);
      g.add(fg);

      const petalGeo = new THREE.SphereGeometry(0.28, 8, 6);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const p = new THREE.Mesh(petalGeo, petalMat);
        p.position.set(Math.cos(a) * 0.34, 0.06, Math.sin(a) * 0.34);
        p.scale.set(1.2, 0.5, 0.8);
        p.rotation.y = -a;
        fg.add(p);
      }
      const center = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), centerMat);
      center.position.y = 0.12;
      fg.add(center);
    }

    this._createMirrorGroup(g, 0.24);

    this.staticColliders.push({
      kind: 'cylinder',
      x: cx,
      z: cz,
      yMin: -0.4,
      yMax: this.waterY + 0.19,
      r: radius
    });
  }

  _addCloudGazebo(cx, cy, cz) {
    const pillarMat = new THREE.MeshToonMaterial({ color: 0xe6eff8 });
    const roofMat = new THREE.MeshToonMaterial({ color: 0x769ec4 });
    const glowMat = new THREE.MeshBasicMaterial({ color: 0xfff0a8 });

    const g = new THREE.Group();
    g.position.set(cx, cy, cz);
    this.scene.add(g);

    const offsets = [
      [-2.4, -2.4],
      [2.4, -2.4],
      [-2.4, 2.4],
      [2.4, 2.4]
    ];
    for (const [ox, oz] of offsets) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 3.4, 10), pillarMat);
      p.position.set(ox, 1.7, oz);
      g.add(p);
      this.staticColliders.push({
        kind: 'cylinder',
        x: cx + ox,
        z: cz + oz,
        yMin: cy,
        yMax: cy + 3.4,
        r: 0.32
      });
    }

    const roof = new THREE.Mesh(new THREE.CylinderGeometry(3.9, 4.1, 0.38, 8), roofMat);
    roof.position.y = 3.55;
    g.add(roof);

    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(2.9, 14, 9, 0, Math.PI * 2, 0, Math.PI * 0.5),
      roofMat
    );
    dome.position.y = 3.7;
    g.add(dome);

    const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.38, 10, 8), glowMat);
    lantern.position.y = 3.1;
    g.add(lantern);

    this._createMirrorGroup(g, 0.25);

    this.staticColliders.push({
      kind: 'cylinder',
      x: cx,
      z: cz,
      yMin: cy + 3.35,
      yMax: cy + 3.9,
      r: 4.0
    });
  }

  _buildScatteredLandmarks() {
    const islands = [
      { x: -48, z: -42, rx: 10.5, ry: 2.2, rz: 10.0, gazebo: true },
      { x: 96, z: -64, rx: 9.5, ry: 2.0, rz: 9.5, lantern: true },
      { x: -55, z: 24, rx: 11.0, ry: 2.3, rz: 10.5, gazebo: true },
      { x: 110, z: 108, rx: 10.0, ry: 2.1, rz: 9.5, lantern: true },
      { x: 18, z: -158, rx: 11.5, ry: 2.4, rz: 11.0, gazebo: true },
      { x: -172, z: -92, rx: 9.5, ry: 2.0, rz: 9.5, lantern: true },
      { x: 188, z: -18, rx: 10.5, ry: 2.2, rz: 10.5, lantern: true },
      { x: -24, z: 168, rx: 11.0, ry: 2.2, rz: 10.0, gazebo: true }
    ];

    for (const isl of islands) {
      this._addCloudPlatform(isl.x, -0.35, isl.z, isl.rx, isl.ry, isl.rz);
      const topY = isl.ry - 0.35;
      if (isl.gazebo) {
        this._addCloudGazebo(isl.x, topY, isl.z);
      } else if (isl.lantern) {
        this._addLanternPillar(isl.x - 3.6, topY, isl.z - 2.4, 3.2);
        this._addLanternPillar(isl.x + 3.6, topY, isl.z + 2.4, 3.2);
      }
    }

    const lilySpots = [
      [-16, -24, 3.2, true, 0xffa6cb],
      [-28, -32, 2.8, false, 0xffffff],
      [42, -32, 3.4, true, 0xffffff],
      [68, -48, 3.0, false, 0xffffff],
      [-58, 38, 3.6, true, 0xa8e6ff],
      [-86, 56, 3.1, false, 0xffffff],
      [54, 52, 3.3, true, 0xffd2e5],
      [82, 82, 3.0, false, 0xffffff],
      [-12, 88, 3.5, true, 0xffffff],
      [14, -92, 3.4, true, 0xb8f0ff],
      [135, -14, 3.2, false, 0xffffff],
      [-128, -68, 3.4, true, 0xffb3d1]
    ];
    for (const [lx, lz, lr, hasFlower, col] of lilySpots) {
      this._addWaterLilyPad(lx, lz, lr, hasFlower, col);
    }

    const stairSets = [
      { bx: 96, bz: -64 },
      { bx: 188, bz: -18 }
    ];
    for (const st of stairSets) {
      for (let i = 0; i < 4; i++) {
        const ang = i * 1.15;
        const sx = st.bx + Math.cos(ang) * (9.5 + i * 2.2);
        const sz = st.bz + Math.sin(ang) * (9.5 + i * 2.2);
        const sy = 3.8 + i * 3.4;
        this._addCloudPlatform(sx, sy, sz, 3.6, 1.35, 3.6);
      }
    }

    this._addLanternPillar(-8.0, 0.0, 8.0, 2.6);
  }

  _buildWhiteMaimai() {
    const gazeboTopY = 2.2 - 0.35;
    const anchorPos = new THREE.Vector3(-48, gazeboTopY + 0.6, -42);
    this.whiteBuddy = new WhiteMaimaiBuddy(anchorPos, this.startPos);
    this.scene.add(this.whiteBuddy.group);
    this.scene.add(this.whiteBuddy.dropShadow);

    this.whiteBuddyRefl = this.whiteBuddy.group.clone(true);
    this.whiteBuddyRefl.renderOrder = -2;
    this.whiteBuddyRefl.traverse((child) => {
      if (child.isMesh && child.material) {
        const mat = child.material.clone();
        mat.transparent = true;
        mat.opacity = child.material.side === THREE.BackSide ? 0.16 : 0.28;
        mat.depthWrite = false;
        mat.depthTest = true;
        mat.side = THREE.BackSide;
        mat.stencilWrite = true;
        mat.stencilRef = 1;
        mat.stencilFunc = THREE.EqualStencilFunc;
        child.material = mat;
        child.renderOrder = -2;
      }
    });
    this.whiteBuddyReflPivot = this.whiteBuddyRefl.children[0] || null;
    this.scene.add(this.whiteBuddyRefl);
    this._syncWhiteBuddyReflection();
  }

  _buildHeartAndStarBuddies() {
    // ハートちゃん：スタート地点近くの島 (-55, 24) のあずまや軒先で雨を眺めて飛んでいる
    const swIslandTopY = 2.3 - 0.35;
    this.heartEavePos = new THREE.Vector3(-51.3, swIslandTopY + 1.85, 21.3);
    this.heartViewYaw = Math.atan2(1, -1); // 軒先から雨の広がる北東方向を眺める向き
    this.heartBuddy = new HeartBuddy(this.heartEavePos);
    this.heartBuddy.radiusX = 0.28;
    this.heartBuddy.radiusZ = 0.24;
    this.heartBuddy.speed = 0.95;
    this.heartBuddy.group.rotation.y = this.heartViewYaw;
    this.scene.add(this.heartBuddy.group);

    this.heartBuddyRefl = this._createBuddyReflection(this.heartBuddy.group, 0.28);
    this._syncHeartBuddyReflection();

    // スターくん：スタート地点から離れた中央奥の水面の上を飛び跳ねている
    this.starHomeCenter = new THREE.Vector3(6.0, 0, -28.0);
    this.starStartPos = new THREE.Vector3(6.0, this.floorY + 0.64, -28.0);
    this.starBuddy = new StarBuddy(this.starStartPos);
    this.starBuddy.isGrounded = true;
    this.starBuddy.facingYaw = 0.7;
    this.scene.add(this.starBuddy.group);
    this.scene.add(this.starBuddy.dropShadow);

    this.starBuddyRefl = this._createBuddyReflection(this.starBuddy.group, 0.32);
    this._syncStarBuddyReflection();
  }

  _syncWhiteBuddyReflection() {
    if (!this.whiteBuddy || !this.whiteBuddyRefl) return;
    const gp = this.whiteBuddy.group.position;
    this.whiteBuddyRefl.position.set(gp.x, -gp.y, gp.z);
    this.whiteBuddyRefl.rotation.copy(this.whiteBuddy.group.rotation);
    this.whiteBuddyRefl.scale.set(1, -1, 1);
    if (this.whiteBuddyReflPivot && this.whiteBuddy.bodyPivot) {
      this.whiteBuddyReflPivot.scale.copy(this.whiteBuddy.bodyPivot.scale);
    }
  }

  _syncHeartBuddyReflection() {
    if (!this.heartBuddy || !this.heartBuddyRefl) return;
    const gp = this.heartBuddy.group.position;
    const sc = this.heartBuddy.group.scale;
    this.heartBuddyRefl.position.set(gp.x, -gp.y, gp.z);
    this.heartBuddyRefl.rotation.copy(this.heartBuddy.group.rotation);
    this.heartBuddyRefl.scale.set(sc.x, -sc.y, sc.z);
    this._syncReflectionTree(this.heartBuddy.group, this.heartBuddyRefl);
  }

  _syncStarBuddyReflection() {
    if (!this.starBuddy || !this.starBuddyRefl) return;
    const gp = this.starBuddy.group.position;
    this.starBuddyRefl.position.set(gp.x, -gp.y, gp.z);
    this.starBuddyRefl.rotation.copy(this.starBuddy.group.rotation);
    this.starBuddyRefl.scale.set(1, -1, 1);
    this._syncReflectionTree(this.starBuddy.group, this.starBuddyRefl);
  }

  resetBuddies() {
    this.heartTalking = false;
    this.starTalking = false;
    this.starWaitTimer = 0.05;

    if (this.whiteBuddy) {
      this.whiteBuddy.reset();
      this._syncWhiteBuddyReflection();
    }
    if (this.heartBuddy && this.heartEavePos) {
      this.heartBuddy.anchorPos.copy(this.heartEavePos);
      this.heartBuddy.group.position.copy(this.heartEavePos);
      this.heartBuddy.group.rotation.y = this.heartViewYaw;
      this.heartBuddy.setExpression('normal');
      this._syncHeartBuddyReflection();
    }
    if (this.starBuddy && this.starStartPos) {
      this.starBuddy.reset();
      this.starBuddy.position.copy(this.starStartPos);
      this.starBuddy.isGrounded = true;
      this.starBuddy.facingYaw = 0.7;
      this.starBuddy.group.position.copy(this.starStartPos);
      this.starBuddy.group.rotation.y = this.starBuddy.facingYaw;
      this._syncStarBuddyReflection();
    }
  }

  _updateRainHeart(dt, playerPos) {
    if (!this.heartBuddy) return;
    const curYaw = this.heartBuddy.group.rotation.y;

    this.heartBuddy.update(this.time, dt, playerPos);

    let targetYaw = this.heartViewYaw;
    if (this.heartTalking && playerPos) {
      targetYaw = Math.atan2(
        playerPos.x - this.heartBuddy.group.position.x,
        playerPos.z - this.heartBuddy.group.position.z
      );
      this.heartBuddy.setExpression('happy', 0.4);
    }

    const diff = Math.atan2(Math.sin(targetYaw - curYaw), Math.cos(targetYaw - curYaw));
    this.heartBuddy.group.rotation.y = curYaw + diff * Math.min(1, dt * 7.5);
    this._syncHeartBuddyReflection();
  }

  _updateRainStar(dt, playerPos) {
    if (!this.starBuddy) return;
    const star = this.starBuddy;
    const groundY = this.floorY + star.radius;

    if (this.starTalking) {
      const decay = Math.exp(-16.0 * dt);
      star.velocity.x *= decay;
      star.velocity.z *= decay;

      if (!star.isGrounded) {
        star.velocity.y = Math.max(star.velocity.y - 30.0 * dt, -24.0);
        star.position.addScaledVector(star.velocity, dt);
        if (star.position.y <= groundY) {
          star.position.y = groundY;
          star.velocity.y = 0;
          star.isGrounded = true;
          star.triggerSquash(0.72);
          this._spawnRipple(star.position.x, star.position.z, 2.8, 0.78, 0.72);
          this._spawnSplashBurst(star.position.x, star.position.z);
        }
      }

      if (playerPos) {
        const lookYaw = Math.atan2(playerPos.x - star.position.x, playerPos.z - star.position.z);
        const diff = Math.atan2(Math.sin(lookYaw - star.facingYaw), Math.cos(lookYaw - star.facingYaw));
        star.facingYaw += diff * Math.min(1, dt * 10.0);
      }
      star.setExpression('happy', 0.3);
    } else {
      if (star.isGrounded) {
        const decay = Math.exp(-18.0 * dt);
        star.velocity.x *= decay;
        star.velocity.z *= decay;

        this.starWaitTimer -= dt;
        if (this.starWaitTimer <= 0) {
          this.starWaitTimer = 0.06 + Math.random() * 0.10;

          const dxCenter = this.starHomeCenter.x - star.position.x;
          const dzCenter = this.starHomeCenter.z - star.position.z;
          const distCenter = Math.hypot(dxCenter, dzCenter);

          let nextYaw;
          if (distCenter > 17.0) {
            nextYaw = Math.atan2(dxCenter, dzCenter) + (Math.random() - 0.5) * 0.9;
          } else {
            nextYaw = star.facingYaw + (Math.random() - 0.5) * 2.5;
          }

          const horizSpeed = 8.4 + Math.random() * 3.0;
          const jumpVy = 11.8 + Math.random() * 3.2;

          star.facingYaw = nextYaw;
          star.velocity.set(Math.sin(nextYaw) * horizSpeed, jumpVy, Math.cos(nextYaw) * horizSpeed);
          star.isGrounded = false;
          star.triggerSquash(1.42);
          star.setExpression('jump', 0.45);
        }
      } else {
        star.velocity.y = Math.max(star.velocity.y - 29.0 * dt, -24.0);
        star.position.addScaledVector(star.velocity, dt);

        // ランタン柱や脱出光柱・外周に寄りすぎたら内側へ跳ね返す
        const distCenter = Math.hypot(star.position.x - this.starHomeCenter.x, star.position.z - this.starHomeCenter.z);
        if (distCenter > 21.0) {
          const nx = (this.starHomeCenter.x - star.position.x) / distCenter;
          const nz = (this.starHomeCenter.z - star.position.z) / distCenter;
          star.position.x = this.starHomeCenter.x - nx * 21.0;
          star.position.z = this.starHomeCenter.z - nz * 21.0;
          const vn = star.velocity.x * nx + star.velocity.z * nz;
          if (vn < 0) {
            star.velocity.x -= 1.8 * vn * nx;
            star.velocity.z -= 1.8 * vn * nz;
            star.facingYaw = Math.atan2(star.velocity.x, star.velocity.z);
          }
        }

        // ランタン (-8, 8) との簡易衝突回避
        const ldx = star.position.x - (-8.0);
        const ldz = star.position.z - 8.0;
        const lDist = Math.hypot(ldx, ldz);
        if (lDist < 1.35 && lDist > 0.001) {
          const nx = ldx / lDist;
          const nz = ldz / lDist;
          star.position.x = -8.0 + nx * 1.35;
          star.position.z = 8.0 + nz * 1.35;
          star.velocity.x = nx * 8.5;
          star.velocity.z = nz * 8.5;
        }

        if (star.position.y <= groundY) {
          star.position.y = groundY;
          star.velocity.y = 0;
          star.isGrounded = true;
          star.triggerSquash(0.64);
          star.setExpression('happy', 0.3);
          this._spawnRipple(star.position.x, star.position.z, 3.0, 0.8, 0.72);
          this._spawnSplashBurst(star.position.x, star.position.z);
        }
      }
    }

    const k = 190;
    const damp = 14;
    const force = (1.0 - star.squashY) * k - star.squashVel * damp;
    star.squashVel += force * dt;
    star.squashY += star.squashVel * dt;
    star.squashY = THREE.MathUtils.clamp(star.squashY, 0.55, 1.5);

    const xzScale = 1 / Math.sqrt(star.squashY);
    star.bodyPivot.scale.set(xzScale, star.squashY, xzScale);

    const bottomOffset = (star.squashY - 1.0) * star.radius * 0.6;
    star.group.position.set(star.position.x, star.position.y + bottomOffset, star.position.z);
    star.group.rotation.y = star.facingYaw;

    if (star.exprTimer > 0) {
      star.exprTimer -= dt;
      if (star.exprTimer <= 0) {
        star.setExpression('normal');
      }
    }

    star.blinkTimer -= dt;
    if (star.blinkTimer <= 0) {
      star.isBlinking = !star.isBlinking;
      star.blinkTimer = star.isBlinking ? 0.11 : (2.1 + Math.random() * 2.5);
      star._drawTexture(star.expression, star.isBlinking);
    }

    const distH = Math.max(0, star.position.y - star.radius - this.floorY);
    if (distH < 18) {
      star.dropShadow.visible = true;
      star.dropShadow.position.set(star.position.x, this.floorY + 0.04, star.position.z);
      star.dropShadow.rotation.x = -Math.PI / 2;
      const sc = Math.max(0.35, 1.0 - distH * 0.045);
      star.dropShadow.scale.set(sc, sc, 1);
      star.dropShadow.material.opacity = Math.max(0.04, 0.28 - distH * 0.015);
    } else {
      star.dropShadow.visible = false;
    }

    this._syncStarBuddyReflection();
  }

  _buildCoins() {
    const regularSpots = [
      { id: 'rain_coin_0', x: -48, y: 6.2, z: -42 },
      { id: 'rain_coin_1', x: -115, y: 6.3, z: 74 },
      { id: 'rain_coin_2', x: 18, y: 6.4, z: -158 },
      { id: 'rain_coin_3', x: -24, y: 6.2, z: 168 },
      { id: 'rain_coin_4', x: 96, y: 2.9, z: -64 },
      { id: 'rain_coin_5', x: 110, y: 3.0, z: 108 },
      { id: 'rain_coin_6', x: -172, y: 2.9, z: -92 },
      { id: 'rain_coin_7', x: 188, y: 3.0, z: -18 },
      { id: 'rain_coin_8', x: -16, y: 1.3, z: -24 },
      { id: 'rain_coin_9', x: 42, y: 1.3, z: -32 },
      { id: 'rain_coin_10', x: -58, y: 1.3, z: 38 },
      { id: 'rain_coin_11', x: 54, y: 1.3, z: 52 }
    ];

    const coinReflMat = this._getMirrorMaterial(0xffd84d, 0.25, THREE.BackSide);
    regularSpots.forEach((sp, idx) => {
      const basePos = new THREE.Vector3(sp.x, sp.y, sp.z);
      const mesh = new THREE.Mesh(this.coinGeo, this.coinMat);
      mesh.position.copy(basePos);
      this.scene.add(mesh);

      const reflMesh = new THREE.Mesh(this.coinGeo, coinReflMat);
      reflMesh.position.set(sp.x, -sp.y, sp.z);
      reflMesh.scale.set(1, -1, 1);
      reflMesh.renderOrder = -2;
      this.scene.add(reflMesh);

      this.skyCoins.push({
        id: sp.id,
        mesh,
        reflMesh,
        basePos,
        phase: idx * 0.7,
        collecting: false,
        collectAge: 0
      });
    });

    const transparentSpots = [
      { id: 'rain_tcoin_0', x: -8, y: 1.1, z: -10 },
      { id: 'rain_tcoin_1', x: 34, y: 1.1, z: 24 },
      { id: 'rain_tcoin_2', x: 14, y: 1.1, z: -92 },
      { id: 'rain_tcoin_3', x: -12, y: 1.1, z: 88 },
      { id: 'rain_tcoin_4', x: 135, y: 1.1, z: -14 },
      { id: 'rain_tcoin_5', x: -128, y: 1.1, z: -68 },
      { id: 'rain_tcoin_6', x: 96 + Math.cos(3.45) * 16.1, y: 16.4, z: -64 + Math.sin(3.45) * 16.1 },
      { id: 'rain_tcoin_7', x: 188 + Math.cos(3.45) * 16.1, y: 16.4, z: -18 + Math.sin(3.45) * 16.1 }
    ];

    const tCoinReflMat = this._getMirrorMaterial(0xbef6ff, 0.22, THREE.BackSide);
    transparentSpots.forEach((sp, idx) => {
      const basePos = new THREE.Vector3(sp.x, sp.y, sp.z);
      const group = new THREE.Group();
      group.position.copy(basePos);
      const mesh = new THREE.Mesh(this.coinGeo, this.transparentCoinMat);
      group.add(mesh);
      const glow = new THREE.Sprite(this.transparentGlowMat);
      glow.scale.set(2.0, 2.0, 1);
      group.add(glow);
      group.visible = false;
      this.scene.add(group);

      const reflMesh = new THREE.Mesh(this.coinGeo, tCoinReflMat);
      reflMesh.position.set(sp.x, -sp.y, sp.z);
      reflMesh.scale.set(1, -1, 1);
      reflMesh.renderOrder = -2;
      reflMesh.visible = false;
      this.scene.add(reflMesh);

      this.transparentCoins.push({
        id: sp.id,
        group,
        mesh,
        reflMesh,
        basePos,
        phase: idx * 0.85,
        collecting: false,
        collectAge: 0
      });
    });
  }

  _buildWaterEffects() {
    this.rippleGeo = new THREE.RingGeometry(0.22, 0.34, 20);
    this.rippleGeo.rotateX(-Math.PI / 2);

    for (let i = 0; i < 36; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xe8f7ff,
        transparent: true,
        opacity: 0,
        depthWrite: false
      });
      const mesh = new THREE.Mesh(this.rippleGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.ripples.push({ mesh, mat, active: false, age: 0, life: 0.9, maxScale: 3.0 });
    }

    const splashGeo = new THREE.SphereGeometry(0.09, 5, 4);
    for (let i = 0; i < 24; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xffffff : 0xbdeeff,
        transparent: true,
        opacity: 0
      });
      const mesh = new THREE.Mesh(splashGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.splashes.push({
        mesh,
        mat,
        active: false,
        age: 0,
        life: 0.44,
        vx: 0,
        vy: 0,
        vz: 0
      });
    }

    this.mistUniforms = {
      uTime: { value: 0 },
      uMistColor: { value: new THREE.Color(0xbfe6f5) }
    };
    const mistGeo = new THREE.CircleGeometry(85.0, 36);
    mistGeo.rotateX(-Math.PI / 2);

    const mistMat = new THREE.ShaderMaterial({
      uniforms: this.mistUniforms,
      transparent: true,
      depthTest: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vWorldPos;
        void main() {
          vUv = uv;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uMistColor;
        varying vec2 vUv;
        varying vec3 vWorldPos;

        void main() {
          vec2 c = vUv - vec2(0.5);
          float d = length(c) * 2.0;
          if (d >= 1.0) discard;

          float edgeFade = smoothstep(1.0, 0.25, d);

          vec2 p = vWorldPos.xz * 0.08;
          float w1 = sin(p.x * 1.8 + uTime * 0.45) * cos(p.y * 1.5 - uTime * 0.35);
          float w2 = sin(p.x * 3.2 - uTime * 0.6) * cos(p.y * 2.8 + uTime * 0.5);
          float pattern = 0.5 + 0.35 * w1 + 0.15 * w2;

          float alpha = edgeFade * pattern * 0.16;
          gl_FragColor = vec4(uMistColor, alpha);
        }
      `
    });

    this.mistMesh = new THREE.Mesh(mistGeo, mistMat);
    this.mistMesh.position.set(0, this.waterY + 0.14, 0);
    this.mistMesh.renderOrder = -2;
    this.scene.add(this.mistMesh);
  }

  _buildRainSystem() {
    this.rainCount = 960;
    this.rainBoxHalf = 50.0;
    this.rainTopY = 34.0;
    this.rainBottomY = 0.0;

    const positions = new Float32Array(this.rainCount * 6);
    const colors = new Float32Array(this.rainCount * 6);

    for (let i = 0; i < this.rainCount; i++) {
      const rx = (Math.random() * 2 - 1) * this.rainBoxHalf;
      const rz = (Math.random() * 2 - 1) * this.rainBoxHalf;
      const ry = Math.random() * this.rainTopY;
      const speed = 23.0 + Math.random() * 8.5;
      const len = 1.6 + Math.random() * 0.85;

      this.rainDrops.push({ x: rx, y: ry, z: rz, speed, len });

      const idx = i * 6;
      positions[idx] = rx;
      positions[idx + 1] = ry;
      positions[idx + 2] = rz;
      positions[idx + 3] = rx;
      positions[idx + 4] = ry - len;
      positions[idx + 5] = rz;

      colors[idx] = 0.45;
      colors[idx + 1] = 0.62;
      colors[idx + 2] = 0.85;

      colors[idx + 3] = 0.94;
      colors[idx + 4] = 0.98;
      colors[idx + 5] = 1.0;
    }

    this.rainGeo = new THREE.BufferGeometry();
    this.rainGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.rainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const rainMat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.68
    });
    this.rainMesh = new THREE.LineSegments(this.rainGeo, rainMat);
    this.rainMesh.frustumCulled = false;
    this.scene.add(this.rainMesh);
  }

  _syncSinglePlayerReflection(key, playerObj, visible) {
    let entry = this.reflectionPool.get(key);
    if (!entry && playerObj) {
      const root = new THREE.Group();
      root.scale.set(1, -1, 1);
      root.renderOrder = -2;

      const bodyPivot = playerObj.bodyPivot.clone(true);
      const sourceMeshes = [];
      const reflectionMeshes = [];
      playerObj.bodyPivot.traverse((child) => {
        if (child.isMesh) sourceMeshes.push(child);
      });
      bodyPivot.traverse((child) => {
        if (child.isMesh) reflectionMeshes.push(child);
      });
      reflectionMeshes.forEach((mesh, index) => {
        const sourceMesh = sourceMeshes[index];
        const material = sourceMesh.material.clone();
        material.transparent = true;
        material.opacity = sourceMesh === playerObj.sphereMesh
          ? 0.34
          : sourceMesh === playerObj.outlineMesh
            ? 0.14
            : sourceMesh === playerObj.sunglassesHolder.children[0]
              ? 0.3
              : 0.26;
        material.depthWrite = false;
        material.depthTest = true;
        material.side = sourceMesh === playerObj.sphereMesh ? THREE.FrontSide : THREE.DoubleSide;
        material.stencilWrite = true;
        material.stencilRef = 1;
        material.stencilFunc = THREE.EqualStencilFunc;
        mesh.material = material;
      });
      root.add(bodyPivot);

      const reflectionSphere = reflectionMeshes[sourceMeshes.indexOf(playerObj.sphereMesh)];

      this.scene.add(root);
      entry = {
        root,
        bodyPivot,
        mat: reflectionSphere.material
      };
      this.reflectionPool.set(key, entry);
    }

    if (!entry) return;

    if (!visible || !playerObj || playerObj.position.y < -0.5) {
      entry.root.visible = false;
      return;
    }

    if (entry.mat.map !== playerObj.faceTexture) {
      entry.mat.map = playerObj.faceTexture;
      entry.mat.needsUpdate = true;
    }

    entry.root.visible = true;
    const syncTransforms = (source, target) => {
      target.position.copy(source.position);
      target.quaternion.copy(source.quaternion);
      target.scale.copy(source.scale);
      target.visible = source.visible;
      for (let i = 0; i < source.children.length; i++) {
        if (target.children[i]) syncTransforms(source.children[i], target.children[i]);
      }
    };
    syncTransforms(playerObj.bodyPivot, entry.bodyPivot);

    const bottomOffset = (playerObj.squashY - 1.0) * playerObj.radius * 0.65;
    entry.root.position.set(
      playerObj.position.x,
      -(playerObj.position.y + bottomOffset),
      playerObj.position.z
    );
  }

  syncReflections(localPlayer, remotePlayer, isPartnerHere) {
    this._syncSinglePlayerReflection('local', localPlayer, true);
    this._syncSinglePlayerReflection('remote', remotePlayer, !!(remotePlayer && isPartnerHere));
  }

  _spawnRipple(wx, wz, maxScale = 2.8, life = 0.85, baseOpacity = 0.65) {
    for (const r of this.ripples) {
      if (!r.active) {
        r.active = true;
        r.age = 0;
        r.life = life;
        r.maxScale = maxScale;
        r.baseOpacity = baseOpacity;
        r.mesh.position.set(wx, this.waterY + 0.025, wz);
        r.mesh.scale.setScalar(0.45);
        r.mesh.visible = true;
        r.mat.opacity = baseOpacity;
        return;
      }
    }
  }

  _spawnSplashBurst(wx, wz) {
    let spawned = 0;
    for (const s of this.splashes) {
      if (!s.active) {
        s.active = true;
        s.age = 0;
        s.life = 0.36 + Math.random() * 0.14;
        const ang = Math.random() * Math.PI * 2;
        const spd = 1.35 + Math.random() * 1.45;
        s.vx = Math.cos(ang) * spd;
        s.vy = 2.6 + Math.random() * 1.6;
        s.vz = Math.sin(ang) * spd;
        s.mesh.position.set(wx, this.waterY + 0.06, wz);
        s.mesh.visible = true;
        s.mat.opacity = 0.9;
        spawned++;
        if (spawned >= 4) break;
      }
    }
  }

  _checkWalkerInWater(pos, prevPos, hasPrev, dt, cooldownKey) {
    if (!pos) return false;
    if (this._isInsideBoundary(pos.x, pos.z, 0) && pos.y >= 0.0 && pos.y <= 1.05) {
      if (this[cooldownKey] > 0) {
        this[cooldownKey] -= dt;
      }
      if (hasPrev && this[cooldownKey] <= 0) {
        const moved = Math.hypot(pos.x - prevPos.x, pos.z - prevPos.z);
        if (moved > 0.025) {
          this[cooldownKey] = 0.16;
          this._spawnRipple(pos.x, pos.z, 2.6, 0.75, 0.68);
          this._spawnSplashBurst(pos.x, pos.z);
        }
      }
      prevPos.copy(pos);
      return true;
    }

    prevPos.copy(pos);
    return false;
  }

  getStartPosition(playerRadius = 0.6) {
    return new THREE.Vector3(this.startPos.x, this.floorY + playerRadius, this.startPos.z);
  }

  isPlayerInExitLight(playerPos) {
    if (!playerPos) return false;
    const dx = playerPos.x - this.exitPoint.x;
    const dz = playerPos.z - this.exitPoint.z;
    return Math.hypot(dx, dz) <= this.exitTriggerRadius && playerPos.y >= -0.5 && playerPos.y <= 5.5;
  }

  setMiniGameMode(active) {
    const isHidden = !!active;

    if (this.whiteBuddy) {
      this.whiteBuddy.group.visible = !isHidden;
      this.whiteBuddy.dropShadow.visible = !isHidden;
      if (this.whiteBuddyRefl) this.whiteBuddyRefl.visible = !isHidden;
    }
    if (this.heartBuddy) {
      this.heartBuddy.group.visible = !isHidden;
      if (this.heartBuddyRefl) this.heartBuddyRefl.visible = !isHidden;
    }
    if (this.starBuddy) {
      this.starBuddy.group.visible = !isHidden;
      this.starBuddy.dropShadow.visible = !isHidden;
      if (this.starBuddyRefl) this.starBuddyRefl.visible = !isHidden;
    }

    for (const c of this.skyCoins) {
      if (!c.collected) {
        c.mesh.visible = !isHidden;
        if (c.reflMesh) c.reflMesh.visible = !isHidden;
      }
    }
    for (const tc of this.transparentCoins) {
      if (!this.collectedTransparentCoins.has(tc.id)) {
        tc.group.visible = !isHidden;
        if (tc.reflMesh) tc.reflMesh.visible = !isHidden;
      }
    }
  }

  resetCoins() {
    this.collectedCoins.clear();
    this.collectedTransparentCoins.clear();
    for (const c of this.skyCoins) {
      c.collecting = false;
      c.collectAge = 0;
      c.mesh.scale.setScalar(1.0);
      c.mesh.position.copy(c.basePos);
      c.mesh.visible = true;
      if (c.reflMesh) {
        c.reflMesh.scale.set(1, -1, 1);
        c.reflMesh.position.set(c.basePos.x, -c.basePos.y, c.basePos.z);
        c.reflMesh.visible = true;
      }
    }
    for (const tc of this.transparentCoins) {
      tc.collecting = false;
      tc.collectAge = 0;
      tc.group.scale.setScalar(1.0);
      tc.group.position.copy(tc.basePos);
      tc.group.visible = false;
      if (tc.reflMesh) {
        tc.reflMesh.scale.set(1, -1, 1);
        tc.reflMesh.position.set(tc.basePos.x, -tc.basePos.y, tc.basePos.z);
        tc.reflMesh.visible = false;
      }
    }
  }

  _resolveEllipsoidCollider(pos, vel, radius, col) {
    const dx = pos.x - col.cx;
    const dy = pos.y - col.cy;
    const dz = pos.z - col.cz;
    const maxR = Math.max(col.rx, col.ry, col.rz) + radius;
    if (dx * dx + dy * dy + dz * dz > maxR * maxR) {
      return { hitGround: false, hardLandingVn: 0 };
    }

    const k0 = Math.sqrt(
      (dx / col.rx) * (dx / col.rx) +
      (dy / col.ry) * (dy / col.ry) +
      (dz / col.rz) * (dz / col.rz)
    );
    if (k0 < 0.0001) return { hitGround: false, hardLandingVn: 0 };

    const sx = dx / k0;
    const sy = dy / k0;
    const sz = dz / k0;

    const nxRaw = dx / (col.rx * col.rx);
    const nyRaw = dy / (col.ry * col.ry);
    const nzRaw = dz / (col.rz * col.rz);
    const nLen = Math.hypot(nxRaw, nyRaw, nzRaw) || 1;
    const nx = nxRaw / nLen;
    const ny = nyRaw / nLen;
    const nz = nzRaw / nLen;

    const distSurf = Math.hypot(dx - sx, dy - sy, dz - sz);
    const pen = k0 >= 1.0 ? (distSurf < radius ? radius - distSurf : 0) : radius + distSurf;
    if (pen <= 0) return { hitGround: false, hardLandingVn: 0 };

    pos.x += nx * pen;
    pos.y += ny * pen;
    pos.z += nz * pen;

    let hardLandingVn = 0;
    const vn = vel.x * nx + vel.y * ny + vel.z * nz;
    if (vn < 0) {
      if (ny > 0.45 && vn < hardLandingVn) hardLandingVn = vn;
      vel.x -= nx * vn;
      vel.y -= ny * vn;
      vel.z -= nz * vn;
    }

    return { hitGround: ny > 0.45, hardLandingVn };
  }

  resolveCollisions(pos, vel, radius) {
    let hitGround = false;
    let hardLandingVn = 0;

    if (this._isInsideBoundary(pos.x, pos.z, 0.5)) {
      if (pos.y - radius <= this.floorY && pos.y >= this.floorY - 1.5 && vel.y <= 3.5) {
        if (vel.y < hardLandingVn) hardLandingVn = vel.y;
        pos.y = this.floorY + radius;
        if (vel.y < 0) vel.y = 0;
        hitGround = true;
      }
    }

    for (const col of this.rimColliders) {
      const dx = pos.x - col.cx;
      const dz = pos.z - col.cz;
      if (dx * dx + dz * dz > 20 * 20) continue;
      const res = this._resolveEllipsoidCollider(pos, vel, radius, col);
      if (res.hitGround) hitGround = true;
      if (res.hardLandingVn < hardLandingVn) hardLandingVn = res.hardLandingVn;
    }

    for (const col of this.staticColliders) {
      if (col.kind === 'cylinder') {
        if (pos.y + radius <= col.yMin || pos.y - radius >= col.yMax) continue;
        const dx = pos.x - col.x;
        const dz = pos.z - col.z;
        const horizDist = Math.hypot(dx, dz);
        if (horizDist >= col.r + radius) continue;

        if (pos.y >= col.yMax - 0.85 && vel.y <= 3.5 && horizDist < col.r + radius * 0.88) {
          pos.y = col.yMax + radius;
          if (vel.y < hardLandingVn) hardLandingVn = vel.y;
          if (vel.y < 0) vel.y = 0;
          hitGround = true;
          continue;
        }

        const nx = horizDist > 0.0001 ? dx / horizDist : 0;
        const nz = horizDist > 0.0001 ? dz / horizDist : 1;
        const pen = col.r + radius - horizDist;
        if (pen > 0) {
          pos.x += nx * pen;
          pos.z += nz * pen;
          const vn = vel.x * nx + vel.z * nz;
          if (vn < 0) {
            vel.x -= nx * vn;
            vel.z -= nz * vn;
          }
        }
      } else if (col.kind === 'ellipsoid') {
        const res = this._resolveEllipsoidCollider(pos, vel, radius, col);
        if (res.hitGround) hitGround = true;
        if (res.hardLandingVn < hardLandingVn) hardLandingVn = res.hardLandingVn;
      }
    }

    return { hitGround, hardLandingVn };
  }

  _updateCoinList(list, collectedSet, dt, playerPos, playerRadius, visibleFlag, canCollect, isGroup) {
    let got = 0;
    const hitDist = playerRadius + 0.98;
    const hitDistSq = hitDist * hitDist;

    for (const coin of list) {
      const targetObj = isGroup ? coin.group : coin.mesh;
      const reflObj = coin.reflMesh;
      if (coin.collecting) {
        coin.collectAge += dt;
        const t = coin.collectAge / 0.34;
        if (t >= 1.0) {
          coin.collecting = false;
          targetObj.visible = false;
          targetObj.scale.setScalar(1.0);
          targetObj.position.y = coin.basePos.y;
          if (reflObj) reflObj.visible = false;
        } else {
          targetObj.visible = visibleFlag;
          const curY = coin.basePos.y + Math.sin(t * Math.PI * 0.5) * 1.45;
          targetObj.position.y = curY;
          coin.mesh.rotation.y += dt * 16.0;
          const sc = t < 0.25
            ? THREE.MathUtils.lerp(1.0, 1.35, t / 0.25)
            : THREE.MathUtils.lerp(1.35, 0.0, (t - 0.25) / 0.75);
          const safeSc = Math.max(0.001, sc);
          targetObj.scale.setScalar(safeSc);
          if (reflObj) {
            reflObj.visible = visibleFlag;
            reflObj.position.y = -curY;
            reflObj.rotation.y = coin.mesh.rotation.y;
            reflObj.scale.set(safeSc, -safeSc, safeSc);
          }
        }
        continue;
      }

      if (!visibleFlag || collectedSet.has(coin.id)) {
        targetObj.visible = false;
        if (reflObj) reflObj.visible = false;
        continue;
      }

      targetObj.visible = true;
      const bob = Math.sin(this.time * 2.5 + coin.phase) * 0.14;
      const curY = coin.basePos.y + bob;
      targetObj.position.y = curY;
      coin.mesh.rotation.y = this.time * 2.2 + coin.phase;
      targetObj.scale.setScalar(1.0);
      if (reflObj) {
        reflObj.visible = true;
        reflObj.position.y = -curY;
        reflObj.rotation.y = coin.mesh.rotation.y;
        reflObj.scale.set(1, -1, 1);
      }

      if (canCollect && playerPos) {
        const dx = playerPos.x - coin.basePos.x;
        const dy = playerPos.y - curY;
        const dz = playerPos.z - coin.basePos.z;
        if (dx * dx + dy * dy + dz * dz <= hitDistSq) {
          coin.collecting = true;
          coin.collectAge = 0;
          collectedSet.add(coin.id);
          got++;
        }
      }
    }
    return got;
  }

  update(dt, playerPos, partnerPos, isSunglassesOn, canCollect, playerRadius = 0.6) {
    this.time += dt;
    this.skyDome.position.copy(playerPos);
    this.overheadGroup.position.set(playerPos.x, 0, playerPos.z);
    if (this.mistMesh) {
      this.mistMesh.position.set(playerPos.x, this.waterY + 0.14, playerPos.z);
      this.mistUniforms.uTime.value = this.time;
    }

    if (this.exitRingMat) {
      const pulse = 1.0 + Math.sin(this.time * 1.8) * 0.05;
      this.exitRing.scale.setScalar(pulse);
      this.exitRingMat.opacity = 0.62 + Math.sin(this.time * 1.8) * 0.14;
    }
    if (this.exitWaveMat && this.exitWaveRing) {
      const cycle = (this.time * 0.45) % 1.0;
      const s = 1.0 + cycle * 0.65;
      this.exitWaveRing.scale.setScalar(s);
      this.exitWaveMat.opacity = Math.max(0, (1.0 - cycle) * 0.42);
    }
    if (this.exitInnerBeamMat) {
      this.exitInnerBeamMat.opacity = 0.24 + Math.sin(this.time * 1.8) * 0.05;
    }
    if (this.exitReflInnerMat) {
      this.exitReflInnerMat.opacity = 0.18 + Math.sin(this.time * 1.8) * 0.04;
    }
    for (const d of this.lightDust) {
      d.y += d.speed * dt;
      if (d.y > 14.0) d.y -= 14.0;
      const a = d.ang + this.time * 0.45;
      d.mesh.position.set(Math.cos(a) * d.rad, d.y, Math.sin(a) * d.rad);
      d.mesh.rotation.y = this.time * 2.0;
    }

    this._ambientRippleTimer += dt;
    if (this._ambientRippleTimer >= 0.085) {
      this._ambientRippleTimer = 0;
      const rx = playerPos.x + (Math.random() * 2 - 1) * 28.0;
      const rz = playerPos.z + (Math.random() * 2 - 1) * 28.0;
      const distExit = Math.hypot(rx - this.exitPoint.x, rz - this.exitPoint.z);
      if (distExit > this.exitLightRadius && this._isInsideBoundary(rx, rz, -2.0)) {
        this._spawnRipple(rx, rz, 1.9, 0.85, 0.42);
      }
    }

    this._hasPrevLocal = this._checkWalkerInWater(
      playerPos,
      this._prevLocalPos,
      this._hasPrevLocal,
      dt,
      '_splashCooldownLocal'
    );
    this._hasPrevPartner = this._checkWalkerInWater(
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
        r.mat.opacity = (r.baseOpacity || 0.6) * (1 - t);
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

    const posArr = this.rainGeo.attributes.position.array;
    const half = this.rainBoxHalf;
    const spanXZ = half * 2;
    const exitSq = this.exitLightRadius * this.exitLightRadius;

    for (let i = 0; i < this.rainCount; i++) {
      const drop = this.rainDrops[i];
      drop.y -= drop.speed * dt;
      if (drop.y < this.rainBottomY) {
        drop.y += this.rainTopY;
      }

      if (drop.x < playerPos.x - half) drop.x += spanXZ;
      else if (drop.x > playerPos.x + half) drop.x -= spanXZ;
      if (drop.z < playerPos.z - half) drop.z += spanXZ;
      else if (drop.z > playerPos.z + half) drop.z -= spanXZ;

      const idx = i * 6;
      const exDx = drop.x - this.exitPoint.x;
      const exDz = drop.z - this.exitPoint.z;
      if (exDx * exDx + exDz * exDz <= exitSq) {
        posArr[idx] = drop.x;
        posArr[idx + 1] = -999;
        posArr[idx + 2] = drop.z;
        posArr[idx + 3] = drop.x;
        posArr[idx + 4] = -999;
        posArr[idx + 5] = drop.z;
      } else {
        posArr[idx] = drop.x;
        posArr[idx + 1] = drop.y;
        posArr[idx + 2] = drop.z;
        posArr[idx + 3] = drop.x;
        posArr[idx + 4] = Math.max(this.waterY, drop.y - drop.len);
        posArr[idx + 5] = drop.z;
      }
    }
    this.rainGeo.attributes.position.needsUpdate = true;

    if (this.whiteBuddy) {
      this.whiteBuddy.update(this.time, dt, playerPos);
      this._syncWhiteBuddyReflection();
    }
    this._updateRainHeart(dt, playerPos);
    this._updateRainStar(dt, playerPos);

    let gotSky = 0;
    gotSky += this._updateCoinList(
      this.skyCoins,
      this.collectedCoins,
      dt,
      playerPos,
      playerRadius,
      true,
      canCollect,
      false
    );
    gotSky += this._updateCoinList(
      this.transparentCoins,
      this.collectedTransparentCoins,
      dt,
      playerPos,
      playerRadius,
      isSunglassesOn,
      canCollect,
      true
    );

    const fellOut = playerPos.y < -16.0;

    return { gotSky, fellOut };
  }

  getShadowGroundInfo(px, py, pz) {
    let bestY = null;
    let bestNormal = this._tmpNormal;

    if (this._isInsideBoundary(px, pz, 0.2) && this.floorY <= py + 0.35) {
      bestY = this.floorY;
      bestNormal.set(0, 1, 0);
    }

    for (const col of this.rimColliders) {
      const dx = px - col.cx;
      const dz = pz - col.cz;
      if (dx * dx + dz * dz > 16 * 16) continue;
      const nx = dx / col.rx;
      const nz = dz / col.rz;
      const sq = nx * nx + nz * nz;
      if (sq < 0.98) {
        const ey = col.ry * Math.sqrt(1.0 - sq);
        const surfY = col.cy + ey;
        if (surfY <= py + 0.35 && (bestY === null || surfY > bestY)) {
          bestY = surfY;
          bestNormal.set(dx / (col.rx * col.rx), ey / (col.ry * col.ry), dz / (col.rz * col.rz)).normalize();
        }
      }
    }

    for (const col of this.staticColliders) {
      if (col.kind === 'cylinder') {
        if (Math.hypot(px - col.x, pz - col.z) <= col.r && col.yMax <= py + 0.35 && (bestY === null || col.yMax > bestY)) {
          bestY = col.yMax;
          bestNormal.set(0, 1, 0);
        }
      } else if (col.kind === 'ellipsoid') {
        const ex = px - col.cx;
        const ez = pz - col.cz;
        const nx = ex / col.rx;
        const nz = ez / col.rz;
        const sq = nx * nx + nz * nz;
        if (sq < 0.98) {
          const ey = col.ry * Math.sqrt(1.0 - sq);
          const surfY = col.cy + ey;
          if (surfY <= py + 0.35 && (bestY === null || surfY > bestY)) {
            bestY = surfY;
            bestNormal.set(ex / (col.rx * col.rx), ey / (col.ry * col.ry), ez / (col.rz * col.rz)).normalize();
          }
        }
      }
    }

    if (bestY === null) return null;
    return { y: bestY, normal: bestNormal };
  }
}
