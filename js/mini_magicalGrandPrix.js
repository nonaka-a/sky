class MiniMagicalGrandPrix {
  constructor() {
    this.scene = new THREE.Scene();
    this.time = 0;

    this.storageKey = 'maimai_grandPrix_record';
    this.record = this._loadRecord();

    // 進行状態: 'idle' | 'countdown' | 'racing' | 'goal_result'
    this.runState = 'idle';
    this.stateTimer = 0;
    this.elapsedTime = 0;
    this.countdownStep = 0;
    this.goalTimer = 0;
    this.isNewBestTime = false;
    this.isNewBestRank = false;

    // 飛行制御パラメータ（mini_magicBroom 準拠＋レース向け速度調整）
    this.forwardSpeed = 0;
    this.baseMaxSpeed = 32.0;
    this.boostMaxSpeed = 43.0;
    this.boostTimer = 0;
    this.turnYaw = Math.PI;
    this.turnVelocity = 0;
    this.verticalVelocity = 0;
    this.pitchAngle = 0;
    this.rollTilt = 0;
    this.playerProgressS = 0;
    this.playerRank = 8;
    this.finalRank = 8;
    this.finishedCount = 0;

    // カメラ制御
    this.camYaw = Math.PI;
    this.camPitch = 0.24;
    this.camDist = 11.2;
    this.camDragging = false;
    this.camDragTimer = 0;
    this._tmpCamTarget = new THREE.Vector3();

    // コース＆ギミック管理
    this.courseCurve = null;
    this.courseSamples = [];
    this.totalLength = 0;
    this.rings = [];
    this.ringRadius = 14.5;
    this.currentRingIndex = 0;
    this.lastSafeRingIndex = -1;

    // 昼夜・トンネル・演出
    this.tunnelStartS = 0;
    this.tunnelEndS = 0;
    this.fireworkStartS = 0;
    this.fireworkEndS = 0;
    this.nightMix = 0;
    this.fireworkTimer = 0.3;
    this.fireworkRockets = [];
    this.fireworkBursts = [];
    this.particles = [];
    this.playerTrailTimer = 0;
    this.prevPlayerPos = new THREE.Vector3();

    // コース上の障害物・景観
    this.buildingColliders = [];
    this.castleColliders = [];
    this.cumulonimbusColliders = [];
    this.tunnelCenter = new THREE.Vector3();
    this.giantIslandCenter = new THREE.Vector3(165, 78, -540);
    this.giantIslandRadius = 72;
    this.giantMaimais = [];
    this.starObstacles = [];
    this.racers = [];
    this.gridSlots = [];

    this._tmpVec1 = new THREE.Vector3();
    this._tmpVec2 = new THREE.Vector3();
    this._tmpVec3 = new THREE.Vector3();
    this._tmpAxisY = new THREE.Vector3(0, 1, 0);
    this._tmpZAxis = new THREE.Vector3(0, 0, 1);
    this._tmpQuat = new THREE.Quaternion();
    this._tmpMat4 = new THREE.Matrix4();

    this._createMeteorTextures();
    this._createSkyAndLights();
    this._buildCourseSpline();
    this._buildStartRainbow();
    this._buildBuildingsZone();
    this._buildCastleZone();
    this._buildCumulonimbusZone();
    this._buildGiantIslandZone();
    this._buildTunnelZone();
    this._buildStarsZone();
    this._buildGoalCloudZone();
    this._buildSceneryClouds();
    this._buildRingCourse();
    this._buildRacers();
  }

  _loadRecord() {
    try {
      const raw = window.localStorage ? window.localStorage.getItem(this.storageKey) : null;
      if (raw) {
        const obj = JSON.parse(raw);
        if (obj && typeof obj === 'object') {
          const bestTime = typeof obj.bestTime === 'number' && obj.bestTime > 0 && isFinite(obj.bestTime) ? obj.bestTime : null;
          const bestRank = typeof obj.bestRank === 'number' && obj.bestRank >= 1 && obj.bestRank <= 8 ? obj.bestRank : null;
          let top3 = [];
          if (Array.isArray(obj.top3)) {
            top3 = obj.top3
              .filter((e) => e && typeof e.rank === 'number' && typeof e.time === 'number' && e.rank >= 1 && e.rank <= 8 && e.time > 0 && isFinite(e.time))
              .slice(0, 3);
          } else if (bestRank !== null && bestTime !== null) {
            top3 = [{ rank: bestRank, time: bestTime }];
          }
          return { bestTime, bestRank, top3 };
        }
      }
    } catch (e) {}
    return { bestTime: null, bestRank: null, top3: [] };
  }

  _saveRecord() {
    try {
      if (window.localStorage) {
        window.localStorage.setItem(this.storageKey, JSON.stringify(this.record));
      }
    } catch (e) {}
  }

  hasRecord() {
    return (
      this.record.bestTime !== null ||
      this.record.bestRank !== null ||
      (Array.isArray(this.record.top3) && this.record.top3.length > 0)
    );
  }

  recordResult(rank, timeSec) {
    let isNewTime = false;
    let isNewRank = false;
    const roundedTime = Math.round(timeSec * 100) / 100;
    if (this.record.bestTime === null || roundedTime < this.record.bestTime) {
      this.record.bestTime = roundedTime;
      isNewTime = true;
    }
    if (this.record.bestRank === null || rank < this.record.bestRank) {
      this.record.bestRank = rank;
      isNewRank = true;
    }
    if (!Array.isArray(this.record.top3)) {
      this.record.top3 = [];
    }
    this.record.top3.push({ rank, time: roundedTime });
    this.record.top3.sort((a, b) => (a.rank - b.rank) || (a.time - b.time));
    this.record.top3 = this.record.top3.slice(0, 3);
    this._saveRecord();
    return { isNewTime, isNewRank };
  }

  clearRecord() {
    this.record = { bestTime: null, bestRank: null, top3: [] };
    try {
      if (window.localStorage) {
        window.localStorage.removeItem(this.storageKey);
      }
    } catch (e) {}
  }

  formatTime(sec) {
    const t = Math.max(0, sec || 0);
    const mins = Math.floor(t / 60);
    const secs = Math.floor(t % 60);
    const cs = Math.floor((t * 100) % 100);
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
  }

  _createMeteorTextures() {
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
  }

  _createSkyAndLights() {
    this.dayFogColor = new THREE.Color(0xd8f4ff);
    this.nightFogColor = new THREE.Color(0x23144d);
    this.scene.fog = new THREE.Fog(0xd8f4ff, 155, 405);

    this.hemiLight = new THREE.HemisphereLight(0xffffff, 0xffd4eb, 0.9);
    this.scene.add(this.hemiLight);

    this.dirLight = new THREE.DirectionalLight(0xfffdf5, 0.8);
    this.dirLight.position.set(55, 95, 45);
    this.scene.add(this.dirLight);

    this.skyFollowGroup = new THREE.Group();
    this.scene.add(this.skyFollowGroup);

    this.skyUniforms = { uNight: { value: 0.0 } };
    const skyGeo = new THREE.SphereGeometry(350, 40, 28);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: this.skyUniforms,
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uNight;
        varying vec3 vDir;
        void main() {
          float h = vDir.y;
          vec3 dayTop = vec3(0.32, 0.76, 1.0);
          vec3 dayMid = vec3(0.81, 0.95, 1.0);
          vec3 dayBot = vec3(1.0, 0.90, 0.95);

          vec3 nightTop = vec3(0.08, 0.04, 0.22);
          vec3 nightMid = vec3(0.18, 0.10, 0.42);
          vec3 nightBot = vec3(0.31, 0.17, 0.58);

          vec3 dCol = mix(dayMid, dayTop, smoothstep(0.0, 0.65, h));
          dCol = mix(dayBot, dCol, smoothstep(-0.35, 0.05, h));

          vec3 nCol = mix(nightMid, nightTop, smoothstep(0.0, 0.65, h));
          nCol = mix(nightBot, nCol, smoothstep(-0.35, 0.08, h));

          gl_FragColor = vec4(mix(dCol, nCol, uNight), 1.0);
        }
      `
    });
    const skyDome = new THREE.Mesh(skyGeo, skyMat);
    skyDome.renderOrder = -10;
    this.skyFollowGroup.add(skyDome);

    // 夜空切り替えで輝く星々
    const starCount = 720;
    const starPos = new Float32Array(starCount * 3);
    const starPhase = new Float32Array(starCount);
    const starSize = new Float32Array(starCount);
    let seed = 88;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
    for (let i = 0; i < starCount; i++) {
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(rand() * 1.45 - 0.45);
      const r = 270 + rand() * 55;
      starPos[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
      starPos[i * 3 + 1] = Math.cos(phi) * r;
      starPos[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r;
      starPhase[i] = rand() * Math.PI * 2;
      starSize[i] = 2.8 + rand() * 5.0;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    starGeo.setAttribute('aPhase', new THREE.BufferAttribute(starPhase, 1));
    starGeo.setAttribute('aSize', new THREE.BufferAttribute(starSize, 1));

    this.starUniforms = {
      uTime: { value: 0 },
      uNight: { value: 0 }
    };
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
          gl_PointSize = aSize * (280.0 / max(40.0, -mv.z));
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform float uNight;
        varying float vAlpha;
        void main() {
          if (uNight <= 0.02) discard;
          vec2 c = gl_PointCoord - vec2(0.5);
          float d = length(c);
          if (d > 0.5) discard;
          float core = smoothstep(0.5, 0.05, d);
          gl_FragColor = vec4(1.0, 0.97, 0.84, core * vAlpha * uNight);
        }
      `
    });
    this.skyStars = new THREE.Points(starGeo, starMat);
    this.skyStars.renderOrder = -8;
    this.skyFollowGroup.add(this.skyStars);
  }

  _buildCourseSpline() {
    const pts = [
      // 1. 大きな虹の上スタート
      new THREE.Vector3(0, 14, 25),
      new THREE.Vector3(0, 14, -75),
      new THREE.Vector3(0, 17, -185),

      // 2. たくさんの建物の上
      new THREE.Vector3(-22, 26, -305),
      new THREE.Vector3(18, 32, -455),

      // 3. お城のわき
      new THREE.Vector3(64, 34, -585),
      new THREE.Vector3(56, 32, -700),

      // 4. 2倍サイズの入道雲の周囲を大きくらせん状に旋回しながらのぼっていく
      new THREE.Vector3(48, 35, -815),
      new THREE.Vector3(46, 44, -900),
      new THREE.Vector3(72, 57, -975),
      new THREE.Vector3(156, 70, -990),
      new THREE.Vector3(222, 84, -920),
      new THREE.Vector3(198, 97, -838),
      new THREE.Vector3(112, 110, -832),
      new THREE.Vector3(72, 122, -895),
      new THREE.Vector3(125, 134, -966),
      new THREE.Vector3(194, 140, -918),
      new THREE.Vector3(202, 130, -830),
      new THREE.Vector3(186, 110, -735),

      // 5. 巨人島のでかまいまいたちの間をすり抜けていく
      new THREE.Vector3(168, 92, -640),
      new THREE.Vector3(166, 90, -540),
      new THREE.Vector3(170, 88, -425),

      // 6. トンネル（昼→夜へ切り替え）
      new THREE.Vector3(156, 81, -320),
      new THREE.Vector3(122, 76, -225),

      // 7. 花火が打ち上がるところ
      new THREE.Vector3(74, 67, -142),
      new THREE.Vector3(24, 56, -78),

      // 8. たくさんの星の間をぬけて雲にあるゴールラインまで
      new THREE.Vector3(-24, 44, -22),
      new THREE.Vector3(-54, 35, 52),
      new THREE.Vector3(-64, 29, 128)
    ];

    this.courseCurve = new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.45);
    this.totalLength = this.courseCurve.getLength();

    const sampleCount = 460;
    const up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i <= sampleCount; i++) {
      const u = i / sampleCount;
      const pos = this.courseCurve.getPointAt(u);
      const T = this.courseCurve.getTangentAt(u).normalize();
      const B = new THREE.Vector3().crossVectors(T, up);
      if (B.lengthSq() < 0.0001) B.set(1, 0, 0);
      else B.normalize();
      const N = new THREE.Vector3().crossVectors(B, T).normalize();

      this.courseSamples.push({
        u,
        s: u * this.totalLength,
        pos,
        T,
        B,
        N
      });
    }

    // 主要ゾーンのコース距離sを逆引き
    this.tunnelStartS = this._findNearestS(new THREE.Vector3(156, 81, -320));
    this.tunnelEndS = this._findNearestS(new THREE.Vector3(122, 76, -225));
    this.fireworkStartS = this.tunnelEndS - 10;
    this.fireworkEndS = this._findNearestS(new THREE.Vector3(24, 56, -78)) + 30;
    this.goalS = this.totalLength - 18;

    const goalSmp = this.sampleAtS(this.goalS);
    this.goalPos = goalSmp.pos.clone();
    this.goalDir = goalSmp.T.clone();
  }

  _findNearestS(targetPos) {
    let bestS = 0;
    let bestD = Infinity;
    for (const smp of this.courseSamples) {
      const d = smp.pos.distanceToSquared(targetPos);
      if (d < bestD) {
        bestD = d;
        bestS = smp.s;
      }
    }
    return bestS;
  }

  sampleAtS(s) {
    const clamped = THREE.MathUtils.clamp(s, 0, this.totalLength);
    const u = clamped / Math.max(1, this.totalLength);
    const pos = this.courseCurve.getPointAt(u);
    const T = this.courseCurve.getTangentAt(u).normalize();
    const B = new THREE.Vector3().crossVectors(T, this._tmpAxisY);
    if (B.lengthSq() < 0.0001) B.set(1, 0, 0);
    else B.normalize();
    const N = new THREE.Vector3().crossVectors(B, T).normalize();
    return { s: clamped, pos, T, B, N };
  }

  _buildStartRainbow() {
    // F1グリッドを並べる大きな虹の橋（z = +28 .. -190, 幅24m）
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    const stripes = ['#ffffff', '#ff708d', '#ffa84c', '#ffe152', '#6fe37e', '#57d2ff', '#6d94ff', '#b87dff', '#ffffff'];
    const weights = [0.45, 1, 1, 1, 1, 1, 1, 1, 0.45];
    const totalW = weights.reduce((a, b) => a + b, 0);
    let x = 0;
    for (let i = 0; i < stripes.length; i++) {
      const w = (weights[i] / totalW) * canvas.width;
      ctx.fillStyle = stripes[i];
      ctx.fillRect(x, 0, w + 1, canvas.height);
      x += w;
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    const rainbowMat = new THREE.MeshToonMaterial({ map: tex, transparent: true, opacity: 0.94 });

    const segs = 36;
    const halfWidth = 12.0;
    const thickness = 0.9;
    const positions = [];
    const uvs = [];
    const indices = [];

    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const z = THREE.MathUtils.lerp(36, -195, t);
      const y = 10.8 + Math.sin(t * Math.PI * 0.75) * 3.2;
      positions.push(-halfWidth, y, z, halfWidth, y, z);
      uvs.push(0, t, 1, t);
      if (i < segs) {
        const a = i * 2;
        indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    const baseBot = positions.length / 3;
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const z = THREE.MathUtils.lerp(36, -195, t);
      const y = 10.8 + Math.sin(t * Math.PI * 0.75) * 3.2 - thickness;
      positions.push(-halfWidth, y, z, halfWidth, y, z);
      uvs.push(0, t, 1, t);
      if (i < segs) {
        const a = baseBot + i * 2;
        indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    this.scene.add(new THREE.Mesh(geo, rainbowMat));

    // F1スタートグリッド位置（2列×4行、主人公は最後尾8番手）
    this.gridSlots = [
      new THREE.Vector3(-4.2, 15.2, -32),
      new THREE.Vector3(4.2, 15.2, -26),
      new THREE.Vector3(-4.2, 14.8, -20),
      new THREE.Vector3(4.2, 14.8, -14),
      new THREE.Vector3(-4.2, 14.4, -8),
      new THREE.Vector3(4.2, 14.4, -2),
      new THREE.Vector3(-4.2, 14.0, 4),
      new THREE.Vector3(4.2, 14.0, 10) // index 7: 主人公まいまい（最後尾）
    ];

    // グリッドの白い枠線マーカー
    const gridMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.78 });
    for (const slot of this.gridSlots) {
      const marker = new THREE.Mesh(new THREE.RingGeometry(1.1, 1.38, 24), gridMat);
      marker.rotation.x = -Math.PI / 2;
      marker.position.set(slot.x, slot.y - 2.35, slot.z);
      this.scene.add(marker);
    }

    // スタートゲート
    const gateZ = -42;
    const gateY = 12.6;
    const poleMat = new THREE.MeshToonMaterial({ color: 0xffdf66 });
    const poleGeo = new THREE.CylinderGeometry(0.42, 0.5, 16, 12);
    for (const px of [-12.2, 12.2]) {
      const pole = new THREE.Mesh(poleGeo, poleMat);
      pole.position.set(px, gateY + 8, gateZ);
      this.scene.add(pole);
    }
    const bCanvas = document.createElement('canvas');
    bCanvas.width = 512;
    bCanvas.height = 128;
    const bCtx = bCanvas.getContext('2d');
    bCtx.fillStyle = '#ffffff';
    bCtx.fillRect(0, 0, 512, 128);
    bCtx.fillStyle = '#48b8ff';
    bCtx.fillRect(10, 10, 492, 108);
    bCtx.fillStyle = '#ffffff';
    bCtx.font = '900 44px sans-serif';
    bCtx.textAlign = 'center';
    bCtx.textBaseline = 'middle';
    bCtx.fillText('MAGICAL GRAND PRIX', 256, 66);
    const bTex = new THREE.CanvasTexture(bCanvas);
    bTex.encoding = THREE.sRGBEncoding;
    const banner = new THREE.Mesh(
      new THREE.BoxGeometry(25.2, 3.6, 0.5),
      new THREE.MeshBasicMaterial({ map: bTex })
    );
    banner.position.set(0, gateY + 15.2, gateZ);
    this.scene.add(banner);
  }

  _buildBuildingsZone() {
    // 雲の上にパステル建物が並んだ街並み（区間2: z = -230 .. -510）
    const cloudMat = new THREE.MeshToonMaterial({ color: 0xffffff });
    const shadeMat = new THREE.MeshToonMaterial({ color: 0xe6f1fc });
    const wallPalette = [0xdcc2aa, 0xe5bac4, 0xe4d5a3, 0xc7bfe3, 0xb6dbc8].map(
      (c) => new THREE.MeshToonMaterial({ color: c })
    );
    const roofPalette = [0x52a8f7, 0x7fd2ff, 0xff94bd, 0x76e3be, 0xffe073, 0xbfa3ff].map(
      (c) => new THREE.MeshToonMaterial({ color: c })
    );
    const winMat = new THREE.MeshBasicMaterial({ color: 0x4b6a94 });

    const puffGeo = new THREE.SphereGeometry(1, 14, 10);
    const octGeo = new THREE.CylinderGeometry(1, 1.02, 1, 8);
    octGeo.rotateY(Math.PI / 8);
    const domeGeo = new THREE.SphereGeometry(1, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5);

    const townSpots = [
      [-18, 12, -255, 1.2], [22, 14, -270, 1.3], [-42, 16, -315, 1.4],
      [12, 18, -335, 1.25], [-16, 20, -375, 1.35], [38, 18, -395, 1.45],
      [-38, 21, -430, 1.3], [10, 21, -445, 1.25], [46, 22, -485, 1.35],
      [-18, 22, -505, 1.4]
    ];

    townSpots.forEach(([tx, ty, tz, sc], idx) => {
      const g = new THREE.Group();
      g.position.set(tx, ty, tz);
      this.scene.add(g);

      const cR = 10.5 * sc;
      const c1 = new THREE.Mesh(puffGeo, cloudMat);
      c1.scale.set(cR, 2.8 * sc, cR);
      g.add(c1);

      const c2 = new THREE.Mesh(puffGeo, shadeMat);
      c2.position.set(-cR * 0.55, -0.4, cR * 0.25);
      c2.scale.set(cR * 0.6, 2.1 * sc, cR * 0.6);
      g.add(c2);

      const c3 = new THREE.Mesh(puffGeo, shadeMat);
      c3.position.set(cR * 0.55, -0.4, -cR * 0.25);
      c3.scale.set(cR * 0.6, 2.1 * sc, cR * 0.6);
      g.add(c3);

      // 各雲に2〜3棟のパステル建物
      const subOffsets = [
        [0, 0, 3.2 * sc, 5.2 * sc],
        [-3.6 * sc, 2.6 * sc, 2.2 * sc, 3.8 * sc],
        [3.4 * sc, -2.2 * sc, 2.4 * sc, 4.2 * sc]
      ];
      subOffsets.forEach(([ox, oz, rad, h], sIdx) => {
        const baseY = 2.0 * sc;
        const wallMat = wallPalette[(idx + sIdx) % wallPalette.length];
        const roofMat = roofPalette[(idx * 2 + sIdx) % roofPalette.length];

        const wall = new THREE.Mesh(octGeo, wallMat);
        wall.position.set(ox, baseY + h * 0.5, oz);
        wall.scale.set(rad, h, rad);
        g.add(wall);

        const dome = new THREE.Mesh(domeGeo, roofMat);
        dome.position.set(ox, baseY + h, oz);
        dome.scale.set(rad * 0.98, rad * 0.92, rad * 0.98);
        g.add(dome);

        const win = new THREE.Mesh(new THREE.BoxGeometry(rad * 0.35, h * 0.35, 0.2), winMat);
        win.position.set(ox, baseY + h * 0.55, oz + rad * 0.92);
        g.add(win);

        this.buildingColliders.push({
          x: tx + ox,
          z: tz + oz,
          yMin: ty,
          yMax: ty + baseY + h + rad * 0.85,
          r: rad
        });
      });
    });
  }

  _buildCastleZone() {
    // コース左わき（(18, 18, -625)）に存在感抜群のお城の浮島を配置
    const cx = 18;
    const cy = 18;
    const cz = -625;
    const g = new THREE.Group();
    g.position.set(cx, cy, cz);
    g.scale.setScalar(2.4);
    this.scene.add(g);

    const grassMat = new THREE.MeshToonMaterial({ color: 0x57c966 });
    const rockMat = new THREE.MeshToonMaterial({ color: 0x8d99ae, flatShading: true });
    const wallMat = new THREE.MeshToonMaterial({ color: 0xf7f2f5 });
    const roofPinkMat = new THREE.MeshToonMaterial({ color: 0xf25c93 });
    const roofSkyMat = new THREE.MeshToonMaterial({ color: 0x47b4f5 });
    const goldMat = new THREE.MeshToonMaterial({ color: 0xf5b82e });

    const islandTop = new THREE.Mesh(new THREE.CylinderGeometry(12.6, 12.2, 0.8, 28), grassMat);
    g.add(islandTop);
    const islandRock = new THREE.Mesh(new THREE.ConeGeometry(11.5, 9.5, 16), rockMat);
    islandRock.rotation.x = Math.PI;
    islandRock.position.y = -5.1;
    g.add(islandRock);

    const keep = new THREE.Mesh(new THREE.BoxGeometry(8.5, 5.4, 7.2), wallMat);
    keep.position.set(0, 2.8, -1.5);
    g.add(keep);

    const addTower = (tx, tz, r, h, rMat) => {
      const tw = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.06, h, 16), wallMat);
      tw.position.set(tx, h * 0.5 + 0.2, tz);
      g.add(tw);
      const rf = new THREE.Mesh(new THREE.ConeGeometry(r * 1.25, r * 2.2, 16), rMat);
      rf.position.set(tx, h + r * 1.1 + 0.2, tz);
      g.add(rf);
      const top = new THREE.Mesh(new THREE.SphereGeometry(r * 0.2, 8, 8), goldMat);
      top.position.set(tx, h + r * 2.2 + 0.2, tz);
      g.add(top);
    };
    addTower(-4.5, 1.8, 1.15, 6.4, roofPinkMat);
    addTower(4.5, 1.8, 1.15, 6.4, roofPinkMat);
    addTower(-4.5, -5.0, 1.15, 7.4, roofSkyMat);
    addTower(4.5, -5.0, 1.15, 7.4, roofSkyMat);
    addTower(0, -3.5, 2.05, 9.8, roofPinkMat);

    this.castleColliders.push({
      x: cx,
      z: cz,
      yMin: cy - 10,
      yMax: cy + 36,
      r: 22
    });
  }

  _buildCumulonimbusZone() {
    // 2倍サイズの巨大な入道雲（中心 (135, 16, -910)）
    const cx = 135;
    const cy = 16;
    const cz = -910;
    const g = new THREE.Group();
    g.position.set(cx, cy, cz);
    this.scene.add(g);

    const matBright = new THREE.MeshToonMaterial({ color: 0xffffff });
    const matMid = new THREE.MeshToonMaterial({ color: 0xeaf4ff });
    const matShade = new THREE.MeshToonMaterial({ color: 0xc6dcf5 });
    const puffGeo = new THREE.SphereGeometry(1, 18, 14);

    const addPuff = (lx, ly, lz, rx, ry, rz, mat) => {
      const m = new THREE.Mesh(puffGeo, mat);
      m.position.set(lx, ly, lz);
      m.scale.set(rx, ry, rz);
      g.add(m);
      this.cumulonimbusColliders.push({
        cx: cx + lx,
        cy: cy + ly,
        cz: cz + lz,
        rx,
        ry,
        rz
      });
    };

    // 裾野＋巨大な芯（従来の2倍サイズ）
    addPuff(0, -8, 0, 76, 22, 76, matShade);
    addPuff(0, 20, 0, 52, 24, 52, matMid);
    addPuff(0, 52, 0, 44, 24, 44, matBright);
    addPuff(0, 84, 0, 36, 22, 36, matBright);
    addPuff(0, 112, 0, 26, 18, 26, matBright);

    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      addPuff(
        Math.cos(a) * 48,
        12 + (i % 3) * 28,
        Math.sin(a) * 48,
        20,
        15,
        20,
        i % 2 === 0 ? matMid : matBright
      );
    }
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.35;
      addPuff(
        Math.cos(a) * 32,
        66 + (i % 2) * 26,
        Math.sin(a) * 32,
        17,
        13,
        17,
        matBright
      );
    }
  }

  _buildGiantIslandZone() {
    // 空中に浮かぶ巨人島（中心 (165, 78, -540)、上面 y = 78）
    const gx = this.giantIslandCenter.x;
    const gy = this.giantIslandCenter.y;
    const gz = this.giantIslandCenter.z;
    const R = this.giantIslandRadius;

    const g = new THREE.Group();
    g.position.set(gx, gy, gz);
    this.scene.add(g);

    const grassMat = new THREE.MeshToonMaterial({ color: 0x57c966 });
    const edgeMat = new THREE.MeshToonMaterial({ color: 0x3da84e });
    const soilMat = new THREE.MeshToonMaterial({ color: 0x9c7258 });
    const rockMat = new THREE.MeshToonMaterial({ color: 0x7d8a9e, flatShading: true });

    const grassDisc = new THREE.Mesh(new THREE.CylinderGeometry(R, R - 1.2, 2.2, 48), grassMat);
    grassDisc.position.y = -1.1;
    g.add(grassDisc);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(R - 0.5, 0.85, 8, 48), edgeMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = -0.35;
    g.add(rim);

    const soil = new THREE.Mesh(new THREE.CylinderGeometry(R - 1.0, R - 4.0, 4.2, 36), soilMat);
    soil.position.y = -3.8;
    g.add(soil);

    const tip = new THREE.Mesh(new THREE.ConeGeometry(R * 0.86, 26, 20), rockMat);
    tip.rotation.x = Math.PI;
    tip.position.y = -18;
    g.add(tip);

    // デカまいまい5体（GiantMaimaiの見た目をそのまま活用し、移動・ジャンプは専用制御）
    const specs = [
      { colorHex: '#f23b3b', cheekColor: 'rgba(255, 130, 150, 0.45)', outlineColor: 0x3b0d0c, mouthInnerColor: '#4a0b0b', mouthTongueColor: '#8f1d1d', lx: -24, lz: -36, spd: 5.5, ph: 0.0 },
      { colorHex: '#ffd32c', cheekColor: 'rgba(255, 128, 96, 0.52)', outlineColor: 0x452805, mouthInnerColor: '#8f251b', mouthTongueColor: '#d9483b', lx: 28, lz: -14, spd: 6.2, ph: 1.4 },
      { colorHex: '#ff82b8', cheekColor: 'rgba(255, 206, 228, 0.72)', outlineColor: 0x470f28, mouthInnerColor: '#7a1941', mouthTongueColor: '#e04884', lx: -26, lz: 10, spd: 5.0, ph: 2.7 },
      { colorHex: '#9954ff', cheekColor: 'rgba(255, 130, 195, 0.48)', outlineColor: 0x290c42, mouthInnerColor: '#47126b', mouthTongueColor: '#8b32b8', lx: 28, lz: 32, spd: 5.8, ph: 4.1 },
      { colorHex: '#59c7ff', cheekColor: 'rgba(255, 155, 195, 0.52)', outlineColor: 0x103652, mouthInnerColor: '#1f4e78', mouthTongueColor: '#4992cc', lx: -20, lz: 50, spd: 5.2, ph: 5.3 }
    ];

    for (const sp of specs) {
      const gm = new GiantMaimai(this.scene, {
        colorHex: sp.colorHex,
        cheekColor: sp.cheekColor,
        outlineColor: sp.outlineColor,
        mouthInnerColor: sp.mouthInnerColor,
        mouthTongueColor: sp.mouthTongueColor,
        startPos: new THREE.Vector3(gx + sp.lx, gy + 9.6, gz + sp.lz)
      });
      this.giantMaimais.push({
        mob: gm,
        baseX: gx + sp.lx,
        baseZ: gz + sp.lz,
        phase: sp.ph,
        speed: sp.spd
      });
    }
  }

  _buildTunnelZone() {
    // 昼と夜をつなぐ大きな雲＆光のトンネル
    const pStart = this.sampleAtS(this.tunnelStartS).pos;
    const pEnd = this.sampleAtS(this.tunnelEndS).pos;
    this.tunnelCenter.lerpVectors(pStart, pEnd, 0.5);

    const tunnelDir = new THREE.Vector3().subVectors(pEnd, pStart).normalize();
    const len = pStart.distanceTo(pEnd);
    const ringCount = 12;

    const ringGeo = new THREE.TorusGeometry(18.5, 2.2, 12, 32);
    const dayMat = new THREE.MeshToonMaterial({ color: 0xffffff });
    const twiMat = new THREE.MeshToonMaterial({ color: 0xc8a4ff });
    const nightMat = new THREE.MeshToonMaterial({ color: 0x5b3fa8 });

    for (let i = 0; i <= ringCount; i++) {
      const t = i / ringCount;
      const p = new THREE.Vector3().lerpVectors(pStart, pEnd, t);
      const mat = t < 0.35 ? dayMat : (t < 0.7 ? twiMat : nightMat);
      const arch = new THREE.Mesh(ringGeo, mat);
      arch.position.copy(p);
      arch.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tunnelDir);
      this.scene.add(arch);
    }

    // トンネル本体を包む半透明の光の筒
    const tubeGeo = new THREE.CylinderGeometry(19.2, 19.2, len, 28, 1, true);
    const tubeMat = new THREE.MeshBasicMaterial({
      color: 0x3b2378,
      transparent: true,
      opacity: 0.42,
      side: THREE.BackSide
    });
    const tube = new THREE.Mesh(tubeGeo, tubeMat);
    tube.position.copy(this.tunnelCenter);
    tube.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tunnelDir);
    this.scene.add(tube);
  }

  _buildStarsZone() {
    // ゴール手前の「たくさんの星の間をぬけて」ゾーンの立体スター（ぶつかると少し跳ね返る＋周囲の大量の装飾スター）
    const starShape = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 + Math.PI / 2;
      const r = i % 2 === 0 ? 1.0 : 0.46;
      if (i === 0) starShape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else starShape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    starShape.closePath();

    const starGeo = new THREE.ExtrudeGeometry(starShape, {
      depth: 0.36,
      bevelEnabled: true,
      bevelThickness: 0.14,
      bevelSize: 0.08,
      bevelSegments: 2,
      curveSegments: 6
    });
    starGeo.center();

    const starColors = [0xffe066, 0xffa6d8, 0x8ae8ff, 0xfff8cc];
    const starMats = starColors.map((c) => new THREE.MeshToonMaterial({ color: c, emissive: 0x2a1c00 }));

    const zoneStart = this.fireworkEndS - 20;
    const zoneEnd = this.goalS - 25;
    let seed = 321;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    const starCount = 96;
    for (let i = 0; i < starCount; i++) {
      const s = THREE.MathUtils.lerp(zoneStart, zoneEnd, i / (starCount - 1));
      const smp = this.sampleAtS(s);
      const sideOff = (rand() < 0.5 ? -1 : 1) * (2.4 + rand() * 14.5);
      const upOff = (rand() - 0.5) * 15.0;
      const pos = smp.pos.clone()
        .addScaledVector(smp.B, sideOff)
        .addScaledVector(smp.N, upOff);

      const scale = 0.42 + rand() * 0.45;
      const mesh = new THREE.Mesh(starGeo, starMats[i % starMats.length]);
      mesh.position.copy(pos);
      mesh.scale.setScalar(scale);
      this.scene.add(mesh);

      this.starObstacles.push({
        mesh,
        pos,
        r: scale * 0.85,
        rotSpeed: 0.9 + rand() * 1.4,
        phase: rand() * Math.PI * 2
      });
    }

    // 周囲の空いっぱいに広がる装飾スター群（InstancedMeshで軽量描画）
    const decoBuckets = [[], [], [], []];
    const decoStart = this.fireworkEndS - 55;
    const decoEnd = this.goalS + 45;
    const decoCount = 340;

    for (let i = 0; i < decoCount; i++) {
      const s = THREE.MathUtils.lerp(decoStart, decoEnd, rand());
      const smp = this.sampleAtS(s);
      const ang = rand() * Math.PI * 2;
      const radial = 17.5 + rand() * 52.0;
      const sideOff = Math.cos(ang) * radial;
      const upOff = Math.sin(ang) * radial * 0.65 + (rand() - 0.5) * 14.0;
      const pos = smp.pos.clone()
        .addScaledVector(smp.B, sideOff)
        .addScaledVector(smp.N, upOff);

      const scale = 0.45 + rand() * 1.15;
      decoBuckets[i % decoBuckets.length].push({
        pos,
        scale,
        rotY: rand() * Math.PI * 2,
        rotZ: (rand() - 0.5) * 0.6
      });
    }

    const dummy = new THREE.Object3D();
    decoBuckets.forEach((items, bIdx) => {
      if (items.length === 0) return;
      const inst = new THREE.InstancedMesh(starGeo, starMats[bIdx], items.length);
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        dummy.position.copy(it.pos);
        dummy.rotation.set(0, it.rotY, it.rotZ);
        dummy.scale.setScalar(it.scale);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
      }
      inst.instanceMatrix.needsUpdate = true;
      this.scene.add(inst);
    });
  }

  _buildGoalCloudZone() {
    const goalSmp = this.sampleAtS(this.goalS);
    const gp = goalSmp.pos;

    

    // ゴール地点の大きな白い雲の島
    const puffGeo = new THREE.SphereGeometry(1, 18, 14);
    const cloudMat = new THREE.MeshToonMaterial({ color: 0xffffff });
    const shadeMat = new THREE.MeshToonMaterial({ color: 0xdfebff });

    const cloudIsland = new THREE.Group();
    cloudIsland.position.set(gp.x, gp.y - 6.8, gp.z);
    this.scene.add(cloudIsland);

    const main = new THREE.Mesh(puffGeo, cloudMat);
    main.scale.set(32, 6.2, 32);
    cloudIsland.add(main);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const p = new THREE.Mesh(puffGeo, i % 2 === 0 ? cloudMat : shadeMat);
      p.position.set(Math.cos(a) * 22, -1.2, Math.sin(a) * 22);
      p.scale.set(14, 5, 14);
      cloudIsland.add(p);
    }

    // ゴールゲート
    const gateGroup = new THREE.Group();
    gateGroup.position.copy(gp);
    gateGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), goalSmp.T);
    this.scene.add(gateGroup);

    const poleMat = new THREE.MeshToonMaterial({ color: 0xffd166 });
    const poleGeo = new THREE.CylinderGeometry(0.45, 0.55, 22, 12);
    for (const px of [-14.5, 14.5]) {
      const pole = new THREE.Mesh(poleGeo, poleMat);
      pole.position.set(px, 4.5, 0);
      gateGroup.add(pole);
    }

    const bCanvas = document.createElement('canvas');
    bCanvas.width = 512;
    bCanvas.height = 128;
    const bCtx = bCanvas.getContext('2d');
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 16; x++) {
        bCtx.fillStyle = (x + y) % 2 === 0 ? '#ffffff' : '#ff6b9d';
        bCtx.fillRect(x * 32, y * 32, 32, 32);
      }
    }
    bCtx.fillStyle = 'rgba(255, 255, 255, 0.94)';
    bCtx.fillRect(140, 22, 232, 84);
    bCtx.fillStyle = '#e04274';
    bCtx.font = '900 56px sans-serif';
    bCtx.textAlign = 'center';
    bCtx.textBaseline = 'middle';
    bCtx.fillText('GOAL!', 256, 66);

    const bTex = new THREE.CanvasTexture(bCanvas);
    bTex.encoding = THREE.sRGBEncoding;
    const banner = new THREE.Mesh(
      new THREE.BoxGeometry(30.2, 4.2, 0.5),
      new THREE.MeshBasicMaterial({ map: bTex })
    );
    banner.position.set(0, 14.2, 0);
    gateGroup.add(banner);
  }

  _buildSceneryClouds() {
    // 昼空エリア周辺（コースや主要オブジェクトから離れた位置）に景色用の白い雲を配置
    const puffGeo = new THREE.SphereGeometry(1, 12, 9);
    const brightMat = new THREE.MeshToonMaterial({ color: 0xffffff });
    const shadeMat = new THREE.MeshToonMaterial({ color: 0xe6f2ff });

    const brightList = [];
    const shadeList = [];

    let seed = 909;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    const isClearOfCourse = (x, y, z) => {
      // 夜エリア（花火〜星〜ゴール側）には景観雲を置かない
      if (z > -200 && x < 105 && x > -140) return false;
      // 巨大入道雲・巨人島・お城付近を避ける
      if (Math.hypot(x - 135, z + 910) < 105) return false;
      if (Math.hypot(x - this.giantIslandCenter.x, z - this.giantIslandCenter.z) < 92) return false;
      if (Math.hypot(x - 18, z + 625) < 46) return false;

      for (let i = 0; i < this.courseSamples.length; i += 2) {
        const sp = this.courseSamples[i].pos;
        const dx = x - sp.x;
        const dy = (y - sp.y) * 0.85;
        const dz = z - sp.z;
        if (dx * dx + dy * dy + dz * dz < 54 * 54) {
          return false;
        }
      }
      return true;
    };

    let placed = 0;
    for (let attempt = 0; attempt < 550 && placed < 72; attempt++) {
      const x = -340 + rand() * 720;
      const y = -8 + rand() * 165;
      const z = -1140 + rand() * 1160;

      if (!isClearOfCourse(x, y, z)) continue;

      const scale = 0.9 + rand() * 1.65;
      const rx = 12 * scale;
      const ry = 4.2 * scale;
      const rz = 10.5 * scale;

      brightList.push({ x, y, z, sx: rx, sy: ry, sz: rz });
      shadeList.push({
        x: x - rx * 0.56,
        y: y - ry * 0.14,
        z: z + rz * 0.28,
        sx: rx * 0.62,
        sy: ry * 0.78,
        sz: rz * 0.62
      });
      shadeList.push({
        x: x + rx * 0.58,
        y: y - ry * 0.14,
        z: z - rz * 0.26,
        sx: rx * 0.6,
        sy: ry * 0.76,
        sz: rz * 0.6
      });
      if (rand() > 0.35) {
        brightList.push({
          x: x + (rand() - 0.5) * rx * 0.5,
          y: y + ry * 0.32,
          z: z + (rand() - 0.5) * rz * 0.5,
          sx: rx * 0.52,
          sy: ry * 0.68,
          sz: rz * 0.52
        });
      }
      placed++;
    }

    const dummy = new THREE.Object3D();
    const createInst = (items, mat) => {
      if (items.length === 0) return;
      const inst = new THREE.InstancedMesh(puffGeo, mat, items.length);
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        dummy.position.set(it.x, it.y, it.z);
        dummy.scale.set(it.sx, it.sy, it.sz);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
      }
      inst.instanceMatrix.needsUpdate = true;
      this.scene.add(inst);
    };

    createInst(brightList, brightMat);
    createInst(shadeList, shadeMat);
  }

  _buildRingCourse() {
    // 輪っか：縁のみ（面なし）、半径 14.5（巨人島付近は1.65倍に拡大）
    const totalRings = 34;
    const ringGeo = new THREE.TorusGeometry(this.ringRadius, 0.34, 12, 44);
    const innerRingGeo = new THREE.TorusGeometry(this.ringRadius * 0.88, 0.12, 8, 36);

    for (let i = 0; i < totalRings; i++) {
      const frac = (i + 1) / (totalRings + 0.5);
      const s = THREE.MathUtils.lerp(85, this.goalS - 22, frac);
      const smp = this.sampleAtS(s);
      const isGiantZone = smp.pos.distanceTo(this.giantIslandCenter) <= 130.0;
      const baseScale = isGiantZone ? 1.65 : 1.0;

      const group = new THREE.Group();
      group.position.copy(smp.pos);
      this._tmpQuat.setFromUnitVectors(new THREE.Vector3(0, 0, 1), smp.T);
      group.quaternion.copy(this._tmpQuat);
      group.scale.setScalar(baseScale);

      const torusMat = new THREE.MeshBasicMaterial({
        color: 0x38e574,
        transparent: true,
        opacity: 0.95
      });
      group.add(new THREE.Mesh(ringGeo, torusMat));

      const innerMat = new THREE.MeshBasicMaterial({
        color: 0xaefcc6,
        transparent: true,
        opacity: 0.78
      });
      group.add(new THREE.Mesh(innerRingGeo, innerMat));

      group.visible = false;
      this.scene.add(group);

      this.rings.push({
        group,
        torusMat,
        innerMat,
        pos: smp.pos.clone(),
        dir: smp.T.clone(),
        s,
        baseScale,
        radius: this.ringRadius * baseScale,
        passed: false
      });
    }
  }

  _createBroomMesh(bandColorHex = 0x4a2408) {
    const broom = new THREE.Group();
    const handleMat = new THREE.MeshToonMaterial({ color: 0xd99b4b });
    const outlineMat = new THREE.MeshBasicMaterial({ color: 0x241407, side: THREE.BackSide });
    const bandMat = new THREE.MeshToonMaterial({ color: bandColorHex });
    const bristleMat = new THREE.MeshToonMaterial({ color: 0xf5cf3d });

    const handleGeo = new THREE.CylinderGeometry(0.08, 0.08, 3.4, 10);
    handleGeo.rotateX(Math.PI / 2);
    const handle = new THREE.Mesh(handleGeo, handleMat);
    handle.position.set(0, -0.42, 0.1);
    broom.add(handle);

    const handleOut = new THREE.Mesh(handleGeo, outlineMat);
    handleOut.position.copy(handle.position);
    handleOut.scale.set(1.18, 1.02, 1.18);
    broom.add(handleOut);

    const bandGeo = new THREE.CylinderGeometry(0.24, 0.22, 0.22, 10);
    bandGeo.rotateX(Math.PI / 2);
    const band = new THREE.Mesh(bandGeo, bandMat);
    band.position.set(0, -0.42, -1.25);
    broom.add(band);

    const saddleMat = new THREE.MeshToonMaterial({ color: 0x8a4d24 });
    const saddleGeo = new THREE.SphereGeometry(0.34, 14, 9);
    const saddle = new THREE.Mesh(saddleGeo, saddleMat);
    saddle.position.set(0, -0.08, -0.15);
    saddle.scale.set(1.25, 0.32, 0.75);
    broom.add(saddle);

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
      curveSegments: 8
    });
    bristleGeo.center();
    bristleGeo.rotateY(Math.PI / 2);

    const bristle = new THREE.Mesh(bristleGeo, bristleMat);
    bristle.position.set(0, -0.42, -1.95);
    broom.add(bristle);

    const bristleOut = new THREE.Mesh(bristleGeo, outlineMat);
    bristleOut.position.copy(bristle.position);
    bristleOut.scale.set(1.08, 1.12, 1.08);
    broom.add(bristleOut);

    return broom;
  }

  _createAngelCharacterGroup() {
    const s = AngelMob.getSharedAssets();
    const g = new THREE.Group();

    const body = new THREE.Mesh(s.bodyGeo, s.bodyMat);
    body.position.y = 0.26;
    g.add(body);

    const bodyOut = new THREE.Mesh(s.bodyGeo, s.outlineMat);
    bodyOut.position.y = 0.26;
    bodyOut.scale.set(1.09, 1.05, 1.09);
    g.add(bodyOut);

    const belt = new THREE.Mesh(s.beltGeo, s.beltMat);
    belt.position.y = 0.38;
    g.add(belt);

    const head = new THREE.Mesh(s.headGeo, s.headMat);
    head.position.y = 0.7;
    head.rotation.y = -Math.PI / 2;
    g.add(head);

    const headOut = new THREE.Mesh(s.headGeo, s.outlineMat);
    headOut.position.y = 0.7;
    headOut.scale.setScalar(1.085);
    g.add(headOut);

    for (const sx of [-0.26, 0.26]) {
      const hair = new THREE.Mesh(s.hairGeo, s.hairMat);
      hair.position.set(sx, 0.6, -0.04);
      hair.scale.set(0.95, 1.3, 0.95);
      g.add(hair);
    }

    const halo = new THREE.Mesh(s.haloGeo, s.haloMat);
    halo.rotation.x = Math.PI / 2;
    halo.position.y = 1.16;
    g.add(halo);

    const lw = new THREE.Group();
    lw.position.set(-0.08, 0.44, -0.23);
    lw.add(new THREE.Mesh(s.wingGeo, s.wingMat));
    g.add(lw);

    const rw = new THREE.Group();
    rw.position.set(0.08, 0.44, -0.23);
    rw.scale.x = -1;
    rw.add(new THREE.Mesh(s.wingGeo, s.wingMat));
    g.add(rw);

    g.scale.setScalar(1.05);
    g.position.set(0, 0.14, 0);
    return { group: g, leftWing: lw, rightWing: rw };
  }

  _createSpikeCharacterGroup() {
    // mini_pinball のとげとげをそのままほうき仕様で再現
    const g = new THREE.Group();
    const blackMat = new THREE.MeshBasicMaterial({ color: 0x0a0a0e });

    const eyeCanvas = document.createElement('canvas');
    eyeCanvas.width = 256;
    eyeCanvas.height = 128;
    const eCtx = eyeCanvas.getContext('2d');
    const drawAngryEye = (cx, cy, tiltDir) => {
      eCtx.save();
      eCtx.translate(cx, cy);
      eCtx.fillStyle = '#ffffff';
      eCtx.beginPath();
      eCtx.arc(0, 0, 26, 0, Math.PI * 2);
      eCtx.fill();
      eCtx.fillStyle = '#0a0a0e';
      eCtx.beginPath();
      eCtx.arc(tiltDir * -1.5, -1, 13.5, 0, Math.PI * 2);
      eCtx.fill();
      eCtx.rotate(tiltDir * 0.28);
      eCtx.fillStyle = '#0a0a0e';
      eCtx.fillRect(-34, -34, 68, 25);
      eCtx.restore();
    };
    drawAngryEye(76, 68, 1);
    drawAngryEye(180, 68, -1);

    const eyeTex = new THREE.CanvasTexture(eyeCanvas);
    eyeTex.encoding = THREE.sRGBEncoding;
    const eyePlaneMat = new THREE.MeshBasicMaterial({ map: eyeTex, transparent: true, depthWrite: false });
    const eyePlaneGeo = new THREE.PlaneGeometry(0.84, 0.42);

    const core = new THREE.Mesh(new THREE.SphereGeometry(0.56, 18, 14), blackMat);
    g.add(core);

    const coneGeo = new THREE.ConeGeometry(0.10, 0.46, 5);
    const upVec = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      const dir = new THREE.Vector3(Math.cos(a), Math.sin(a), 0);
      const cone = new THREE.Mesh(coneGeo, blackMat);
      cone.position.copy(dir).multiplyScalar(0.62);
      cone.quaternion.setFromUnitVectors(upVec, dir);
      g.add(cone);
    }
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + 0.2;
      const dir = new THREE.Vector3(Math.cos(a) * 0.72, Math.sin(a) * 0.72, 0.55).normalize();
      const cone = new THREE.Mesh(coneGeo, blackMat);
      cone.position.copy(dir).multiplyScalar(0.58);
      cone.quaternion.setFromUnitVectors(upVec, dir);
      g.add(cone);
    }

    const eyeMesh = new THREE.Mesh(eyePlaneGeo, eyePlaneMat);
    eyeMesh.position.set(0, -0.02, 0.58);
    g.add(eyeMesh);

    g.position.set(0, 0.55, 0);
    return g;
  }

  _buildRacers() {
    // 主人公以外の7名＋各自のほうき（gridIndex 0..6 に配置）
    const defs = [
      { id: 'white', name: 'しろまいまい', band: 0x359c5b, trail: 0x62f58f, baseTime: 72.0, laneU: -3.8, laneN: 1.5, gridIdx: 0 },
      { id: 'star', name: 'スターくん', band: 0xf5b82e, trail: 0xffe466, baseTime: 73.5, laneU: 3.8, laneN: 2.2, gridIdx: 1 },
      { id: 'angel', name: '天使さん', band: 0x6bc8ff, trail: 0x99e6ff, baseTime: 75.0, laneU: -1.8, laneN: -1.6, gridIdx: 2 },
      { id: 'heart', name: 'ハートちゃん', band: 0xf4538a, trail: 0xff8fc0, baseTime: 76.5, laneU: 1.8, laneN: 1.0, gridIdx: 3 },
      { id: 'purple', name: 'むらさきまいまい', band: 0x9954ff, trail: 0xc59eff, baseTime: 78.0, laneU: -4.8, laneN: -0.8, gridIdx: 4 },
      { id: 'pink', name: 'ぴんくまいまい', band: 0xff82b8, trail: 0xffb3da, baseTime: 79.5, laneU: 4.8, laneN: -1.2, gridIdx: 5 },
      { id: 'spike', name: 'とげまい', band: 0x22222c, trail: 0x9b66ff, baseTime: 81.2, laneU: 0.0, laneN: -2.6, gridIdx: 6 }
    ];

    for (const d of defs) {
      const root = new THREE.Group();
      const broom = this._createBroomMesh(d.band);
      root.add(broom);

      let riderObj = null;
      let wingHooks = null;

      if (d.id === 'white') {
        const wb = new WhiteMaimaiBuddy(new THREE.Vector3(0, 0, 0));
        wb.group.position.set(0, 0.56, 0);
        wb.group.rotation.y = 0;
        root.add(wb.group);
        riderObj = wb;
      } else if (d.id === 'star') {
        const sb = new StarBuddy(new THREE.Vector3(0, 0, 0));
        sb.group.position.set(0, 0.58, 0);
        sb.group.rotation.y = 0;
        root.add(sb.group);
        riderObj = sb;
      } else if (d.id === 'heart') {
        const hb = new HeartBuddy(new THREE.Vector3(0, 0, 0));
        hb.group.position.set(0, 0.62, 0);
        hb.group.rotation.y = 0;
        root.add(hb.group);
        riderObj = hb;
        wingHooks = { left: hb.leftWingPivot, right: hb.rightWingPivot };
      } else if (d.id === 'purple') {
        const pb = new PurpleMaimaiBuddy(new THREE.Vector3(0, 0, 0));
        pb.group.position.set(0, 0.54, 0);
        pb.group.rotation.y = 0;
        root.add(pb.group);
        riderObj = pb;
      } else if (d.id === 'pink') {
        const pkb = new PinkMaimaiBuddy(new THREE.Vector3(0, 0, 0));
        pkb.group.position.set(0, 0.54, 0);
        pkb.group.rotation.y = 0;
        root.add(pkb.group);
        riderObj = pkb;
      } else if (d.id === 'angel') {
        const ag = this._createAngelCharacterGroup();
        root.add(ag.group);
        wingHooks = { left: ag.leftWing, right: ag.rightWing };
      } else {
        const spk = this._createSpikeCharacterGroup();
        root.add(spk);
      }

      this.scene.add(root);

      this.racers.push({
        ...d,
        root,
        riderObj,
        wingHooks,
        pos: new THREE.Vector3(),
        prevPos: new THREE.Vector3(),
        bumpVel: new THREE.Vector3(),
        startLaneU: d.laneU,
        startLaneN: d.laneN,
        currentSpeed: 0,
        yaw: Math.PI,
        pitch: 0,
        hitSlowTimer: 0,
        hitCooldown: 0,
        s: 0,
        finished: false,
        finishTime: 0,
        trailTimer: Math.random() * 0.08
      });
    }

    // 主人公用のほうきも用意
    this.playerBroom = this._createBroomMesh(0x4a2408);
    this.playerBroom.visible = false;
    this.scene.add(this.playerBroom);
  }

  startNewRun(player) {
    this.time = 0;
    this.elapsedTime = 0;
    this.playerFinishTime = 0;
    this.cachedStandings = null;
    this.runState = 'intro';
    this.stateTimer = 0;
    this.countdownStep = 4;
    this.goalTimer = 0;
    this.boostTimer = 0;
    this.isNewBestTime = false;
    this.isNewBestRank = false;

    this.forwardSpeed = 0;
    this.turnVelocity = 0;
    this.verticalVelocity = 0;
    this.pitchAngle = 0;
    this.rollTilt = 0;
    this.currentRingIndex = 0;
    this.lastSafeRingIndex = -1;
    this.playerProgressS = 0;
    this.playerRank = 8;
    this.finalRank = 8;
    this.finishedCount = 0;

    // 昼空初期化
    this.nightMix = 0;
    this.skyUniforms.uNight.value = 0;
    this.starUniforms.uNight.value = 0;
    this.scene.fog.color.copy(this.dayFogColor);
    this.hemiLight.intensity = 0.9;
    this.dirLight.intensity = 0.8;

    // 輪っかリセット
    for (const r of this.rings) {
      r.passed = false;
      r.group.visible = false;
      r.group.scale.setScalar(r.baseScale);
    }
    this._updateRingVisibilities();

    // パーティクル・花火リセット
    for (const p of this.particles) {
      this.scene.remove(p.mesh);
      p.mat.dispose();
    }
    this.particles = [];
    for (const rk of this.fireworkRockets) this.scene.remove(rk.mesh);
    this.fireworkRockets = [];
    for (const b of this.fireworkBursts) this.scene.remove(b.group);
    this.fireworkBursts = [];

    // レーサーをF1グリッドに配置（調子係数をランダム設定）
    for (const r of this.racers) {
      const slot = this.gridSlots[r.gridIdx];
      r.pos.copy(slot);
      r.prevPos.copy(slot);
      r.bumpVel.set(0, 0, 0);
      r.hitSlowTimer = 0;
      r.hitCooldown = 0;
      r.s = Math.max(0, this._findNearestS(slot));
      const startSmp = this.sampleAtS(r.s);
      const diff = this._tmpVec1.subVectors(slot, startSmp.pos);
      r.startLaneU = diff.dot(startSmp.B);
      r.startLaneN = diff.dot(startSmp.N);
      r.currentSpeed = 0;
      // レースごとにNPC各自の調子を 0.94 〜 1.06 倍の間でランダム化
      r.paceCondition = 0.94 + Math.random() * 0.12;
      r.paceWobblePhase = Math.random() * Math.PI * 2;
      r.yaw = Math.PI;
      r.pitch = 0;
      r.finished = false;
      r.finishTime = 0;
      r.root.position.copy(slot);
      r.root.rotation.order = 'YXZ';
      r.root.rotation.set(0, Math.PI, 0);
    }

    // 主人公は最後尾（8番手）
    const pSlot = this.gridSlots[7];
    this.turnYaw = Math.PI;
    this.camYaw = Math.PI;
    this.camPitch = 0.24;
    this.camDragging = false;
    this.camDragTimer = 0;

    player.facingYaw = this.turnYaw;
    player.resetTo(pSlot);
    player.velocity.set(0, 0, 0);
    player.airJumpsLeft = 0;
    player.setExpression('happy');
    this.prevPlayerPos.copy(pSlot);

    this.playerBroom.position.set(pSlot.x, pSlot.y - 0.24, pSlot.z);
    this.playerBroom.rotation.set(0, this.turnYaw, 0);
    this.playerBroom.visible = true;
  }

  beginCountdown() {
    if (this.runState !== 'intro') return;
    this.runState = 'countdown';
    this.stateTimer = 0;
    this.countdownStep = 4;
  }

  _updateRingVisibilities() {
    for (let i = 0; i < this.rings.length; i++) {
      const r = this.rings[i];
      if (r.passed) {
        r.group.visible = false;
        continue;
      }
      if (i === this.currentRingIndex) {
        r.group.visible = true;
        r.torusMat.color.setHex(0x38e574);
        r.innerMat.color.setHex(0xaefcc6);
        r.torusMat.opacity = 0.96;
        r.innerMat.opacity = 0.82;
      } else if (i === this.currentRingIndex + 1) {
        r.group.visible = true;
        r.torusMat.color.setHex(0x5ee8c2);
        r.innerMat.color.setHex(0xd0faee);
        r.torusMat.opacity = 0.42;
        r.innerMat.opacity = 0.28;
      } else {
        r.group.visible = false;
      }
    }
  }

  _spawnTrailParticle(pos, colorHex, scale = 0.72) {
    const starGeo = Player._getSharedStarGeo ? Player._getSharedStarGeo() : new THREE.OctahedronGeometry(0.16, 0);
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const mesh = new THREE.Mesh(starGeo, mat);
    mesh.position.copy(pos);
    mesh.scale.setScalar(scale);
    this.scene.add(mesh);
    this.particles.push({
      mesh,
      mat,
      vel: new THREE.Vector3((Math.random() - 0.5) * 2.2, (Math.random() - 0.5) * 2.2, (Math.random() - 0.5) * 2.2),
      rotVel: (Math.random() - 0.5) * 14,
      age: 0,
      life: 0.45 + Math.random() * 0.2,
      startScale: scale
    });
  }

  _spawnRingBurst(centerPos) {
    const palette = [0x38e574, 0x76ff9d, 0xfff478, 0xffffff];
    for (let i = 0; i < 18; i++) {
      const ang = (i / 18) * Math.PI * 2;
      const spd = 6.5 + Math.random() * 5.0;
      const starGeo = Player._getSharedStarGeo ? Player._getSharedStarGeo() : new THREE.OctahedronGeometry(0.18, 0);
      const mat = new THREE.MeshBasicMaterial({
        color: palette[i % palette.length],
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });
      const mesh = new THREE.Mesh(starGeo, mat);
      mesh.position.copy(centerPos);
      mesh.scale.setScalar(1.2);
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        mat,
        vel: new THREE.Vector3(Math.cos(ang) * spd, (Math.random() - 0.2) * 5.5, Math.sin(ang) * spd),
        rotVel: (Math.random() - 0.5) * 16,
        age: 0,
        life: 0.55 + Math.random() * 0.25,
        startScale: 1.2
      });
    }
  }

  _updateParticles(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.age += dt;
      const t = p.age / p.life;
      if (t >= 1) {
        this.scene.remove(p.mesh);
        p.mat.dispose();
        this.particles.splice(i, 1);
      } else {
        p.mesh.position.addScaledVector(p.vel, dt);
        p.mesh.rotation.x += p.rotVel * dt;
        p.mesh.rotation.y += p.rotVel * dt;
        p.mesh.scale.setScalar(Math.max(0.01, p.startScale * (1 - t * 0.68)));
        p.mat.opacity = 0.9 * (1 - t);
      }
    }
  }

  _updateGiantMaimais(dt) {
    const gx = this.giantIslandCenter.x;
    const gy = this.giantIslandCenter.y;
    const gz = this.giantIslandCenter.z;

    for (const item of this.giantMaimais) {
      const gm = item.mob;
      gm.prevPos.copy(gm.position);
      const t = this.time * 0.55 + item.phase;
      const nx = item.baseX + Math.sin(t) * 18.0;
      const nz = item.baseZ + Math.cos(t * 0.75) * 14.0;
      const hop = Math.max(0, Math.sin(this.time * 1.4 + item.phase * 1.3));
      const ny = gy + gm.radius + (hop > 0.7 ? Math.sin(((hop - 0.7) / 0.3) * Math.PI) * 5.5 : 0);

      gm.position.set(nx, ny, nz);
      const dx = gm.position.x - gm.prevPos.x;
      const dz = gm.position.z - gm.prevPos.z;
      const step = Math.hypot(dx, dz);
      if (step > 0.002) {
        this._tmpVec1.set(dx, 0, dz).normalize();
        this._tmpVec2.crossVectors(this._tmpAxisY, this._tmpVec1).normalize();
        this._tmpQuat.setFromAxisAngle(this._tmpVec2, step / gm.radius);
        gm.rollQuat.premultiply(this._tmpQuat).normalize();
      }
      gm.group.position.copy(gm.position);
      gm.rollHolder.quaternion.copy(gm.rollQuat);
      gm.dropShadow.visible = true;
      gm.dropShadow.position.set(nx, gy + 0.08, nz);
      gm.dropShadow.rotation.x = -Math.PI / 2;
      const distH = Math.max(0, ny - gm.radius - gy);
      gm.dropShadow.scale.setScalar(Math.max(0.45, 1.0 - distH * 0.03));

      // 境界内に収める
      const dr = Math.hypot(nx - gx, nz - gz);
      if (dr > this.giantIslandRadius - gm.radius) {
        item.baseX = THREE.MathUtils.lerp(item.baseX, gx, dt * 0.5);
        item.baseZ = THREE.MathUtils.lerp(item.baseZ, gz, dt * 0.5);
      }
    }
  }

  _spawnFireworkBurst(cx, cy, cz, sound) {
    if (this.fireworkBursts.length >= 4) return;
    const palettes = [
      [0xff7eb6, 0xffe066, 0x7af5ff, 0xffffff],
      [0x7af5ff, 0xc792ff, 0xff9ad5, 0xfff5aa],
      [0xffe066, 0xff708d, 0x9effc6, 0xffffff]
    ];
    const scheme = palettes[Math.floor(Math.random() * palettes.length)].map((h) => new THREE.Color(h));

    if (sound && typeof sound.playFirework === 'function') {
      sound.playFirework(0.85);
    }

    const group = new THREE.Group();
    const count = 90;
    const dirs = [];
    const speeds = [];
    const pointPos = new Float32Array(count * 3);
    const pointCol = new Float32Array(count * 3);

    const trailGeo = new THREE.CylinderGeometry(0.08, 0.02, 1, 5);
    const trailMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const trailMesh = new THREE.InstancedMesh(trailGeo, trailMat, count);
    trailMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    group.add(trailMesh);

    const tmpColor = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const y = 1 - (i / (count - 1)) * 2;
      const rXZ = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = i * 2.399963;
      dirs.push(new THREE.Vector3(Math.cos(theta) * rXZ, y, Math.sin(theta) * rXZ).normalize());
      speeds.push((i % 2 === 0 ? 22 : 15) + Math.random() * 4);

      tmpColor.copy(scheme[i % scheme.length]);
      trailMesh.setColorAt(i, tmpColor);
      pointCol[i * 3] = tmpColor.r;
      pointCol[i * 3 + 1] = tmpColor.g;
      pointCol[i * 3 + 2] = tmpColor.b;
      pointPos[i * 3] = cx;
      pointPos[i * 3 + 1] = cy;
      pointPos[i * 3 + 2] = cz;
    }
    if (trailMesh.instanceColor) trailMesh.instanceColor.needsUpdate = true;

    const ptsGeo = new THREE.BufferGeometry();
    ptsGeo.setAttribute('position', new THREE.BufferAttribute(pointPos, 3));
    ptsGeo.setAttribute('color', new THREE.BufferAttribute(pointCol, 3));
    const ptsMat = new THREE.PointsMaterial({
      size: 1.6,
      map: this.sparkGlowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    group.add(new THREE.Points(ptsGeo, ptsMat));

    this.scene.add(group);
    this.fireworkBursts.push({
      group,
      origin: new THREE.Vector3(cx, cy, cz),
      dirs,
      speeds,
      trailGeo,
      trailMat,
      trailMesh,
      ptsGeo,
      ptsMat,
      life: 0,
      maxLife: 2.3
    });
  }

  _updateFireworks(dt, playerPos, sound) {
    const inZone =
      this.runState === 'racing' &&
      this.playerProgressS >= this.fireworkStartS - 50 &&
      this.playerProgressS <= this.fireworkEndS + 60;

    if (inZone) {
      this.fireworkTimer -= dt;
      if (this.fireworkTimer <= 0) {
        this.fireworkTimer = 0.85 + Math.random() * 0.55;
        const aheadS = Math.min(this.goalS, this.playerProgressS + 55 + Math.random() * 55);
        const smp = this.sampleAtS(aheadS);
        const side = (Math.random() < 0.5 ? -1 : 1) * (16 + Math.random() * 20);
        const tx = smp.pos.x + smp.B.x * side;
        const ty = smp.pos.y + 4 + Math.random() * 14;
        const tz = smp.pos.z + smp.B.z * side;

        const mat = new THREE.MeshBasicMaterial({
          color: 0xfff5aa,
          transparent: true,
          opacity: 0.75,
          depthWrite: false,
          blending: THREE.AdditiveBlending
        });
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.8, 0.24), mat);
        mesh.position.set(tx, ty - 14, tz);
        this.scene.add(mesh);
        this.fireworkRockets.push({ mesh, mat, targetX: tx, targetY: ty, targetZ: tz, life: 0, maxLife: 0.28 });
      }
    }

    for (let i = this.fireworkRockets.length - 1; i >= 0; i--) {
      const rk = this.fireworkRockets[i];
      rk.life += dt;
      const t = Math.min(1, rk.life / rk.maxLife);
      rk.mesh.position.y = THREE.MathUtils.lerp(rk.targetY - 14, rk.targetY, t);
      if (t >= 1) {
        this.scene.remove(rk.mesh);
        this.fireworkRockets.splice(i, 1);
        this._spawnFireworkBurst(rk.targetX, rk.targetY, rk.targetZ, sound);
      }
    }

    const headVec = new THREE.Vector3();
    const tailVec = new THREE.Vector3();
    const diffVec = new THREE.Vector3();
    const midVec = new THREE.Vector3();
    const scaleVec = new THREE.Vector3(1, 1, 1);

    for (let i = this.fireworkBursts.length - 1; i >= 0; i--) {
      const b = this.fireworkBursts[i];
      b.life += dt;
      const t = b.life / b.maxLife;
      if (t >= 1) {
        this.scene.remove(b.group);
        b.trailGeo.dispose();
        b.trailMat.dispose();
        b.ptsGeo.dispose();
        b.ptsMat.dispose();
        this.fireworkBursts.splice(i, 1);
        continue;
      }

      const pPos = b.ptsGeo.attributes.position.array;
      const headScale = 1 - Math.pow(1 - t, 2.2);
      const tailScale = 1 - Math.pow(1 - Math.max(0, t - 0.16), 2.0);
      const dropH = 4.2 * t * t;
      const dropT = 4.2 * Math.max(0, t - 0.16) * Math.max(0, t - 0.16);

      for (let j = 0; j < b.dirs.length; j++) {
        const dir = b.dirs[j];
        headVec.set(
          b.origin.x + dir.x * b.speeds[j] * headScale,
          b.origin.y + dir.y * b.speeds[j] * headScale - dropH,
          b.origin.z + dir.z * b.speeds[j] * headScale
        );
        tailVec.set(
          b.origin.x + dir.x * b.speeds[j] * tailScale,
          b.origin.y + dir.y * b.speeds[j] * tailScale - dropT,
          b.origin.z + dir.z * b.speeds[j] * tailScale
        );
        pPos[j * 3] = headVec.x;
        pPos[j * 3 + 1] = headVec.y;
        pPos[j * 3 + 2] = headVec.z;

        diffVec.subVectors(headVec, tailVec);
        const len = diffVec.length();
        if (len > 0.001) {
          midVec.addVectors(headVec, tailVec).multiplyScalar(0.5);
          diffVec.divideScalar(len);
          this._tmpQuat.setFromUnitVectors(this._tmpAxisY, diffVec);
          scaleVec.set(1, len, 1);
          this._tmpMat4.compose(midVec, this._tmpQuat, scaleVec);
          b.trailMesh.setMatrixAt(j, this._tmpMat4);
        }
      }
      b.trailMesh.instanceMatrix.needsUpdate = true;
      b.ptsGeo.attributes.position.needsUpdate = true;
      const fade = t < 0.65 ? 1.0 : Math.max(0, 1 - (t - 0.65) / 0.35);
      b.trailMat.opacity = 0.62 * fade;
      b.ptsMat.opacity = 0.72 * fade;
    }
  }

  _resolveRacerObstacles(r, playerPos, sound) {
    const p = r.pos;
    const rr = 0.9;
    let hitType = null;

    // 1. 建物コライダー
    for (const col of this.buildingColliders) {
      if (p.y + rr < col.yMin || p.y - rr > col.yMax) continue;
      const dx = p.x - col.x;
      const dz = p.z - col.z;
      const d = Math.hypot(dx, dz);
      if (d < col.r + rr && d > 0.001) {
        if (p.y > col.yMax - 1.2) {
          p.y = col.yMax + rr;
          r.bumpVel.y = Math.max(r.bumpVel.y, 4.0);
        } else {
          const nx = dx / d;
          const nz = dz / d;
          const pen = col.r + rr - d;
          p.x += nx * pen;
          p.z += nz * pen;
          r.bumpVel.x += nx * 8.5;
          r.bumpVel.z += nz * 8.5;
        }
        r.hitSlowTimer = Math.max(r.hitSlowTimer, 0.45);
        hitType = 'land';
      }
    }

    // 2. お城コライダー
    for (const col of this.castleColliders) {
      if (p.y + rr < col.yMin || p.y - rr > col.yMax) continue;
      const dx = p.x - col.x;
      const dz = p.z - col.z;
      const d = Math.hypot(dx, dz);
      if (d < col.r + rr && d > 0.001) {
        const nx = dx / d;
        const nz = dz / d;
        const pen = col.r + rr - d;
        p.x += nx * pen;
        p.z += nz * pen;
        r.bumpVel.x += nx * 8.5;
        r.bumpVel.z += nz * 8.5;
        r.hitSlowTimer = Math.max(r.hitSlowTimer, 0.45);
        hitType = 'land';
      }
    }

    // 3. 入道雲コライダー
    for (const col of this.cumulonimbusColliders) {
      const dx = p.x - col.cx;
      const dy = p.y - col.cy;
      const dz = p.z - col.cz;
      const maxR = Math.max(col.rx, col.ry, col.rz) + rr;
      if (dx * dx + dy * dy + dz * dz > maxR * maxR) continue;
      const k = Math.sqrt((dx / col.rx) ** 2 + (dy / col.ry) ** 2 + (dz / col.rz) ** 2);
      if (k < 1.0 && k > 0.001) {
        const nx = dx / (col.rx * col.rx);
        const ny = dy / (col.ry * col.ry);
        const nz = dz / (col.rz * col.rz);
        const len = Math.hypot(nx, ny, nz) || 1;
        const ux = nx / len;
        const uy = ny / len;
        const uz = nz / len;
        const surfDist = Math.hypot(dx - dx / k, dy - dy / k, dz - dz / k);
        const pen = rr + surfDist;
        p.x += ux * pen;
        p.y += uy * pen;
        p.z += uz * pen;
        r.bumpVel.x += ux * 7.5;
        r.bumpVel.y += uy * 7.5;
        r.bumpVel.z += uz * 7.5;
        r.hitSlowTimer = Math.max(r.hitSlowTimer, 0.42);
        hitType = 'land';
      }
    }

    // 4. 巨人島の地面＆でかまいまいたち
    const gx = this.giantIslandCenter.x;
    const gy = this.giantIslandCenter.y;
    const gz = this.giantIslandCenter.z;
    if (Math.hypot(p.x - gx, p.z - gz) <= this.giantIslandRadius + rr && p.y - rr < gy && p.y > gy - 8) {
      p.y = gy + rr + 0.3;
      r.bumpVel.y = Math.max(r.bumpVel.y, 4.5);
      r.hitSlowTimer = Math.max(r.hitSlowTimer, 0.35);
    }

    for (const item of this.giantMaimais) {
      const gm = item.mob;
      const dx = p.x - gm.position.x;
      const dy = p.y - gm.position.y;
      const dz = p.z - gm.position.z;
      const distSq = dx * dx + dy * dy + dz * dz;
      const minD = rr + gm.radius;
      if (distSq < minD * minD && distSq > 0.0001) {
        const dist = Math.sqrt(distSq);
        const nx = dx / dist;
        const ny = dy / dist;
        const nz = dz / dist;
        const pen = minD - dist;
        p.x += nx * pen;
        p.y += ny * pen;
        p.z += nz * pen;
        r.bumpVel.set(nx * 14.5, ny * 10.0 + 3.5, nz * 14.5);
        r.hitSlowTimer = Math.max(r.hitSlowTimer, 0.58);
        hitType = 'bounce';
      }
    }

    // 5. 星障害物
    for (const st of this.starObstacles) {
      const dx = p.x - st.pos.x;
      const dy = p.y - st.pos.y;
      const dz = p.z - st.pos.z;
      const distSq = dx * dx + dy * dy + dz * dz;
      const minD = rr + st.r;
      if (distSq < minD * minD && distSq > 0.0001) {
        const dist = Math.sqrt(distSq);
        const nx = dx / dist;
        const ny = dy / dist;
        const nz = dz / dist;
        const pen = minD - dist;
        p.x += nx * pen;
        p.y += ny * pen;
        p.z += nz * pen;
        r.bumpVel.set(nx * 10.5, ny * 8.5, nz * 10.5);
        r.hitSlowTimer = Math.max(r.hitSlowTimer, 0.45);
        hitType = 'land';
      }
    }

    // 6. 他のレーサー同士の押し出し
    for (const other of this.racers) {
      if (other === r || other.finished) continue;
      const dx = p.x - other.pos.x;
      const dy = p.y - other.pos.y;
      const dz = p.z - other.pos.z;
      const distSq = dx * dx + dy * dy + dz * dz;
      const minD = rr * 2;
      if (distSq < minD * minD && distSq > 0.0001) {
        const dist = Math.sqrt(distSq);
        const pen = (minD - dist) * 0.5;
        const nx = dx / dist;
        const ny = dy / dist;
        const nz = dz / dist;
        p.x += nx * pen;
        p.y += ny * pen;
        p.z += nz * pen;
        other.pos.x -= nx * pen;
        other.pos.y -= ny * pen;
        other.pos.z -= nz * pen;
      }
    }

    if (hitType && r.hitCooldown <= 0) {
      r.hitCooldown = 0.35;
      if (sound && playerPos && p.distanceToSquared(playerPos) < 42 * 42) {
        if (hitType === 'bounce') sound.playBounce(0.32);
        else sound.playLand(0.35);
      }
    }
  }

  _resolveStartRainbowFloor(pos, radius, rideOffset = null) {
    const halfWidth = 12.0;
    const minZ = -195.0;
    const maxZ = 36.0;
    if (pos.z < minZ - radius || pos.z > maxZ + radius || Math.abs(pos.x) > halfWidth + radius * 0.6) {
      return null;
    }

    const t = THREE.MathUtils.clamp((maxZ - pos.z) / (maxZ - minZ), 0, 1);
    const topY = 10.8 + Math.sin(t * Math.PI * 0.75) * 3.2;
    const botY = topY - 0.9;
    const topMinY = topY + (rideOffset !== null ? rideOffset : radius);

    if (pos.y < topMinY && pos.y >= botY - 0.35) {
      pos.y = topMinY;
      return 'top';
    }
    if (pos.y + radius > botY && pos.y < botY - 0.15) {
      pos.y = botY - radius;
      return 'bottom';
    }
    return null;
  }

  _updateRacers(dt, playerPos = null, sound = null) {
    for (const r of this.racers) {
      if (r.wingHooks) {
        const flap = Math.sin(this.time * 10.5 + r.gridIdx) * 0.42;
        r.wingHooks.left.rotation.y = 0.32 + flap;
        r.wingHooks.right.rotation.y = -0.32 - flap;
      }

      if (this.runState !== 'racing' && this.runState !== 'goal_result') {
        continue;
      }

      if (r.hitSlowTimer > 0) r.hitSlowTimer = Math.max(0, r.hitSlowTimer - dt);
      if (r.hitCooldown > 0) r.hitCooldown = Math.max(0, r.hitCooldown - dt);

      if (r.finished) {
        // ゴール後は雲の島の上空をゆったりホバリングし、雲に埋もれない高さで周回
        const goalSmp = this.sampleAtS(this.goalS + 12);
        const angle = this.time * 0.45 + r.gridIdx * 0.9;
        const radius = 6.2 + (r.gridIdx % 4) * 2.4;
        const hoverHeight = 2.4 + (r.gridIdx % 3) * 0.9 + Math.sin(this.time * 2.0 + r.gridIdx) * 0.4;
        this._tmpVec2.set(
          goalSmp.pos.x + Math.cos(angle) * radius,
          goalSmp.pos.y + hoverHeight,
          goalSmp.pos.z + Math.sin(angle) * radius
        );
        r.pos.lerp(this._tmpVec2, Math.min(1, dt * 2.5));
        r.root.position.copy(r.pos);

        // ゴール後はカメラが回り込む手前方向へ顔を向ける
        const targetFaceYaw = Math.atan2(goalSmp.T.x, goalSmp.T.z);
        const diffYaw = Math.atan2(Math.sin(targetFaceYaw - r.yaw), Math.cos(targetFaceYaw - r.yaw));
        r.yaw += diffYaw * Math.min(1, dt * 4.0);
        r.pitch = THREE.MathUtils.lerp(r.pitch, 0.05, Math.min(1, dt * 4.0));
        r.root.rotation.order = 'YXZ';
        r.root.rotation.y = r.yaw;
        r.root.rotation.x = r.pitch;
        continue;
      }

      // 目標ペース（調子係数 ＋ 走行中の周期的な速度ゆらぎ）＋ラバーバンド補正
      const cond = r.paceCondition || 1.0;
      const wave = Math.sin(this.elapsedTime * 0.45 + (r.paceWobblePhase || 0)) * 0.06;
      const baseSpeed = (this.goalS / r.baseTime) * (cond + wave);
      const diffS = this.playerProgressS - r.s;
      let rubberFactor = 1.0;
      if (diffS > 65) {
        rubberFactor = 1.12;
      } else if (diffS < -95) {
        rubberFactor = 0.88;
      }
      const slowMult = r.hitSlowTimer > 0 ? 0.55 : 1.0;
      const targetSpeed = baseSpeed * rubberFactor * slowMult;
      const accelRate = r.hitSlowTimer > 0 ? 5.0 : 12.5;
      if (r.currentSpeed < targetSpeed) {
        r.currentSpeed = Math.min(targetSpeed, r.currentSpeed + accelRate * dt);
      } else {
        r.currentSpeed = Math.max(targetSpeed, r.currentSpeed - accelRate * 1.3 * dt);
      }
      r.s += r.currentSpeed * dt;

      const smp = this.sampleAtS(r.s);
      const laneBlend = THREE.MathUtils.smoothstep(THREE.MathUtils.clamp(this.elapsedTime / 3.5, 0, 1), 0, 1);
      const swayU = Math.sin(this.elapsedTime * 0.85 + r.gridIdx * 1.3) * 2.4 * laneBlend;
      const swayN = Math.cos(this.elapsedTime * 1.1 + r.gridIdx) * 0.9 * laneBlend;
      const curLaneU = THREE.MathUtils.lerp(r.startLaneU, r.laneU, laneBlend) + swayU;
      const curLaneN = THREE.MathUtils.lerp(r.startLaneN, r.laneN, laneBlend) + swayN;

      this._tmpVec2.copy(smp.pos)
        .addScaledVector(smp.B, curLaneU)
        .addScaledVector(smp.N, curLaneN);

      r.prevPos.copy(r.pos);
      const lerpGrip = r.hitSlowTimer > 0 ? 3.2 : THREE.MathUtils.lerp(3.8, 7.5, laneBlend);
      r.pos.lerp(this._tmpVec2, Math.min(1, dt * lerpGrip));
      r.pos.addScaledVector(r.bumpVel, dt);
      r.bumpVel.multiplyScalar(Math.exp(-5.0 * dt));

      this._resolveStartRainbowFloor(r.pos, 0.9, 0.95);
      this._resolveRacerObstacles(r, playerPos, sound);

      const dRacerGoal = this._tmpVec1.subVectors(r.pos, this.goalPos).dot(this.goalDir);
      if (r.s >= this.goalS - 25 && dRacerGoal >= 0.0) {
        r.s = this.goalS;
        r.finished = true;
        r.finishTime = this.elapsedTime;
        this.finishedCount++;
      }

      r.root.position.copy(r.pos);

      const moveDir = this._tmpVec1.subVectors(r.pos, r.prevPos);
      const moveLen = moveDir.length();
      let targetYaw = Math.atan2(smp.T.x, smp.T.z);
      let targetPitch = -Math.asin(THREE.MathUtils.clamp(smp.T.y, -0.7, 0.7));
      if (moveLen > 0.04) {
        const moveYaw = Math.atan2(moveDir.x, moveDir.z);
        const movePitch = -Math.asin(THREE.MathUtils.clamp(moveDir.y / moveLen, -0.7, 0.7));
        const dirMix = THREE.MathUtils.clamp((r.currentSpeed - 4.0) / 14.0, 0, 1);
        const yawDiff = Math.atan2(Math.sin(moveYaw - targetYaw), Math.cos(moveYaw - targetYaw));
        targetYaw += yawDiff * dirMix;
        targetPitch = THREE.MathUtils.lerp(targetPitch, movePitch, dirMix);
      }

      const yawErr = Math.atan2(Math.sin(targetYaw - r.yaw), Math.cos(targetYaw - r.yaw));
      r.yaw += yawErr * Math.min(1, dt * 8.0);
      r.pitch = THREE.MathUtils.lerp(r.pitch, targetPitch, Math.min(1, dt * 8.0));

      r.root.rotation.order = 'YXZ';
      r.root.rotation.y = r.yaw;
      r.root.rotation.x = r.pitch;

      r.trailTimer -= dt;
      if (r.trailTimer <= 0 && r.currentSpeed > 2.5) {
        r.trailTimer = 0.06;
        const back = new THREE.Vector3(0, -0.4, -1.8).applyEuler(r.root.rotation).add(r.pos);
        this._spawnTrailParticle(back, r.trail, 0.56);
      }
    }
  }

  _resolveObstaclesAndRacers(player, sound) {
    const p = player.position;
    const r = player.radius;

    // 0. スタートの虹の床
    const rainbowHit = this._resolveStartRainbowFloor(p, r, r + 0.34);
    if (rainbowHit === 'top') {
      this.verticalVelocity = Math.max(0, this.verticalVelocity);
      this.pitchAngle = Math.max(0, this.pitchAngle);
    } else if (rainbowHit === 'bottom') {
      this.verticalVelocity = Math.min(0, this.verticalVelocity);
    }

    // 1. 他のレーサーとの接触（軽く押し出される＋わずかに減速）
    for (const racer of this.racers) {
      const dx = p.x - racer.pos.x;
      const dy = p.y - racer.pos.y;
      const dz = p.z - racer.pos.z;
      const distSq = dx * dx + dy * dy + dz * dz;
      const minD = r + 0.9;
      if (distSq < minD * minD && distSq > 0.0001) {
        const dist = Math.sqrt(distSq);
        const nx = dx / dist;
        const ny = dy / dist;
        const nz = dz / dist;
        const pen = minD - dist;
        p.x += nx * pen * 0.9;
        p.y += ny * pen * 0.7;
        p.z += nz * pen * 0.9;
        this.forwardSpeed = Math.max(8.0, this.forwardSpeed * 0.9);
        player.triggerSquash(0.84);
        if (sound) sound.playLand(0.5);
      }
    }

    // 2. 建物コライダー
    for (const col of this.buildingColliders) {
      if (p.y + r < col.yMin || p.y - r > col.yMax) continue;
      const dx = p.x - col.x;
      const dz = p.z - col.z;
      const d = Math.hypot(dx, dz);
      if (d < col.r + r && d > 0.001) {
        if (p.y > col.yMax - 1.2) {
          p.y = col.yMax + r;
          this.verticalVelocity = Math.max(0, this.verticalVelocity);
        } else {
          const pen = col.r + r - d;
          p.x += (dx / d) * pen;
          p.z += (dz / d) * pen;
          this.forwardSpeed = Math.max(6.0, this.forwardSpeed * 0.8);
        }
      }
    }

    // 3. お城コライダー
    for (const col of this.castleColliders) {
      if (p.y + r < col.yMin || p.y - r > col.yMax) continue;
      const dx = p.x - col.x;
      const dz = p.z - col.z;
      const d = Math.hypot(dx, dz);
      if (d < col.r + r && d > 0.001) {
        const pen = col.r + r - d;
        p.x += (dx / d) * pen;
        p.z += (dz / d) * pen;
        this.forwardSpeed = Math.max(6.0, this.forwardSpeed * 0.8);
      }
    }

    // 4. 入道雲コライダー
    for (const col of this.cumulonimbusColliders) {
      const dx = p.x - col.cx;
      const dy = p.y - col.cy;
      const dz = p.z - col.cz;
      const maxR = Math.max(col.rx, col.ry, col.rz) + r;
      if (dx * dx + dy * dy + dz * dz > maxR * maxR) continue;
      const k = Math.sqrt((dx / col.rx) ** 2 + (dy / col.ry) ** 2 + (dz / col.rz) ** 2);
      if (k < 1.0 && k > 0.001) {
        const nx = dx / (col.rx * col.rx);
        const ny = dy / (col.ry * col.ry);
        const nz = dz / (col.rz * col.rz);
        const len = Math.hypot(nx, ny, nz) || 1;
        const surfDist = Math.hypot(dx - dx / k, dy - dy / k, dz - dz / k);
        const pen = r + surfDist;
        p.x += (nx / len) * pen;
        p.y += (ny / len) * pen;
        p.z += (nz / len) * pen;
        this.forwardSpeed = Math.max(8.0, this.forwardSpeed * 0.85);
      }
    }

    // 5. 巨人島の地面＆でかまいまいたち
    const gx = this.giantIslandCenter.x;
    const gy = this.giantIslandCenter.y;
    const gz = this.giantIslandCenter.z;
    if (Math.hypot(p.x - gx, p.z - gz) <= this.giantIslandRadius + r && p.y - r < gy && p.y > gy - 8) {
      p.y = gy + r + 0.3;
      this.verticalVelocity = Math.max(2.0, this.verticalVelocity);
    }

    for (const item of this.giantMaimais) {
      const gm = item.mob;
      const dx = p.x - gm.position.x;
      const dy = p.y - gm.position.y;
      const dz = p.z - gm.position.z;
      const distSq = dx * dx + dy * dy + dz * dz;
      const minD = r + gm.radius;
      if (distSq < minD * minD && distSq > 0.0001) {
        const dist = Math.sqrt(distSq);
        const pen = minD - dist;
        p.x += (dx / dist) * pen;
        p.y += (dy / dist) * pen;
        p.z += (dz / dist) * pen;
        this.forwardSpeed = Math.max(6.0, this.forwardSpeed * 0.72);
        player.triggerSquash(0.75);
        if (sound) sound.playBounce(0.65);
      }
    }

    // 6. 星障害物
    for (const st of this.starObstacles) {
      const dx = p.x - st.pos.x;
      const dy = p.y - st.pos.y;
      const dz = p.z - st.pos.z;
      const distSq = dx * dx + dy * dy + dz * dz;
      const minD = r + st.r;
      if (distSq < minD * minD && distSq > 0.0001) {
        const dist = Math.sqrt(distSq);
        const pen = minD - dist;
        p.x += (dx / dist) * pen;
        p.y += (dy / dist) * pen;
        p.z += (dz / dist) * pen;
        this.forwardSpeed = Math.max(7.5, this.forwardSpeed * 0.78);
        player.triggerSquash(0.8);
        if (sound) sound.playLand(0.75);
      }
    }
  }

  _updatePlayerProgress(playerPos) {
    let bestS = this.playerProgressS;
    let bestD = Infinity;
    for (const smp of this.courseSamples) {
      if (smp.s < this.playerProgressS - 80 || smp.s > this.playerProgressS + 120) continue;
      const d = smp.pos.distanceToSquared(playerPos);
      if (d < bestD) {
        bestD = d;
        bestS = smp.s;
      }
    }
    this.playerProgressS = bestS;
    return Math.sqrt(bestD);
  }

  _checkRingPassage(playerPos, sound) {
    if (this.currentRingIndex >= this.rings.length) return false;
    const ring = this.rings[this.currentRingIndex];

    // プレイヤー前位置→現在位置の線分でリング平面との交差判定
    const vPrev = this._tmpVec1.subVectors(this.prevPlayerPos, ring.pos);
    const vCur = this._tmpVec2.subVectors(playerPos, ring.pos);
    const dPrev = vPrev.dot(ring.dir);
    const dCur = vCur.dot(ring.dir);

    let hit = false;
    if (dPrev <= 1.2 && dCur >= -1.2) {
      const denom = Math.abs(dPrev - dCur);
      const t = denom > 0.0001 ? THREE.MathUtils.clamp(dPrev / (dPrev - dCur), 0, 1) : 0.5;
      const crossPt = this._tmpVec3.lerpVectors(this.prevPlayerPos, playerPos, t);
      if (crossPt.distanceTo(ring.pos) <= ring.radius + 1.2) {
        hit = true;
      }
    }
    if (!hit && playerPos.distanceTo(ring.pos) <= ring.radius + 0.8 && Math.abs(dCur) <= 3.0) {
      hit = true;
    }

    if (hit) {
      ring.passed = true;
      this.lastSafeRingIndex = this.currentRingIndex;
      this.currentRingIndex++;
      this.boostTimer = 1.25;
      this.forwardSpeed = Math.max(this.forwardSpeed, this.boostMaxSpeed);
      this._spawnRingBurst(ring.pos);
      if (sound) sound.playRingPass(1.1);
      this._updateRingVisibilities();
      return true;
    }
    return false;
  }

  _respawnToSafeRing(player, sound) {
    let targetPos;
    let targetDir;
    if (this.lastSafeRingIndex >= 0 && this.rings[this.lastSafeRingIndex]) {
      const r = this.rings[this.lastSafeRingIndex];
      targetPos = r.pos.clone();
      targetDir = r.dir.clone();
      this.playerProgressS = r.s;
    } else {
      const slot = this.gridSlots[7];
      targetPos = slot.clone();
      targetDir = new THREE.Vector3(0, 0, -1);
      this.playerProgressS = 0;
    }

    this.turnYaw = Math.atan2(targetDir.x, targetDir.z);
    this.forwardSpeed = 14.0;
    this.verticalVelocity = 0;
    this.turnVelocity = 0;
    this.pitchAngle = 0;
    this.rollTilt = 0;
    this.boostTimer = 0;

    player.facingYaw = this.turnYaw;
    player.resetTo(targetPos);
    this.prevPlayerPos.copy(targetPos);
    if (sound) sound.playRespawn();
  }

  _updateDayNightTransition(dt) {
    let targetNight = 0;
    if (this.playerProgressS >= this.tunnelEndS) {
      targetNight = 1;
    } else if (this.playerProgressS > this.tunnelStartS) {
      targetNight = THREE.MathUtils.clamp(
        (this.playerProgressS - this.tunnelStartS) / Math.max(1, this.tunnelEndS - this.tunnelStartS),
        0,
        1
      );
    }

    this.nightMix = THREE.MathUtils.lerp(this.nightMix, targetNight, Math.min(1, dt * 4.5));
    this.skyUniforms.uNight.value = this.nightMix;
    this.starUniforms.uNight.value = this.nightMix;
    this.starUniforms.uTime.value = this.time;
    this.scene.fog.color.lerpColors(this.dayFogColor, this.nightFogColor, this.nightMix);
    this.hemiLight.intensity = THREE.MathUtils.lerp(0.9, 0.72, this.nightMix);
    this.dirLight.intensity = THREE.MathUtils.lerp(0.8, 0.56, this.nightMix);
  }

  _computeRank() {
    if (this.runState === 'goal_result') return this.finalRank;
    let ahead = 0;
    for (const r of this.racers) {
      if (r.finished || r.s > this.playerProgressS) ahead++;
    }
    return ahead + 1;
  }

  getStandings() {
    if (this.cachedStandings) {
      return this.cachedStandings;
    }

    const playerFinishTime = this.playerFinishTime || this.elapsedTime;
    const playerRank = this.finalRank || this.playerRank || 1;

    // 他レーサーを現在の進行距離・完了状態からソート
    const rivalEntries = this.racers.map((r) => ({
      id: r.id,
      name: r.name,
      isPlayer: false,
      finished: r.finished,
      finishTime: r.finishTime,
      s: r.s,
      baseTime: r.baseTime
    }));

    rivalEntries.sort((a, b) => {
      if (a.finished && b.finished) return a.finishTime - b.finishTime;
      if (a.finished !== b.finished) return a.finished ? -1 : 1;
      return b.s - a.s;
    });

    const aheadCount = Math.max(0, Math.min(rivalEntries.length, playerRank - 1));
    const behindCount = rivalEntries.length - aheadCount;

    // 先着したレーサーのタイム算出（不規則な自然なタイム差で主人公より速いタイム）
    let currentAheadTime = playerFinishTime;
    for (let i = aheadCount - 1; i >= 0; i--) {
      const rival = rivalEntries[i];
      const gap = 0.42 + (Math.sin((i + 1) * 2.7) * 0.5 + 0.5) * 0.88;
      currentAheadTime = Math.max(10.0, currentAheadTime - gap);
      rival.finishTime = currentAheadTime;
      rival.finished = true;
    }

    // 後着したレーサーのタイム算出（不規則な自然なタイム差で主人公より遅いタイム）
    let currentBehindTime = playerFinishTime;
    for (let i = 0; i < behindCount; i++) {
      const rival = rivalEntries[aheadCount + i];
      const gap = 0.48 + (Math.cos((i + 1) * 3.1) * 0.5 + 0.5) * 0.92;
      currentBehindTime += gap;
      rival.finishTime = currentBehindTime;
      rival.finished = true;
    }

    const finalEntries = [
      ...rivalEntries.slice(0, aheadCount),
      {
        id: 'red',
        name: 'あかまいまい',
        isPlayer: true,
        finished: true,
        finishTime: playerFinishTime
      },
      ...rivalEntries.slice(aheadCount)
    ];

    this.cachedStandings = finalEntries.map((e, idx) => ({
      rank: idx + 1,
      id: e.id,
      name: e.name,
      isPlayer: !!e.isPlayer,
      finished: true,
      finishTime: e.finishTime
    }));

    return this.cachedStandings;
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
        const speedRatio = THREE.MathUtils.clamp(this.forwardSpeed / this.boostMaxSpeed, 0, 1);
        const speedTurnScale = THREE.MathUtils.lerp(0.76, 0.58, speedRatio);
        x = Math.sign(x) * Math.pow(normX, 1.95) * speedTurnScale;
      }
    } else if (x !== 0) {
      const speedRatio = THREE.MathUtils.clamp(this.forwardSpeed / this.boostMaxSpeed, 0, 1);
      const highSpeedT = THREE.MathUtils.smoothstep(speedRatio, 0.45, 1.0);
      const pcTurnScale = THREE.MathUtils.lerp(1.0, 0.74, highSpeedT);
      x *= pcTurnScale;
    }

    return { x, y };
  }

  update(dt, player, controls, sound) {
    this.time += dt;
    this.skyFollowGroup.position.copy(player.position);

    for (const st of this.starObstacles) {
      st.mesh.rotation.y += st.rotSpeed * dt;
      st.mesh.rotation.z = Math.sin(this.time * 1.4 + st.phase) * 0.22;
    }

    this._updateGiantMaimais(dt);
    this._updateDayNightTransition(dt);
    this._updateFireworks(dt, player.position, sound);

    let countdownText = '';
    let justGoal = false;
    let respawning = false;

    if (this.runState === 'intro') {
      this._updateRacers(dt, player.position, sound);
      player.updateVisuals(dt, null);
      return {
        runState: this.runState,
        countdownText: '',
        rank: 8,
        elapsedTime: 0,
        currentRings: 0,
        totalRings: this.rings.length,
        justGoal: false,
        respawning: false
      };
    }

    if (this.runState === 'countdown') {
      this.stateTimer += dt;
      this._updateRacers(dt, player.position, sound);

      if (this.stateTimer < 1.0) {
        countdownText = '3';
        if (this.countdownStep !== 3) {
          this.countdownStep = 3;
          if (sound) sound.playRaceCountdown(false);
        }
      } else if (this.stateTimer < 2.0) {
        if (this.countdownStep !== 2) {
          this.countdownStep = 2;
          if (sound) sound.playRaceCountdown(false);
        }
        countdownText = '2';
      } else if (this.stateTimer < 3.0) {
        if (this.countdownStep !== 1) {
          this.countdownStep = 1;
          if (sound) sound.playRaceCountdown(false);
        }
        countdownText = '1';
      } else {
        this.runState = 'racing';
        this.stateTimer = 0;
        this.countdownStep = 0;
        countdownText = 'START!';
        if (sound) sound.playRaceCountdown(true);
      }

      player.updateVisuals(dt, null);
      return {
        runState: this.runState,
        countdownText,
        rank: 8,
        elapsedTime: 0,
        currentRings: 0,
        totalRings: this.rings.length,
        justGoal: false,
        respawning: false
      };
    }

    if (this.runState === 'racing') {
      this.elapsedTime += dt;
      if (this.elapsedTime < 0.9) countdownText = 'START!';

      if (this.boostTimer > 0) this.boostTimer = Math.max(0, this.boostTimer - dt);

      // 目標リングのパルス演出
      if (this.currentRingIndex < this.rings.length) {
        const curR = this.rings[this.currentRingIndex];
        curR.group.scale.setScalar(curR.baseScale * (1.0 + Math.sin(this.time * 5.2) * 0.045));
      }

      // 1. スピード入力（SPEEDボタン／Space長押しで加速）
      const speedPressed = controls.isJumpHolding();
      const targetMax = this.boostTimer > 0 ? this.boostMaxSpeed : this.baseMaxSpeed;
      if (speedPressed) {
        this.forwardSpeed = THREE.MathUtils.lerp(this.forwardSpeed, targetMax, Math.min(1, dt * 4.5));
      } else {
        this.forwardSpeed = THREE.MathUtils.lerp(this.forwardSpeed, 0, Math.min(1, dt * 3.2));
      }

      // 2. スティック・キー操作（mini_magicBroom と同じ操作感）
      const move = this._getFlightMoveInput(controls);
      const targetTurnVel = -move.x * 2.4;
      this.turnVelocity = THREE.MathUtils.lerp(this.turnVelocity, targetTurnVel, Math.min(1, dt * 4.8));
      this.turnYaw += this.turnVelocity * dt;

      const targetPitch = move.y * 0.65;
      this.pitchAngle = THREE.MathUtils.lerp(this.pitchAngle, targetPitch, Math.min(1, dt * 7.0));

      const targetRoll = -move.x * 0.42;
      this.rollTilt = THREE.MathUtils.lerp(this.rollTilt, targetRoll, Math.min(1, dt * 6.5));

      const targetVertVel = -move.y * 12.0;
      this.verticalVelocity = THREE.MathUtils.lerp(this.verticalVelocity, targetVertVel, Math.min(1, dt * 4.8));

      player.velocity.set(
        Math.sin(this.turnYaw) * this.forwardSpeed,
        this.verticalVelocity + Math.sin(this.time * 1.6) * 0.28,
        Math.cos(this.turnYaw) * this.forwardSpeed
      );

      this.prevPlayerPos.copy(player.position);
      player.position.addScaledVector(player.velocity, dt);

      this._updateRacers(dt, player.position, sound);
      this._resolveObstaclesAndRacers(player, sound);

      const distFromSpline = this._updatePlayerProgress(player.position);
      this._checkRingPassage(player.position, sound);

      // コースアウト（コースから大きく外れた／落下した）場合の直前リング自動復帰
      if (distFromSpline > 62.0 || player.position.y < -15.0) {
        respawning = true;
        this._respawnToSafeRing(player, sound);
      }

      // トレイル生成
      const speedRatio = this.forwardSpeed / this.boostMaxSpeed;
      this.playerTrailTimer -= dt;
      if (speedRatio > 0.08 && this.playerTrailTimer <= 0) {
        this.playerTrailTimer = THREE.MathUtils.lerp(0.06, 0.022, speedRatio);
        const backOffset = new THREE.Vector3(
          (Math.random() - 0.5) * 0.45,
          -0.42 + (Math.random() - 0.5) * 0.3,
          -1.85
        );
        backOffset.applyAxisAngle(new THREE.Vector3(1, 0, 0), this.pitchAngle);
        backOffset.applyAxisAngle(this._tmpAxisY, this.turnYaw);
        const col = this.boostTimer > 0 ? 0xffe870 : 0x52f592;
        this._spawnTrailParticle(player.position.clone().add(backOffset), col, this.boostTimer > 0 ? 0.95 : 0.72);
      }

      // ゴール判定（すべての輪っかを通過した上でゴールラインを実際に越えたとき）
      const allRingsPassed = this.currentRingIndex >= this.rings.length;
      const dGoalPrev = this._tmpVec1.subVectors(this.prevPlayerPos, this.goalPos).dot(this.goalDir);
      const dGoalCur = this._tmpVec2.subVectors(player.position, this.goalPos).dot(this.goalDir);
      const nearGoal = this.playerProgressS >= this.goalS - 45 && player.position.distanceTo(this.goalPos) <= 34.0;
      if (allRingsPassed && nearGoal && dGoalCur >= 0.0 && dGoalPrev < 12.0) {
        for (const r of this.rings) {
          r.passed = true;
          r.group.visible = false;
        }
        this.playerFinishTime = this.elapsedTime;
        this.finalRank = this._computeRank();
        this.cachedStandings = this.getStandings();
        const rec = this.recordResult(this.finalRank, this.playerFinishTime);
        this.isNewBestTime = rec.isNewTime;
        this.isNewBestRank = rec.isNewRank;
        this.runState = 'goal_result';
        this.goalTimer = 0;
        justGoal = true;
        player.setExpression('happy', 5.0);
        if (sound) sound.playRaceFinish(this.finalRank);
      }

      this.playerRank = this._computeRank();
    } else if (this.runState === 'goal_result') {
      this.goalTimer += dt;
      this._updateRacers(dt, player.position, sound);
      this.forwardSpeed = THREE.MathUtils.lerp(this.forwardSpeed, 0, Math.min(1, dt * 2.5));
      player.velocity.set(
        Math.sin(this.turnYaw) * this.forwardSpeed,
        Math.sin(this.time * 1.8) * 0.4,
        Math.cos(this.turnYaw) * this.forwardSpeed
      );
      player.position.addScaledVector(player.velocity, dt);
    }

    this._updateParticles(dt);

    // ほうきメッシュとプレイヤー位置の同期
    player.facingYaw = this.turnYaw;
    this.playerBroom.position.set(player.position.x, player.position.y - 0.24, player.position.z);
    this.playerBroom.rotation.set(0, 0, 0);
    this.playerBroom.rotation.order = 'YXZ';
    this.playerBroom.rotation.y = this.turnYaw;
    this.playerBroom.rotation.x = this.pitchAngle;
    this.playerBroom.rotation.z = this.rollTilt;

    player.updateVisuals(dt, null);

    return {
      runState: this.runState,
      countdownText,
      rank: this.playerRank,
      finalRank: this.finalRank,
      elapsedTime: this.runState === 'goal_result' ? this.playerFinishTime : this.elapsedTime,
      currentRings: this.currentRingIndex,
      totalRings: this.rings.length,
      justGoal,
      respawning,
      isNewBestTime: this.isNewBestTime,
      isNewBestRank: this.isNewBestRank,
      standings: this.runState === 'goal_result' ? this.getStandings() : null
    };
  }

  updateCamera(camera, camLookTarget, player, controls, dt) {
    if (this.runState === 'intro') {
      controls.consumeCameraDelta();
      camLookTarget.set(0, 14.5, -14);
      camera.position.set(
        Math.sin(this.time * 0.25) * 6.0,
        21.0,
        28.0
      );
      camera.lookAt(camLookTarget);
      return;
    }

    // カウントダウン中のカメラ切り替え（3: 俯瞰全景 / 2: 正面ローアングル / 1: 背後追従準備）
    if (this.runState === 'countdown') {
      controls.consumeCameraDelta();
      const t = this.stateTimer;
      if (t < 1.0) {
        // 「3」: 高い位置からの俯瞰全景カメラ
        this._tmpCamTarget.set(0, 14.0, -14.0);
        const camPosTarget = new THREE.Vector3(0, 34.0, 38.0);
        if (dt >= 1.0) {
          camLookTarget.copy(this._tmpCamTarget);
          camera.position.copy(camPosTarget);
        } else {
          camLookTarget.lerp(this._tmpCamTarget, Math.min(1, dt * 8.0));
          camera.position.lerp(camPosTarget, Math.min(1, dt * 8.0));
        }
        camera.lookAt(camLookTarget);
        this.camYaw = Math.PI;
        this.camPitch = 0.24;
        return;
      } else if (t < 2.0) {
        // 「2」: 前方からレーサーたちの正面顔が見えるローアングル正面カメラ
        this._tmpCamTarget.set(0, 15.0, -12.0);
        const camPosTarget = new THREE.Vector3(0, 13.8, -52.0);
        if (t - dt < 1.0) {
          // 「3」から切り替わった瞬間に位置をワープさせて即座に正面アングルにする
          camLookTarget.copy(this._tmpCamTarget);
          camera.position.copy(camPosTarget);
        } else {
          camLookTarget.lerp(this._tmpCamTarget, Math.min(1, dt * 10.0));
          camera.position.lerp(camPosTarget, Math.min(1, dt * 10.0));
        }
        camera.lookAt(camLookTarget);
        this.camYaw = Math.PI;
        this.camPitch = 0.24;
        return;
      } else {
        // 「1」: 通常の背後追従カメラ位置へ切り替え
        if (t - dt < 2.0) {
          this.camYaw = this.turnYaw;
          this.camPitch = 0.24;
          this._tmpCamTarget.set(player.position.x, player.position.y + 0.7, player.position.z);
          camLookTarget.copy(this._tmpCamTarget);
          const hDist = Math.cos(this.camPitch) * this.camDist;
          const vDist = Math.sin(this.camPitch) * this.camDist;
          camera.position.set(
            camLookTarget.x - Math.sin(this.camYaw) * hDist,
            camLookTarget.y + vDist,
            camLookTarget.z - Math.cos(this.camYaw) * hDist
          );
          camera.lookAt(camLookTarget);
          return;
        }
      }
    }

    const camD = controls.consumeCameraDelta();
    if (this.runState === 'racing' && Math.hypot(camD.x, camD.y) > 0.001) {
      this.camDragging = true;
      this.camDragTimer = 1.4;
      this.camYaw -= camD.x * 0.0055;
      this.camPitch = THREE.MathUtils.clamp(this.camPitch + camD.y * 0.0045, -0.35, 0.95);
    } else if (this.camDragging) {
      this.camDragTimer -= dt;
      if (this.camDragTimer <= 0) this.camDragging = false;
    }

    if (!this.camDragging) {
      // ゴール後は180度回り込んで正面から顔を映す（turnYaw + Math.PI）
      const targetYaw = this.runState === 'goal_result' ? this.turnYaw + Math.PI - 0.25 : this.turnYaw;
      const diff = Math.atan2(Math.sin(targetYaw - this.camYaw), Math.cos(targetYaw - this.camYaw));
      this.camYaw += diff * Math.min(1, dt * (this.runState === 'goal_result' ? 2.4 : 4.2));

      const targetPitch = this.runState === 'goal_result' ? 0.12 : (0.22 - this.pitchAngle * 0.25);
      this.camPitch = THREE.MathUtils.lerp(this.camPitch, targetPitch, Math.min(1, dt * 4.2));
    }

    // ゴール後は右側にリザルトUIが出るため、カメラ注視点をやや左側へシフトしてキャラクター群を綺麗に収める
    if (this.runState === 'goal_result') {
      const smp = this.sampleAtS(this.goalS);
      this._tmpCamTarget.set(
        player.position.x - smp.B.x * 2.2,
        player.position.y + 0.4,
        player.position.z - smp.B.z * 2.2
      );
    } else {
      this._tmpCamTarget.set(player.position.x, player.position.y + 0.7, player.position.z);
    }

    if (dt >= 1.0) {
      camLookTarget.copy(this._tmpCamTarget);
    } else {
      camLookTarget.lerp(this._tmpCamTarget, Math.min(1, dt * 10.0));
    }

    const currentDist = this.runState === 'goal_result' ? 12.8 : this.camDist;
    const horizDist = Math.cos(this.camPitch) * currentDist;
    const vertDist = Math.sin(this.camPitch) * currentDist;

    camera.position.set(
      camLookTarget.x - Math.sin(this.camYaw) * horizDist,
      camLookTarget.y + vertDist,
      camLookTarget.z - Math.cos(this.camYaw) * horizDist
    );
    camera.lookAt(camLookTarget);
  }
}