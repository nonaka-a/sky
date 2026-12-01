class MiniPinball {
  constructor() {
    this.scene = new THREE.Scene();
    this.time = 0;

    this.bestScores = this._loadBestScores();

    // ラン状態: 'idle' | 'launch_ready' | 'playing' | 'goal_wait'
    this.runState = 'idle';
    this.score = 0;
    this.combo = 0;
    this.comboDecayTimer = 0;
    this.isNewRecord = false;
    this.goalTimer = 0;
    this.goalChoiceShown = false;

    // 昼夜状態（0 = 昼, 1 = 夜）
    this.isNight = false;
    this.nightMix = 0;
    this.dayNightCooldown = 0;

    // ためジャンプ発射状態（押した瞬間から即チャージ）
    this.isChargingLaunch = false;
    this.launchCharge = 0;
    this.launchChargeMax = 1.15;
    this.launchMaxAnnounced = false;
    this.wasJumpHeld = false;

    // フリッパー状態
    this.leftFlipperActive = false;
    this.rightFlipperActive = false;
    this.prevLeftFlipperActive = false;
    this.prevRightFlipperActive = false;

    // 虹の橋（落下防止ガード）タイマー
    this.rainbowGuardTimer = 0;
    this.rainbowBounceCooldown = 0;

    // 筐体座標定数（垂直2.5D平面 Z = 0）
    this.leftWallX = -10.5;
    this.laneDividerX = 9.35;
    this.rightWallX = 12.0;
    this.boardCenterX = (this.leftWallX + this.laneDividerX) * 0.5; // -0.575
    this.archCenterX = (this.leftWallX + this.rightWallX) * 0.5; // +0.75
    this.archCenterY = 25.0;
    this.archRadius = (this.rightWallX - this.leftWallX) * 0.5; // 11.25
    this.launchLaneCenterX = (this.laneDividerX + this.rightWallX) * 0.5; // 10.675
    this.launchFloorY = 2.2;
    this.goalFloorY = -2.2;

    this.flipperPivotY = 4.35;
    this.flipperLeftX = this.boardCenterX - 4.05;
    this.flipperRightX = this.boardCenterX + 4.05;
    this.flipperLength = 3.0;
    this.flipperRadius = 0.34;
    this.leftFlipperAngle = -0.44;
    this.rightFlipperAngle = Math.PI + 0.44;
    this.leftFlipperAngVel = 0;
    this.rightFlipperAngVel = 0;

    // 1行スロット（当たり判定なしの通過ギミック）＆天気効果状態
    this.slotPos = new THREE.Vector2(this.boardCenterX, 12.6);
    this.slotTriggerRadius = 1.45;
    this.slotState = 'idle'; // 'idle' | 'spinning' | 'active'
    this.slotSpinTimer = 0;
    this.slotSpinDuration = 2.0;
    this.slotStartOffset = 0;
    this.slotTargetOffset = 0;
    this.slotScrollOffset = 0;
    this.slotLastDrawnOffset = -999;
    this.slotLastTickStep = -1;
    this.slotTargetIndex = 0;
    this.activeWeather = null; // 'sun' | 'rain' | 'cloud' | null
    this.weatherTimer = 0;
    this.weatherDuration = 10.0;
    this.pendingWeatherBanner = null;
    this.cloudCoverMix = 0;
    this.sunEffectMix = 0;

    // 動的ギミック配列
    this.bumpers = [];
    this.orbs = [];
    this.skyCoins = [];
    this.spikes = [];
    this.starGates = [];
    this.dropTargets = [];
    this.slingshots = [];
    this.wallSegments = [];
    this.particles = [];
    this.flipperClouds = [];
    this.rainDrops = [];

    this._tmpVec1 = new THREE.Vector3();
    this._tmpVec2 = new THREE.Vector3();

    this._createSkyAndLights();
    this._buildCabinetAndWorldDecor();
    this._buildBoardGeometry();
    this._buildSunMoonObject();
    this._buildBumpers();
    this._buildWeatherSlot();
    this._buildWeatherEffects();
    this._buildOrbsAndCoins();
    this._buildSpikes();
    this._buildStarGates();
    this._buildDropTargets();
    this._buildSlingshots();
    this._buildFlippers();
    this._buildRainbowGuard();
    this._buildGoalAndLeaderboard();
  }

  _loadBestScores() {
    try {
      const raw = window.localStorage ? window.localStorage.getItem('maimai_pinball_top3') : null;
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr)) {
          return arr.filter((n) => typeof n === 'number' && n > 0 && isFinite(n)).slice(0, 3);
        }
      }
    } catch (e) {}
    return [];
  }

  _saveBestScores() {
    try {
      if (window.localStorage) {
        window.localStorage.setItem('maimai_pinball_top3', JSON.stringify(this.bestScores));
      }
    } catch (e) {}
  }

  recordBestScore(score) {
    if (typeof score !== 'number' || score <= 0 || !isFinite(score)) return false;
    const rounded = Math.round(score);
    const prevFirst = this.bestScores.length > 0 ? this.bestScores[0] : 0;
    this.bestScores.push(rounded);
    this.bestScores.sort((a, b) => b - a);
    this.bestScores = this.bestScores.slice(0, 3);
    this._saveBestScores();
    this._drawLeaderboardTexture(rounded);
    return rounded > prevFirst;
  }

  clearBestScores() {
    this.bestScores = [];
    try {
      if (window.localStorage) {
        window.localStorage.removeItem('maimai_pinball_top3');
      }
    } catch (e) {}
    this._drawLeaderboardTexture(null);
  }

  formatScore(score) {
    return Math.max(0, Math.round(score || 0)).toLocaleString('en-US');
  }

  getComboMultiplier() {
    if (this.combo <= 1) return 1.0;
    return Math.min(3.0, 1.0 + Math.floor((this.combo - 1) / 2) * 0.5);
  }

  _createSkyAndLights() {
    this.hemiLight = new THREE.HemisphereLight(0xf6fbff, 0x8aaad4, 0.96);
    this.scene.add(this.hemiLight);

    this.dirLight = new THREE.DirectionalLight(0xfff5dc, 0.85);
    this.dirLight.position.set(16, 36, 28);
    this.scene.add(this.dirLight);

    // 昼夜滑らか切り替え用スカイドーム
    this.skyUniforms = {
      uNight: { value: 0.0 }
    };
    const skyGeo = new THREE.SphereGeometry(220, 36, 24);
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
          vec3 dayTop = vec3(0.24, 0.67, 1.0);
          vec3 dayMid = vec3(0.62, 0.89, 1.0);
          vec3 dayBot = vec3(0.92, 0.97, 1.0);

          vec3 nightTop = vec3(0.08, 0.04, 0.24);
          vec3 nightMid = vec3(0.18, 0.11, 0.44);
          vec3 nightBot = vec3(0.32, 0.18, 0.58);

          vec3 dCol = mix(dayMid, dayTop, smoothstep(0.0, 0.65, h));
          dCol = mix(dayBot, dCol, smoothstep(-0.35, 0.08, h));

          vec3 nCol = mix(nightMid, nightTop, smoothstep(0.0, 0.65, h));
          nCol = mix(nightBot, nCol, smoothstep(-0.35, 0.08, h));

          gl_FragColor = vec4(mix(dCol, nCol, uNight), 1.0);
        }
      `
    });
    const skyDome = new THREE.Mesh(skyGeo, skyMat);
    skyDome.renderOrder = -10;
    this.scene.add(skyDome);

    // 夜モード時にきらめく星々
    const starCount = 320;
    const positions = new Float32Array(starCount * 3);
    const phases = new Float32Array(starCount);
    const sizes = new Float32Array(starCount);
    let seed = 77;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
    for (let i = 0; i < starCount; i++) {
      positions[i * 3] = (rand() - 0.5) * 180;
      positions[i * 3 + 1] = -20 + rand() * 140;
      positions[i * 3 + 2] = -35 - rand() * 80;
      phases[i] = rand() * Math.PI * 2;
      sizes[i] = 3.0 + rand() * 4.8;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    starGeo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    starGeo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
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
          gl_PointSize = aSize * (210.0 / max(30.0, -mv.z));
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
          gl_FragColor = vec4(1.0, 0.96, 0.82, core * vAlpha * uNight);
        }
      `
    });
    this.starPoints = new THREE.Points(starGeo, starMat);
    this.scene.add(this.starPoints);
  }

  _buildCabinetAndWorldDecor() {
    // 筐体背面の美しいパステルお城＆クラウド背景
    const backWallMat = new THREE.MeshToonMaterial({ color: 0xfff8fc });
    const frameMat = new THREE.MeshToonMaterial({ color: 0xffe494 });
    const cloudMat = new THREE.MeshToonMaterial({ color: 0xffffff });
    const cloudShadeMat = new THREE.MeshToonMaterial({ color: 0xe3effc });

    // 半透明のきれいな背面盤（後ろのお城・雲・空が少し透けて見える）
    const boardBackMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.18,
      depthWrite: false
    });
    const backShape = new THREE.Shape();
    backShape.moveTo(this.leftWallX, this.goalFloorY);
    backShape.lineTo(this.leftWallX, this.archCenterY);
    backShape.absarc(this.archCenterX, this.archCenterY, this.archRadius, Math.PI, 0, true);
    backShape.lineTo(this.rightWallX, this.goalFloorY);
    backShape.closePath();

    const backPanel = new THREE.Mesh(new THREE.ShapeGeometry(backShape, 36), boardBackMat);
    backPanel.position.z = -1.15;
    this.scene.add(backPanel);

    // 外周フレーム（雲とお城のアーチ柱）
    const outerPoints = [];
    outerPoints.push(new THREE.Vector3(this.leftWallX - 0.55, this.goalFloorY - 0.5, 0));
    outerPoints.push(new THREE.Vector3(this.leftWallX - 0.55, this.archCenterY, 0));
    const archSteps = 32;
    for (let i = 0; i <= archSteps; i++) {
      const a = Math.PI - (i / archSteps) * Math.PI;
      outerPoints.push(
        new THREE.Vector3(
          this.archCenterX + Math.cos(a) * (this.archRadius + 0.55),
          this.archCenterY + Math.sin(a) * (this.archRadius + 0.55),
          0
        )
      );
    }
    outerPoints.push(new THREE.Vector3(this.rightWallX + 0.55, this.goalFloorY - 0.5, 0));
    const outerCurve = new THREE.CatmullRomCurve3(outerPoints);
    const outerTube = new THREE.Mesh(
      new THREE.TubeGeometry(outerCurve, 96, 0.62, 12, false),
      backWallMat
    );
    this.scene.add(outerTube);

    // 金縁の装飾ライン
    const trimMesh = new THREE.Mesh(
      new THREE.TubeGeometry(outerCurve, 96, 0.22, 8, false),
      frameMat
    );
    trimMesh.position.z = 0.52;
    this.scene.add(trimMesh);

    // 背景の立体雲（筐体周囲＆奥）
    const puffGeo = new THREE.SphereGeometry(1, 14, 12);
    const addDecoCloud = (x, y, z, scale) => {
      const g = new THREE.Group();
      g.position.set(x, y, z);
      g.scale.setScalar(scale);
      const specs = [
        [0, 0, 0, 1.3, 0.88, 1.0, cloudMat],
        [-1.05, -0.15, 0.1, 0.92, 0.78, 0.88, cloudShadeMat],
        [1.05, -0.15, -0.05, 0.92, 0.78, 0.88, cloudShadeMat],
        [0.2, 0.48, 0.05, 0.85, 0.75, 0.82, cloudMat]
      ];
      for (const [px, py, pz, sx, sy, sz, mat] of specs) {
        const m = new THREE.Mesh(puffGeo, mat);
        m.position.set(px, py, pz);
        m.scale.set(sx, sy, sz);
        g.add(m);
      }
      this.scene.add(g);
    };

    // 左右と上部の飾り雲
    addDecoCloud(-12.8, 7.5, -0.6, 1.45);
    addDecoCloud(-13.2, 19.5, -1.2, 1.75);
    addDecoCloud(14.3, 9.0, -0.8, 1.55);
    addDecoCloud(14.5, 22.0, -1.0, 1.65);
    addDecoCloud(0.75, 37.8, -0.6, 2.0);
    addDecoCloud(-8.0, 34.5, -1.5, 1.5);
    addDecoCloud(9.5, 34.0, -1.5, 1.5);

    // 遠景の装飾雲
    addDecoCloud(-24, 16, -24, 3.8);
    addDecoCloud(24, 24, -28, 4.2);
    addDecoCloud(-18, 34, -32, 3.5);
    addDecoCloud(18, 8, -22, 3.2);

    // 盤面背景（Z = -5.5）にワールド風のお城＆八角ドーム建物を配置
    this._buildBackgroundCastle(this.boardCenterX, 6.2, -6.2);
    this._buildBackgroundBuilding(-7.2, 13.5, -4.8, 1.15, 0xe5bac4, 0x7fd2ff);
    this._buildBackgroundBuilding(5.8, 14.2, -5.0, 1.1, 0xe4d5a3, 0xff94bd);
    this._buildBackgroundBuilding(-6.5, 23.0, -5.4, 0.95, 0xc7bfe3, 0x76e3be);
    this._buildBackgroundBuilding(5.0, 23.5, -5.4, 0.95, 0xb6dbc8, 0xffe073);

    // 筐体下端の屋根（左右アウトガードを隠す雲ベース）
    addDecoCloud(-11.0, -2.2, -1.8, 1.85);
    addDecoCloud(10.5, -1.6, -1.2, 2.2);
  }

  _buildBackgroundCastle(x, y, z) {
    const g = new THREE.Group();
    g.position.set(x, y, z);

    const wallMat = new THREE.MeshToonMaterial({ color: 0xf7eef2 });
    const roofBlueMat = new THREE.MeshToonMaterial({ color: 0x62b7ff });
    const roofPinkMat = new THREE.MeshToonMaterial({ color: 0xff8fbd });
    const goldMat = new THREE.MeshToonMaterial({ color: 0xffe270 });
    const winMat = new THREE.MeshBasicMaterial({ color: 0x5c7ca8 });

    // 土台雲
    const baseCloud = new THREE.Mesh(
      new THREE.SphereGeometry(5.6, 18, 14),
      new THREE.MeshToonMaterial({ color: 0xffffff })
    );
    baseCloud.scale.set(1.25, 0.36, 0.7);
    g.add(baseCloud);

    // 中央大塔
    const mainBody = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.5, 6.5, 12), wallMat);
    mainBody.position.y = 4.2;
    g.add(mainBody);

    const mainRoof = new THREE.Mesh(new THREE.ConeGeometry(2.75, 3.8, 12), roofPinkMat);
    mainRoof.position.y = 9.35;
    g.add(mainRoof);

    const mainFinial = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), goldMat);
    mainFinial.position.y = 11.45;
    g.add(mainFinial);

    // 左右の小塔
    for (const sx of [-3.3, 3.3]) {
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.3, 4.8, 10), wallMat);
      tower.position.set(sx, 3.2, 0.3);
      g.add(tower);

      const tRoof = new THREE.Mesh(new THREE.ConeGeometry(1.45, 2.6, 10), roofBlueMat);
      tRoof.position.set(sx, 6.9, 0.3);
      g.add(tRoof);

      const tTop = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), goldMat);
      tTop.position.set(sx, 8.3, 0.3);
      g.add(tTop);

      const win = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.9, 0.1), winMat);
      win.position.set(sx, 3.8, 1.55);
      g.add(win);
    }

    // 中央アーチ窓
    const centerWin = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.5, 0.1), winMat);
    centerWin.position.set(0, 4.6, 2.42);
    g.add(centerWin);

    this.scene.add(g);
  }

  _buildBackgroundBuilding(x, y, z, scale, wallColor, roofColor) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.scale.setScalar(scale);

    const cloudMat = new THREE.MeshToonMaterial({ color: 0xffffff });
    const wallMat = new THREE.MeshToonMaterial({ color: wallColor });
    const roofMat = new THREE.MeshToonMaterial({ color: roofColor });
    const winMat = new THREE.MeshBasicMaterial({ color: 0x4b6a94 });

    const cloudBase = new THREE.Mesh(new THREE.SphereGeometry(2.2, 14, 10), cloudMat);
    cloudBase.scale.set(1.25, 0.45, 0.8);
    g.add(cloudBase);

    const body = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.4, 2.2, 8), wallMat);
    body.position.y = 1.6;
    g.add(body);

    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(1.38, 14, 9, 0, Math.PI * 2, 0, Math.PI * 0.5),
      roofMat
    );
    dome.position.y = 2.7;
    g.add(dome);

    const win = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.62, 0.08), winMat);
    win.position.set(0, 1.7, 1.36);
    g.add(win);

    this.scene.add(g);
  }

  _buildBoardGeometry() {
    const railMat = new THREE.MeshToonMaterial({ color: 0x8fd6ff });
    const goldMat = new THREE.MeshToonMaterial({ color: 0xffdf6b });
    const springCloudMat = new THREE.MeshToonMaterial({ color: 0xff708a });

    const addSegment = (x1, y1, x2, y2, radius = 0.22, mat = railMat, bouncy = false, bounceSpeed = 0) => {
      this.wallSegments.push({ x1, y1, x2, y2, radius, bouncy, bounceSpeed });
      const dx = x2 - x1;
      const dy = y2 - y1;
      const len = Math.hypot(dx, dy);
      if (len < 0.01) return;
      const mesh = new THREE.Mesh(
        new THREE.CylinderGeometry(radius, radius, len, 10),
        mat
      );
      mesh.position.set((x1 + x2) * 0.5, (y1 + y2) * 0.5, 0);
      mesh.rotation.z = Math.atan2(dy, dx) - Math.PI / 2;
      this.scene.add(mesh);

      for (const [px, py] of [[x1, y1], [x2, y2]]) {
        const cap = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.12, 10, 8), goldMat);
        cap.position.set(px, py, 0);
        this.scene.add(cap);
      }
    };

    // 発射レーン仕切り壁（y = 1.8 〜 25.8）
    addSegment(this.laneDividerX, 1.8, this.laneDividerX, 25.8, 0.24, railMat);

    // 発射レーンの底（バネ雲床：落ちても再発射できる）
    this.launchSpringMesh = new THREE.Group();
    this.launchSpringMesh.position.set(this.launchLaneCenterX, this.launchFloorY - 0.38, 0);
    const springBase = new THREE.Mesh(
      new THREE.CylinderGeometry(1.1, 1.15, 0.65, 16),
      springCloudMat
    );
    this.launchSpringMesh.add(springBase);
    const springCap = new THREE.Mesh(
      new THREE.CylinderGeometry(1.2, 1.1, 0.22, 16),
      goldMat
    );
    springCap.position.y = 0.35;
    this.launchSpringMesh.add(springCap);
    this.scene.add(this.launchSpringMesh);

    // 左下ガイドスロープ（左フリッパー支点へ流す）
    addSegment(this.leftWallX, 8.2, this.flipperLeftX, this.flipperPivotY, 0.24, railMat);

    // 右下ガイドスロープ（右フリッパー支点へ流す）
    addSegment(this.laneDividerX, 8.2, this.flipperRightX, this.flipperPivotY, 0.24, railMat);

    // サイドの小さなバウンド飾り壁（中段の壁際で垂直停滞を防ぐ）
    addSegment(this.leftWallX, 17.5, this.leftWallX + 1.15, 16.3, 0.2, goldMat, true, 10.5);
    addSegment(this.laneDividerX, 17.5, this.laneDividerX - 1.15, 16.3, 0.2, goldMat, true, 10.5);

    // ワンウェイゲート（発射レーン上端：右→左だけ通す見た目のフラップ）
    this.oneWayGateMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 3.2, 0.65),
      new THREE.MeshToonMaterial({ color: 0xffe47a, transparent: true, opacity: 0.78 })
    );
    this.oneWayGateMesh.position.set(this.laneDividerX + 0.1, 28.4, 0);
    this.oneWayGateMesh.rotation.z = 0.32;
    this.scene.add(this.oneWayGateMesh);
  }

  _buildSunMoonObject() {
    // 盤面中央に置く太陽⇔月オブジェ
    this.sunMoonPos = new THREE.Vector2(this.boardCenterX, 19.6);
    this.sunMoonRadius = 1.55;

    this.sunMoonGroup = new THREE.Group();
    this.sunMoonGroup.position.set(this.sunMoonPos.x, this.sunMoonPos.y, 0);
    this.scene.add(this.sunMoonGroup);

    // 太陽モデル
    this.sunVisual = new THREE.Group();
    const sunCore = new THREE.Mesh(
      new THREE.SphereGeometry(1.38, 22, 18),
      new THREE.MeshBasicMaterial({ color: 0xffd63d })
    );
    this.sunVisual.add(sunCore);

    const sunFaceGlow = new THREE.Mesh(
      new THREE.RingGeometry(1.42, 1.85, 24),
      new THREE.MeshBasicMaterial({ color: 0xffa833, side: THREE.DoubleSide, transparent: true, opacity: 0.65 })
    );
    this.sunVisual.add(sunFaceGlow);

    const rayGeo = new THREE.ConeGeometry(0.32, 0.85, 6);
    const rayMat = new THREE.MeshBasicMaterial({ color: 0xffb62e });
    this.sunRaysGroup = new THREE.Group();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const ray = new THREE.Mesh(rayGeo, rayMat);
      ray.position.set(Math.cos(a) * 1.95, Math.sin(a) * 1.95, 0);
      ray.rotation.z = a - Math.PI / 2;
      this.sunRaysGroup.add(ray);
    }
    this.sunVisual.add(this.sunRaysGroup);
    this.sunMoonGroup.add(this.sunVisual);

    // 月モデル（夜に切り替え時表示）
    this.moonVisual = new THREE.Group();
    const moonDisc = new THREE.Mesh(
      new THREE.SphereGeometry(1.32, 22, 18),
      new THREE.MeshBasicMaterial({ color: 0xfff1a6 })
    );
    this.moonVisual.add(moonDisc);

    const moonRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.68, 0.09, 8, 32),
      new THREE.MeshBasicMaterial({ color: 0xbda6ff })
    );
    this.moonVisual.add(moonRing);

    const starMiniGeo = new THREE.OctahedronGeometry(0.28, 0);
    const starMiniMat = new THREE.MeshBasicMaterial({ color: 0xffe46b });
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      const st = new THREE.Mesh(starMiniGeo, starMiniMat);
      st.position.set(Math.cos(a) * 1.95, Math.sin(a) * 1.95, 0.15);
      this.moonVisual.add(st);
    }
    this.moonVisual.visible = false;
    this.sunMoonGroup.add(this.moonVisual);
  }

  _buildBumpers() {
    // 自動ジャンプの赤雲バンパー（一番下の赤雲は撤去し、スロットを配置）
    const specs = [
      { x: -5.6, y: 24.4, r: 1.28, pts: 12 },
      { x: 4.4, y: 24.4, r: 1.28, pts: 12 },
      { x: this.boardCenterX, y: 25.8, r: 1.12, pts: 15 },
      { x: -5.8, y: 17.5, r: 1.18, pts: 10 },
      { x: 4.6, y: 17.5, r: 1.18, pts: 10 }
    ];

    const redMat = new THREE.MeshToonMaterial({ color: 0xff637b });
    const redDarkMat = new THREE.MeshToonMaterial({ color: 0xe64564 });
    const whiteRimMat = new THREE.MeshToonMaterial({ color: 0xffffff });
    const puffGeo = new THREE.SphereGeometry(1, 16, 12);

    for (const sp of specs) {
      const group = new THREE.Group();
      group.position.set(sp.x, sp.y, 0);
      this.scene.add(group);

      // 赤雲のぷっくりボディ
      const main = new THREE.Mesh(puffGeo, redMat);
      main.scale.set(sp.r, sp.r * 0.86, sp.r * 0.72);
      group.add(main);

      const puffL = new THREE.Mesh(puffGeo, redDarkMat);
      puffL.position.set(-sp.r * 0.55, -sp.r * 0.14, 0.05);
      puffL.scale.setScalar(sp.r * 0.55);
      group.add(puffL);

      const puffR = new THREE.Mesh(puffGeo, redDarkMat);
      puffR.position.set(sp.r * 0.55, -sp.r * 0.14, 0.05);
      puffR.scale.setScalar(sp.r * 0.55);
      group.add(puffR);

      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(sp.r * 0.94, 0.09, 8, 28),
        whiteRimMat
      );
      ring.position.z = 0.25;
      group.add(ring);

      this.bumpers.push({
        x: sp.x,
        y: sp.y,
        r: sp.r,
        pts: sp.pts,
        group,
        bounceAnim: 0,
        cooldown: 0
      });
    }
  }

  _buildWeatherSlot() {
    // 盤面背景側（z = -0.68）に当たり判定なしの1行スロットを配置
    this.slotGroup = new THREE.Group();
    this.slotGroup.position.set(this.slotPos.x, this.slotPos.y, -0.68);
    this.scene.add(this.slotGroup);

    const frameMat = new THREE.MeshToonMaterial({ color: 0xff8fbd });
    const goldMat = new THREE.MeshToonMaterial({ color: 0xffe066 });
    const backMat = new THREE.MeshToonMaterial({ color: 0xfff8fb });

    // 外枠
    const outerBox = new THREE.Mesh(new THREE.BoxGeometry(2.86, 1.72, 0.18), frameMat);
    this.slotGroup.add(outerBox);

    const innerBox = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.46, 0.2), backMat);
    innerBox.position.z = 0.01;
    this.slotGroup.add(innerBox);

    // 上部の小さな星飾り＆スロットランプ
    const topStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), goldMat);
    topStar.position.set(0, 1.0, 0.08);
    topStar.rotation.z = Math.PI / 4;
    this.slotGroup.add(topStar);

    this.slotLampL = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xffe875 })
    );
    this.slotLampL.position.set(-1.38, 0, 0.12);
    this.slotGroup.add(this.slotLampL);

    this.slotLampR = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xffe875 })
    );
    this.slotLampR.position.set(1.38, 0, 0.12);
    this.slotGroup.add(this.slotLampR);

    // 通過トリガー範囲を示すふんわり光るリング
    this.slotTriggerRingMat = new THREE.MeshBasicMaterial({
      color: 0xffd86b,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide
    });
    this.slotTriggerRing = new THREE.Mesh(
      new THREE.RingGeometry(1.52, 1.68, 32),
      this.slotTriggerRingMat
    );
    this.slotTriggerRing.position.z = 0.08;
    this.slotGroup.add(this.slotTriggerRing);

    // スロット窓用Canvasテクスチャ（256x144）
    this.slotCanvas = document.createElement('canvas');
    this.slotCanvas.width = 256;
    this.slotCanvas.height = 144;
    this.slotCtx = this.slotCanvas.getContext('2d');
    this.slotTex = new THREE.CanvasTexture(this.slotCanvas);
    this.slotTex.encoding = THREE.sRGBEncoding;

    const reelFace = new THREE.Mesh(
      new THREE.PlaneGeometry(2.38, 1.28),
      new THREE.MeshBasicMaterial({ map: this.slotTex })
    );
    reelFace.position.z = 0.12;
    this.slotGroup.add(reelFace);

    this._drawSlotReel(0);
  }

  _drawSlotSymbol(ctx, symbolIdx, cy, w, h) {
    // symbolIdx: 0 = sun, 1 = rain, 2 = cloud
    const idx = ((symbolIdx % 3) + 3) % 3;
    const cx = w * 0.5;

    // セル背景帯
    const cellTop = cy - h * 0.5 + 8;
    const cellH = h - 16;
    ctx.save();
    ctx.beginPath();
    const r = 18;
    const x0 = 12;
    const rw = w - 24;
    ctx.moveTo(x0 + r, cellTop);
    ctx.lineTo(x0 + rw - r, cellTop);
    ctx.quadraticCurveTo(x0 + rw, cellTop, x0 + rw, cellTop + r);
    ctx.lineTo(x0 + rw, cellTop + cellH - r);
    ctx.quadraticCurveTo(x0 + rw, cellTop + cellH, x0 + rw - r, cellTop + cellH);
    ctx.lineTo(x0 + r, cellTop + cellH);
    ctx.quadraticCurveTo(x0, cellTop + cellH, x0, cellTop + cellH - r);
    ctx.lineTo(x0, cellTop + r);
    ctx.quadraticCurveTo(x0, cellTop, x0 + r, cellTop);
    ctx.closePath();

    if (idx === 0) {
      ctx.fillStyle = '#fff5cf';
      ctx.fill();
      ctx.strokeStyle = '#ffbf3f';
      ctx.lineWidth = 4;
      ctx.stroke();

      // 太陽アイコン + 2x
      const sx = cx - 44;
      ctx.fillStyle = '#ffa62b';
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(sx + Math.cos(a) * 28, cy + Math.sin(a) * 28, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#ffd23f';
      ctx.beginPath();
      ctx.arc(sx, cy, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#e87d1e';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.fillStyle = '#d95716';
      ctx.font = '900 36px "M PLUS Rounded 1c", sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('2倍', cx - 6, cy + 2);
    } else if (idx === 1) {
      ctx.fillStyle = '#e5f3ff';
      ctx.fill();
      ctx.strokeStyle = '#6eb8ff';
      ctx.lineWidth = 4;
      ctx.stroke();

      // 雨雲＆雨粒アイコン
      const rx = cx - 42;
      const ry = cy - 12;
      ctx.fillStyle = '#7898bd';
      ctx.beginPath();
      ctx.arc(rx - 14, ry + 6, 13, 0, Math.PI * 2);
      ctx.arc(rx + 14, ry + 6, 13, 0, Math.PI * 2);
      ctx.arc(rx, ry - 4, 17, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#3392ff';
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      for (const dx of [-14, 0, 14]) {
        ctx.beginPath();
        ctx.moveTo(rx + dx, ry + 22);
        ctx.lineTo(rx + dx - 5, ry + 36);
        ctx.stroke();
      }

      ctx.fillStyle = '#2d6ac4';
      ctx.font = '900 34px "M PLUS Rounded 1c", sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('あめ', cx - 8, cy + 2);
    } else {
      ctx.fillStyle = '#f2f5fa';
      ctx.fill();
      ctx.strokeStyle = '#a2b5cf';
      ctx.lineWidth = 4;
      ctx.stroke();

      // 雲アイコン
      const kx = cx - 44;
      const ky = cy + 4;
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#7a94b8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(kx - 16, ky + 6, 14, 0, Math.PI * 2);
      ctx.arc(kx + 16, ky + 6, 14, 0, Math.PI * 2);
      ctx.arc(kx, ky - 5, 19, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#556987';
      ctx.font = '900 34px "M PLUS Rounded 1c", sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('くも', cx - 6, cy + 2);
    }
    ctx.restore();
  }

  _drawSlotReel(scrollOffset) {
    const ctx = this.slotCtx;
    const w = 256;
    const h = 144;

    ctx.fillStyle = '#fff9fc';
    ctx.fillRect(0, 0, w, h);

    // 縦ループスクロール描画
    const baseIdx = Math.floor(scrollOffset);
    const frac = scrollOffset - baseIdx;
    const yCenter = h * 0.5;

    this._drawSlotSymbol(ctx, baseIdx, yCenter + frac * h, w, h);
    this._drawSlotSymbol(ctx, baseIdx + 1, yCenter + (frac - 1) * h, w, h);

    // 窓上下のほんのり影（ドラム感）
    const shadowTop = ctx.createLinearGradient(0, 0, 0, 22);
    shadowTop.addColorStop(0, 'rgba(90, 50, 75, 0.22)');
    shadowTop.addColorStop(1, 'rgba(90, 50, 75, 0)');
    ctx.fillStyle = shadowTop;
    ctx.fillRect(0, 0, w, 22);

    const shadowBot = ctx.createLinearGradient(0, h - 22, 0, h);
    shadowBot.addColorStop(0, 'rgba(90, 50, 75, 0)');
    shadowBot.addColorStop(1, 'rgba(90, 50, 75, 0.22)');
    ctx.fillStyle = shadowBot;
    ctx.fillRect(0, h - 22, w, 22);

    this.slotTex.needsUpdate = true;
  }

  _buildWeatherEffects() {
    // 1. 太陽効果（得点率2倍）の黄金オーラ
    this.sunEffectGroup = new THREE.Group();
    this.sunEffectGroup.position.set(this.boardCenterX, 16.5, -0.95);
    this.sunHaloMat = new THREE.MeshBasicMaterial({
      color: 0xffe066,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const sunHalo = new THREE.Mesh(new THREE.RingGeometry(7.0, 12.2, 48), this.sunHaloMat);
    this.sunEffectGroup.add(sunHalo);

    this.sunRaysEffectMat = new THREE.MeshBasicMaterial({
      color: 0xffc642,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const rayGeo = new THREE.PlaneGeometry(1.1, 24.0);
    for (let i = 0; i < 6; i++) {
      const ray = new THREE.Mesh(rayGeo, this.sunRaysEffectMat);
      ray.rotation.z = (i / 6) * Math.PI;
      this.sunEffectGroup.add(ray);
    }
    this.sunEffectGroup.visible = false;
    this.scene.add(this.sunEffectGroup);

    // 2. 雨効果（盤面手前に降る雨スジ）
    this.rainCount = 95;
    const rainPositions = new Float32Array(this.rainCount * 6);
    for (let i = 0; i < this.rainCount; i++) {
      const rx = this.leftWallX + 0.4 + Math.random() * (this.laneDividerX - this.leftWallX - 0.8);
      const ry = 2.0 + Math.random() * 32.0;
      const rz = 0.6 + Math.random() * 1.3;
      const len = 1.2 + Math.random() * 0.7;
      this.rainDrops.push({ x: rx, y: ry, z: rz, speed: 25.0 + Math.random() * 8.0, len });
      const idx = i * 6;
      rainPositions[idx] = rx;
      rainPositions[idx + 1] = ry;
      rainPositions[idx + 2] = rz;
      rainPositions[idx + 3] = rx - 0.14;
      rainPositions[idx + 4] = ry - len;
      rainPositions[idx + 5] = rz;
    }
    this.rainGeo = new THREE.BufferGeometry();
    this.rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
    this.rainMat = new THREE.LineBasicMaterial({
      color: 0xaad9ff,
      transparent: true,
      opacity: 0.72
    });
    this.rainMesh = new THREE.LineSegments(this.rainGeo, this.rainMat);
    this.rainMesh.visible = false;
    this.scene.add(this.rainMesh);

    // 3. 雲効果（フリッパー部分ところどころに被さる立体雲）
    this.flipperCloudGroup = new THREE.Group();
    this.scene.add(this.flipperCloudGroup);

    const puffGeo = new THREE.SphereGeometry(1, 14, 12);
    this.flipperCloudMat = new THREE.MeshToonMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.94
    });
    this.flipperCloudShadeMat = new THREE.MeshToonMaterial({
      color: 0xe6f2ff,
      transparent: true,
      opacity: 0.94
    });

    const cloudSpecs = [
      { x: this.flipperLeftX + 1.0, y: 4.55, z: 1.55, s: 1.25, ampX: 0.55, speed: 1.1, phase: 0.0 },
      { x: this.flipperRightX - 1.1, y: 4.25, z: 1.68, s: 1.3, ampX: 0.55, speed: 0.95, phase: 1.4 },
      { x: this.boardCenterX, y: 5.55, z: 1.82, s: 1.45, ampX: 0.9, speed: 0.85, phase: 2.5 },
      { x: this.flipperLeftX - 0.8, y: 5.9, z: 1.48, s: 1.05, ampX: 0.45, speed: 1.25, phase: 3.7 },
      { x: this.flipperRightX + 0.6, y: 5.75, z: 1.52, s: 1.1, ampX: 0.45, speed: 1.15, phase: 4.9 },
      { x: this.boardCenterX - 1.55, y: 3.25, z: 1.62, s: 1.0, ampX: 0.6, speed: 1.05, phase: 5.6 },
      { x: this.boardCenterX + 1.65, y: 3.35, z: 1.72, s: 1.05, ampX: 0.6, speed: 1.2, phase: 0.8 }
    ];

    for (const sp of cloudSpecs) {
      const cg = new THREE.Group();
      cg.position.set(sp.x, sp.y, sp.z);
      const puffs = [
        [0, 0, 0, 1.35, 0.88, 0.72, this.flipperCloudMat],
        [-0.95, -0.14, 0.05, 0.88, 0.72, 0.65, this.flipperCloudShadeMat],
        [0.95, -0.12, -0.05, 0.92, 0.75, 0.65, this.flipperCloudShadeMat],
        [0.15, 0.42, 0.04, 0.85, 0.72, 0.62, this.flipperCloudMat]
      ];
      for (const [px, py, pz, sx, sy, sz, mat] of puffs) {
        const m = new THREE.Mesh(puffGeo, mat);
        m.position.set(px, py, pz);
        m.scale.set(sx, sy, sz);
        cg.add(m);
      }
      cg.scale.setScalar(0.01);
      this.flipperCloudGroup.add(cg);
      this.flipperClouds.push({
        group: cg,
        baseX: sp.x,
        baseY: sp.y,
        targetScale: sp.s,
        ampX: sp.ampX,
        speed: sp.speed,
        phase: sp.phase
      });
    }
    this.flipperCloudGroup.visible = false;
  }

  _clearWeatherEffect() {
    this.slotState = 'idle';
    this.slotSpinTimer = 0;
    this.activeWeather = null;
    this.weatherTimer = 0;
    this.pendingWeatherBanner = null;
    this.cloudCoverMix = 0;
    this.sunEffectMix = 0;

    if (this.sunEffectGroup) this.sunEffectGroup.visible = false;
    if (this.rainMesh) this.rainMesh.visible = false;
    if (this.flipperCloudGroup) {
      this.flipperCloudGroup.visible = false;
      for (const c of this.flipperClouds) {
        c.group.scale.setScalar(0.01);
      }
    }
  }

  _updateWeatherSlotAndEffects(dt, sound) {
    // スロット回転と10秒効果タイマー管理
    if (this.slotState === 'spinning') {
      this.slotSpinTimer += dt;
      const p = Math.min(1, this.slotSpinTimer / this.slotSpinDuration);
      const eased = 1 - Math.pow(1 - p, 3);
      this.slotScrollOffset = THREE.MathUtils.lerp(this.slotStartOffset, this.slotTargetOffset, eased);

      const step = Math.floor(this.slotScrollOffset);
      if (step !== this.slotLastTickStep) {
        this.slotLastTickStep = step;
        if (sound && typeof sound.playPinballSlotTick === 'function') {
          sound.playPinballSlotTick();
        }
      }

      if (Math.abs(this.slotScrollOffset - this.slotLastDrawnOffset) > 0.005) {
        this.slotLastDrawnOffset = this.slotScrollOffset;
        this._drawSlotReel(this.slotScrollOffset);
      }

      // 回転中のランプ点滅
      const blink = Math.floor(this.time * 14) % 2 === 0;
      this.slotLampL.material.color.setHex(blink ? 0xffe875 : 0xff7aa8);
      this.slotLampR.material.color.setHex(blink ? 0xff7aa8 : 0xffe875);
      this.slotTriggerRingMat.opacity = 0.78;
      this.slotTriggerRing.scale.setScalar(1.0 + Math.sin(this.time * 18) * 0.08);

      if (p >= 1) {
        this.slotScrollOffset = this.slotTargetOffset;
        this.slotLastDrawnOffset = this.slotScrollOffset;
        this._drawSlotReel(this.slotScrollOffset);

        const weatherList = ['sun', 'rain', 'cloud'];
        this.activeWeather = weatherList[this.slotTargetIndex];
        this.slotState = 'active';
        this.weatherTimer = this.weatherDuration;

        if (sound && typeof sound.playPinballSlotResult === 'function') {
          sound.playPinballSlotResult(this.activeWeather);
        }

        if (this.activeWeather === 'sun') {
          this.pendingWeatherBanner = { text: '☀ 太陽スロット！ 10秒間 得点2倍！', type: 'sun' };
        } else if (this.activeWeather === 'rain') {
          this.pendingWeatherBanner = { text: '☔ 雨スロット！ 雨に押される！', type: 'night' };
        } else {
          this.pendingWeatherBanner = { text: '☁ 雲スロット！ 下が見えづらい！', type: 'damage' };
        }
      }
    } else if (this.slotState === 'active') {
      this.weatherTimer = Math.max(0, this.weatherTimer - dt);
      const pulse = 0.5 + 0.5 * Math.sin(this.time * 8);
      this.slotLampL.material.color.setHex(pulse > 0.5 ? 0xffffff : 0xffe066);
      this.slotLampR.material.color.setHex(pulse > 0.5 ? 0xffffff : 0xffe066);
      this.slotTriggerRingMat.opacity = 0.25;
      this.slotTriggerRing.scale.setScalar(1.0);

      if (this.weatherTimer <= 0) {
        this.activeWeather = null;
        this.slotState = 'idle';
      }
    } else {
      // idle 待機状態
      this.slotLampL.material.color.setHex(0xffe875);
      this.slotLampR.material.color.setHex(0xffe875);
      this.slotTriggerRingMat.opacity = 0.38 + Math.sin(this.time * 3.5) * 0.14;
      this.slotTriggerRing.scale.setScalar(1.0 + Math.sin(this.time * 3.5) * 0.04);
    }

    // 太陽ビジュアル更新
    const sunTarget = this.activeWeather === 'sun' ? 1.0 : 0.0;
    this.sunEffectMix = THREE.MathUtils.lerp(this.sunEffectMix, sunTarget, Math.min(1, dt * 5.0));
    if (this.sunEffectMix > 0.01) {
      this.sunEffectGroup.visible = true;
      this.sunEffectGroup.rotation.z = this.time * 0.45;
      const sPulse = 1.0 + Math.sin(this.time * 4.2) * 0.06;
      this.sunEffectGroup.scale.setScalar(sPulse);
      this.sunHaloMat.opacity = 0.35 * this.sunEffectMix;
      this.sunRaysEffectMat.opacity = 0.14 * this.sunEffectMix;
    } else {
      this.sunEffectGroup.visible = false;
    }

    // 雨ビジュアル更新
    if (this.activeWeather === 'rain') {
      this.rainMesh.visible = true;
      const arr = this.rainGeo.attributes.position.array;
      for (let i = 0; i < this.rainCount; i++) {
        const drop = this.rainDrops[i];
        drop.y -= drop.speed * dt;
        drop.x -= 3.2 * dt;
        if (drop.y < 1.8 || drop.x < this.leftWallX) {
          drop.y = 33.5 + Math.random() * 2.5;
          drop.x = this.leftWallX + 0.4 + Math.random() * (this.laneDividerX - this.leftWallX - 0.8);
        }
        const idx = i * 6;
        arr[idx] = drop.x;
        arr[idx + 1] = drop.y;
        arr[idx + 3] = drop.x - 0.14;
        arr[idx + 4] = drop.y - drop.len;
      }
      this.rainGeo.attributes.position.needsUpdate = true;
    } else {
      this.rainMesh.visible = false;
    }

    // フリッパー雲ビジュアル更新
    const cloudTarget = this.activeWeather === 'cloud' ? 1.0 : 0.0;
    this.cloudCoverMix = THREE.MathUtils.lerp(this.cloudCoverMix, cloudTarget, Math.min(1, dt * 4.5));
    if (this.cloudCoverMix > 0.02) {
      this.flipperCloudGroup.visible = true;
      this.flipperCloudMat.opacity = 0.94 * this.cloudCoverMix;
      this.flipperCloudShadeMat.opacity = 0.94 * this.cloudCoverMix;
      for (const c of this.flipperClouds) {
        c.group.position.x = c.baseX + Math.sin(this.time * c.speed + c.phase) * c.ampX;
        c.group.position.y = c.baseY + Math.cos(this.time * c.speed * 0.8 + c.phase) * 0.24;
        c.group.scale.setScalar(c.targetScale * this.cloudCoverMix);
      }
    } else {
      this.flipperCloudGroup.visible = false;
    }
  }

  _buildOrbsAndCoins() {
    // 浮いている光の玉（獲得で得点＋一定時間で復活）
    const orbSpots = [
      [-8.2, 22.0],
      [6.9, 22.0],
      [-3.1, 21.8],
      [2.0, 21.8],
      [-8.3, 14.5],
      [7.1, 14.5],
      [this.boardCenterX, 15.2],
      [this.boardCenterX, 10.2],
      [-9.2, 10.6],
      [8.1, 10.6]
    ];

    const orbGeo = new THREE.SphereGeometry(0.56, 16, 14);
    const haloGeo = new THREE.RingGeometry(0.62, 0.84, 20);

    for (let i = 0; i < orbSpots.length; i++) {
      const [ox, oy] = orbSpots[i];
      const group = new THREE.Group();
      group.position.set(ox, oy, 0);
      this.scene.add(group);

      const isPink = i % 2 === 0;
      const mat = new THREE.MeshBasicMaterial({
        color: isPink ? 0x9cf6ff : 0xffb3e6,
        transparent: true,
        opacity: 0.95
      });
      const core = new THREE.Mesh(orbGeo, mat);
      group.add(core);

      const haloMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.65
      });
      const halo = new THREE.Mesh(haloGeo, haloMat);
      group.add(halo);

      this.orbs.push({
        x: ox,
        y: oy,
        r: 0.64,
        pts: 10,
        group,
        phase: i * 0.7,
        active: true,
        respawnTimer: 0
      });
    }

    // ところどころに浮いているスカイコイン（本編の所持スカイ増加）
    const coinSpots = [
      [-8.5, 27.2],
      [6.8, 27.2],
      [this.boardCenterX, 22.6],
      [-1.9, 15.6],
      [0.8, 15.6]
    ];
    const coinGeo = new THREE.OctahedronGeometry(0.54, 0);
    coinGeo.scale(0.92, 1.12, 0.52);
    const coinMat = new THREE.MeshToonMaterial({ color: 0xffd84d, emissive: 0x452d00 });

    for (let i = 0; i < coinSpots.length; i++) {
      const [cx, cy] = coinSpots[i];
      const mesh = new THREE.Mesh(coinGeo, coinMat);
      mesh.position.set(cx, cy, 0);
      this.scene.add(mesh);

      this.skyCoins.push({
        x: cx,
        y: cy,
        r: 0.68,
        mesh,
        phase: i * 1.1,
        collected: false
      });
    }
  }

  _buildSpikes() {
    // ふわふわ移動する黒いトゲトゲ（当たると減点）
    const blackMat = new THREE.MeshBasicMaterial({ color: 0x0a0a0e });

    const eyeCanvas = document.createElement('canvas');
    eyeCanvas.width = 256;
    eyeCanvas.height = 128;
    const eCtx = eyeCanvas.getContext('2d');
    eCtx.clearRect(0, 0, 256, 128);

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
    const eyePlaneMat = new THREE.MeshBasicMaterial({
      map: eyeTex,
      transparent: true,
      depthWrite: false
    });
    const eyePlaneGeo = new THREE.PlaneGeometry(0.95, 0.48);

    const createSpikeMesh = () => {
      const g = new THREE.Group();

      const core = new THREE.Mesh(new THREE.SphereGeometry(0.68, 20, 16), blackMat);
      g.add(core);

      const spikeRing = new THREE.Group();
      const coneGeo = new THREE.ConeGeometry(0.115, 0.56, 5);
      const count = 26;
      const upVec = new THREE.Vector3(0, 1, 0);
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2;
        const dir = new THREE.Vector3(Math.cos(a), Math.sin(a), 0);
        const cone = new THREE.Mesh(coneGeo, blackMat);
        cone.position.copy(dir).multiplyScalar(0.76);
        cone.quaternion.setFromUnitVectors(upVec, dir);
        spikeRing.add(cone);
      }
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 + 0.15;
        const dir = new THREE.Vector3(Math.cos(a) * 0.85, Math.sin(a) * 0.85, 0.35).normalize();
        const cone = new THREE.Mesh(coneGeo, blackMat);
        cone.scale.set(0.85, 0.8, 0.85);
        cone.position.copy(dir).multiplyScalar(0.72);
        cone.quaternion.setFromUnitVectors(upVec, dir);
        spikeRing.add(cone);
      }
      g.add(spikeRing);

      const eyeMesh = new THREE.Mesh(eyePlaneGeo, eyePlaneMat);
      eyeMesh.position.set(0, -0.02, 0.7);
      g.add(eyeMesh);

      return { g, spikeRing };
    };

    const spikeConfigs = [
      { baseX: this.boardCenterX, baseY: 15.0, ampX: 8.2, ampY: 0.5, speed: 0.68, phase: 0.0 },
      { baseX: this.boardCenterX, baseY: 13.9, ampX: 8.2, ampY: 0.4, speed: 0.78, phase: Math.PI },
      { baseX: this.boardCenterX, baseY: 28.0, ampX: 4.0, ampY: 0.55, speed: 1.35, phase: 1.1 }
    ];

    for (const cfg of spikeConfigs) {
      const { g, spikeRing } = createSpikeMesh();
      g.position.set(cfg.baseX, cfg.baseY, 0);
      this.scene.add(g);
      this.spikes.push({
        baseX: cfg.baseX,
        baseY: cfg.baseY,
        x: cfg.baseX,
        y: cfg.baseY,
        ampX: cfg.ampX,
        ampY: cfg.ampY,
        speed: cfg.speed,
        phase: cfg.phase,
        r: 0.96,
        group: g,
        spikeRing,
        cooldown: 0
      });
    }
  }

  _buildStarGates() {
    // 筐体最上部の3連スターゲート（全部通ると大ボーナス＋虹の橋出現）
    const gateXs = [this.boardCenterX - 3.2, this.boardCenterX, this.boardCenterX + 3.2];
    const gateY = 30.2;
    const starGeo = Player._getSharedStarGeo ? Player._getSharedStarGeo() : new THREE.OctahedronGeometry(0.45, 0);

    for (let i = 0; i < 3; i++) {
      const gx = gateXs[i];
      const group = new THREE.Group();
      group.position.set(gx, gateY, 0);
      this.scene.add(group);

      const postMat = new THREE.MeshToonMaterial({ color: 0xbfe8ff });
      const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.9, 8), postMat);
      postL.position.set(-0.92, 0, 0);
      group.add(postL);
      const postR = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.9, 8), postMat);
      postR.position.set(0.92, 0, 0);
      group.add(postR);

      const starMat = new THREE.MeshBasicMaterial({ color: 0xaab8d0 });
      const starMesh = new THREE.Mesh(starGeo, starMat);
      starMesh.scale.setScalar(1.35);
      starMesh.position.set(0, 0.4, 0.1);
      group.add(starMesh);

      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xffe066,
        transparent: true,
        opacity: 0.28,
        side: THREE.DoubleSide
      });
      const ringMesh = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.86, 24), ringMat);
      group.add(ringMesh);

      this.starGates.push({
        x: gx,
        y: gateY,
        halfW: 0.95,
        halfH: 0.95,
        lit: false,
        cooldown: 0,
        starMesh,
        starMat,
        ringMat
      });
    }
  }

  _buildDropTargets() {
    // 壁際のドロップターゲット（全部倒すとボーナス＋光の玉全復活）
    const specs = [
      { x: -9.55, y: 21.4, nx: 1, ny: 0 },
      { x: -9.55, y: 19.4, nx: 1, ny: 0 },
      { x: 8.4, y: 21.4, nx: -1, ny: 0 },
      { x: 8.4, y: 19.4, nx: -1, ny: 0 }
    ];

    for (const sp of specs) {
      const group = new THREE.Group();
      group.position.set(sp.x, sp.y, 0);
      this.scene.add(group);

      const mat = new THREE.MeshToonMaterial({ color: 0xffd147 });
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.32, 0.72), mat);
      group.add(plate);

      const starBadge = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.26, 0),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      starBadge.position.x = sp.nx * 0.25;
      group.add(starBadge);

      this.dropTargets.push({
        x: sp.x,
        y: sp.y,
        nx: sp.nx,
        ny: sp.ny,
        down: false,
        group,
        mat
      });
    }
  }

  _buildSlingshots() {
    // フリッパー斜め上の三角スリングショット（弾き壁・左右外側に十分広いレーン幅を確保）
    const slingDefs = [
      {
        ax: -8.0, ay: 12.8,
        bx: -5.0, by: 8.8,
        cx: -8.0, cy: 9.3,
        nx: 0.78, ny: 0.62
      },
      {
        ax: 6.85, ay: 12.8,
        bx: 3.85, by: 8.8,
        cx: 6.85, cy: 9.3,
        nx: -0.78, ny: 0.62
      }
    ];

    const bodyMat = new THREE.MeshToonMaterial({ color: 0xff94b8 });
    const faceMat = new THREE.MeshToonMaterial({ color: 0xffe478 });

    for (const sd of slingDefs) {
      const shape = new THREE.Shape();
      shape.moveTo(sd.ax, sd.ay);
      shape.lineTo(sd.bx, sd.by);
      shape.lineTo(sd.cx, sd.cy);
      shape.closePath();

      const extrude = new THREE.ExtrudeGeometry(shape, { depth: 0.55, bevelEnabled: false });
      extrude.translate(0, 0, -0.275);
      const mesh = new THREE.Mesh(extrude, bodyMat);
      this.scene.add(mesh);

      const dx = sd.bx - sd.ax;
      const dy = sd.by - sd.ay;
      const len = Math.hypot(dx, dy);
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, len, 10), faceMat);
      bar.position.set((sd.ax + sd.bx) * 0.5, (sd.ay + sd.by) * 0.5, 0.1);
      bar.rotation.z = Math.atan2(dy, dx) - Math.PI / 2;
      this.scene.add(bar);

      this.slingshots.push({
        ax: sd.ax,
        ay: sd.ay,
        bx: sd.bx,
        by: sd.by,
        cx: sd.cx,
        cy: sd.cy,
        nx: sd.nx,
        ny: sd.ny,
        bar,
        hitAnim: 0,
        cooldown: 0
      });
    }
  }

  _buildFlippers() {
    const createFlipperMesh = (colorHex) => {
      const pivot = new THREE.Group();
      const mat = new THREE.MeshToonMaterial({ color: colorHex });
      const whiteMat = new THREE.MeshToonMaterial({ color: 0xffffff });

      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.72, 16), whiteMat);
      hub.rotation.x = Math.PI / 2;
      pivot.add(hub);

      const arm = new THREE.Mesh(
        new THREE.BoxGeometry(this.flipperLength, 0.56, 0.62),
        mat
      );
      arm.position.set(this.flipperLength * 0.5, 0, 0);
      pivot.add(arm);

      const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.62, 12), mat);
      tip.rotation.x = Math.PI / 2;
      tip.position.set(this.flipperLength, 0, 0);
      pivot.add(tip);

      this.scene.add(pivot);
      return pivot;
    };

    this.leftFlipperGroup = createFlipperMesh(0x52b6ff);
    this.leftFlipperGroup.position.set(this.flipperLeftX, this.flipperPivotY, 0);
    this.leftFlipperGroup.rotation.z = this.leftFlipperAngle;

    this.rightFlipperGroup = createFlipperMesh(0xff6b9e);
    this.rightFlipperGroup.position.set(this.flipperRightX, this.flipperPivotY, 0);
    this.rightFlipperGroup.rotation.z = this.rightFlipperAngle;
  }

  _buildRainbowGuard() {
    // フリッパー下の虹の橋（条件達成で一定時間出現し落下を1度防ぐ）
    this.rainbowGuardGroup = new THREE.Group();
    this.rainbowGuardGroup.position.set(this.boardCenterX, 2.35, 0);
    const colors = [0xff6b8b, 0xffb347, 0xffe857, 0x77e888, 0x67baff, 0xb885ff];
    for (let i = 0; i < colors.length; i++) {
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(5.0, 0.11, 0.65),
        new THREE.MeshBasicMaterial({ color: colors[i] })
      );
      bar.position.y = (colors.length * 0.5 - i) * 0.09;
      this.rainbowGuardGroup.add(bar);
    }
    this.rainbowGuardGroup.visible = false;
    this.scene.add(this.rainbowGuardGroup);
  }

  _buildGoalAndLeaderboard() {
    // ゴールステージ（y = -2.2）
    const goalGroup = new THREE.Group();
    goalGroup.position.set(this.boardCenterX, this.goalFloorY, 0);
    this.scene.add(goalGroup);

    const floorMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(7.2, 7.6, 0.8, 28),
      new THREE.MeshToonMaterial({ color: 0xf7fcff })
    );
    floorMesh.position.y = -0.4;
    goalGroup.add(floorMesh);

    const rimMesh = new THREE.Mesh(
      new THREE.TorusGeometry(7.2, 0.25, 10, 36),
      new THREE.MeshToonMaterial({ color: 0xffe066 })
    );
    rimMesh.rotation.x = Math.PI / 2;
    goalGroup.add(rimMesh);

    // ゴールTOP3掲示板
    this.boardCanvas = document.createElement('canvas');
    this.boardCanvas.width = 512;
    this.boardCanvas.height = 384;
    this.boardCtx = this.boardCanvas.getContext('2d');
    this.boardTex = new THREE.CanvasTexture(this.boardCanvas);
    this.boardTex.encoding = THREE.sRGBEncoding;
    this._drawLeaderboardTexture(null);

    const boardGroup = new THREE.Group();
    boardGroup.position.set(-2.95, 0.0, -2.4);
    boardGroup.rotation.y = 0.24;
    boardGroup.scale.setScalar(0.95);
    goalGroup.add(boardGroup);

    const frameMat = new THREE.MeshToonMaterial({ color: 0xff7aa8 });
    const creamMat = new THREE.MeshToonMaterial({ color: 0xfffaf2 });
    const postGeo = new THREE.CylinderGeometry(0.16, 0.19, 3.6, 12);

    const postL = new THREE.Mesh(postGeo, frameMat);
    postL.position.set(-1.85, 1.8, 0);
    boardGroup.add(postL);
    const postR = new THREE.Mesh(postGeo, frameMat);
    postR.position.set(1.85, 1.8, 0);
    boardGroup.add(postR);

    const capGeo = new THREE.SphereGeometry(0.24, 12, 10);
    const capMat = new THREE.MeshToonMaterial({ color: 0xffe066 });
    const capL = new THREE.Mesh(capGeo, capMat);
    capL.position.set(-1.85, 3.72, 0);
    boardGroup.add(capL);
    const capR = new THREE.Mesh(capGeo, capMat);
    capR.position.set(1.85, 3.72, 0);
    boardGroup.add(capR);

    const frame = new THREE.Mesh(new THREE.BoxGeometry(4.6, 3.3, 0.24), frameMat);
    frame.position.set(0, 2.65, 0);
    boardGroup.add(frame);

    const innerFrame = new THREE.Mesh(new THREE.BoxGeometry(4.32, 3.05, 0.25), creamMat);
    innerFrame.position.set(0, 2.65, 0.01);
    boardGroup.add(innerFrame);

    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(4.05, 2.8),
      new THREE.MeshBasicMaterial({ map: this.boardTex })
    );
    face.position.set(0, 2.65, 0.15);
    boardGroup.add(face);
  }

  _drawLeaderboardTexture(latestScore = null) {
    const ctx = this.boardCtx;
    const w = 512;
    const h = 384;

    const roundRectPath = (x, y, rw, rh, r) => {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + rw - r, y);
      ctx.quadraticCurveTo(x + rw, y, x + rw, y + r);
      ctx.lineTo(x + rw, y + rh - r);
      ctx.quadraticCurveTo(x + rw, y + rh, x + rw - r, y + rh);
      ctx.lineTo(x + r, y + rh);
      ctx.quadraticCurveTo(x, y + rh, x, y + rh - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    };

    const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
    bgGrad.addColorStop(0, '#fff5f9');
    bgGrad.addColorStop(1, '#fff9ee');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = 'rgba(255, 145, 185, 0.16)';
    for (let dy = 24; dy < h; dy += 36) {
      for (let dx = 24; dx < w; dx += 36) {
        ctx.beginPath();
        ctx.arc(dx + ((dy / 36) % 2) * 18, dy, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    roundRectPath(12, 12, w - 24, h - 24, 24);
    ctx.strokeStyle = '#ff9ec2';
    ctx.lineWidth = 8;
    ctx.stroke();

    const headGrad = ctx.createLinearGradient(28, 24, w - 28, 24);
    headGrad.addColorStop(0, '#ff6398');
    headGrad.addColorStop(0.5, '#ff8e66');
    headGrad.addColorStop(1, '#ffc44d');
    roundRectPath(30, 24, w - 60, 62, 20);
    ctx.fillStyle = headGrad;
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 26px "M PLUS Rounded 1c", "Hiragino Maru Gothic ProN", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('PINBALL SCORE TOP 3', w * 0.5, 56);

    const rankColors = ['#f5b427', '#8aa0b8', '#d48653'];
    const rankBgColors = ['#fff5cc', '#eef4fb', '#fff0e6'];
    const rankLabels = ['1st', '2nd', '3rd'];
    let matchedHighlight = false;

    for (let i = 0; i < 3; i++) {
      const y = 132 + i * 78;
      const val = this.bestScores[i];
      const isLatest = latestScore !== null && !matchedHighlight && typeof val === 'number' && val === latestScore;
      if (isLatest) matchedHighlight = true;

      roundRectPath(38, y - 28, w - 76, 62, 18);
      ctx.fillStyle = isLatest ? '#fff0ba' : '#ffffff';
      ctx.fill();
      ctx.strokeStyle = isLatest ? '#f5b427' : '#f7dbe6';
      ctx.lineWidth = isLatest ? 4 : 2.5;
      ctx.stroke();

      roundRectPath(54, y - 16, 68, 38, 12);
      ctx.fillStyle = rankBgColors[i];
      ctx.fill();

      ctx.fillStyle = rankColors[i];
      ctx.font = '900 22px "M PLUS Rounded 1c", "Hiragino Maru Gothic ProN", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(rankLabels[i], 88, y + 4);

      ctx.fillStyle = typeof val === 'number' ? '#3a4966' : '#a9b5cc';
      ctx.font = '900 28px "M PLUS Rounded 1c", "Hiragino Maru Gothic ProN", sans-serif';
      ctx.textAlign = 'right';
      const scoreText = typeof val === 'number' ? `${this.formatScore(val)} pts` : '------';
      ctx.fillText(scoreText, w - 64, y + 4);
    }

    this.boardTex.needsUpdate = true;
  }

  _clearParticles() {
    for (const p of this.particles) {
      this.scene.remove(p.mesh);
      if (p.mesh.material) p.mesh.material.dispose();
    }
    this.particles = [];
  }

  _spawnBurst(x, y, colorHex, count = 10, speed = 7.5) {
    const starGeo = Player._getSharedStarGeo ? Player._getSharedStarGeo() : new THREE.OctahedronGeometry(0.18, 0);
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.95
      });
      const mesh = new THREE.Mesh(starGeo, mat);
      const ang = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      const spd = speed * (0.55 + Math.random() * 0.65);
      mesh.position.set(x, y, 0.35);
      mesh.scale.setScalar(0.65 + Math.random() * 0.55);
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd + 1.5,
        vz: (Math.random() - 0.5) * 2.0,
        age: 0,
        life: 0.42 + Math.random() * 0.25,
        rotVel: (Math.random() - 0.5) * 14
      });
    }
  }

  _addScore(basePts) {
    const mult = this.getComboMultiplier();
    const nightBonus = this.isNight ? 1.2 : 1.0;
    const sunBonus = this.activeWeather === 'sun' ? 2.0 : 1.0;
    const pts = Math.round(basePts * mult * nightBonus * sunBonus);
    this.score += pts;
    return pts;
  }

  setFlipperInput(side, active) {
    if (side === 'left') {
      this.leftFlipperActive = !!active;
    } else if (side === 'right') {
      this.rightFlipperActive = !!active;
    }
  }

  startNewRun(player) {
    this.runState = 'launch_ready';
    this.score = 0;
    this.combo = 0;
    this.comboDecayTimer = 0;
    this.isNewRecord = false;
    this.goalTimer = 0;
    this.goalChoiceShown = false;

    this.isNight = false;
    this.nightMix = 0;
    this.dayNightCooldown = 0;
    this.skyUniforms.uNight.value = 0;
    this.starUniforms.uNight.value = 0;
    this.sunVisual.visible = true;
    this.moonVisual.visible = false;

    this.isChargingLaunch = false;
    this.launchCharge = 0;
    this.launchMaxAnnounced = false;
    this.wasJumpHeld = false;

    this.leftFlipperActive = false;
    this.rightFlipperActive = false;
    this.prevLeftFlipperActive = false;
    this.prevRightFlipperActive = false;
    this.leftFlipperAngle = -0.44;
    this.rightFlipperAngle = Math.PI + 0.44;
    this.leftFlipperGroup.rotation.z = this.leftFlipperAngle;
    this.rightFlipperGroup.rotation.z = this.rightFlipperAngle;

    this.rainbowGuardTimer = 0;
    this.rainbowBounceCooldown = 0;
    this.rainbowGuardGroup.visible = false;

    this._clearWeatherEffect();
    this.slotScrollOffset = 0;
    this.slotLastDrawnOffset = 0;
    this.slotLastTickStep = -1;
    this._drawSlotReel(0);

    // ギミックリセット
    for (const b of this.bumpers) {
      b.bounceAnim = 0;
      b.cooldown = 0;
      b.group.scale.setScalar(1);
    }
    for (const o of this.orbs) {
      o.active = true;
      o.respawnTimer = 0;
      o.group.visible = true;
      o.group.scale.setScalar(1);
    }
    for (const c of this.skyCoins) {
      c.collected = false;
      c.mesh.visible = true;
    }
    for (const g of this.starGates) {
      g.lit = false;
      g.cooldown = 0;
      g.starMat.color.setHex(0xaab8d0);
      g.ringMat.opacity = 0.28;
    }
    for (const t of this.dropTargets) {
      t.down = false;
      t.group.visible = true;
      t.group.scale.setScalar(1);
    }
    for (const s of this.spikes) {
      s.cooldown = 0;
    }
    this._clearParticles();
    this._drawLeaderboardTexture(null);

    // 筐体右下の発射レーンへ配置
    player.facingYaw = 0;
    player.resetTo(new THREE.Vector3(this.launchLaneCenterX, this.launchFloorY + player.radius, 0));
    player.isGrounded = true;
    player.velocity.set(0, 0, 0);
  }

  _updateDayNightVisuals(dt) {
    const target = this.isNight ? 1.0 : 0.0;
    this.nightMix = THREE.MathUtils.lerp(this.nightMix, target, Math.min(1, dt * 3.8));
    this.skyUniforms.uNight.value = this.nightMix;
    this.starUniforms.uNight.value = this.nightMix;
    this.starUniforms.uTime.value = this.time;

    this.hemiLight.intensity = THREE.MathUtils.lerp(0.96, 0.72, this.nightMix);
    this.dirLight.intensity = THREE.MathUtils.lerp(0.85, 0.52, this.nightMix);
    this.dirLight.color.setRGB(
      THREE.MathUtils.lerp(1.0, 0.82, this.nightMix),
      THREE.MathUtils.lerp(0.96, 0.85, this.nightMix),
      THREE.MathUtils.lerp(0.86, 1.0, this.nightMix)
    );

    if (this.sunRaysGroup) {
      this.sunRaysGroup.rotation.z = this.time * 0.65;
    }
    if (this.moonVisual && this.moonVisual.visible) {
      this.moonVisual.rotation.z = Math.sin(this.time * 1.3) * 0.14;
    }
  }

  _updateGimmickAnimations(dt) {
    for (const b of this.bumpers) {
      if (b.cooldown > 0) b.cooldown -= dt;
      if (b.bounceAnim > 0) {
        b.bounceAnim = Math.max(0, b.bounceAnim - dt * 5.0);
        const s = 1 + Math.sin(b.bounceAnim * Math.PI) * 0.34;
        b.group.scale.setScalar(s);
      } else {
        b.group.scale.setScalar(1);
      }
    }

    for (const o of this.orbs) {
      if (o.active) {
        o.group.position.y = o.y + Math.sin(this.time * 2.8 + o.phase) * 0.16;
        const s = 1 + Math.sin(this.time * 4.2 + o.phase) * 0.08;
        o.group.scale.setScalar(s);
      } else {
        o.respawnTimer -= dt;
        if (o.respawnTimer <= 0) {
          o.active = true;
          o.group.visible = true;
          this._spawnBurst(o.x, o.y, 0x9cf6ff, 6, 4.0);
        }
      }
    }

    for (const c of this.skyCoins) {
      if (!c.collected) {
        c.mesh.rotation.y = this.time * 2.4 + c.phase;
        c.mesh.position.y = c.y + Math.sin(this.time * 2.6 + c.phase) * 0.14;
      }
    }

    for (const s of this.spikes) {
      if (s.cooldown > 0) s.cooldown -= dt;
      s.x = s.baseX + Math.sin(this.time * s.speed + s.phase) * s.ampX;
      s.y = s.baseY + Math.sin(this.time * s.speed * 1.7 + s.phase) * s.ampY;
      s.group.position.set(s.x, s.y, 0);
      if (s.spikeRing) {
        s.spikeRing.rotation.z = this.time * 1.3;
      }
    }

    for (const g of this.starGates) {
      if (g.cooldown > 0) g.cooldown -= dt;
      g.starMesh.rotation.y = this.time * 2.0;
    }

    for (const sl of this.slingshots) {
      if (sl.cooldown > 0) sl.cooldown -= dt;
      if (sl.hitAnim > 0) {
        sl.hitAnim = Math.max(0, sl.hitAnim - dt * 6.0);
        const s = 1 + sl.hitAnim * 0.35;
        sl.bar.scale.set(s, 1, s);
      } else {
        sl.bar.scale.set(1, 1, 1);
      }
    }

    if (this.rainbowGuardTimer > 0) {
      this.rainbowGuardTimer = Math.max(0, this.rainbowGuardTimer - dt);
      this.rainbowGuardGroup.visible = this.rainbowGuardTimer > 0;
      if (this.rainbowGuardTimer < 2.2) {
        this.rainbowGuardGroup.visible = Math.floor(this.rainbowGuardTimer * 10) % 2 === 0;
      }
    } else {
      this.rainbowGuardGroup.visible = false;
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.age += dt;
      const t = p.age / p.life;
      if (t >= 1) {
        this.scene.remove(p.mesh);
        p.mesh.material.dispose();
        this.particles.splice(i, 1);
      } else {
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        p.vy -= 10.0 * dt;
        p.mesh.rotation.z += p.rotVel * dt;
        p.mesh.material.opacity = 1 - t;
      }
    }
  }

  _closestPointOnSegment(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq < 1e-6) return { cx: x1, cy: y1, t: 0 };
    const t = THREE.MathUtils.clamp(((px - x1) * dx + (py - y1) * dy) / lenSq, 0, 1);
    return { cx: x1 + dx * t, cy: y1 + dy * t, t };
  }

  _stepBallPhysics(player, subDt, sound) {
    const r = player.radius;
    const p = player.position;
    const v = player.velocity;
    let gotSky = 0;
    let eventBanner = null;

    // 重力（2.5D垂直盤面：雨効果中はメイン盤面内で下に押される）
    const rainPush = (this.activeWeather === 'rain' && p.x < this.laneDividerX) ? 12.5 : 0;
    v.y -= (30.5 + rainPush) * subDt;
    v.x *= Math.exp(-0.06 * subDt);
    v.z = 0;

    // 最大速度制限（突き抜け防止）
    const speed = Math.hypot(v.x, v.y);
    if (speed > 58) {
      const s = 58 / speed;
      v.x *= s;
      v.y *= s;
    }

    p.x += v.x * subDt;
    p.y += v.y * subDt;
    p.z = 0;

    // 1. 外壁（左壁・右壁）
    if (p.x - r < this.leftWallX) {
      p.x = this.leftWallX + r;
      if (v.x < 0) v.x = -v.x * 0.72;
    }
    if (p.x + r > this.rightWallX) {
      p.x = this.rightWallX - r;
      if (v.x > 0) v.x = -v.x * 0.72;
    }

    // 2. 上部アーチ天井（y >= archCenterY）
    if (p.y >= this.archCenterY) {
      const dx = p.x - this.archCenterX;
      const dy = p.y - this.archCenterY;
      const dist = Math.hypot(dx, dy);
      const maxR = this.archRadius - r;
      if (dist > maxR && dist > 0.001) {
        const nx = -dx / dist;
        const ny = -dy / dist;
        p.x = this.archCenterX - nx * maxR;
        p.y = this.archCenterY - ny * maxR;
        const vn = v.x * nx + v.y * ny;
        if (vn < 0) {
          v.x -= (1 + 0.65) * vn * nx;
          v.y -= (1 + 0.65) * vn * ny;
        }
      }
    }

    // 3. ワンウェイゲート（発射レーン上端：x = laneDividerX, y = 25.8 .. 32.0）
    if (p.y > 25.8 && p.y < 32.5) {
      if (Math.abs(p.x - this.laneDividerX) < r + 0.25 && v.x > 0 && p.x < this.laneDividerX + 0.2) {
        p.x = this.laneDividerX - r - 0.25;
        v.x = -Math.max(3.5, v.x * 0.7);
      }
    }

    // 4. 固定壁線分（仕切り壁・左右下ガイド・サイドバウンド壁）
    for (const seg of this.wallSegments) {
      const cp = this._closestPointOnSegment(p.x, p.y, seg.x1, seg.y1, seg.x2, seg.y2);
      const dx = p.x - cp.cx;
      const dy = p.y - cp.cy;
      const dist = Math.hypot(dx, dy);
      const minD = r + seg.radius;
      if (dist < minD && dist > 0.0001) {
        const nx = dx / dist;
        const ny = dy / dist;
        p.x += nx * (minD - dist);
        p.y += ny * (minD - dist);
        const vn = v.x * nx + v.y * ny;
        if (vn < 0) {
          const rest = seg.bouncy ? 0.95 : 0.62;
          v.x -= (1 + rest) * vn * nx;
          v.y -= (1 + rest) * vn * ny;
          if (seg.bouncy) {
            v.x += nx * seg.bounceSpeed;
            v.y += ny * seg.bounceSpeed;
            sound.playPinballBumper(this.combo);
          }
        }
      }
    }

    // 5. スリングショット（三角バンパー）
    for (const sl of this.slingshots) {
      const cpTop = this._closestPointOnSegment(p.x, p.y, sl.ax, sl.ay, sl.bx, sl.by);
      const dTop = Math.hypot(p.x - cpTop.cx, p.y - cpTop.cy);
      const minTop = r + 0.2;
      if (dTop < minTop && dTop > 0.0001) {
        const nx = (p.x - cpTop.cx) / dTop;
        const ny = (p.y - cpTop.cy) / dTop;
        p.x += nx * (minTop - dTop);
        p.y += ny * (minTop - dTop);
        const vn = v.x * nx + v.y * ny;
        if (vn < 0) {
          v.x -= 1.85 * vn * nx;
          v.y -= 1.85 * vn * ny;
        }
        if (sl.cooldown <= 0 && (nx * sl.nx + ny * sl.ny) > 0.2) {
          sl.cooldown = 0.16;
          sl.hitAnim = 1.0;
          v.x = sl.nx * 18.5;
          v.y = 14.5;
          this.combo++;
          this.comboDecayTimer = 3.2;
          this._addScore(6);
          player.triggerSquash(1.4);
          this._spawnBurst(cpTop.cx, cpTop.cy, 0xff94b8, 7, 6.0);
          sound.playPinballBumper(this.combo);
        }
      } else {
        for (const [x1, y1, x2, y2] of [[sl.bx, sl.by, sl.cx, sl.cy], [sl.cx, sl.cy, sl.ax, sl.ay]]) {
          const cp = this._closestPointOnSegment(p.x, p.y, x1, y1, x2, y2);
          const d = Math.hypot(p.x - cp.cx, p.y - cp.cy);
          const md = r + 0.14;
          if (d < md && d > 0.0001) {
            const nx = (p.x - cp.cx) / d;
            const ny = (p.y - cp.cy) / d;
            p.x += nx * (md - d);
            p.y += ny * (md - d);
            const vn = v.x * nx + v.y * ny;
            if (vn < 0) {
              v.x -= 1.5 * vn * nx;
              v.y -= 1.5 * vn * ny;
            }
          }
        }
      }
    }

    // 6. フリッパーとの当たり判定
    const resolveFlipper = (pivotX, angle, angVel, isLeft) => {
      const tipX = pivotX + Math.cos(angle) * this.flipperLength;
      const tipY = this.flipperPivotY + Math.sin(angle) * this.flipperLength;
      const cp = this._closestPointOnSegment(p.x, p.y, pivotX, this.flipperPivotY, tipX, tipY);
      const dx = p.x - cp.cx;
      const dy = p.y - cp.cy;
      const dist = Math.hypot(dx, dy);
      const minD = r + this.flipperRadius;
      if (dist < minD && dist > 0.0001) {
        const nx = dx / dist;
        const ny = dy / dist;
        p.x += nx * (minD - dist);
        p.y += ny * (minD - dist);

        const rx = cp.cx - pivotX;
        const ry = cp.cy - this.flipperPivotY;
        const surfVx = -angVel * ry;
        const surfVy = angVel * rx;

        const relVx = v.x - surfVx;
        const relVy = v.y - surfVy;
        const relVn = relVx * nx + relVy * ny;

        if (relVn < 0) {
          const isSwingingUp = isLeft ? angVel > 1.0 : angVel < -1.0;
          const rest = isSwingingUp ? 0.95 : 0.45;
          v.x -= (1 + rest) * relVn * nx;
          v.y -= (1 + rest) * relVn * ny;
          if (isSwingingUp) {
            const lever = 0.78 + cp.t * 0.55;
            v.y = Math.max(v.y, 34.5 * lever);
            v.x += (isLeft ? 1 : -1) * (1.8 - cp.t * 4.2);
            this.combo = 0;
            player.triggerSquash(1.42);
            player.setExpression('happy', 0.4);
            this._spawnBurst(cp.cx, cp.cy, 0xffffff, 5, 5.0);
          }
        }
      }
    };
    resolveFlipper(this.flipperLeftX, this.leftFlipperAngle, this.leftFlipperAngVel, true);
    resolveFlipper(this.flipperRightX, this.rightFlipperAngle, this.rightFlipperAngVel, false);

    // 7. 虹の橋ガード判定
    if (this.rainbowGuardTimer > 0 && this.rainbowBounceCooldown <= 0) {
      if (Math.abs(p.x - this.boardCenterX) < 2.65 && Math.abs(p.y - 2.35) < r + 0.35 && v.y < 0) {
        p.y = 2.35 + r + 0.35;
        v.y = 29.0;
        v.x += (Math.random() - 0.5) * 5.0;
        this.rainbowBounceCooldown = 0.4;
        player.triggerSquash(1.48);
        this._spawnBurst(p.x, 2.5, 0xffe066, 12, 8.0);
        sound.playBounce();
      }
    }

    // 8. 赤雲バンパー判定
    for (const b of this.bumpers) {
      const dx = p.x - b.x;
      const dy = p.y - b.y;
      const dist = Math.hypot(dx, dy);
      const minD = r + b.r;
      if (dist < minD && dist > 0.0001) {
        let nx = dx / dist;
        let ny = dy / dist;
        if (Math.abs(nx) < 0.14 && ny > 0.5) {
          nx = (dx >= 0 ? 1 : -1) * 0.22;
          const nLen = Math.hypot(nx, ny) || 1;
          nx /= nLen;
          ny /= nLen;
        }
        p.x = b.x + nx * minD;
        p.y = b.y + ny * minD;
        const outSpeed = Math.max(15.5, Math.min(21.5, Math.hypot(v.x, v.y) * 0.92));
        v.x = nx * outSpeed;
        v.y = ny * outSpeed + 2.4;

        if (b.cooldown <= 0) {
          b.cooldown = 0.14;
          b.bounceAnim = 1.0;
          this.combo++;
          this.comboDecayTimer = 3.2;
          this._addScore(b.pts);
          player.triggerSquash(1.48);
          player.setExpression('happy', 0.45);
          this._spawnBurst(b.x + nx * b.r, b.y + ny * b.r, 0xff708a, 8, 7.0);
          sound.playPinballBumper(this.combo);
        }
      }
    }

    // 8.5 1行スロット通過判定（当たり判定なし：待機中のみ反応し2秒回転開始）
    if (this.slotState === 'idle') {
      const dx = p.x - this.slotPos.x;
      const dy = p.y - this.slotPos.y;
      if (Math.abs(dx) < 1.35 + r * 0.5 && Math.abs(dy) < 0.85 + r * 0.5) {
        this.slotState = 'spinning';
        this.slotSpinTimer = 0;
        this.slotTargetIndex = Math.floor(Math.random() * 3);
        this.slotStartOffset = this.slotScrollOffset;
        const startMod = ((Math.round(this.slotStartOffset) % 3) + 3) % 3;
        const delta = (this.slotTargetIndex - startMod + 3) % 3;
        this.slotTargetOffset = Math.round(this.slotStartOffset) + 18 + delta;
        this.slotLastTickStep = Math.floor(this.slotStartOffset);
        this._spawnBurst(this.slotPos.x, this.slotPos.y, 0xffe066, 10, 6.5);
        sound.playPinballSlotTick();
      }
    }

    // 9. 太陽⇔月オブジェ判定（昼夜切り替え＋得点）
    {
      const dx = p.x - this.sunMoonPos.x;
      const dy = p.y - this.sunMoonPos.y;
      const dist = Math.hypot(dx, dy);
      const minD = r + this.sunMoonRadius;
      if (dist < minD && dist > 0.0001) {
        const nx = dx / dist;
        const ny = dy / dist;
        p.x = this.sunMoonPos.x + nx * minD;
        p.y = this.sunMoonPos.y + ny * minD;
        const outSpeed = Math.max(11.5, Math.min(17.5, Math.hypot(v.x, v.y) * 0.9));
        v.x = nx * outSpeed;
        v.y = ny * outSpeed;

        if (this.dayNightCooldown <= 0) {
          this.dayNightCooldown = 0.75;
          this.isNight = !this.isNight;
          this.sunVisual.visible = !this.isNight;
          this.moonVisual.visible = this.isNight;
          this.combo++;
          this.comboDecayTimer = 3.5;
          const pts = this._addScore(25);
          player.triggerSquash(1.52);
          player.setExpression('happy', 0.6);
          this._spawnBurst(this.sunMoonPos.x, this.sunMoonPos.y, this.isNight ? 0xc8b3ff : 0xffe066, 16, 9.5);
          sound.playPinballDayNight(this.isNight);
          eventBanner = this.isNight
            ? { text: `🌙 よるになったよ！ +${pts}`, type: 'night' }
            : { text: `☀ ひるになったよ！ +${pts}`, type: 'sun' };
        }
      }
    }

    // 10. 光の玉（スコア獲得・復活あり）
    for (const o of this.orbs) {
      if (!o.active) continue;
      const dist = Math.hypot(p.x - o.x, p.y - o.y);
      if (dist < r + o.r) {
        o.active = false;
        o.respawnTimer = 6.5;
        o.group.visible = false;
        this.combo++;
        this.comboDecayTimer = 3.2;
        this._addScore(o.pts);
        this._spawnBurst(o.x, o.y, 0x9cf6ff, 9, 6.5);
        sound.playPinballOrb(this.combo);
      }
    }

    // 11. スカイコイン獲得
    for (const c of this.skyCoins) {
      if (c.collected) continue;
      const dist = Math.hypot(p.x - c.x, p.y - c.y);
      if (dist < r + c.r) {
        c.collected = true;
        c.mesh.visible = false;
        gotSky += 1;
        this._addScore(10);
        this._spawnBurst(c.x, c.y, 0xffdf4d, 10, 7.0);
        sound.playCoin();
      }
    }

    // 12. 黒いトゲトゲ判定（減点）
    for (const s of this.spikes) {
      const dx = p.x - s.x;
      const dy = p.y - s.y;
      const dist = Math.hypot(dx, dy);
      const minD = r + s.r;
      if (dist < minD && dist > 0.0001) {
        const nx = dx / dist;
        const ny = dy / dist;
        p.x = s.x + nx * minD;
        p.y = s.y + ny * minD;
        v.x = nx * 12.0;
        v.y = ny * 10.5;
        if (s.cooldown <= 0) {
          s.cooldown = 0.85;
          this.score = Math.max(0, this.score - 10);
          this.combo = 0;
          player.triggerSquash(0.68);
          player.setExpression('land', 0.55);
          this._spawnBurst(s.x, s.y, 0x7c5cff, 10, 7.5);
          sound.playPinballSpike();
          eventBanner = { text: 'トゲトゲにあたった！ -10', type: 'damage' };
        }
      }
    }

    // 13. 3連スターゲート通過判定
    for (const g of this.starGates) {
      if (g.cooldown > 0) continue;
      if (Math.abs(p.x - g.x) < g.halfW + r * 0.4 && Math.abs(p.y - g.y) < g.halfH + r * 0.4) {
        g.cooldown = 0.7;
        if (!g.lit) {
          g.lit = true;
          g.starMat.color.setHex(0xffe047);
          g.ringMat.opacity = 0.85;
          this.combo++;
          this.comboDecayTimer = 3.5;
          this._addScore(15);
          this._spawnBurst(g.x, g.y, 0xffe066, 10, 7.5);
          sound.playRingPass();

          if (this.starGates.every((sg) => sg.lit)) {
            this._addScore(50);
            this.rainbowGuardTimer = 10.0;
            this._spawnBurst(this.boardCenterX, 29.8, 0xff8fbd, 18, 10.0);
            sound.playPinballBonus();
            eventBanner = { text: '★ 3連スター達成！ +50 ＆ 虹の橋出現！', type: 'bonus' };
            for (const sg of this.starGates) {
              sg.lit = false;
              sg.starMat.color.setHex(0xaab8d0);
              sg.ringMat.opacity = 0.28;
            }
          }
        } else {
          this._addScore(5);
          sound.playPinballOrb(this.combo);
        }
      }
    }

    // 14. ドロップターゲット判定
    for (const t of this.dropTargets) {
      if (t.down) continue;
      if (Math.abs(p.x - t.x) < 0.28 + r && Math.abs(p.y - t.y) < 0.72 + r) {
        t.down = true;
        t.group.visible = false;
        v.x = t.nx * 14.0;
        v.y += 3.0;
        this.combo++;
        this.comboDecayTimer = 3.5;
        this._addScore(12);
        this._spawnBurst(t.x, t.y, 0xffd147, 10, 7.5);
        sound.playPinballOrb(this.combo);

        if (this.dropTargets.every((dtItem) => dtItem.down)) {
          this._addScore(40);
          this.rainbowGuardTimer = Math.max(this.rainbowGuardTimer, 8.0);
          for (const dtItem of this.dropTargets) {
            dtItem.down = false;
            dtItem.group.visible = true;
          }
          for (const o of this.orbs) {
            if (!o.active) {
              o.active = true;
              o.respawnTimer = 0;
              o.group.visible = true;
              this._spawnBurst(o.x, o.y, 0x9cf6ff, 5, 4.0);
            }
          }
          sound.playPinballBonus();
          eventBanner = { text: '★ 星パネル全クリア！ +40 ＆ 光の玉復活！', type: 'bonus' };
        }
      }
    }

    // 15. 発射レーン底への戻り救済（バネ雲床で止まって再ためジャンプ可能）
    if (p.x > this.laneDividerX && p.y - r <= this.launchFloorY) {
      p.y = this.launchFloorY + r;
      v.set(0, 0, 0);
      this.runState = 'launch_ready';
      this.isChargingLaunch = false;
      this.launchCharge = 0;
      this.launchMaxAnnounced = false;
      this.wasJumpHeld = false;
      player.facingYaw = 0;
      player.isGrounded = true;
      player.triggerSquash(0.72);
      sound.playLand();
    }

    return { gotSky, eventBanner };
  }

  update(dt, player, controls, sound) {
    this.time += dt;
    if (this.dayNightCooldown > 0) this.dayNightCooldown = Math.max(0, this.dayNightCooldown - dt);
    if (this.rainbowBounceCooldown > 0) this.rainbowBounceCooldown = Math.max(0, this.rainbowBounceCooldown - dt);

    if (this.combo > 0) {
      this.comboDecayTimer -= dt;
      if (this.comboDecayTimer <= 0) {
        this.combo = 0;
      }
    }

    this._updateDayNightVisuals(dt);
    this._updateGimmickAnimations(dt);
    this._updateWeatherSlotAndEffects(dt, sound);

    let gotSky = 0;
    let justGoal = false;
    let showChoices = false;
    let eventBanner = this.pendingWeatherBanner;
    this.pendingWeatherBanner = null;

    if (this.runState === 'launch_ready') {
      const jumpHeld = controls.isJumpHolding();
      const jumpReleased = controls.consumeJumpRelease();
      controls.consumeJump();

      if (jumpHeld) {
        if (!this.isChargingLaunch) {
          this.isChargingLaunch = true;
          this.launchCharge = 0.08;
          this.launchMaxAnnounced = false;
        } else {
          this.launchCharge = Math.min(this.launchChargeMax, this.launchCharge + dt);
        }
        const ratio = this.launchCharge / this.launchChargeMax;
        player.isChargingJump = true;
        player.chargeRatio = ratio;

        if (ratio >= 1.0 && !this.launchMaxAnnounced) {
          this.launchMaxAnnounced = true;
          sound.playGummyChargeMax();
        }
      } else if ((this.isChargingLaunch && (jumpReleased || !jumpHeld)) || (this.wasJumpHeld && !jumpHeld && this.isChargingLaunch)) {
        const ratio = THREE.MathUtils.clamp(this.launchCharge / this.launchChargeMax, 0.12, 1.0);
        const launchVy = THREE.MathUtils.lerp(35.0, 54.0, ratio);
        player.isChargingJump = false;
        player.chargeRatio = 0;
        this.isChargingLaunch = false;
        this.launchCharge = 0;
        this.launchMaxAnnounced = false;

        player.isGrounded = false;
        player.velocity.set(-0.35, launchVy, 0);
        player.triggerSquash(1.55);
        player.setExpression('happy', 0.7);
        player.spawnSuperJumpEffect(ratio >= 0.92);
        sound.playGummyJump(ratio >= 0.92);
        this.runState = 'playing';
      }
      this.wasJumpHeld = jumpHeld;

      player.updateVisuals(dt, null);
      return {
        runState: this.runState,
        score: this.score,
        combo: this.combo,
        multiplier: this.getComboMultiplier(),
        isNight: this.isNight,
        weather: this.activeWeather,
        weatherTimeLeft: this.weatherTimer,
        chargeRatio: this.isChargingLaunch ? this.launchCharge / this.launchChargeMax : 0,
        gotSky: 0,
        justGoal: false,
        showChoices: false,
        isNewRecord: false,
        eventBanner
      };
    }

    if (this.runState === 'playing') {
      // PC左右キー・A/Dキーでもフリッパー操作可能
      const leftInput = this.leftFlipperActive || !!(controls.keys['ArrowLeft'] || controls.keys['KeyA']);
      const rightInput = this.rightFlipperActive || !!(controls.keys['ArrowRight'] || controls.keys['KeyD']);

      if (leftInput && !this.prevLeftFlipperActive) sound.playPinballFlipper();
      if (rightInput && !this.prevRightFlipperActive) sound.playPinballFlipper();
      this.prevLeftFlipperActive = leftInput;
      this.prevRightFlipperActive = rightInput;

      const subSteps = 5;
      const subDt = dt / subSteps;
      const leftTarget = leftInput ? 0.56 : -0.44;
      const rightTarget = rightInput ? Math.PI - 0.56 : Math.PI + 0.44;
      const flipSpeed = 24.0;

      for (let s = 0; s < subSteps; s++) {
        const prevL = this.leftFlipperAngle;
        const prevR = this.rightFlipperAngle;

        const diffL = leftTarget - this.leftFlipperAngle;
        const stepL = THREE.MathUtils.clamp(diffL, -flipSpeed * subDt, flipSpeed * subDt);
        this.leftFlipperAngle += stepL;
        this.leftFlipperAngVel = (this.leftFlipperAngle - prevL) / Math.max(0.0001, subDt);

        const diffR = rightTarget - this.rightFlipperAngle;
        const stepR = THREE.MathUtils.clamp(diffR, -flipSpeed * subDt, flipSpeed * subDt);
        this.rightFlipperAngle += stepR;
        this.rightFlipperAngVel = (this.rightFlipperAngle - prevR) / Math.max(0.0001, subDt);

        const stepRes = this._stepBallPhysics(player, subDt, sound);
        gotSky += stepRes.gotSky;
        if (stepRes.eventBanner) eventBanner = stepRes.eventBanner;
        if (this.runState !== 'playing') break;
      }

      this.leftFlipperGroup.rotation.z = this.leftFlipperAngle;
      this.rightFlipperGroup.rotation.z = this.rightFlipperAngle;

      // フリッパーの間を抜けてゴールへ着地判定
      if (player.position.y - player.radius <= this.goalFloorY && player.position.x < this.laneDividerX) {
        player.position.y = this.goalFloorY + player.radius;
        player.velocity.set(0, 0, 0);
        player.facingYaw = 0;
        player.isGrounded = true;
        player.triggerSquash(0.65);
        player.setExpression('happy', 1.2);

        this._clearWeatherEffect();
        this.runState = 'goal_wait';
        this.goalTimer = 0;
        this.goalChoiceShown = false;
        this.isNewRecord = this.recordBestScore(this.score);
        this._spawnBurst(player.position.x, player.position.y + 0.8, 0xffe066, 16, 8.5);
        sound.playPinballGoal(this.isNewRecord);
        justGoal = true;
      }

      player.updateVisuals(dt, null);
    } else if (this.runState === 'goal_wait') {
      this.goalTimer += dt;
      if (this.goalTimer >= 1.0 && !this.goalChoiceShown) {
        this.goalChoiceShown = true;
        showChoices = true;
      }
      player.updateVisuals(dt, null);
    }

    return {
      runState: this.runState,
      score: this.score,
      combo: this.combo,
      multiplier: this.getComboMultiplier(),
      isNight: this.isNight,
      weather: this.activeWeather,
      weatherTimeLeft: this.weatherTimer,
      chargeRatio: 0,
      gotSky,
      justGoal,
      showChoices,
      isNewRecord: this.isNewRecord,
      eventBanner
    };
  }

  updateCamera(camera, lookTarget, player, dt) {
    // 迫力ある寄りの立体追従視点：上にいる時はあおり、下にいる時は俯瞰（カメラ操作不可）
    const hRatio = THREE.MathUtils.clamp((player.position.y - 3.5) / 27.0, 0, 1);

    let lookX = this.boardCenterX + (player.position.x - this.boardCenterX) * 0.56;
    let lookY = THREE.MathUtils.clamp(player.position.y + 0.6, 2.2, 29.8);
    let camX = lookX + (player.position.x - this.boardCenterX) * 0.14;
    let camY = lookY + THREE.MathUtils.lerp(4.6, -3.8, hRatio);
    let camZ = THREE.MathUtils.lerp(17.6, 19.4, hRatio);

    if (this.runState === 'goal_wait') {
      lookX = this.boardCenterX - 0.85;
      lookY = 0.75;
      camX = this.boardCenterX - 0.55;
      camY = 2.35;
      camZ = 14.2;
    }

    const smooth = dt >= 1.0 ? 1.0 : 1 - Math.exp(-7.5 * dt);
    lookTarget.x = THREE.MathUtils.lerp(lookTarget.x, lookX, smooth);
    lookTarget.y = THREE.MathUtils.lerp(lookTarget.y, lookY, smooth);
    lookTarget.z = 0;

    camera.position.x = THREE.MathUtils.lerp(camera.position.x, camX, smooth);
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, camY, smooth);
    camera.position.z = THREE.MathUtils.lerp(camera.position.z, camZ, smooth);
    camera.lookAt(lookTarget);
  }
}