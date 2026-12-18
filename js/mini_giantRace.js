class MiniGiantRace {
  constructor() {
    this.scene = new THREE.Scene();
    this.time = 0;

    this.islandRadius = 60.0;
    this.nodes = [];
    this.effSAtNode = [];
    this.rainbowSegments = [];
    this.cloudPlatforms = [];
    this.gapRanges = [];
    this.staticColliders = [];
    this.racers = [];
    this.racersByMob = new Map();

    this.startS = 0;
    this.goalS = 0;
    this.preGoalIslandS = 0;
    this.totalCourseLength = 0;
    this.goalLinePos = new THREE.Vector3();
    this.goalForward = new THREE.Vector3(1, 0, 0);

    // レース進行状態: 'idle' | 'intro_dialogue' | 'countdown' | 'racing' | 'goal_result'
    this.runState = 'idle';
    this.stateTimer = 0;
    this.raceElapsed = 0;
    this.countdownStep = 0;
    this.playerProgressS = 0;
    this.playerBestRank = 6;
    this.finalRank = 6;
    this.finishedMobCount = 0;
    this.safeCheckpoint = { s: 0, pos: new THREE.Vector3(0, 2, 0.2) };
    this.ridingRacer = null;
    this.camLookTargetInit = false;
    this.raceCamLook = new THREE.Vector3();
    this.raceCamYaw = 0;
    this.needCloudToastCooldown = 0;
    this.isNight = false;
    this.shootingStars = [];
    this.shootingStarTimer = 1.6;

    this._tmpVec1 = new THREE.Vector3();
    this._tmpVec2 = new THREE.Vector3();
    this._tmpNormal = new THREE.Vector3(0, 1, 0);
    this._tmpAxisY = new THREE.Vector3(0, 1, 0);
    this._tmpZAxis = new THREE.Vector3(0, 0, 1);
    this._tmpQuat = new THREE.Quaternion();

    this._createSkyAndLights();
    this._buildIslandTerrainAndDecor();
    this._buildCourse();
    this._buildEffTable();
    this._buildCourseVisuals();
    this._buildStartAndGoalGates();
    this._buildRacers();
  }

  _createSkyAndLights() {
    const skyGeo = new THREE.SphereGeometry(340, 32, 24);
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        topColor: { value: new THREE.Color(0x5ec8ff) },
        midColor: { value: new THREE.Color(0xcff2ff) },
        bottomColor: { value: new THREE.Color(0xffe6f2) }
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
          vec3 col = mix(midColor, topColor, smoothstep(0.0, 0.65, h));
          col = mix(bottomColor, col, smoothstep(-0.35, 0.05, h));
          gl_FragColor = vec4(col, 1.0);
        }
      `
    });
    this.skyDome = new THREE.Mesh(skyGeo, this.skyMat);
    this.skyDome.renderOrder = -10;
    this.scene.add(this.skyDome);

    this.scene.fog = new THREE.Fog(0xd8f4ff, 125, 310);

    this.hemiLight = new THREE.HemisphereLight(0xffffff, 0xffd4eb, 0.88);
    this.scene.add(this.hemiLight);

    this.dirLight = new THREE.DirectionalLight(0xfffdf5, 0.78);
    this.dirLight.position.set(55, 90, 45);
    this.scene.add(this.dirLight);

    this._createNightSkyElements();

    const puffGeo = new THREE.SphereGeometry(1, 14, 10);
    this.bgCloudMainMat = new THREE.MeshToonMaterial({ color: 0xffffff });
    this.bgCloudShadeMat = new THREE.MeshToonMaterial({ color: 0xedf6ff });
    const matMain = this.bgCloudMainMat;
    const matShade = this.bgCloudShadeMat;
    this.bgClouds = [];

    const decoSpecs = [
      [-115, 14, -150, 3.0],
      [90, 20, -165, 3.2],
      [175, 18, -35, 3.0],
      [165, 24, 85, 3.2],
      [75, 15, 175, 3.0],
      [-75, 20, 170, 3.2],
      [-170, 16, 55, 3.0],
      [-160, 22, -85, 3.1]
    ];

    decoSpecs.forEach(([cx, cy, cz, sc], idx) => {
      const g = new THREE.Group();
      g.position.set(cx, cy, cz);
      g.scale.setScalar(sc);
      g.rotation.y = idx * 0.8;

      const p1 = new THREE.Mesh(puffGeo, matMain);
      p1.scale.set(7.5, 2.4, 6.2);
      g.add(p1);

      const p2 = new THREE.Mesh(puffGeo, matShade);
      p2.position.set(-4.8, -0.35, 1.2);
      p2.scale.set(4.8, 1.8, 4.4);
      g.add(p2);

      const p3 = new THREE.Mesh(puffGeo, matShade);
      p3.position.set(5.0, -0.3, -1.0);
      p3.scale.set(5.0, 1.9, 4.6);
      g.add(p3);

      this.scene.add(g);
      this.bgClouds.push({ group: g, baseY: cy, phase: idx * 0.9 });
    });
  }

  _createNightSkyElements() {
    const tailCanvas = document.createElement('canvas');
    tailCanvas.width = 256;
    tailCanvas.height = 32;
    const tCtx = tailCanvas.getContext('2d');
    const grad = tCtx.createLinearGradient(0, 16, 256, 16);
    grad.addColorStop(0.0, 'rgba(255, 255, 255, 0.0)');
    grad.addColorStop(0.55, 'rgba(255, 255, 255, 0.35)');
    grad.addColorStop(0.88, 'rgba(255, 255, 255, 0.88)');
    grad.addColorStop(1.0, 'rgba(255, 255, 255, 1.0)');
    tCtx.fillStyle = grad;
    tCtx.beginPath();
    tCtx.moveTo(0, 16);
    tCtx.lineTo(250, 5);
    tCtx.arc(250, 16, 11, -Math.PI / 2, Math.PI / 2, false);
    tCtx.lineTo(0, 16);
    tCtx.closePath();
    tCtx.fill();
    this.meteorTailTex = new THREE.CanvasTexture(tailCanvas);
    this.meteorTailTex.encoding = THREE.sRGBEncoding;

    const glowCanvas = document.createElement('canvas');
    glowCanvas.width = 64;
    glowCanvas.height = 64;
    const gCtx = glowCanvas.getContext('2d');
    const gGrad = gCtx.createRadialGradient(32, 32, 1, 32, 32, 30);
    gGrad.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
    gGrad.addColorStop(0.28, 'rgba(255, 255, 255, 0.85)');
    gGrad.addColorStop(0.6, 'rgba(255, 255, 255, 0.22)');
    gGrad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
    gCtx.fillStyle = gGrad;
    gCtx.fillRect(0, 0, 64, 64);
    this.sparkGlowTex = new THREE.CanvasTexture(glowCanvas);
    this.sparkGlowTex.encoding = THREE.sRGBEncoding;

    this.nightSkyGroup = new THREE.Group();
    this.nightSkyGroup.visible = false;
    this.scene.add(this.nightSkyGroup);

    const starCount = 600;
    const starPositions = new Float32Array(starCount * 3);
    const starPhases = new Float32Array(starCount);
    const starSizes = new Float32Array(starCount);

    let seed = 211;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    for (let i = 0; i < starCount; i++) {
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(rand() * 1.45 - 0.45);
      const r = 248 + rand() * 48;
      starPositions[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
      starPositions[i * 3 + 1] = Math.cos(phi) * r;
      starPositions[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r;
      starPhases[i] = rand() * Math.PI * 2;
      starSizes[i] = 2.6 + rand() * 5.0;
    }

    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    starGeo.setAttribute('aPhase', new THREE.BufferAttribute(starPhases, 1));
    starGeo.setAttribute('aSize', new THREE.BufferAttribute(starSizes, 1));

    this.starUniforms = { uTime: { value: 0 } };
    const starMat = new THREE.ShaderMaterial({
      uniforms: this.starUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        attribute float aPhase;
        attribute float aSize;
        uniform float uTime;
        varying float vAlpha;
        void main() {
          vAlpha = 0.45 + 0.55 * sin(uTime * 2.8 + aPhase);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = aSize * (270.0 / max(40.0, -mv.z));
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        varying float vAlpha;
        void main() {
          vec2 c = gl_PointCoord - vec2(0.5);
          float d = length(c);
          if (d > 0.5) discard;
          float core = smoothstep(0.5, 0.05, d);
          gl_FragColor = vec4(1.0, 0.97, 0.85, core * vAlpha);
        }
      `
    });
    const stars = new THREE.Points(starGeo, starMat);
    stars.renderOrder = -8;
    this.nightSkyGroup.add(stars);

    const moonPos = new THREE.Vector3(82, 90, -185);
    const moonHaloCanvas = document.createElement('canvas');
    moonHaloCanvas.width = 256;
    moonHaloCanvas.height = 256;
    const mCtx = moonHaloCanvas.getContext('2d');
    const mGrad = mCtx.createRadialGradient(128, 128, 10, 128, 128, 126);
    mGrad.addColorStop(0, 'rgba(255, 248, 200, 0.72)');
    mGrad.addColorStop(0.35, 'rgba(210, 228, 255, 0.30)');
    mGrad.addColorStop(1, 'rgba(160, 195, 255, 0.0)');
    mCtx.fillStyle = mGrad;
    mCtx.fillRect(0, 0, 256, 256);

    const moonHaloTex = new THREE.CanvasTexture(moonHaloCanvas);
    moonHaloTex.encoding = THREE.sRGBEncoding;

    const moonGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: moonHaloTex,
        transparent: true,
        depthWrite: false,
        fog: false,
        blending: THREE.AdditiveBlending
      })
    );
    moonGlow.position.copy(moonPos);
    moonGlow.scale.set(58, 58, 1);
    moonGlow.renderOrder = -6;
    this.nightSkyGroup.add(moonGlow);

    const rOuter = 12.0;
    const rInner = 10.2;
    const offsetX = 4.8;
    const ix = (rInner * rInner - rOuter * rOuter - offsetX * offsetX) / (2 * offsetX);
    const iy = Math.sqrt(Math.max(0.001, rOuter * rOuter - ix * ix));
    const outerAngle = Math.atan2(iy, ix);
    const innerAngle = Math.atan2(iy, ix + offsetX);

    const crescentShape = new THREE.Shape();
    crescentShape.absarc(0, 0, rOuter, -outerAngle, outerAngle, false);
    crescentShape.absarc(-offsetX, 0, rInner, innerAngle, -innerAngle, true);
    crescentShape.closePath();

    const moonGeo = new THREE.ExtrudeGeometry(crescentShape, {
      depth: 1.2,
      bevelEnabled: false,
      curveSegments: 36
    });
    moonGeo.center();
    const moonMesh = new THREE.Mesh(
      moonGeo,
      new THREE.MeshBasicMaterial({
        color: 0xfff3b8,
        transparent: true,
        opacity: 1.0,
        depthWrite: false,
        fog: false
      })
    );
    moonMesh.position.copy(moonPos);
    moonMesh.lookAt(0, 0, 0);
    moonMesh.rotateZ(0.28);
    moonMesh.renderOrder = -5;
    this.nightSkyGroup.add(moonMesh);
  }

  setNightMode(isNight) {
    this.isNight = !!isNight;
    if (this.isNight) {
      this.skyMat.uniforms.topColor.value.setHex(0x160a38);
      this.skyMat.uniforms.midColor.value.setHex(0x2f1a6b);
      this.skyMat.uniforms.bottomColor.value.setHex(0x502c94);
      this.scene.fog.color.setHex(0x28175e);

      this.hemiLight.color.setHex(0xd8ccff);
      this.hemiLight.groundColor.setHex(0x35226e);
      this.hemiLight.intensity = 0.72;

      this.dirLight.color.setHex(0xffe8c8);
      this.dirLight.intensity = 0.56;

      if (this.bgCloudMainMat) this.bgCloudMainMat.color.setHex(0x9b8ad6);
      if (this.bgCloudShadeMat) this.bgCloudShadeMat.color.setHex(0x6f5cb0);
      if (this.courseCloudMat) this.courseCloudMat.color.setHex(0xa595e0);
      if (this.courseCloudShadeMat) this.courseCloudShadeMat.color.setHex(0x6f5cb0);
      if (this.courseRimWallMat) this.courseRimWallMat.color.setHex(0xb5a6eb);
    } else {
      this.skyMat.uniforms.topColor.value.setHex(0x5ec8ff);
      this.skyMat.uniforms.midColor.value.setHex(0xcff2ff);
      this.skyMat.uniforms.bottomColor.value.setHex(0xffe6f2);
      this.scene.fog.color.setHex(0xd8f4ff);

      this.hemiLight.color.setHex(0xffffff);
      this.hemiLight.groundColor.setHex(0xffd4eb);
      this.hemiLight.intensity = 0.88;

      this.dirLight.color.setHex(0xfffdf5);
      this.dirLight.intensity = 0.78;

      if (this.bgCloudMainMat) this.bgCloudMainMat.color.setHex(0xffffff);
      if (this.bgCloudShadeMat) this.bgCloudShadeMat.color.setHex(0xedf6ff);
      if (this.courseCloudMat) this.courseCloudMat.color.setHex(0xffffff);
      if (this.courseCloudShadeMat) this.courseCloudShadeMat.color.setHex(0xebf4ff);
      if (this.courseRimWallMat) this.courseRimWallMat.color.setHex(0xf7fbff);

      for (const s of this.shootingStars) {
        this.scene.remove(s.group);
      }
      this.shootingStars = [];
    }
    if (this.nightSkyGroup) {
      this.nightSkyGroup.visible = this.isNight;
    }
  }

  _updateShootingStars(dt, centerPos) {
    this.shootingStarTimer -= dt;
    if (this.shootingStarTimer <= 0) {
      this.shootingStarTimer = 2.0 + Math.random() * 3.0;
      const flowDir = new THREE.Vector3(-0.80, -0.58, 0.12).normalize();
      const angleZ = Math.atan2(flowDir.y, flowDir.x);

      const group = new THREE.Group();
      const sx = centerPos.x + 15 + (Math.random() - 0.35) * 140;
      const sy = centerPos.y + 34 + Math.random() * 44;
      const sz = centerPos.z - 68 - Math.random() * 82;
      group.position.set(sx, sy, sz);

      const tailLen = 10.5;
      const tailMat = new THREE.MeshBasicMaterial({
        map: this.meteorTailTex,
        color: 0xfff3b0,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending
      });
      const tailMesh = new THREE.Mesh(new THREE.PlaneGeometry(tailLen, 0.78), tailMat);
      tailMesh.position.x = -tailLen * 0.48;
      group.add(tailMesh);

      const headMat = new THREE.SpriteMaterial({
        map: this.sparkGlowTex,
        color: 0xffffff,
        transparent: true,
        opacity: 1.0,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });
      const headSprite = new THREE.Sprite(headMat);
      headSprite.scale.setScalar(2.2);
      group.add(headSprite);

      group.rotation.z = angleZ;
      this.scene.add(group);

      const speed = 48;
      this.shootingStars.push({
        group,
        tailMat,
        headMat,
        vx: flowDir.x * speed,
        vy: flowDir.y * speed,
        vz: flowDir.z * speed,
        life: 0,
        maxLife: 1.05
      });
    }

    for (let i = this.shootingStars.length - 1; i >= 0; i--) {
      const s = this.shootingStars[i];
      s.life += dt;
      s.group.position.x += s.vx * dt;
      s.group.position.y += s.vy * dt;
      s.group.position.z += s.vz * dt;
      const t = s.life / s.maxLife;
      const alpha = t < 0.15 ? t / 0.15 : Math.max(0, 1 - (t - 0.15) / 0.85);
      s.tailMat.opacity = 0.95 * alpha;
      s.headMat.opacity = alpha;
      if (t >= 1) {
        this.scene.remove(s.group);
        this.shootingStars.splice(i, 1);
      }
    }
  }

  getIslandGroundHeightAt(x, z) {
    const corridorNorth = Math.exp(-Math.pow(x / 32.0, 2.0)) * (z < 14 ? 1.0 : 0.0);
    const corridorWest = Math.exp(-Math.pow(z / 22.0, 2.0)) * (x < 12 ? 1.0 : 0.0);
    const roadMask = THREE.MathUtils.clamp(1.0 - Math.max(corridorNorth, corridorWest), 0.0, 1.0);

    const smoothBump = (cx, cz, radius, height) => {
      const d = Math.hypot(x - cx, z - cz);
      if (d >= radius) return 0;
      const t = 1 - d / radius;
      return height * (t * t * (3 - 2 * t));
    };

    let h = 0;
    h += smoothBump(36, -24, 15, 3.6);
    h += smoothBump(28, 30, 18, 4.0);
    h += smoothBump(-28, 32, 16, 3.2);
    return h * roadMask;
  }

  _rockNoise(x, y, z) {
    const n1 = Math.sin(x * 2.13 + y * 1.71 + z * 2.57);
    const n2 = Math.cos(x * 3.77 - y * 2.91 + z * 1.83);
    return n1 * 0.6 + n2 * 0.4;
  }

  _createCraggyRockGeo(radius, detail = 1, yScale = 1.0, seed = 0, topFlatten = 1.0, maxLocalY = Infinity) {
    const geo = new THREE.IcosahedronGeometry(radius, detail);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      const qx = Math.round(vx * 1000) / 1000;
      const qy = Math.round(vy * 1000) / 1000;
      const qz = Math.round(vz * 1000) / 1000;
      const n = this._rockNoise(qx + seed, qy - seed * 0.7, qz + seed * 1.3);
      const scale = 1.0 + n * 0.24;
      const yFactor = vy > 0 ? yScale * topFlatten : yScale;
      const ny = Math.min(maxLocalY, vy * scale * yFactor);
      pos.setXYZ(i, vx * scale, ny, vz * scale);
    }
    geo.computeVertexNormals();
    return geo;
  }

  _buildIslandTerrainAndDecor() {
    const R = this.islandRadius;
    const rings = 30;
    const segs = 64;

    const grassTopMat = new THREE.MeshToonMaterial({ color: 0x57c966 });
    const grassEdgeMat = new THREE.MeshToonMaterial({ color: 0x3da84e });
    const soilMat = new THREE.MeshToonMaterial({ color: 0x9c7258 });
    const rockMatMain = new THREE.MeshToonMaterial({ color: 0x8d99ae, flatShading: true });
    const rockMatDark = new THREE.MeshToonMaterial({ color: 0x6f7b91, flatShading: true });
    const rockMatLight = new THREE.MeshToonMaterial({ color: 0xa3afc2, flatShading: true });

    const positions = [];
    const indices = [];
    positions.push(0, this.getIslandGroundHeightAt(0, 0), 0);

    for (let rIdx = 1; rIdx <= rings; rIdx++) {
      const r = (rIdx / rings) * R;
      for (let sIdx = 0; sIdx < segs; sIdx++) {
        const ang = (sIdx / segs) * Math.PI * 2;
        const x = Math.cos(ang) * r;
        const z = Math.sin(ang) * r;
        positions.push(x, this.getIslandGroundHeightAt(x, z), z);
      }
    }

    for (let sIdx = 0; sIdx < segs; sIdx++) {
      const next = (sIdx + 1) % segs;
      indices.push(0, 1 + next, 1 + sIdx);
    }
    for (let rIdx = 1; rIdx < rings; rIdx++) {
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

    const topGeo = new THREE.BufferGeometry();
    topGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    topGeo.setIndex(indices);
    topGeo.computeVertexNormals();
    this.scene.add(new THREE.Mesh(topGeo, grassTopMat));

    const rimMesh = new THREE.Mesh(
      new THREE.TorusGeometry(R - 0.35, 0.65, 10, 64),
      grassEdgeMat
    );
    rimMesh.rotation.x = Math.PI / 2;
    rimMesh.position.y = -0.68;
    this.scene.add(rimMesh);

    const soilMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(R - 0.3, R - 2.8, 3.6, 56),
      soilMat
    );
    soilMesh.position.y = -2.1;
    this.scene.add(soilMesh);

    const coreRock = new THREE.Mesh(
      this._createCraggyRockGeo(R * 0.88, 1, 0.32, 2.2, 0.3, 0),
      rockMatMain
    );
    coreRock.position.y = -3.6;
    this.scene.add(coreRock);

    for (let i = 0; i < 18; i++) {
      const ang = (i / 18) * Math.PI * 2 + (i % 2) * 0.1;
      const dist = R * 0.72 + (i % 3) * 3.2;
      const size = 9.5 + (i % 3) * 2.4;
      const py = -3.8 - (i % 2) * 1.4;
      const geo = this._createCraggyRockGeo(size, 0, 0.65, i * 2.7, 0.45, 1.2);
      const mat = i % 3 === 0 ? rockMatLight : (i % 2 === 0 ? rockMatMain : rockMatDark);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(Math.cos(ang) * dist, py, Math.sin(ang) * dist);
      mesh.rotation.y = ang;
      this.scene.add(mesh);
    }

    const midRock = new THREE.Mesh(
      this._createCraggyRockGeo(R * 0.62, 1, 0.45, 5.1, 0.4, 0),
      rockMatDark
    );
    midRock.position.set(1.5, -11.5, -1.0);
    this.scene.add(midRock);

    const tipRock = new THREE.Mesh(
      this._createCraggyRockGeo(R * 0.32, 0, 0.72, 9.4, 0.5, 4.0),
      rockMatDark
    );
    tipRock.position.set(-1.0, -22.5, 0.8);
    this.scene.add(tipRock);

    const trunkMat = new THREE.MeshToonMaterial({ color: 0x875638 });
    const canopyMatA = new THREE.MeshToonMaterial({ color: 0x35ab4f });
    const canopyMatB = new THREE.MeshToonMaterial({ color: 0x56cf68 });
    const puffGeo = new THREE.SphereGeometry(1, 12, 10);

    const treeSpots = [
      { x: 38, z: -26, s: 1.25 },
      { x: 36, z: 26, s: 1.35 },
      { x: -34, z: 36, s: 1.2 }
    ];
    for (const t of treeSpots) {
      const gy = this.getIslandGroundHeightAt(t.x, t.z);
      const s = t.s;
      const g = new THREE.Group();
      g.position.set(t.x, gy, t.z);
      this.scene.add(g);

      const trunkH = 9.0 * s;
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(1.1 * s, 1.75 * s, trunkH, 10), trunkMat);
      trunk.position.y = trunkH * 0.5 - 0.3;
      g.add(trunk);

      const canopyY = trunkH + 1.0 * s;
      const cMain = new THREE.Mesh(puffGeo, canopyMatA);
      cMain.position.y = canopyY;
      cMain.scale.set(5.0 * s, 3.8 * s, 5.0 * s);
      g.add(cMain);

      const cTop = new THREE.Mesh(puffGeo, canopyMatB);
      cTop.position.set(-1.2 * s, canopyY + 2.0 * s, 0.8 * s);
      cTop.scale.set(3.4 * s, 2.8 * s, 3.4 * s);
      g.add(cTop);

      this.staticColliders.push({
        kind: 'cylinder',
        x: t.x,
        z: t.z,
        yMin: gy - 1.0,
        yMax: gy + trunkH,
        r: 1.6 * s
      });
    }

    const stemMat = new THREE.MeshToonMaterial({ color: 0x45b557 });
    const petalGeo = new THREE.SphereGeometry(0.6, 8, 6);
    const centerGeo = new THREE.SphereGeometry(0.52, 8, 6);
    const centerMat = new THREE.MeshToonMaterial({ color: 0xffe04d });
    const flowerMats = [0xff5c97, 0xffcf33, 0x4ec3ff, 0xc48aff].map(
      (c) => new THREE.MeshToonMaterial({ color: c })
    );
    const flowerSpots = [
      { x: 30, z: -40, s: 1.4 },
      { x: 44, z: 4, s: 1.5 },
      { x: 22, z: 44, s: 1.35 },
      { x: -24, z: 24, s: 1.3 }
    ];
    flowerSpots.forEach((f, idx) => {
      const gy = this.getIslandGroundHeightAt(f.x, f.z);
      const s = f.s;
      const h = 2.2 * s;
      const fg = new THREE.Group();
      fg.position.set(f.x, gy, f.z);
      this.scene.add(fg);

      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * s, 0.22 * s, h, 8), stemMat);
      stem.position.y = h * 0.5;
      fg.add(stem);

      const head = new THREE.Group();
      head.position.y = h;
      fg.add(head);

      const pMat = flowerMats[idx % flowerMats.length];
      for (let p = 0; p < 5; p++) {
        const ang = (p / 5) * Math.PI * 2;
        const petal = new THREE.Mesh(petalGeo, pMat);
        petal.position.set(Math.cos(ang) * 0.72 * s, 0, Math.sin(ang) * 0.72 * s);
        petal.scale.set(1.1 * s, 0.34 * s, 1.1 * s);
        head.add(petal);
      }
      const center = new THREE.Mesh(centerGeo, centerMat);
      center.scale.set(1.0 * s, 0.52 * s, 1.0 * s);
      center.position.y = 0.08 * s;
      head.add(center);
    });
  }

  _buildCourse() {
    const upVec = new THREE.Vector3(0, 1, 0);
    const nodes = [];
    let s = 0;

    const pushNode = (p, T, halfWidth, style, opts = {}) => {
      const tangent = T.clone().normalize();
      const B = new THREE.Vector3().crossVectors(tangent, upVec);
      if (B.lengthSq() < 0.0001) B.set(1, 0, 0);
      else B.normalize();
      const N = new THREE.Vector3().crossVectors(B, tangent).normalize();

      nodes.push({
        s,
        pos: p.clone(),
        T: tangent,
        N,
        B,
        halfWidth,
        style,
        cloudRef: opts.cloudRef || null,
        gapIndex: typeof opts.gapIndex === 'number' ? opts.gapIndex : -1
      });
    };

    const appendSegmentPoints = (pts, halfWidth, style, stepLen = 1.6, opts = {}) => {
      const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.5);
      const len = curve.getLength();
      const count = Math.max(2, Math.round(len / stepLen));
      let prevP = curve.getPointAt(0);
      for (let i = 0; i <= count; i++) {
        const t = i / count;
        const p = curve.getPointAt(t);
        const T = curve.getTangentAt(t);
        if (i > 0) {
          s += p.distanceTo(prevP);
        }
        prevP = p;
        if (i === 0 && nodes.length > 0 && nodes[nodes.length - 1].pos.distanceTo(p) < 0.25) {
          continue;
        }
        pushNode(p, T, halfWidth, style, opts);
      }
    };

    const appendLine = (p0, p1, halfWidth, style, stepLen = 1.6, opts = {}) => {
      const dist = p0.distanceTo(p1);
      const count = Math.max(2, Math.round(dist / stepLen));
      const T = new THREE.Vector3().subVectors(p1, p0).normalize();
      for (let i = 0; i <= count; i++) {
        const t = i / count;
        const p = new THREE.Vector3().lerpVectors(p0, p1, t);
        if (i === 0 && nodes.length > 0 && nodes[nodes.length - 1].pos.distanceTo(p) < 0.25) {
          continue;
        }
        if (i > 0) {
          s += dist / count;
        }
        pushNode(p, T, halfWidth, style, opts);
      }
    };

    const addCloudPlatform = (x, topY, z, radius, entryPos, exitPos, thickness = 4.6) => {
      const entryAngle = Math.atan2(entryPos.z - z, entryPos.x - x);
      const exitAngle = Math.atan2(exitPos.z - z, exitPos.x - x);
      const cp = {
        index: this.cloudPlatforms.length,
        center: new THREE.Vector3(x, topY, z),
        topY,
        radius,
        thickness,
        entryAngle,
        exitAngle,
        visited: false,
        markerGroup: null,
        rimColliders: []
      };
      this.cloudPlatforms.push(cp);
      return cp;
    };

    // 1. 巨人島スタート直線（北向き: z = 0 -> -58）
    this.startS = 0;
    appendLine(
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0, -58.0),
      22.0,
      'island_road',
      1.6
    );

    // 2. 第1の虹の橋（上り坂で雲A y=22.0 へ）
    const cloudAEntry = new THREE.Vector3(84, 22.0, -36.5);
    const cloudAExit = new THREE.Vector3(84, 22.0, -7.5);
    const cloudA = addCloudPlatform(84, 22.0, -22.0, 18.0, cloudAEntry, cloudAExit);
    const r1Pts = [
      new THREE.Vector3(0, 0.07, -58.2),
      new THREE.Vector3(0, 3.0, -74.0),
      new THREE.Vector3(22, 9.8, -95.0),
      new THREE.Vector3(56, 16.4, -86.0),
      new THREE.Vector3(80, 20.9, -56.0),
      new THREE.Vector3(84, 22.07, -36.5)
    ];
    appendSegmentPoints(r1Pts, 12.0, 'rainbow', 1.6);

    appendLine(cloudAEntry, cloudA.center, 15.0, 'cloud_pad', 1.6, { cloudRef: cloudA });
    appendLine(cloudA.center, cloudAExit, 15.0, 'cloud_pad', 1.6, { cloudRef: cloudA });

    // 3. 第2の虹の橋（下り坂で雲B y=8.0 へ）
    const cloudBEntry = new THREE.Vector3(72, 8.0, 37.0);
    const cloudBExit = new THREE.Vector3(53, 8.0, 61.0);
    const cloudB = addCloudPlatform(64, 8.0, 50.0, 18.0, cloudBEntry, cloudBExit);
    const r2Pts = [
      new THREE.Vector3(84, 22.07, -7.5),
      new THREE.Vector3(85, 17.5, 9.0),
      new THREE.Vector3(80, 12.2, 24.0),
      new THREE.Vector3(72, 8.07, 37.0)
    ];
    appendSegmentPoints(r2Pts, 12.0, 'rainbow', 1.6);

    appendLine(cloudBEntry, cloudB.center, 15.0, 'cloud_pad', 1.6, { cloudRef: cloudB });
    appendLine(cloudB.center, cloudBExit, 15.0, 'cloud_pad', 1.6, { cloudRef: cloudB });

    // 4. 大ジャンプ必須の離れた雲ギャップ①（雲B -> 高い雲C y=15.0）
    const cloudCEntry = new THREE.Vector3(41, 15.0, 71.0);
    const cloudCExit = new THREE.Vector3(14.0, 15.0, 86.0);
    const cloudC = addCloudPlatform(28, 15.0, 80.0, 18.0, cloudCEntry, cloudCExit);

    const gap1StartS = s;
    const gap1Start = cloudBExit.clone();
    const gap1End = cloudCEntry.clone();
    appendLine(gap1Start, gap1End, 13.0, 'gap', 1.6, { gapIndex: 0 });
    const gap1EndS = s;
    this.gapRanges.push({
      index: 0,
      startS: gap1StartS,
      endS: gap1EndS,
      startPos: gap1Start.clone(),
      endPos: gap1End.clone(),
      peakBoost: 9.8
    });

    appendLine(cloudCEntry, cloudC.center, 15.0, 'cloud_pad', 1.6, { cloudRef: cloudC });
    appendLine(cloudC.center, cloudCExit, 15.0, 'cloud_pad', 1.6, { cloudRef: cloudC });

    // 5. 第3の虹の橋（上り坂で雲D y=23.0 へ）
    const cloudDEntry = new THREE.Vector3(-19.5, 23.0, 89.0);
    const cloudDExit = new THREE.Vector3(-48.5, 23.0, 83.0);
    const cloudD = addCloudPlatform(-34, 23.0, 86.0, 18.0, cloudDEntry, cloudDExit);
    const r3Pts = [
      new THREE.Vector3(14.0, 15.07, 86.0),
      new THREE.Vector3(-2.0, 19.2, 91.5),
      new THREE.Vector3(-19.5, 23.07, 89.0)
    ];
    appendSegmentPoints(r3Pts, 12.0, 'rainbow', 1.6);

    appendLine(cloudDEntry, cloudD.center, 15.0, 'cloud_pad', 1.6, { cloudRef: cloudD });
    appendLine(cloudD.center, cloudDExit, 15.0, 'cloud_pad', 1.6, { cloudRef: cloudD });

    // 6. 大ジャンプ必須の離れた雲ギャップ②（雲D -> 大回り手前の雲E y=16.0 へダイブジャンプ）
    const cloudEEntry = new THREE.Vector3(-63.0, 16.0, 79.0);
    const cloudEExit = new THREE.Vector3(-85.8, 16.0, 59.1);
    const cloudE = addCloudPlatform(-75, 16.0, 70.0, 18.0, cloudEEntry, cloudEExit);

    const gap2StartS = s;
    const gap2Start = cloudDExit.clone();
    const gap2End = cloudEEntry.clone();
    appendLine(gap2Start, gap2End, 13.0, 'gap', 1.6, { gapIndex: 1 });
    const gap2EndS = s;
    this.gapRanges.push({
      index: 1,
      startS: gap2StartS,
      endS: gap2EndS,
      startPos: gap2Start.clone(),
      endPos: gap2End.clone(),
      peakBoost: 8.0
    });

    appendLine(cloudEEntry, cloudE.center, 15.0, 'cloud_pad', 1.6, { cloudRef: cloudE });
    appendLine(cloudE.center, cloudEExit, 15.0, 'cloud_pad', 1.6, { cloudRef: cloudE });

    // 7. 第4の虹の橋（曲率半径 R=36m の大回り時計回り円弧でなだらかに巨人島西端へ降りる）
    const r4Pts = [
      new THREE.Vector3(-85.8, 16.07, 59.1),
      new THREE.Vector3(-93.1, 12.8, 44.7),
      new THREE.Vector3(-93.4, 9.6, 28.5),
      new THREE.Vector3(-86.6, 6.4, 13.8),
      new THREE.Vector3(-74.0, 3.2, 3.6),
      new THREE.Vector3(-58.2, 0.07, 0.0)
    ];
    appendSegmentPoints(r4Pts, 12.0, 'rainbow', 1.6);

    // 8. 巨人島西端 → ゴールライン（x = -26, z = 0）
    this.preGoalIslandS = s;
    appendLine(
      new THREE.Vector3(-58.0, 0, 0),
      new THREE.Vector3(-26, 0, 0),
      15.0,
      'island_road',
      1.6
    );
    this.goalS = s;
    this.goalLinePos.set(-26, 0, 0);
    this.goalForward.set(1, 0, 0);

    // ゴールライン通過後の余韻エリア
    appendLine(
      new THREE.Vector3(-26, 0, 0),
      new THREE.Vector3(-4, 0, 0),
      15.0,
      'island_road',
      1.6
    );

    this.nodes = nodes;
    this.totalCourseLength = s;
  }

  _buildEffTable() {
    this.effSAtNode = new Array(this.nodes.length);
    if (this.nodes.length === 0) return;

    this.effSAtNode[0] = 0;
    for (let i = 0; i < this.nodes.length - 1; i++) {
      const a = this.nodes[i];
      const b = this.nodes[i + 1];
      const ds = Math.max(0.0001, b.s - a.s);
      const isGap = a.style === 'gap' || b.style === 'gap';
      const slope = (b.pos.y - a.pos.y) / ds;

      let speedFactor = 1.0;
      if (!isGap && slope > 0.05) {
        // 上り坂では少しゆっくりになる（急な坂ほど減速、下り坂は 1.0 のまま）
        speedFactor = THREE.MathUtils.clamp(1.0 - (slope - 0.05) * 1.45, 0.52, 1.0);
      }
      this.effSAtNode[i + 1] = this.effSAtNode[i] + ds / speedFactor;
    }
  }

  _getEffAtS(s) {
    if (this.nodes.length === 0) return 0;
    if (s <= this.nodes[0].s) return this.effSAtNode[0];
    const lastIdx = this.nodes.length - 1;
    if (s >= this.nodes[lastIdx].s) return this.effSAtNode[lastIdx];

    let lo = 0;
    let hi = lastIdx;
    while (lo + 1 < hi) {
      const mid = (lo + hi) >> 1;
      if (this.nodes[mid].s <= s) lo = mid;
      else hi = mid;
    }
    const a = this.nodes[lo];
    const b = this.nodes[hi];
    const t = THREE.MathUtils.clamp((s - a.s) / Math.max(0.0001, b.s - a.s), 0, 1);
    return THREE.MathUtils.lerp(this.effSAtNode[lo], this.effSAtNode[hi], t);
  }

  _getSAtEff(eff) {
    if (this.nodes.length === 0) return 0;
    if (eff <= this.effSAtNode[0]) return this.nodes[0].s;
    const lastIdx = this.nodes.length - 1;
    if (eff >= this.effSAtNode[lastIdx]) return this.nodes[lastIdx].s;

    let lo = 0;
    let hi = lastIdx;
    while (lo + 1 < hi) {
      const mid = (lo + hi) >> 1;
      if (this.effSAtNode[mid] <= eff) lo = mid;
      else hi = mid;
    }
    const eA = this.effSAtNode[lo];
    const eB = this.effSAtNode[hi];
    const t = THREE.MathUtils.clamp((eff - eA) / Math.max(0.0001, eB - eA), 0, 1);
    return THREE.MathUtils.lerp(this.nodes[lo].s, this.nodes[hi].s, t);
  }

  _createRainbowMaterial() {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');

    const stripes = [
      '#ffffff',
      '#ff708d',
      '#ffa84c',
      '#ffe152',
      '#6fe37e',
      '#57d2ff',
      '#6d94ff',
      '#b87dff',
      '#ffffff'
    ];
    const weights = [0.45, 1, 1, 1, 1, 1, 1, 1, 0.45];
    const totalWeight = weights.reduce((a, b) => a + b, 0);

    let x = 0;
    for (let i = 0; i < stripes.length; i++) {
      const w = (weights[i] / totalWeight) * canvas.width;
      ctx.fillStyle = stripes[i];
      ctx.fillRect(x, 0, w + 1, canvas.height);
      x += w;
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    return new THREE.MeshToonMaterial({
      map: tex
    });
  }

  _angleDiff(a, b) {
    return Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  }

  _buildCourseVisuals() {
    const rainbowMat = this._createRainbowMaterial();
    const thickness = 0.65;

    let i = 0;
    while (i < this.nodes.length - 1) {
      if (this.nodes[i].style !== 'rainbow') {
        i++;
        continue;
      }
      let j = i;
      while (j < this.nodes.length - 1 && this.nodes[j].style === 'rainbow') {
        j++;
      }
      const endIdx = Math.min(this.nodes.length - 1, j);
      const segCount = endIdx - i;
      if (segCount <= 0) {
        i++;
        continue;
      }

      const positions = [];
      const uvs = [];
      const indices = [];
      let vOffset = 0;

      const addStrip = (stripKind) => {
        const base = vOffset;
        for (let k = i; k <= endIdx; k++) {
          const n = this.nodes[k];
          const hw = n.halfWidth;
          const tU = (k - i) / segCount;

          const pLTop = n.pos.clone().addScaledVector(n.B, -hw);
          const pRTop = n.pos.clone().addScaledVector(n.B, hw);
          const pLBot = pLTop.clone().addScaledVector(n.N, -thickness);
          const pRBot = pRTop.clone().addScaledVector(n.N, -thickness);

          if (stripKind === 'top') {
            positions.push(pLTop.x, pLTop.y, pLTop.z, pRTop.x, pRTop.y, pRTop.z);
            uvs.push(0, tU, 1, tU);
          } else if (stripKind === 'bottom') {
            positions.push(pLBot.x, pLBot.y, pLBot.z, pRBot.x, pRBot.y, pRBot.z);
            uvs.push(0, tU, 1, tU);
          } else if (stripKind === 'left') {
            positions.push(pLTop.x, pLTop.y, pLTop.z, pLBot.x, pLBot.y, pLBot.z);
            uvs.push(0.04, tU, 0.04, tU);
          } else {
            positions.push(pRTop.x, pRTop.y, pRTop.z, pRBot.x, pRBot.y, pRBot.z);
            uvs.push(0.96, tU, 0.96, tU);
          }
          vOffset += 2;
        }

        for (let k = 0; k < segCount; k++) {
          const a = base + k * 2;
          const b = a + 1;
          const c = a + 2;
          const d = a + 3;
          if (stripKind === 'top' || stripKind === 'right') {
            indices.push(a, b, c, b, d, c);
          } else {
            indices.push(a, c, b, b, c, d);
          }
        }
      };

      addStrip('top');
      addStrip('bottom');
      addStrip('left');
      addStrip('right');

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      this.scene.add(new THREE.Mesh(geo, rainbowMat));

      this.rainbowSegments.push({ startIdx: i, endIdx });
      i = j + 1;
    }

    const puffGeo = new THREE.SphereGeometry(1, 20, 14);
    this.courseCloudMat = new THREE.MeshToonMaterial({ color: 0xffffff });
    this.courseCloudShadeMat = new THREE.MeshToonMaterial({ color: 0xebf4ff });
    this.courseRimWallMat = new THREE.MeshToonMaterial({ color: 0xf7fbff });
    const cloudMat = this.courseCloudMat;
    const cloudShadeMat = this.courseCloudShadeMat;
    const rimWallMat = this.courseRimWallMat;

    for (const cp of this.cloudPlatforms) {
      const g = new THREE.Group();
      g.position.set(cp.center.x, cp.topY, cp.center.z);
      this.scene.add(g);

      const topDisc = new THREE.Mesh(
        new THREE.CylinderGeometry(cp.radius, cp.radius * 0.94, 2.2, 40),
        cloudMat
      );
      topDisc.position.y = -1.1;
      g.add(topDisc);

      const belly = new THREE.Mesh(puffGeo, cloudShadeMat);
      belly.position.y = -2.0;
      belly.scale.set(cp.radius * 0.9, cp.thickness * 0.65, cp.radius * 0.9);
      g.add(belly);

      const rimCount = 14;
      for (let k = 0; k < rimCount; k++) {
        const ang = (k / rimCount) * Math.PI * 2;
        const puff = new THREE.Mesh(puffGeo, k % 2 === 0 ? cloudMat : cloudShadeMat);
        puff.position.set(
          Math.cos(ang) * (cp.radius - 4.2),
          -1.5,
          Math.sin(ang) * (cp.radius - 4.2)
        );
        puff.scale.set(4.1, cp.thickness * 0.44, 4.1);
        g.add(puff);
      }

      const guardCount = 24;
      for (let k = 0; k < guardCount; k++) {
        const ang = (k / guardCount) * Math.PI * 2;
        const nearEntry = this._angleDiff(ang, cp.entryAngle) < 0.72;
        const nearExit = this._angleDiff(ang, cp.exitAngle) < 0.72;
        if (nearEntry || nearExit) continue;

        const gx = Math.cos(ang) * (cp.radius - 0.9);
        const gz = Math.sin(ang) * (cp.radius - 0.9);
        const guardPuff = new THREE.Mesh(puffGeo, rimWallMat);
        guardPuff.position.set(gx, 0.35, gz);
        guardPuff.scale.set(1.55, 1.05, 1.55);
        g.add(guardPuff);

        cp.rimColliders.push({
          x: cp.center.x + gx,
          z: cp.center.z + gz,
          yMin: cp.topY - 0.5,
          yMax: cp.topY + 1.45,
          r: 1.45
        });
      }
    }
  }

  _buildStartAndGoalGates() {
    const goalGate = new THREE.Group();
    goalGate.position.set(this.goalLinePos.x, 0, this.goalLinePos.z);
    goalGate.rotation.y = Math.PI / 2;
    this.scene.add(goalGate);

    const poleMat = new THREE.MeshToonMaterial({ color: 0xffd166 });
    const poleGeo = new THREE.CylinderGeometry(0.45, 0.55, 25.0, 12);
    const poleL = new THREE.Mesh(poleGeo, poleMat);
    poleL.position.set(-16.0, 12.5, 0);
    goalGate.add(poleL);

    const poleR = new THREE.Mesh(poleGeo, poleMat);
    poleR.position.set(16.0, 12.5, 0);
    goalGate.add(poleR);

    const bannerCanvas = document.createElement('canvas');
    bannerCanvas.width = 512;
    bannerCanvas.height = 128;
    const bCtx = bannerCanvas.getContext('2d');
    const sq = 32;
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 16; x++) {
        bCtx.fillStyle = (x + y) % 2 === 0 ? '#ffffff' : '#ff6b9d';
        bCtx.fillRect(x * sq, y * sq, sq, sq);
      }
    }
    bCtx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    bCtx.fillRect(140, 22, 232, 84);
    bCtx.fillStyle = '#e04274';
    bCtx.font = '900 56px sans-serif';
    bCtx.textAlign = 'center';
    bCtx.textBaseline = 'middle';
    bCtx.fillText('GOAL!', 256, 66);

    const bannerTex = new THREE.CanvasTexture(bannerCanvas);
    bannerTex.encoding = THREE.sRGBEncoding;
    const banner = new THREE.Mesh(
      new THREE.BoxGeometry(33.0, 4.4, 0.5),
      new THREE.MeshBasicMaterial({ map: bannerTex })
    );
    banner.position.set(0, 23.8, 0);
    goalGate.add(banner);

    const lineCanvas = document.createElement('canvas');
    lineCanvas.width = 512;
    lineCanvas.height = 64;
    const lCtx = lineCanvas.getContext('2d');
    for (let y = 0; y < 2; y++) {
      for (let x = 0; x < 16; x++) {
        lCtx.fillStyle = (x + y) % 2 === 0 ? '#ffffff' : '#3a2b35';
        lCtx.fillRect(x * 32, y * 32, 32, 32);
      }
    }
    const lineTex = new THREE.CanvasTexture(lineCanvas);
    lineTex.encoding = THREE.sRGBEncoding;
    const goalFloorLine = new THREE.Mesh(
      new THREE.PlaneGeometry(32.0, 2.8),
      new THREE.MeshBasicMaterial({ map: lineTex })
    );
    goalFloorLine.rotation.x = -Math.PI / 2;
    goalFloorLine.position.set(0, 0.08, 0);
    goalGate.add(goalFloorLine);
  }

  _buildRacers() {
    // 移動速度は通常まいまい（10.5 m/s）と同程度。必ずデカ赤が1位ゴール
    const specs = [
      {
        id: 'red',
        colorHex: '#f23b3b',
        cheekColor: 'rgba(255, 130, 150, 0.45)',
        outlineColor: 0x3b0d0c,
        mouthInnerColor: '#4a0b0b',
        mouthTongueColor: '#8f1d1d',
        startS: 11.5,
        startU: 0.0,
        laneU: 0.0,
        finishTime: 50.5,
        pacePower: 1.16,
        goalStopX: 14.0,
        goalStopZ: 0.0
      },
      {
        id: 'cyan',
        colorHex: '#59c7ff',
        cheekColor: 'rgba(255, 155, 195, 0.52)',
        outlineColor: 0x103652,
        mouthInnerColor: '#1f4e78',
        mouthTongueColor: '#4992cc',
        startS: 31.5,
        startU: -12.0,
        laneU: -8.6,
        finishTime: 52.2,
        pacePower: 0.85,
        goalStopX: -2.0,
        goalStopZ: -32.0
      },
      {
        id: 'pink',
        colorHex: '#ff82b8',
        cheekColor: 'rgba(255, 206, 228, 0.72)',
        outlineColor: 0x470f28,
        mouthInnerColor: '#7a1941',
        mouthTongueColor: '#e04884',
        startS: 31.5,
        startU: 12.0,
        laneU: 8.6,
        finishTime: 53.8,
        pacePower: 0.94,
        goalStopX: -2.0,
        goalStopZ: 32.0
      },
      {
        id: 'yellow',
        colorHex: '#ffd32c',
        cheekColor: 'rgba(255, 128, 96, 0.52)',
        outlineColor: 0x452805,
        mouthInnerColor: '#8f251b',
        mouthTongueColor: '#d9483b',
        startS: 11.5,
        startU: -21.0,
        laneU: -5.0,
        finishTime: 55.5,
        pacePower: 1.00,
        goalStopX: 22.0,
        goalStopZ: -25.0
      },
      {
        id: 'purple',
        colorHex: '#9954ff',
        cheekColor: 'rgba(255, 130, 195, 0.48)',
        outlineColor: 0x290c42,
        mouthInnerColor: '#47126b',
        mouthTongueColor: '#8b32b8',
        startS: 11.5,
        startU: 21.0,
        laneU: 5.0,
        finishTime: 57.8,
        pacePower: 1.08,
        goalStopX: 22.0,
        goalStopZ: 25.0
      }
    ];

    for (const sp of specs) {
      const mob = new GiantMaimai(this.scene, {
        colorHex: sp.colorHex,
        cheekColor: sp.cheekColor,
        outlineColor: sp.outlineColor,
        mouthInnerColor: sp.mouthInnerColor,
        mouthTongueColor: sp.mouthTongueColor,
        startPos: new THREE.Vector3(sp.startU, 9.6, -sp.startS),
        yaw: Math.PI
      });
      const racer = {
        ...sp,
        mob,
        trackS: sp.startS,
        finished: false,
        inGapPrev: false
      };
      this.racers.push(racer);
      this.racersByMob.set(mob, racer);
    }
  }

  sampleAtS(s) {
    if (this.nodes.length === 0) return null;
    if (s <= this.nodes[0].s) {
      const n = this.nodes[0];
      return {
        pos: n.pos.clone(),
        T: n.T.clone(),
        N: n.N.clone(),
        B: n.B.clone(),
        halfWidth: n.halfWidth,
        style: n.style,
        gapIndex: n.gapIndex
      };
    }
    const last = this.nodes[this.nodes.length - 1];
    if (s >= last.s) {
      return {
        pos: last.pos.clone(),
        T: last.T.clone(),
        N: last.N.clone(),
        B: last.B.clone(),
        halfWidth: last.halfWidth,
        style: last.style,
        gapIndex: last.gapIndex
      };
    }

    let lo = 0;
    let hi = this.nodes.length - 1;
    while (lo + 1 < hi) {
      const mid = (lo + hi) >> 1;
      if (this.nodes[mid].s <= s) lo = mid;
      else hi = mid;
    }

    const a = this.nodes[lo];
    const b = this.nodes[hi];
    const span = Math.max(0.0001, b.s - a.s);
    const t = THREE.MathUtils.clamp((s - a.s) / span, 0, 1);

    const pos = new THREE.Vector3().lerpVectors(a.pos, b.pos, t);
    const T = new THREE.Vector3().lerpVectors(a.T, b.T, t).normalize();
    const N = new THREE.Vector3().lerpVectors(a.N, b.N, t).normalize();
    const B = new THREE.Vector3().crossVectors(T, N).normalize();
    N.crossVectors(B, T).normalize();

    return {
      pos,
      T,
      N,
      B,
      halfWidth: THREE.MathUtils.lerp(a.halfWidth, b.halfWidth, t),
      style: t < 0.5 ? a.style : b.style,
      gapIndex: t < 0.5 ? a.gapIndex : b.gapIndex
    };
  }

  _syncMobAppearance(mob, dt, groundY, groundNormal, showShadow, extraY, isCharging) {
    if (isCharging) {
      mob.squashY = THREE.MathUtils.lerp(mob.squashY, 0.72, Math.min(1, dt * 6.5));
      mob.squashVel = 0;
      mob.setExpression('land', 0.12);
    } else {
      const k = 58;
      const damp = 8.5;
      const force = (1.0 - mob.squashY) * k - mob.squashVel * damp;
      mob.squashVel += force * dt;
      mob.squashY += mob.squashVel * dt;
      mob.squashY = THREE.MathUtils.clamp(mob.squashY, 0.65, 1.32);

      if (mob.exprTimer > 0) {
        mob.exprTimer -= dt;
        if (mob.exprTimer <= 0) {
          mob.setExpression('normal');
        }
      }
    }

    mob.blinkTimer -= dt;
    if (mob.blinkTimer <= 0) {
      mob.isBlinking = !mob.isBlinking;
      mob.blinkTimer = mob.isBlinking ? 0.24 : (3.6 + Math.random() * 4.2);
      mob._drawFace(mob.expression, mob.isBlinking);
    }

    const xzScale = 1 / Math.sqrt(mob.squashY);
    mob.bodyPivot.scale.set(xzScale, mob.squashY, xzScale);
    const bottomOffset = (mob.squashY - 1.0) * mob.radius * 0.65;
    mob.group.position.set(mob.position.x, mob.position.y + bottomOffset, mob.position.z);
    mob.rollHolder.quaternion.copy(mob.rollQuat);

    if (showShadow && extraY < 26) {
      mob.dropShadow.visible = true;
      mob.dropShadow.position.set(mob.position.x, groundY + 0.08, mob.position.z);
      mob.dropShadow.quaternion.setFromUnitVectors(this._tmpZAxis, groundNormal);
      const sc = Math.max(0.45, 1.0 - extraY * 0.02);
      mob.dropShadow.scale.set(sc, sc, 1);
      mob.dropShadow.material.opacity = Math.max(0.06, 0.28 - extraY * 0.008);
    } else {
      mob.dropShadow.visible = false;
    }
  }

  _positionRacerAt(racer, s, u, dt, extraY = 0, isCharging = false) {
    const sample = this.sampleAtS(s);
    if (!sample) return;

    const mob = racer.mob;
    mob.prevPos.copy(mob.position);

    const clampedU = THREE.MathUtils.clamp(u, -Math.max(4, sample.halfWidth - 1.5), Math.max(4, sample.halfWidth - 1.5));
    const targetX = sample.pos.x + sample.B.x * clampedU;
    const targetZ = sample.pos.z + sample.B.z * clampedU;
    const targetY = sample.pos.y + mob.radius + extraY;

    mob.position.set(targetX, targetY, targetZ);
    mob.deltaPos.subVectors(mob.position, mob.prevPos);

    const moveDx = mob.deltaPos.x;
    const moveDz = mob.deltaPos.z;
    const horizStep = Math.hypot(moveDx, moveDz);

    if (horizStep > 0.002) {
      mob.facingYaw = Math.atan2(moveDx, moveDz);
      if (extraY <= 0.2) {
        this._tmpVec1.set(moveDx, 0, moveDz).normalize();
        this._tmpVec2.crossVectors(this._tmpAxisY, this._tmpVec1).normalize();
        const angle = horizStep / mob.radius;
        this._tmpQuat.setFromAxisAngle(this._tmpVec2, angle);
        mob.rollQuat.premultiply(this._tmpQuat).normalize();
      } else {
        this._tmpQuat.setFromAxisAngle(this._tmpAxisY, mob.facingYaw);
        mob.rollQuat.slerp(this._tmpQuat, Math.min(1, dt * 6));
      }
    } else {
      const lookYaw = Math.atan2(sample.T.x, sample.T.z);
      mob.facingYaw = lookYaw;
      this._tmpQuat.setFromAxisAngle(this._tmpAxisY, mob.facingYaw);
      mob.rollQuat.slerp(this._tmpQuat, Math.min(1, dt * 6));
    }

    this._syncMobAppearance(mob, dt, sample.pos.y, sample.N, sample.style !== 'gap', extraY, isCharging);
  }

  _positionRacerAtWorld(racer, wx, wz, dt, extraY = 0) {
    const mob = racer.mob;
    mob.prevPos.copy(mob.position);

    const groundY = this.getIslandGroundHeightAt(wx, wz);
    mob.position.set(wx, groundY + mob.radius + extraY, wz);
    mob.deltaPos.subVectors(mob.position, mob.prevPos);

    const moveDx = mob.deltaPos.x;
    const moveDz = mob.deltaPos.z;
    const horizStep = Math.hypot(moveDx, moveDz);

    if (horizStep > 0.002) {
      mob.facingYaw = Math.atan2(moveDx, moveDz);
      if (extraY <= 0.2) {
        this._tmpVec1.set(moveDx, 0, moveDz).normalize();
        this._tmpVec2.crossVectors(this._tmpAxisY, this._tmpVec1).normalize();
        const angle = horizStep / mob.radius;
        this._tmpQuat.setFromAxisAngle(this._tmpVec2, angle);
        mob.rollQuat.premultiply(this._tmpQuat).normalize();
      } else {
        this._tmpQuat.setFromAxisAngle(this._tmpAxisY, mob.facingYaw);
        mob.rollQuat.slerp(this._tmpQuat, Math.min(1, dt * 6));
      }
    } else {
      // ゴール側（西向き -X）を向いて喜ぶ
      mob.facingYaw = -Math.PI * 0.5;
      this._tmpQuat.setFromAxisAngle(this._tmpAxisY, mob.facingYaw);
      mob.rollQuat.slerp(this._tmpQuat, Math.min(1, dt * 6));
    }

    this._tmpNormal.set(0, 1, 0);
    this._syncMobAppearance(mob, dt, groundY, this._tmpNormal, true, extraY, false);
  }

  startNewRun(player) {
    this.runState = 'intro_dialogue';
    this.stateTimer = 0;
    this.raceElapsed = 0;
    this.countdownStep = 0;
    this.playerProgressS = 0;
    this.playerBestRank = 6;
    this.finalRank = 6;
    this.finishedMobCount = 0;
    this.ridingRacer = null;
    this.camLookTargetInit = false;
    this.needCloudToastCooldown = 0;

    for (const cp of this.cloudPlatforms) {
      cp.visited = false;
    }

    const startNode = this.nodes[0];
    this.raceCamYaw = Math.atan2(-startNode.T.x, -startNode.T.z);

    for (let i = 0; i < this.racers.length; i++) {
      const r = this.racers[i];
      r.trackS = r.startS;
      r.finished = false;
      r.inGapPrev = false;
      r.activeElapsed = 0;
      r.jumpChargeTimer = 0;
      r.nextGapIdx = 0;
      r.lastU = r.startU;
      r.fadeAlpha = 1.0;
      this._applyMobAlpha(r.mob, 1.0);
      r.mob.squashY = 1.0;
      r.mob.squashVel = 0;
      r.mob.setExpression('normal');
      this._positionRacerAt(r, r.trackS, r.startU, 0.016, 0, false);
      r.mob.deltaPos.set(0, 0, 0);
    }

    const playerStartPos = new THREE.Vector3(0, player.radius, 0.2);
    player.facingYaw = Math.PI;
    player.resetTo(playerStartPos);
    player.isGrounded = true;
    player.velocity.set(0, 0, 0);
    player.airJumpsLeft = player.getMaxAirJumps();

    this.safeCheckpoint = {
      s: 0,
      pos: playerStartPos.clone()
    };
  }

  _updateRacers(dt) {
    if (this.runState !== 'racing' && this.runState !== 'goal_result') {
      for (const r of this.racers) {
        this._positionRacerAt(r, r.trackS, r.startU, dt, 0, false);
        r.mob.deltaPos.set(0, 0, 0);
      }
      return;
    }

    const goalEff = this._getEffAtS(this.goalS);
    const totalChargeReserve = this.gapRanges.length * 1.0;

    for (const r of this.racers) {
      const moveDuration = Math.max(10.0, r.finishTime - totalChargeReserve);
      let isCharging = false;

      if (r.jumpChargeTimer > 0) {
        const used = Math.min(dt, r.jumpChargeTimer);
        r.jumpChargeTimer -= used;
        if (r.jumpChargeTimer <= 0) {
          r.nextGapIdx++;
          r.mob.triggerSquash(1.28);
          r.mob.setExpression('jump', 1.1);
          r.activeElapsed += dt - used;
        } else {
          isCharging = true;
        }
      } else {
        r.activeElapsed += dt;
      }

      if (isCharging) {
        this._positionRacerAt(r, r.trackS, r.lastU, dt, 0, true);
        continue;
      }

      if (r.activeElapsed >= moveDuration) {
        const postElapsed = r.activeElapsed - moveDuration;
        if (!r.finished) {
          r.finished = true;
          this.finishedMobCount++;
          r.mob.setExpression('happy', 4.0);
          r.mob.triggerSquash(1.26);
        }

        const goalSample = this.sampleAtS(this.goalS);
        const gx0 = goalSample.pos.x + goalSample.B.x * r.laneU;
        const gz0 = goalSample.pos.z + goalSample.B.z * r.laneU;
        const postT = Math.min(1.0, postElapsed / 3.4);
        const easedT = postT * (2 - postT);

        const curX = THREE.MathUtils.lerp(gx0, r.goalStopX, easedT);
        const curZ = THREE.MathUtils.lerp(gz0, r.goalStopZ, easedT);
        const hopY = postT >= 1.0 ? Math.abs(Math.sin(postElapsed * 3.2 + r.laneU)) * 1.4 : 0;

        r.trackS = this.goalS + easedT * 20.0;
        this._positionRacerAtWorld(r, curX, curZ, dt, hopY);
        continue;
      }

      const startEff = this._getEffAtS(r.startS);
      const normT = THREE.MathUtils.clamp(r.activeElapsed / moveDuration, 0, 1);
      const shapedT = Math.pow(normT, r.pacePower);
      const targetEff = THREE.MathUtils.lerp(startEff, goalEff, shapedT);
      let newS = this._getSAtEff(targetEff);

      if (r.nextGapIdx < this.gapRanges.length) {
        const nextGap = this.gapRanges[r.nextGapIdx];
        if (newS >= nextGap.startS) {
          newS = nextGap.startS;
          r.jumpChargeTimer = 1.0;

          const gapEff = this._getEffAtS(nextGap.startS);
          const gapShapedT = THREE.MathUtils.clamp(
            (gapEff - startEff) / Math.max(0.0001, goalEff - startEff),
            0,
            1
          );
          r.activeElapsed = Math.pow(gapShapedT, 1 / r.pacePower) * moveDuration;
          r.trackS = newS;
          this._positionRacerAt(r, newS, r.lastU, dt, 0, true);
          continue;
        }
      }

      r.trackS = newS;

      let extraY = 0;
      let inGap = false;
      for (const g of this.gapRanges) {
        if (newS >= g.startS && newS <= g.endS) {
          inGap = true;
          const gt = (newS - g.startS) / Math.max(0.01, g.endS - g.startS);
          extraY = 4.0 * g.peakBoost * gt * (1.0 - gt);
          break;
        }
      }
      if (!inGap && r.inGapPrev) {
        r.mob.triggerSquash(0.74);
        r.mob.setExpression('land', 0.55);
      }
      r.inGapPrev = inGap;

      const laneBlend = THREE.MathUtils.clamp(r.activeElapsed / 4.5, 0, 1);
      const baseU = THREE.MathUtils.lerp(r.startU, r.laneU, laneBlend);
      const laneSway = Math.sin(r.activeElapsed * 0.9 + r.laneU) * 1.0;
      r.lastU = baseU + laneSway;
      this._positionRacerAt(r, newS, r.lastU, dt, extraY, false);
    }
  }

  _updateCloudVisits(playerPos) {
    for (const cp of this.cloudPlatforms) {
      if (cp.visited) continue;

      const horizD = Math.hypot(playerPos.x - cp.center.x, playerPos.z - cp.center.z);
      if (
        horizD <= cp.radius + 3.5 &&
        playerPos.y >= cp.topY - 2.0
      ) {
        cp.visited = true;
      }
    }
  }

  _allCloudsVisited() {
    for (const cp of this.cloudPlatforms) {
      if (!cp.visited) return false;
    }
    return true;
  }

  _updatePlayerProgress(playerPos) {
    const allVisited = this._allCloudsVisited();
    let bestIdx = -1;
    let bestDistSq = Infinity;
    const minS = Math.max(0, this.playerProgressS - 35);
    const maxS = Math.min(this.totalCourseLength, this.playerProgressS + 42);

    for (let i = 0; i < this.nodes.length; i++) {
      const n = this.nodes[i];
      if (n.s < minS || n.s > maxS) continue;
      if (!allVisited && n.s >= this.preGoalIslandS) continue;
      const dSq = n.pos.distanceToSquared(playerPos);
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestIdx = i;
      }
    }

    if (bestIdx >= 0) {
      const n = this.nodes[bestIdx];
      this.playerProgressS = n.s;

      if (n.style !== 'gap' && bestDistSq < 26 * 26) {
        this.safeCheckpoint.s = n.s;
        this.safeCheckpoint.pos.set(n.pos.x, n.pos.y + 1.5, n.pos.z);
      }
    }
  }

  _computeCurrentRank() {
    if (this.runState === 'goal_result') return this.finalRank;
    let aheadCount = 0;
    for (const r of this.racers) {
      if (r.finished || r.trackS > this.playerProgressS) {
        aheadCount++;
      }
    }
    return aheadCount + 1;
  }

  _resolveCourseCollisions(player, wasGrounded, sound) {
    const p = player.position;
    const v = player.velocity;
    const r = player.radius;
    let rodeMaimai = null;
    const snapMargin = wasGrounded ? 0.30 : 0.10;

    const rCenter = Math.hypot(p.x, p.z);
    if (rCenter <= this.islandRadius + r * 0.45) {
      const groundY = this.getIslandGroundHeightAt(p.x, p.z);
      if (p.y - r <= groundY + snapMargin && p.y >= groundY - 2.8 && v.y <= 3.5) {
        const vn = v.y;
        p.y = groundY + r;
        if (v.y < 0) v.y = 0;
        player.isGrounded = true;
        player.airJumpsLeft = player.getMaxAirJumps();
        if (!wasGrounded && vn < -4.5) {
          player.triggerSquash(0.66);
          player.setExpression('land', 0.25);
          if (sound) sound.playLand();
        }
      }
    }

    for (const col of this.staticColliders) {
      if (p.y + r <= col.yMin || p.y - r >= col.yMax) continue;
      const dx = p.x - col.x;
      const dz = p.z - col.z;
      const d = Math.hypot(dx, dz);
      if (d < col.r + r && d > 0.001) {
        const nx = dx / d;
        const nz = dz / d;
        const pen = col.r + r - d;
        p.x += nx * pen;
        p.z += nz * pen;
        const vn = v.x * nx + v.z * nz;
        if (vn < 0) {
          v.x -= nx * vn;
          v.z -= nz * vn;
        }
      }
    }

    for (const cp of this.cloudPlatforms) {
      const dx = p.x - cp.center.x;
      const dz = p.z - cp.center.z;
      const horizD = Math.hypot(dx, dz);
      const colR = cp.radius + 0.5;
      if (horizD > colR + r) continue;

      const yMin = cp.topY - cp.thickness;
      const yMax = cp.topY;

      for (const rc of cp.rimColliders) {
        if (p.y + r <= rc.yMin || p.y - r >= rc.yMax) continue;
        const rdx = p.x - rc.x;
        const rdz = p.z - rc.z;
        const rd = Math.hypot(rdx, rdz);
        if (rd < rc.r + r && rd > 0.001) {
          if (p.y >= rc.yMax - 0.45 && v.y <= 2.5) {
            p.y = rc.yMax + r;
            if (v.y < 0) v.y = 0;
            player.isGrounded = true;
            player.airJumpsLeft = player.getMaxAirJumps();
          } else {
            const rnx = rdx / rd;
            const rnz = rdz / rd;
            const pen = rc.r + r - rd;
            p.x += rnx * pen;
            p.z += rnz * pen;
            const vn = v.x * rnx + v.z * rnz;
            if (vn < 0) {
              v.x -= rnx * vn;
              v.z -= rnz * vn;
            }
          }
        }
      }

      if (p.y + r <= yMin || p.y - r > yMax + snapMargin) continue;

      if (p.y >= yMax - 1.1 && v.y <= 3.5 && horizD <= colR + r * 0.88) {
        const vn = v.y;
        p.y = yMax + r;
        if (v.y < 0) v.y = 0;
        player.isGrounded = true;
        player.airJumpsLeft = player.getMaxAirJumps();
        if (!wasGrounded && vn < -4.5) {
          player.triggerSquash(0.66);
          player.setExpression('land', 0.25);
          if (sound) sound.playLand();
        }
      } else if (p.y < yMax - 0.6 && horizD > 0.001) {
        const pen = colR + r - horizD;
        const nx = dx / horizD;
        const nz = dz / horizD;
        p.x += nx * pen;
        p.z += nz * pen;
        const vn = v.x * nx + v.z * nz;
        if (vn < 0) {
          v.x -= nx * vn;
          v.z -= nz * vn;
        }
      }
    }

    for (const seg of this.rainbowSegments) {
      for (let k = seg.startIdx; k < seg.endIdx; k++) {
        const nA = this.nodes[k];
        const nB = this.nodes[k + 1];
        const segDx = nB.pos.x - nA.pos.x;
        const segDz = nB.pos.z - nA.pos.z;
        const segLenSq = segDx * segDx + segDz * segDz;
        if (segLenSq < 0.0001) continue;

        const proj = ((p.x - nA.pos.x) * segDx + (p.z - nA.pos.z) * segDz) / segLenSq;
        if (proj < -0.15 || proj > 1.15) continue;

        const t = THREE.MathUtils.clamp(proj, 0, 1);
        const surfX = THREE.MathUtils.lerp(nA.pos.x, nB.pos.x, t);
        const surfY = THREE.MathUtils.lerp(nA.pos.y, nB.pos.y, t);
        const surfZ = THREE.MathUtils.lerp(nA.pos.z, nB.pos.z, t);
        const bx = THREE.MathUtils.lerp(nA.B.x, nB.B.x, t);
        const bz = THREE.MathUtils.lerp(nA.B.z, nB.B.z, t);
        const bLen = Math.hypot(bx, bz) || 1;
        const u = ((p.x - surfX) * bx + (p.z - surfZ) * bz) / bLen;
        const hw = THREE.MathUtils.lerp(nA.halfWidth, nB.halfWidth, t);

        if (Math.abs(u) <= hw + r * 0.72) {
          const thickness = 0.65;
          if (p.y >= surfY - thickness - 0.5 && p.y - r <= surfY + snapMargin && v.y <= 4.0) {
            const vn = v.y;
            p.y = surfY + r;
            if (v.y < 0) v.y = 0;
            player.isGrounded = true;
            player.airJumpsLeft = player.getMaxAirJumps();
            if (!wasGrounded && vn < -4.5) {
              player.triggerSquash(0.66);
              player.setExpression('land', 0.25);
              if (sound) sound.playLand();
            }
          }
        }
      }
    }

    for (const racer of this.racers) {
      const gm = racer.mob;
      const dx = p.x - gm.position.x;
      const dy = p.y - gm.position.y;
      const dz = p.z - gm.position.z;
      const distSq = dx * dx + dy * dy + dz * dz;
      const minDist = r + gm.radius;
      if (distSq >= minDist * minDist || distSq < 0.00001) continue;

      const dist = Math.sqrt(distSq);
      const nx = dx / dist;
      const ny = dy / dist;
      const nz = dz / dist;
      const pen = minDist - dist;

      p.x += nx * pen;
      p.y += ny * pen;
      p.z += nz * pen;

      const vn = v.x * nx + v.y * ny + v.z * nz;
      if (vn < 0) {
        v.x -= nx * vn;
        v.y -= ny * vn;
        v.z -= nz * vn;
      }

      if (ny > 0.32 && v.y <= 5.0) {
        player.isGrounded = true;
        player.airJumpsLeft = player.getMaxAirJumps();
        rodeMaimai = racer;
        if (!wasGrounded && vn < -4.0) {
          gm.triggerSquash(0.86);
          gm.setExpression('happy', 1.4);
          if (sound) sound.playLand();
        }
      }
    }

    return { rodeMaimai };
  }

  update(dt, player, controls, physics, sound) {
    this.time += dt;
    if (this.needCloudToastCooldown > 0) {
      this.needCloudToastCooldown = Math.max(0, this.needCloudToastCooldown - dt);
    }

    this.skyDome.position.copy(player.position);
    if (this.isNight) {
      if (this.nightSkyGroup) {
        this.nightSkyGroup.position.copy(player.position);
      }
      if (this.starUniforms) {
        this.starUniforms.uTime.value = this.time;
      }
      this._updateShootingStars(dt, player.position);
    }

    for (const bc of this.bgClouds) {
      bc.group.position.y = bc.baseY + Math.sin(this.time * 0.8 + bc.phase) * 0.45;
    }

    let showIntroDialogue = false;
    let countdownText = '';
    let justGoal = false;
    let shouldReturnGiantIsland = false;
    let fellCheckPoint = false;
    let needAllCloudsToast = false;

    if (this.runState === 'intro_dialogue') {
      this.stateTimer += dt;
      showIntroDialogue = true;
      this._updateRacers(dt);
      player.updateVisuals(dt, this.getShadowGroundInfo(player.position.x, player.position.y, player.position.z));

      if (this.stateTimer >= 4.0) {
        this.runState = 'countdown';
        this.stateTimer = 0;
        this.countdownStep = 3;
        countdownText = '3';
        if (sound && typeof sound.playRaceCountdown === 'function') {
          sound.playRaceCountdown(false);
        }
      }
      return {
        runState: this.runState,
        showIntroDialogue,
        countdownText,
        rank: 6,
        justGoal: false,
        shouldReturnGiantIsland: false,
        fellCheckPoint: false,
        needAllCloudsToast: false
      };
    }

    if (this.runState === 'countdown') {
      this.stateTimer += dt;
      this._updateRacers(dt);
      player.updateVisuals(dt, this.getShadowGroundInfo(player.position.x, player.position.y, player.position.z));

      if (this.stateTimer < 1.0) {
        countdownText = '3';
      } else if (this.stateTimer < 2.0) {
        if (this.countdownStep !== 2) {
          this.countdownStep = 2;
          if (sound && typeof sound.playRaceCountdown === 'function') {
            sound.playRaceCountdown(false);
          }
        }
        countdownText = '2';
      } else if (this.stateTimer < 3.0) {
        if (this.countdownStep !== 1) {
          this.countdownStep = 1;
          if (sound && typeof sound.playRaceCountdown === 'function') {
            sound.playRaceCountdown(false);
          }
        }
        countdownText = '1';
      } else {
        this.runState = 'racing';
        this.stateTimer = 0;
        this.countdownStep = 0;
        this.camLookTargetInit = false;
        countdownText = 'START!';
        if (sound && typeof sound.playRaceCountdown === 'function') {
          sound.playRaceCountdown(true);
        }
      }

      return {
        runState: this.runState,
        showIntroDialogue: false,
        countdownText,
        rank: 6,
        justGoal: false,
        shouldReturnGiantIsland: false,
        fellCheckPoint: false,
        needAllCloudsToast: false
      };
    }

    if (this.runState === 'racing') {
      this.raceElapsed += dt;
      if (this.raceElapsed < 0.85) {
        countdownText = 'START!';
      }

      this._updateRacers(dt);

      if (player.isGrounded && this.ridingRacer) {
        player.position.add(this.ridingRacer.mob.deltaPos);
      }

      const move = controls.getMoveVector();
      const inputMag = Math.min(1, Math.hypot(move.x, move.y));
      const jumpPressed = controls.consumeJump();
      const jumpReleased = controls.consumeJumpRelease();
      const isJumpHolding = controls.isJumpHolding();

      if (jumpPressed) {
        player.jumpBufferTimer = 0.14;
      } else if (player.jumpBufferTimer > 0) {
        player.jumpBufferTimer -= dt;
      }

      physics.stepMovement(
        player,
        move,
        inputMag,
        this.raceCamYaw,
        dt,
        sound,
        () => {},
        false,
        {
          enabled: true,
          isJumpHolding,
          jumpReleased
        }
      );

      const wasGrounded = player.isGrounded;
      player.isGrounded = false;
      player.groundCloud = null;

      const colRes = this._resolveCourseCollisions(player, wasGrounded, sound);
      this.ridingRacer = colRes.rodeMaimai;

      if (this.ridingRacer && inputMag < 0.15) {
        const gm = this.ridingRacer.mob;
        const dx = player.position.x - gm.position.x;
        const dz = player.position.z - gm.position.z;
        const horizD = Math.hypot(dx, dz);
        if (horizD > 0.2 && horizD < gm.radius * 0.72) {
          player.position.x -= dx * Math.min(1, dt * 1.4);
          player.position.z -= dz * Math.min(1, dt * 1.4);
        }
      }

      this._updateCloudVisits(player.position, sound);
      this._updatePlayerProgress(player.position);

      const curSample = this.sampleAtS(this.playerProgressS);
      const refY = curSample ? curSample.pos.y : 0;
      if (player.position.y < Math.min(-22, refY - 22)) {
        fellCheckPoint = true;
        this.ridingRacer = null;
        const respawnPos = this.safeCheckpoint.pos.clone();
        respawnPos.y += 1.6;
        player.resetTo(respawnPos);
        player.airJumpsLeft = player.getMaxAirJumps();
        if (sound) sound.playRespawn();
      }

      const allCloudsVisited = this._allCloudsVisited();
      const nearGoalGate =
        Math.abs(player.position.z - this.goalLinePos.z) < 16.5 &&
        player.position.x >= this.goalLinePos.x - 1.2 &&
        player.position.x <= this.goalLinePos.x + 8.0 &&
        player.position.y < 8.0;

      if (allCloudsVisited && this.playerProgressS >= this.goalS - 1.2) {
        this.finalRank = this._computeCurrentRank();
        this.runState = 'goal_result';
        this.stateTimer = 0;
        justGoal = true;
        player.setExpression('happy', 4.0);
        if (sound && typeof sound.playRaceFinish === 'function') {
          sound.playRaceFinish(this.finalRank);
        }
      } else if (!allCloudsVisited && nearGoalGate && this.needCloudToastCooldown <= 0) {
        this.needCloudToastCooldown = 2.6;
        needAllCloudsToast = true;
      }
    } else if (this.runState === 'goal_result') {
      this.raceElapsed += dt;
      this.stateTimer += dt;
      this._updateRacers(dt);

      player.velocity.x *= Math.exp(-5.0 * dt);
      player.velocity.z *= Math.exp(-5.0 * dt);
      player.velocity.y = Math.max(player.velocity.y - 32.0 * dt, -24);
      player.position.addScaledVector(player.velocity, dt);
      const wasGrounded = player.isGrounded;
      player.isGrounded = false;
      this._resolveCourseCollisions(player, wasGrounded, sound);

      if (this.stateTimer >= 3.4) {
        shouldReturnGiantIsland = true;
      }
    }

    const shadowInfo = this.getShadowGroundInfo(player.position.x, player.position.y, player.position.z);
    player.updateVisuals(dt, shadowInfo);

    return {
      runState: this.runState,
      showIntroDialogue,
      countdownText,
      rank: this._computeCurrentRank(),
      finalRank: this.finalRank,
      justGoal,
      shouldReturnGiantIsland,
      fellCheckPoint,
      needAllCloudsToast
    };
  }

  getShadowGroundInfo(px, py, pz) {
    let bestY = null;
    let bestNormal = this._tmpNormal;

    if (Math.hypot(px, pz) <= this.islandRadius) {
      const gy = this.getIslandGroundHeightAt(px, pz);
      if (gy <= py + 0.35) {
        bestY = gy;
        bestNormal.set(0, 1, 0);
      }
    }

    for (const cp of this.cloudPlatforms) {
      const horizD = Math.hypot(px - cp.center.x, pz - cp.center.z);
      if (horizD <= cp.radius + 0.5 && cp.topY <= py + 0.35 && (bestY === null || cp.topY > bestY)) {
        bestY = cp.topY;
        bestNormal.set(0, 1, 0);
      }
    }

    for (const seg of this.rainbowSegments) {
      for (let k = seg.startIdx; k < seg.endIdx; k++) {
        const nA = this.nodes[k];
        const nB = this.nodes[k + 1];
        const segDx = nB.pos.x - nA.pos.x;
        const segDz = nB.pos.z - nA.pos.z;
        const segLenSq = segDx * segDx + segDz * segDz;
        if (segLenSq < 0.0001) continue;
        const proj = ((px - nA.pos.x) * segDx + (pz - nA.pos.z) * segDz) / segLenSq;
        if (proj < 0 || proj > 1) continue;
        const surfX = THREE.MathUtils.lerp(nA.pos.x, nB.pos.x, proj);
        const surfY = THREE.MathUtils.lerp(nA.pos.y, nB.pos.y, proj);
        const surfZ = THREE.MathUtils.lerp(nA.pos.z, nB.pos.z, proj);
        const bx = THREE.MathUtils.lerp(nA.B.x, nB.B.x, proj);
        const bz = THREE.MathUtils.lerp(nA.B.z, nB.B.z, proj);
        const bLen = Math.hypot(bx, bz) || 1;
        const u = ((px - surfX) * bx + (pz - surfZ) * bz) / bLen;
        const hw = THREE.MathUtils.lerp(nA.halfWidth, nB.halfWidth, proj);
        if (Math.abs(u) <= hw && surfY <= py + 0.35 && (bestY === null || surfY > bestY)) {
          bestY = surfY;
          bestNormal.set(0, 1, 0);
        }
      }
    }

    for (const r of this.racers) {
      const gm = r.mob;
      const ex = px - gm.position.x;
      const ez = pz - gm.position.z;
      const dSq = ex * ex + ez * ez;
      if (dSq < gm.radius * gm.radius * 0.96) {
        const ey = Math.sqrt(gm.radius * gm.radius - dSq);
        const surfY = gm.position.y + ey;
        if (surfY <= py + 0.35 && (bestY === null || surfY > bestY)) {
          bestY = surfY;
          bestNormal.set(ex / gm.radius, ey / gm.radius, ez / gm.radius).normalize();
        }
      }
    }

    if (bestY === null) return null;
    return { y: bestY, normal: bestNormal };
  }

  _applyMobAlpha(mob, alpha) {
    const isTrans = alpha < 0.99;
    const sMat = mob.sphereMesh ? mob.sphereMesh.material : null;
    const oMat = mob.outlineMesh ? mob.outlineMesh.material : null;

    if (sMat) {
      if (sMat.transparent !== isTrans) {
        sMat.transparent = isTrans;
        sMat.depthWrite = !isTrans;
        sMat.needsUpdate = true;
      }
      sMat.opacity = alpha;
    }
    if (oMat) {
      if (oMat.transparent !== isTrans) {
        oMat.transparent = isTrans;
        oMat.depthWrite = !isTrans;
        oMat.needsUpdate = true;
      }
      oMat.opacity = isTrans ? alpha * 0.72 : 1.0;
    }
  }

  _updateRacerCameraFade(camera, player, dt) {
    const camPos = camera.position;
    const pPos = player.position;
    this._tmpVec1.subVectors(pPos, camPos);
    const segLen = this._tmpVec1.length();
    if (segLen < 0.001) return;
    this._tmpVec1.divideScalar(segLen);

    const checkFade = this.runState === 'racing' || this.runState === 'goal_result';

    for (const r of this.racers) {
      let targetAlpha = 1.0;
      if (checkFade) {
        this._tmpVec2.subVectors(r.mob.position, camPos);
        const camDist = this._tmpVec2.length();
        const proj = this._tmpVec2.dot(this._tmpVec1);

        if (camDist < r.mob.radius + 1.8) {
          targetAlpha = 0.25;
        } else if (proj > -r.mob.radius * 0.6 && proj < segLen + 1.2) {
          const clampedProj = THREE.MathUtils.clamp(proj, 0, segLen);
          const cx = camPos.x + this._tmpVec1.x * clampedProj;
          const cy = camPos.y + this._tmpVec1.y * clampedProj;
          const cz = camPos.z + this._tmpVec1.z * clampedProj;
          const distToRay = Math.hypot(
            r.mob.position.x - cx,
            r.mob.position.y - cy,
            r.mob.position.z - cz
          );
          if (distToRay < r.mob.radius + 1.8) {
            targetAlpha = 0.28;
          }
        }
      }

      if (typeof r.fadeAlpha !== 'number') r.fadeAlpha = 1.0;
      const step = dt >= 1.0 ? 1.0 : Math.min(1, dt * 12.0);
      r.fadeAlpha = THREE.MathUtils.lerp(r.fadeAlpha, targetAlpha, step);
      if (Math.abs(r.fadeAlpha - 1.0) < 0.01 && targetAlpha === 1.0) {
        r.fadeAlpha = 1.0;
      }
      this._applyMobAlpha(r.mob, r.fadeAlpha);
    }
  }

  updateCamera(camera, lookTarget, player, dt) {
    // セリフ中（1カット）＆カウントダウン3・2・1（各1カット）の引き俯瞰じんわりPAN
    if (this.runState === 'intro_dialogue') {
      const p = THREE.MathUtils.clamp(this.stateTimer / 4.0, 0, 1);
      lookTarget.set(
        THREE.MathUtils.lerp(4.0, -4.0, p),
        8.0,
        THREE.MathUtils.lerp(-12.0, -2.0, p)
      );
      camera.position.set(
        THREE.MathUtils.lerp(-36.0, 24.0, p),
        THREE.MathUtils.lerp(56.0, 62.0, p),
        THREE.MathUtils.lerp(72.0, 64.0, p)
      );
      camera.lookAt(lookTarget);
      this.skyDome.position.copy(camera.position);
      this._updateRacerCameraFade(camera, player, dt);
      return;
    }

    if (this.runState === 'countdown') {
      if (this.stateTimer < 1.0) {
        // カット「3」：北東の巨大な虹の橋〜雲A・Bを見渡す引き俯瞰PAN
        const p = THREE.MathUtils.clamp(this.stateTimer, 0, 1);
        lookTarget.set(
          THREE.MathUtils.lerp(28.0, 36.0, p),
          12.0,
          THREE.MathUtils.lerp(-18.0, -4.0, p)
        );
        camera.position.set(
          THREE.MathUtils.lerp(136.0, 124.0, p),
          78.0,
          THREE.MathUtils.lerp(-112.0, -96.0, p)
        );
      } else if (this.stateTimer < 2.0) {
        // カット「2」：南西の離れた雲C・D・E〜ゴール側の大回り虹の橋を見渡す俯瞰PAN
        const p = THREE.MathUtils.clamp(this.stateTimer - 1.0, 0, 1);
        lookTarget.set(
          THREE.MathUtils.lerp(-24.0, -34.0, p),
          12.0,
          THREE.MathUtils.lerp(36.0, 26.0, p)
        );
        camera.position.set(
          THREE.MathUtils.lerp(-144.0, -132.0, p),
          76.0,
          THREE.MathUtils.lerp(116.0, 102.0, p)
        );
      } else {
        // カット「1」：上空からコース全体＆スタート地点を俯瞰しつつじんわりPAN
        const p = THREE.MathUtils.clamp(this.stateTimer - 2.0, 0, 1);
        lookTarget.set(
          0.0,
          THREE.MathUtils.lerp(10.0, 6.0, p),
          THREE.MathUtils.lerp(2.0, -10.0, p)
        );
        camera.position.set(
          THREE.MathUtils.lerp(24.0, 0.0, p),
          THREE.MathUtils.lerp(112.0, 96.0, p),
          THREE.MathUtils.lerp(138.0, 124.0, p)
        );
      }
      camera.lookAt(lookTarget);
      this.skyDome.position.copy(camera.position);
      this._updateRacerCameraFade(camera, player, dt);
      return;
    }

    const sample = this.sampleAtS(this.playerProgressS);
    if (sample) {
      const targetYaw = Math.atan2(-sample.T.x, -sample.T.z);
      const diff = Math.atan2(
        Math.sin(targetYaw - this.raceCamYaw),
        Math.cos(targetYaw - this.raceCamYaw)
      );
      this.raceCamYaw += diff * (dt >= 1.0 ? 1.0 : 1 - Math.exp(-3.8 * dt));
    }

    let desiredLookX = player.position.x;
    let desiredLookY = player.position.y + 1.4;
    let desiredLookZ = player.position.z;
    let camDist = this.ridingRacer ? 21.0 : 16.5;
    let camPitch = this.ridingRacer ? 0.48 : 0.44;

    if (this.runState === 'goal_result') {
      camDist = 20.0;
      camPitch = 0.44;
    }

    if (!this.camLookTargetInit || dt >= 1.0) {
      this.camLookTargetInit = true;
      this.raceCamLook.set(desiredLookX, desiredLookY, desiredLookZ);
    } else {
      const alpha = 1 - Math.exp(-8.5 * dt);
      this.raceCamLook.x = THREE.MathUtils.lerp(this.raceCamLook.x, desiredLookX, alpha);
      this.raceCamLook.y = THREE.MathUtils.lerp(this.raceCamLook.y, desiredLookY, alpha);
      this.raceCamLook.z = THREE.MathUtils.lerp(this.raceCamLook.z, desiredLookZ, alpha);
    }

    lookTarget.copy(this.raceCamLook);

    const horizDist = Math.cos(camPitch) * camDist;
    const vertDist = Math.sin(camPitch) * camDist;

    const camX = lookTarget.x + Math.sin(this.raceCamYaw) * horizDist;
    const camY = lookTarget.y + vertDist;
    const camZ = lookTarget.z + Math.cos(this.raceCamYaw) * horizDist;

    camera.position.set(camX, camY, camZ);
    camera.lookAt(lookTarget);
    this.skyDome.position.copy(camera.position);

    this._updateRacerCameraFade(camera, player, dt);
  }
}