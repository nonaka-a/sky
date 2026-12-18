class SkyWorld {
  constructor(scene) {
    this.scene = scene;
    this.chunkSize = 48;
    this.activeRadiusChunks = 2; // 周囲 5x5 チャンクを表示
    this.clouds = [];
    this.chunks = new Map();
    this.structures = [];
    this.rainbowBridges = [];
    this.bridgeIds = new Set();
    this.contrails = [];
    this.time = 0;
    this.localCoinTime = 0;
    this.isNight = false;
    this.shootingStars = [];
    this.shootingStarTimer = 1.6;
    this._tmpShadowNormal = new THREE.Vector3();
    this._tmpBridgeNormal = new THREE.Vector3();

    // 硬貨（スカイ）管理
    this.cloudCoins = [];
    this.cloudCoinRespawnMap = new Map(); // id -> respawn localCoinTime
    this.sessionCoins = [];
    this.bridgeCoins = [];
    this.collectedSessionCoins = new Set();
    this.transparentCoins = [];
    this.collectedTransparentCoins = new Set();

    this.puffGeo = new THREE.SphereGeometry(1, 20, 16);
    this.coinGeo = new THREE.OctahedronGeometry(0.55, 0);
    this.coinGeo.scale(0.92, 1.12, 0.55);

    this.materials = {
      normal: new THREE.MeshToonMaterial({ color: 0xffffff }),
      normalShade: new THREE.MeshToonMaterial({ color: 0xedf6ff }),
      bouncy: new THREE.MeshToonMaterial({ color: 0xff70a6 }),
      moving: new THREE.MeshToonMaterial({ color: 0x8ae0ff }),
      yellow: new THREE.MeshToonMaterial({ color: 0xffe878 }),
      yellowShade: new THREE.MeshToonMaterial({ color: 0xfad45a }),
      island: new THREE.MeshToonMaterial({ color: 0xffffff }),
      gold: new THREE.MeshToonMaterial({ color: 0xffd84d, emissive: 0x422d00 }),
      transparentCoin: new THREE.MeshBasicMaterial({
        color: 0xbef6ff,
        transparent: true,
        opacity: 0.88
      })
    };

    this.transparentGlowMat = new THREE.SpriteMaterial({
      map: this._createTransparentGlowTexture(),
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    this.rainbowMaterial = this._createRainbowMaterial();
    this.buildingBuilder = new CloudBuildingBuilder();

    this._createSkyEnvironment();
    this._createContrails();

    // お城の浮島（スタート地点正面から見える位置に常駐）
    this.castleIsland = this.addStructure(new CastleIsland(new THREE.Vector3(0, 3.5, -74)));

    // スタート地点北東の花壇浮島（常駐）
    this.gardenIsland = this.addStructure(new GardenIsland(new THREE.Vector3(52, 6.5, -52)));

    // スタート地点左前方のお店（常駐）
    this.shopIsland = this.addStructure(
      new ShopIsland(new THREE.Vector3(-27, 1.8, -26), this.scene, { yaw: 0.68 })
    );

    // スタート地点後方の巨大な入道雲（登山できる）
    this.cumulonimbus = this.addStructure(new CumulonimbusCloud(new THREE.Vector3(0, 0, 165)));

    // お城の真裏（案A）に浮かぶ雨雲（レインランド入口）
    this.rainCloud = this.addStructure(new RainCloud('rain_portal_cloud', new THREE.Vector3(0, 5.0, -106)));

    // お城の左右の噴水雲＋お城と繋ぐ虹の橋
    this.leftFountainCloud = this.addStructure(
      new FountainCloud('fountain_left', new THREE.Vector3(-26.5, 4.4, -72))
    );
    this.rightFountainCloud = this.addStructure(
      new FountainCloud('fountain_right', new THREE.Vector3(26.5, 4.4, -72))
    );

    const leftCastleBridge = new RainbowBridge(
      'castle|fountain_left',
      new THREE.Vector3(-11.9, 4.62, -72.5),
      new THREE.Vector3(-20.2, 4.95, -72.0),
      this.rainbowMaterial,
      null,
      null
    );
    this.scene.add(leftCastleBridge.mesh);
    this.rainbowBridges.push(leftCastleBridge);
    this.bridgeIds.add('castle|fountain_left');
    this._spawnBridgeTransparentCoins(leftCastleBridge);

    const rightCastleBridge = new RainbowBridge(
      'castle|fountain_right',
      new THREE.Vector3(11.9, 4.62, -72.5),
      new THREE.Vector3(20.2, 4.95, -72.0),
      this.rainbowMaterial,
      null,
      null
    );
    this.scene.add(rightCastleBridge.mesh);
    this.rainbowBridges.push(rightCastleBridge);
    this.bridgeIds.add('castle|fountain_right');
    this._spawnBridgeTransparentCoins(rightCastleBridge);

    // セッション1回限りの硬貨（噴水の水の上・お城の屋根・入道雲の最初の階段＋とうめいスカイ）を生成
    this._initSessionCoins();

    // ワールドに1人だけのハートちゃんとスターくんとむらさきまいまいとピンクまいまいととうめいまいまいを生成
    this.heartBuddy = new HeartBuddy(new THREE.Vector3(16, 5.5, -42));
    this.scene.add(this.heartBuddy.group);

    this.starBuddy = new StarBuddy(new THREE.Vector3(15, 4.0, 4));
    this.scene.add(this.starBuddy.group);
    this.scene.add(this.starBuddy.dropShadow);

    const cumPos = this.cumulonimbus.position;
    const purpleAnchor = new THREE.Vector3(
      cumPos.x - 2.1,
      cumPos.y + this.cumulonimbus.summitLocalY - 0.08 + 0.6,
      cumPos.z + 0.4
    );
    this.purpleBuddy = new PurpleMaimaiBuddy(purpleAnchor);
    this.scene.add(this.purpleBuddy.group);
    this.scene.add(this.purpleBuddy.dropShadow);

    const pinkAnchor = this.gardenIsland.getPinkBuddyAnchor(0.6);
    this.pinkBuddy = new PinkMaimaiBuddy(pinkAnchor.position, pinkAnchor.lookTarget);
    this.scene.add(this.pinkBuddy.group);
    this.scene.add(this.pinkBuddy.dropShadow);

    const transparentAnchor = this.castleIsland.getTransparentBuddyAnchor(0.6);
    this.transparentBuddy = new TransparentMaimaiBuddy(transparentAnchor);
    this.scene.add(this.transparentBuddy.group);
    this.scene.add(this.transparentBuddy.dropShadow);

    // モブの天使（計10体：お城の島に1体＋周囲の雲に9体）
    this.angels = [];
    this.angels.push(
      new AngelMob(this.scene, {
        homeType: 'castle',
        castleIsland: this.castleIsland,
        localX: -6.4,
        localZ: 5.8
      })
    );
    for (let i = 0; i < 9; i++) {
      this.angels.push(new AngelMob(this.scene, { homeType: 'cloud' }));
    }

    this.setNightMode(false);
  }

  _createTransparentGlowTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    grad.addColorStop(0.0, 'rgba(225, 255, 255, 0.95)');
    grad.addColorStop(0.45, 'rgba(130, 236, 255, 0.45)');
    grad.addColorStop(1.0, 'rgba(130, 236, 255, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  _createCoinEntry(id, basePos, parentObj, kind, phase = 0) {
    const mesh = new THREE.Mesh(this.coinGeo, this.materials.gold);
    mesh.position.copy(basePos);
    parentObj.add(mesh);
    return {
      id,
      kind, // 'cloud' | 'session' | 'bridge'
      mesh,
      parentObj,
      cloud: null,
      bridge: null,
      basePos: basePos.clone(),
      phase,
      collecting: false,
      collectAge: 0
    };
  }

  _createTransparentCoinEntry(id, basePos, bridge = null, phase = 0) {
    const group = new THREE.Group();
    group.position.copy(basePos);

    const mesh = new THREE.Mesh(this.coinGeo, this.materials.transparentCoin);
    group.add(mesh);

    const glow = new THREE.Sprite(this.transparentGlowMat);
    glow.scale.set(2.0, 2.0, 1);
    group.add(glow);

    group.visible = false;
    this.scene.add(group);

    return {
      id,
      group,
      mesh,
      bridge,
      basePos: basePos.clone(),
      phase,
      collecting: false,
      collectAge: 0
    };
  }

  _spawnBridgeTransparentCoins(bridge) {
    if (!bridge || typeof bridge.getTransparentCoinSpots !== 'function') return;
    const spots = bridge.getTransparentCoinSpots();
    spots.forEach((sp, idx) => {
      const entry = this._createTransparentCoinEntry(sp.id, sp.pos, bridge, idx * 0.65);
      this.transparentCoins.push(entry);
    });
  }

  _initSessionCoins() {
    const spotGroups = [
      this.leftFountainCloud.getCoinSpots(),
      this.rightFountainCloud.getCoinSpots(),
      this.castleIsland.getCoinSpots(),
      this.cumulonimbus.getCoinSpots()
    ];

    spotGroups.forEach((spots) => {
      spots.forEach((sp, idx) => {
        const entry = this._createCoinEntry(sp.id, sp.pos, this.scene, 'session', idx * 0.7);
        this.sessionCoins.push(entry);
      });
    });

    const summitTransparentSpots = this.cumulonimbus.getTransparentCoinSpots();
    summitTransparentSpots.forEach((sp, idx) => {
      const entry = this._createTransparentCoinEntry(sp.id, sp.pos, null, idx * 0.75);
      this.transparentCoins.push(entry);
    });
  }

  _spawnCumulonimbusBridgeCoins(bridge) {
    const sValues = [0.22, 0.48, 0.74, 0.96];
    sValues.forEach((s, idx) => {
      const id = `cumulonimbus_bridge_coin_${idx}`;
      const cx = bridge.p0.x + bridge.dirX * (s * bridge.lenXZ);
      const cz = bridge.p0.z + bridge.dirZ * (s * bridge.lenXZ);
      const cy = bridge.getSurfaceY(s) + 0.85;
      const entry = this._createCoinEntry(
        id,
        new THREE.Vector3(cx, cy, cz),
        this.scene,
        'bridge',
        idx * 0.85
      );
      entry.bridge = bridge;
      entry.mesh.visible = !this.collectedSessionCoins.has(id);
      this.bridgeCoins.push(entry);
    });
  }

  resetSessionCoins() {
    this.collectedSessionCoins.clear();
    this.collectedTransparentCoins.clear();
    for (const coin of this.sessionCoins) {
      coin.collecting = false;
      coin.collectAge = 0;
      coin.mesh.scale.setScalar(1.0);
      coin.mesh.position.copy(coin.basePos);
      coin.mesh.visible = true;
    }
    for (const coin of this.bridgeCoins) {
      coin.collecting = false;
      coin.collectAge = 0;
      coin.mesh.scale.setScalar(1.0);
      coin.mesh.position.copy(coin.basePos);
      coin.mesh.visible = !coin.bridge || coin.bridge.mesh.visible;
    }
    for (const tcoin of this.transparentCoins) {
      tcoin.collecting = false;
      tcoin.collectAge = 0;
      tcoin.group.scale.setScalar(1.0);
      tcoin.group.position.copy(tcoin.basePos);
      tcoin.group.visible = false;
    }
  }

  updateAndCollectCoins(playerPos, playerRadius, dt, canCollect) {
    let collectedCount = 0;
    const hitDist = playerRadius + 0.98;
    const hitDistSq = hitDist * hitDist;

    const processCoin = (coin, wx, wy, wz, baseLocalY, isAvailable, onCollect) => {
      if (coin.collecting) {
        coin.collectAge += dt;
        const t = coin.collectAge / 0.34;
        if (t >= 1.0) {
          coin.collecting = false;
          coin.mesh.visible = false;
          coin.mesh.scale.setScalar(1.0);
          coin.mesh.position.y = baseLocalY;
        } else {
          coin.mesh.visible = true;
          coin.mesh.position.y = baseLocalY + Math.sin(t * Math.PI * 0.5) * 1.45;
          coin.mesh.rotation.y += dt * 16.0;
          const sc = t < 0.25
            ? THREE.MathUtils.lerp(1.0, 1.35, t / 0.25)
            : THREE.MathUtils.lerp(1.35, 0.0, (t - 0.25) / 0.75);
          coin.mesh.scale.setScalar(Math.max(0.001, sc));
        }
        return;
      }

      if (!isAvailable) {
        coin.mesh.visible = false;
        return;
      }

      coin.mesh.visible = true;
      const bob = Math.sin(this.localCoinTime * 2.6 + coin.phase) * 0.14;
      coin.mesh.position.y = baseLocalY + bob;
      coin.mesh.rotation.y = this.localCoinTime * 2.2 + coin.phase;
      coin.mesh.scale.setScalar(1.0);

      if (canCollect) {
        const dx = playerPos.x - wx;
        const dy = playerPos.y - (wy + bob);
        const dz = playerPos.z - wz;
        if (dx * dx + dy * dy + dz * dz <= hitDistSq) {
          coin.collecting = true;
          coin.collectAge = 0;
          onCollect();
          collectedCount++;
        }
      }
    };

    for (const coin of this.cloudCoins) {
      const c = coin.cloud;
      if (!c || !c.group.visible) continue;

      const respawnAt = this.cloudCoinRespawnMap.get(coin.id);
      if (respawnAt !== undefined && this.localCoinTime >= respawnAt) {
        this.cloudCoinRespawnMap.delete(coin.id);
      }

      const isAvailable = !this.cloudCoinRespawnMap.has(coin.id);
      const wx = c.position.x + coin.basePos.x;
      const wy = c.position.y + coin.basePos.y;
      const wz = c.position.z + coin.basePos.z;
      const allowPickup = canCollect && c.visualScale > 0.7;

      processCoin(coin, wx, wy, wz, coin.basePos.y, isAvailable && allowPickup || (isAvailable && !canCollect), () => {
        this.cloudCoinRespawnMap.set(coin.id, this.localCoinTime + 60.0);
      });
    }

    for (const coin of this.sessionCoins) {
      const isAvailable = !this.collectedSessionCoins.has(coin.id);
      processCoin(
        coin,
        coin.basePos.x,
        coin.basePos.y,
        coin.basePos.z,
        coin.basePos.y,
        isAvailable,
        () => {
          this.collectedSessionCoins.add(coin.id);
        }
      );
    }

    for (const coin of this.bridgeCoins) {
      const bridgeVisible = !coin.bridge || coin.bridge.mesh.visible;
      const isAvailable = bridgeVisible && !this.collectedSessionCoins.has(coin.id);
      processCoin(
        coin,
        coin.basePos.x,
        coin.basePos.y,
        coin.basePos.z,
        coin.basePos.y,
        isAvailable,
        () => {
          this.collectedSessionCoins.add(coin.id);
        }
      );
    }

    return collectedCount;
  }

  updateTransparentFeatures(dt, playerPos, playerRadius, isSunglassesOn, canCollect) {
    if (this.transparentBuddy) {
      this.transparentBuddy.update(this.time, dt, playerPos, isSunglassesOn);
    }

    let collectedCount = 0;
    const hitDist = playerRadius + 0.98;
    const hitDistSq = hitDist * hitDist;

    for (const tcoin of this.transparentCoins) {
      if (tcoin.collecting) {
        tcoin.collectAge += dt;
        const t = tcoin.collectAge / 0.34;
        if (t >= 1.0) {
          tcoin.collecting = false;
          tcoin.group.visible = false;
          tcoin.group.scale.setScalar(1.0);
          tcoin.group.position.copy(tcoin.basePos);
        } else {
          tcoin.group.visible = isSunglassesOn;
          tcoin.group.position.y = tcoin.basePos.y + Math.sin(t * Math.PI * 0.5) * 1.45;
          tcoin.mesh.rotation.y += dt * 16.0;
          const sc = t < 0.25
            ? THREE.MathUtils.lerp(1.0, 1.35, t / 0.25)
            : THREE.MathUtils.lerp(1.35, 0.0, (t - 0.25) / 0.75);
          tcoin.group.scale.setScalar(Math.max(0.001, sc));
        }
        continue;
      }

      const bridgeVisible = !tcoin.bridge || tcoin.bridge.mesh.visible;
      const isAvailable = isSunglassesOn && bridgeVisible && !this.collectedTransparentCoins.has(tcoin.id);

      if (!isAvailable) {
        tcoin.group.visible = false;
        continue;
      }

      tcoin.group.visible = true;
      const bob = Math.sin(this.localCoinTime * 2.6 + tcoin.phase) * 0.14;
      tcoin.group.position.y = tcoin.basePos.y + bob;
      tcoin.mesh.rotation.y = this.localCoinTime * 2.2 + tcoin.phase;
      tcoin.group.scale.setScalar(1.0);

      if (canCollect && playerPos) {
        const dx = playerPos.x - tcoin.basePos.x;
        const dy = playerPos.y - (tcoin.basePos.y + bob);
        const dz = playerPos.z - tcoin.basePos.z;
        if (dx * dx + dy * dy + dz * dz <= hitDistSq) {
          tcoin.collecting = true;
          tcoin.collectAge = 0;
          this.collectedTransparentCoins.add(tcoin.id);
          collectedCount++;
        }
      }
    }

    return collectedCount;
  }

  addStructure(structure) {
    this.structures.push(structure);
    this.scene.add(structure.group);
    return structure;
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
      map: tex,
      transparent: true,
      opacity: 0.93
    });
  }

  _createMeteorTextures() {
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
  }

  _createSkyEnvironment() {
    this._createMeteorTextures();

    const skyGeo = new THREE.SphereGeometry(300, 32, 24);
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

    this.scene.fog = new THREE.Fog(0xd8f4ff, 54, 124);

    this.hemiLight = new THREE.HemisphereLight(0xffffff, 0xffd4eb, 0.85);
    this.scene.add(this.hemiLight);

    this.dirLight = new THREE.DirectionalLight(0xfffdf5, 0.75);
    this.dirLight.position.set(25, 45, 20);
    this.scene.add(this.dirLight);

    // 夜のワールド用：星・三日月グループ
    this.nightSkyGroup = new THREE.Group();
    this.nightSkyGroup.visible = false;
    this.scene.add(this.nightSkyGroup);

    const starCount = 620;
    const starPositions = new Float32Array(starCount * 3);
    const starPhases = new Float32Array(starCount);
    const starSizes = new Float32Array(starCount);

    let seed = 42;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    for (let i = 0; i < starCount; i++) {
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(rand() * 1.45 - 0.45);
      const r = 215 + rand() * 45;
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

    const moonPos = new THREE.Vector3(68, 76, -155);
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
    moonGlow.scale.set(52, 52, 1);
    moonGlow.renderOrder = -6;
    this.nightSkyGroup.add(moonGlow);

    const rOuter = 10.5;
    const rInner = 9.0;
    const offsetX = 4.2;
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

  setNightMode(isNight) {
    this.isNight = !!isNight;

    if (this.isNight) {
      this.skyMat.uniforms.topColor.value.setHex(0x160a38);
      this.skyMat.uniforms.midColor.value.setHex(0x2f1a6b);
      this.skyMat.uniforms.bottomColor.value.setHex(0x502c94);

      this.scene.fog.color.setHex(0x28175e);
      this.scene.fog.near = 68;
      this.scene.fog.far = 158;

      this.hemiLight.color.setHex(0xd8ccff);
      this.hemiLight.groundColor.setHex(0x35226e);
      this.hemiLight.intensity = 0.72;

      this.dirLight.color.setHex(0xffe8c8);
      this.dirLight.intensity = 0.56;

      this.materials.normal.color.setHex(0x9b8ad6);
      this.materials.normalShade.color.setHex(0x6f5cb0);
      this.materials.island.color.setHex(0xa595e0);
      this.materials.bouncy.color.setHex(0xd94e8c);
      this.materials.moving.color.setHex(0x5ea6de);
      this.materials.yellow.color.setHex(0xdcb848);
      this.materials.yellowShade.color.setHex(0xba9430);
    } else {
      this.skyMat.uniforms.topColor.value.setHex(0x5ec8ff);
      this.skyMat.uniforms.midColor.value.setHex(0xcff2ff);
      this.skyMat.uniforms.bottomColor.value.setHex(0xffe6f2);

      this.scene.fog.color.setHex(0xd8f4ff);
      this.scene.fog.near = 54;
      this.scene.fog.far = 124;

      this.hemiLight.color.setHex(0xffffff);
      this.hemiLight.groundColor.setHex(0xffd4eb);
      this.hemiLight.intensity = 0.85;

      this.dirLight.color.setHex(0xfffdf5);
      this.dirLight.intensity = 0.75;

      this.materials.normal.color.setHex(0xffffff);
      this.materials.normalShade.color.setHex(0xedf6ff);
      this.materials.island.color.setHex(0xffffff);
      this.materials.bouncy.color.setHex(0xff70a6);
      this.materials.moving.color.setHex(0x8ae0ff);
      this.materials.yellow.color.setHex(0xffe878);
      this.materials.yellowShade.color.setHex(0xfad45a);

      for (const s of this.shootingStars) {
        this.scene.remove(s.group);
      }
      this.shootingStars = [];
    }

    if (this.nightSkyGroup) {
      this.nightSkyGroup.visible = this.isNight;
    }
    if (this.contrailGroup) {
      this.contrailGroup.visible = !this.isNight;
    }
    if (this.buildingBuilder) {
      this.buildingBuilder.setNightMode(this.isNight);
    }
    for (const st of this.structures) {
      if (st && typeof st.setNightMode === 'function') {
        st.setNightMode(this.isNight);
      }
    }
  }

  _createContrailTexture() {
    const w = 512;
    const h = 64;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');

    ctx.clearRect(0, 0, w, h);

    const steps = 110;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = 12 + t * (w - 28);
      const yJitter = Math.sin(t * 28.0) * (1 - t) * 2.2 + Math.cos(t * 17.0) * (1 - t) * 1.4;
      const y = h * 0.5 + yJitter;

      const r = THREE.MathUtils.lerp(22, 5.5, Math.pow(t, 0.75));
      const alpha = Math.sin(Math.pow(t, 0.65) * Math.PI * 0.94) * (0.14 + t * 0.24);

      const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0.0, `rgba(255, 255, 255, ${Math.min(0.65, alpha * 1.5)})`);
      grad.addColorStop(0.45, `rgba(255, 255, 255, ${alpha * 0.75})`);
      grad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  _createContrails() {
    this.contrailGroup = new THREE.Group();
    this.scene.add(this.contrailGroup);

    const tex = this._createContrailTexture();
    const specs = [
      {
        length: 230,
        width: 7.2,
        dist: 170,
        height: 52,
        anchorAngle: -0.45,
        yaw: 0.35,
        pitch: 0.08,
        speed: 3.4,
        phase: 0.15,
        baseOpacity: 0.88
      },
      {
        length: 260,
        width: 8.0,
        dist: 185,
        height: 64,
        anchorAngle: 1.95,
        yaw: -0.85,
        pitch: 0.06,
        speed: 2.9,
        phase: 0.52,
        baseOpacity: 0.82
      },
      {
        length: 205,
        width: 6.4,
        dist: 162,
        height: 44,
        anchorAngle: -2.35,
        yaw: 1.45,
        pitch: -0.05,
        speed: 3.8,
        phase: 0.78,
        baseOpacity: 0.78
      }
    ];

    const dotGeo = new THREE.SphereGeometry(0.48, 8, 6);

    for (const s of specs) {
      const mat = new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        opacity: s.baseOpacity,
        depthWrite: false,
        fog: false,
        side: THREE.DoubleSide
      });

      const planeGeo = new THREE.PlaneGeometry(s.length, s.width);
      const ribbonA = new THREE.Mesh(planeGeo, mat);
      const ribbonB = new THREE.Mesh(planeGeo, mat);
      ribbonB.rotation.x = Math.PI / 2;

      const trailHolder = new THREE.Group();
      trailHolder.add(ribbonA);
      trailHolder.add(ribbonB);

      const leadMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: s.baseOpacity,
        fog: false
      });
      const leadDot = new THREE.Mesh(dotGeo, leadMat);
      leadDot.position.set(s.length * 0.485, 0, 0);
      trailHolder.add(leadDot);

      trailHolder.rotation.order = 'YXZ';
      trailHolder.rotation.y = s.yaw;
      trailHolder.rotation.z = s.pitch;

      this.contrailGroup.add(trailHolder);
      this.contrails.push({
        holder: trailHolder,
        mat,
        leadMat,
        spec: s,
        dirX: Math.cos(s.yaw),
        dirZ: -Math.sin(s.yaw),
        baseX: Math.sin(s.anchorAngle) * s.dist,
        baseZ: -Math.cos(s.anchorAngle) * s.dist
      });
    }
  }

  _updateContrails(playerPos) {
    this.contrailGroup.position.set(playerPos.x, 0, playerPos.z);

    const cycleSpan = 340;
    for (const c of this.contrails) {
      const s = c.spec;
      const t = (this.time * (s.speed / cycleSpan) + s.phase) % 1.0;
      const offsetAlong = (t - 0.5) * cycleSpan;

      c.holder.position.set(
        c.baseX + c.dirX * offsetAlong,
        s.height + offsetAlong * Math.sin(s.pitch) * 0.35,
        c.baseZ + c.dirZ * offsetAlong
      );

      const edgeFade = Math.min(1.0, Math.min(t / 0.12, (1.0 - t) / 0.12));
      const op = s.baseOpacity * edgeFade;
      c.mat.opacity = op;
      c.leadMat.opacity = op;
    }
  }

  _hash(x, z, seed = 0) {
    let n = Math.sin(x * 127.1 + z * 311.7 + seed * 74.7) * 43758.5453123;
    return n - Math.floor(n);
  }

  syncTime(hostTime) {
    if (typeof hostTime === 'number') {
      if (Math.abs(hostTime - this.time) > 0.5) {
        this.time = hostTime;
      } else {
        this.time = THREE.MathUtils.lerp(this.time, hostTime, 0.25);
      }
    }
  }

  _assignHeartHomeCloud(playerPos) {
    let bestCloud = null;
    let bestScore = Infinity;

    for (const cloud of this.clouds) {
      if (cloud.type !== 'island') continue;
      if (cloud.isHeartHome) {
        this.heartBuddy.setHomeCloud(cloud, this.heartBuddy.homeCloud === null);
        return;
      }

      const d = Math.hypot(cloud.position.x - playerPos.x, cloud.position.z - playerPos.z);
      const score = Math.abs(d - 50);
      if (d > 22 && score < bestScore) {
        bestScore = score;
        bestCloud = cloud;
      }
    }

    if (bestCloud) {
      this.heartBuddy.setHomeCloud(bestCloud, this.heartBuddy.homeCloud === null);
    }
  }

  _assignStarHomeCloud(playerPos) {
    let bestCloud = null;
    let bestScore = Infinity;

    for (const cloud of this.clouds) {
      if (cloud.type === 'bouncy' || cloud.type === 'yellow') continue;
      const d = Math.hypot(cloud.position.x - playerPos.x, cloud.position.z - playerPos.z);
      const score = Math.abs(d - 36);
      if (d > 14 && score < bestScore) {
        bestScore = score;
        bestCloud = cloud;
      }
    }

    if (bestCloud) {
      this.starBuddy.placeOnCloud(bestCloud);
    }
  }

  _syncStructureRainbowBridges() {
    for (let i = this.rainbowBridges.length - 1; i >= 0; i--) {
      const br = this.rainbowBridges[i];
      const hasA = !br.cloudA || this.clouds.includes(br.cloudA);
      const hasB = !br.cloudB || this.clouds.includes(br.cloudB);
      if (!hasA || !hasB) {
        for (let bi = this.bridgeCoins.length - 1; bi >= 0; bi--) {
          if (this.bridgeCoins[bi].bridge === br) {
            this.scene.remove(this.bridgeCoins[bi].mesh);
            this.bridgeCoins.splice(bi, 1);
          }
        }
        for (let ti = this.transparentCoins.length - 1; ti >= 0; ti--) {
          if (this.transparentCoins[ti].bridge === br) {
            this.scene.remove(this.transparentCoins[ti].group);
            this.transparentCoins.splice(ti, 1);
          }
        }
        this.scene.remove(br.mesh);
        br.dispose();
        this.bridgeIds.delete(br.id);
        this.rainbowBridges.splice(i, 1);
      }
    }

    const nearRange = 64;

    const getCloudAnchor = (cloud, ux, uz) => {
      const col = cloud.colliders[0];
      const ratio = 0.68;
      const surfaceOffsetY = col.ry * Math.sqrt(1 - ratio * ratio);
      return new THREE.Vector3(
        cloud.basePos.x + ux * (col.rx * ratio),
        cloud.basePos.y + surfaceOffsetY - 0.28,
        cloud.basePos.z + uz * (col.rx * ratio)
      );
    };

    const distPointSeg2D = (px, pz, sx0, sz0, sx1, sz1) => {
      const vx = sx1 - sx0;
      const vz = sz1 - sz0;
      const lenSq = vx * vx + vz * vz;
      if (lenSq < 0.0001) return Math.hypot(px - sx0, pz - sz0);
      const t = THREE.MathUtils.clamp(((px - sx0) * vx + (pz - sz0) * vz) / lenSq, 0, 1);
      return Math.hypot(px - (sx0 + vx * t), pz - (sz0 + vz * t));
    };

    const cross2D = (ax, az, bx, bz, cx, cz) => {
      return (bx - ax) * (cz - az) - (bz - az) * (cx - ax);
    };

    const conflictsWithExistingBridge = (p0, p1, c1, c2) => {
      const dirX = p1.x - p0.x;
      const dirZ = p1.z - p0.z;
      const len = Math.hypot(dirX, dirZ) || 1;
      const ux = dirX / len;
      const uz = dirZ / len;

      for (const br of this.rainbowBridges) {
        const shareA = (c1 && (br.cloudA === c1 || br.cloudB === c1));
        const shareB = (c2 && (br.cloudA === c2 || br.cloudB === c2));

        if (shareA || shareB) {
          const bdx = br.p1.x - br.p0.x;
          const bdz = br.p1.z - br.p0.z;
          const bLen = Math.hypot(bdx, bdz) || 1;
          let bx = bdx / bLen;
          let bz = bdz / bLen;
          if ((c1 && br.cloudB === c1) || (c2 && br.cloudA === c2)) {
            bx = -bx;
            bz = -bz;
          }
          const dot = ux * bx + uz * bz;
          if (dot > 0.72) return true;
        }

        const c1v = cross2D(p0.x, p0.z, p1.x, p1.z, br.p0.x, br.p0.z);
        const c2v = cross2D(p0.x, p0.z, p1.x, p1.z, br.p1.x, br.p1.z);
        const c3v = cross2D(br.p0.x, br.p0.z, br.p1.x, br.p1.z, p0.x, p0.z);
        const c4v = cross2D(br.p0.x, br.p0.z, br.p1.x, br.p1.z, p1.x, p1.z);
        if (c1v * c2v < 0 && c3v * c4v < 0) {
          return true;
        }

        const midX = (p0.x + p1.x) * 0.5;
        const midZ = (p0.z + p1.z) * 0.5;
        if (distPointSeg2D(midX, midZ, br.p0.x, br.p0.z, br.p1.x, br.p1.z) < 6.0) {
          return true;
        }
        const bMidX = (br.p0.x + br.p1.x) * 0.5;
        const bMidZ = (br.p0.z + br.p1.z) * 0.5;
        if (distPointSeg2D(bMidX, bMidZ, p0.x, p0.z, p1.x, p1.z) < 6.0) {
          return true;
        }
      }
      return false;
    };

    const addCloudBridge = (c1, c2) => {
      const id = c1.id < c2.id ? `${c1.id}|${c2.id}` : `${c2.id}|${c1.id}`;
      if (this.bridgeIds.has(id)) return;

      const dx = c2.basePos.x - c1.basePos.x;
      const dz = c2.basePos.z - c1.basePos.z;
      const dist = Math.hypot(dx, dz);
      const r1 = c1.colliders[0].rx;
      const r2 = c2.colliders[0].rx;
      if (dist <= r1 + r2 + 3.0 || dist > 46.0) return;

      const ux = dx / dist;
      const uz = dz / dist;
      const p0 = getCloudAnchor(c1, ux, uz);
      const p1 = getCloudAnchor(c2, -ux, -uz);

      const midX = (p0.x + p1.x) * 0.5;
      const midZ = (p0.z + p1.z) * 0.5;
      for (const st of this.structures) {
        const blockR = (st.bridgeTargetRadius || st.boundingRadius) + 1.5;
        if (Math.hypot(midX - st.position.x, midZ - st.position.z) < blockR) return;
      }

      for (const other of this.clouds) {
        if (other === c1 || other === c2 || other.type !== 'island') continue;
        const orx = other.colliders[0] ? other.colliders[0].rx : 8.5;
        if (distPointSeg2D(other.basePos.x, other.basePos.z, p0.x, p0.z, p1.x, p1.z) < orx + 3.5) {
          return;
        }
      }

      if (conflictsWithExistingBridge(p0, p1, c1, c2)) return;

      const bridge = new RainbowBridge(id, p0, p1, this.rainbowMaterial, c1, c2);
      this.scene.add(bridge.mesh);
      this.rainbowBridges.push(bridge);
      this.bridgeIds.add(id);
      this._spawnBridgeTransparentCoins(bridge);
    };

    const structureNearGroups = [];

    for (const st of this.structures) {
      if (st.bridgeTargetRadius === null) continue;

      const stPos = st.position;
      const stRadius = st.bridgeTargetRadius;
      const nearIslands = [];

      for (const c of this.clouds) {
        if (c.type !== 'island') continue;
        const dSt = Math.hypot(c.basePos.x - stPos.x, c.basePos.z - stPos.z);
        if (dSt <= nearRange) {
          nearIslands.push(c);
        }
      }
      structureNearGroups.push(nearIslands);

      let connectCloud = null;
      let bestFrontDist = Infinity;
      for (const c of nearIslands) {
        let isFrontSide = false;
        if (st.id === 'cumulonimbus') {
          isFrontSide = c.basePos.z < stPos.z - 6.0;
        } else if (st.id === 'shop') {
          isFrontSide = c.basePos.z > stPos.z + 5.0 && c.basePos.x > stPos.x + 2.0;
        } else if (st.id === 'garden') {
          isFrontSide = c.basePos.z > stPos.z + 4.0 && c.basePos.x < stPos.x - 4.0;
        } else {
          isFrontSide = c.basePos.z > stPos.z + 6.0;
        }
        if (isFrontSide) {
          const d = Math.hypot(c.basePos.x - stPos.x, c.basePos.z - stPos.z);
          if (d < bestFrontDist) {
            bestFrontDist = d;
            connectCloud = c;
          }
        }
      }

      if (!connectCloud && st.id !== 'castle') {
        let bestAnyDist = Infinity;
        for (const c of nearIslands) {
          const d = Math.hypot(c.basePos.x - stPos.x, c.basePos.z - stPos.z);
          if (d > stRadius + c.colliders[0].rx + 2.0 && d < bestAnyDist) {
            bestAnyDist = d;
            connectCloud = c;
          }
        }
      }

      if (connectCloud) {
        const id = `${connectCloud.id}|${st.id}`;
        if (!this.bridgeIds.has(id)) {
          const dx = stPos.x - connectCloud.basePos.x;
          const dz = stPos.z - connectCloud.basePos.z;
          const dist = Math.hypot(dx, dz);
          const ux = dx / dist;
          const uz = dz / dist;

          const p0 = getCloudAnchor(connectCloud, ux, uz);
          const p1 = new THREE.Vector3(
            stPos.x - ux * (stRadius - 0.75),
            stPos.y + st.bridgeSurfaceOffsetY - 0.08,
            stPos.z - uz * (stRadius - 0.75)
          );

          const bridge = new RainbowBridge(id, p0, p1, this.rainbowMaterial, connectCloud, null);
          this.scene.add(bridge.mesh);
          this.rainbowBridges.push(bridge);
          this.bridgeIds.add(id);

          if (st.id === 'cumulonimbus') {
            this._spawnCumulonimbusBridgeCoins(bridge);
          }
          this._spawnBridgeTransparentCoins(bridge);
        }
      }
    }

    const candidatePairs = [];
    for (const nearIslands of structureNearGroups) {
      for (let i = 0; i < nearIslands.length; i++) {
        for (let j = i + 1; j < nearIslands.length; j++) {
          const c1 = nearIslands[i];
          const c2 = nearIslands[j];
          const dist = Math.hypot(c2.basePos.x - c1.basePos.x, c2.basePos.z - c1.basePos.z);
          candidatePairs.push({ c1, c2, dist });
        }
      }
    }
    candidatePairs.sort((a, b) => a.dist - b.dist);

    for (const pair of candidatePairs) {
      addCloudBridge(pair.c1, pair.c2);
    }
  }

  updateChunks(playerPos, dt, isGuest = false, remoteHeartState = null, remoteStarState = null, partnerPos = null) {
    this.time += dt;
    this.localCoinTime += dt;
    this.skyDome.position.copy(playerPos);

    if (this.isNight) {
      if (this.nightSkyGroup) {
        this.nightSkyGroup.position.copy(playerPos);
      }
      if (this.starUniforms) {
        this.starUniforms.uTime.value = this.time;
      }
      this._updateShootingStars(dt, playerPos);
    } else {
      this._updateContrails(playerPos);
    }

    const cx = Math.round(playerPos.x / this.chunkSize);
    const cz = Math.round(playerPos.z / this.chunkSize);

    const neededKeys = new Set();
    let chunkChanged = false;

    for (let dx = -this.activeRadiusChunks; dx <= this.activeRadiusChunks; dx++) {
      for (let dz = -this.activeRadiusChunks; dz <= this.activeRadiusChunks; dz++) {
        const gx = cx + dx;
        const gz = cz + dz;
        const key = `${gx},${gz}`;
        neededKeys.add(key);

        if (!this.chunks.has(key)) {
          this._generateChunk(gx, gz, key);
          chunkChanged = true;
        }
      }
    }

    for (const [key, chunkClouds] of this.chunks.entries()) {
      if (!neededKeys.has(key)) {
        for (const c of chunkClouds) {
          this.scene.remove(c.group);
          const idx = this.clouds.indexOf(c);
          if (idx !== -1) this.clouds.splice(idx, 1);

          for (let ci = this.cloudCoins.length - 1; ci >= 0; ci--) {
            if (this.cloudCoins[ci].cloud === c) {
              this.cloudCoins.splice(ci, 1);
            }
          }
        }
        this.chunks.delete(key);
        chunkChanged = true;
      }
    }

    for (const cloud of this.clouds) {
      cloud.prevPos.copy(cloud.position);

      if (cloud.type === 'moving') {
        const offset = Math.sin(this.time * cloud.moveSpeed + cloud.movePhase) * cloud.moveRange;
        cloud.position.x = cloud.basePos.x + cloud.moveAxis.x * offset;
        cloud.position.y = cloud.basePos.y + cloud.moveAxis.y * offset;
        cloud.position.z = cloud.basePos.z + cloud.moveAxis.z * offset;
      } else {
        cloud.position.y = cloud.basePos.y + Math.sin(this.time * 1.1 + cloud.bobPhase) * 0.14;
      }

      if (cloud.type === 'yellow') {
        const tPulse = 0.5 + 0.5 * Math.sin(this.time * cloud.pulseSpeed + cloud.pulsePhase);
        cloud.pulseScale = THREE.MathUtils.lerp(cloud.pulseMin, cloud.pulseMax, tPulse);
      } else {
        cloud.pulseScale = 1.0;
      }

      cloud.deltaPos.subVectors(cloud.position, cloud.prevPos);
      cloud.group.position.copy(cloud.position);

      const dist = cloud.position.distanceTo(playerPos);
      const appearFactor = THREE.MathUtils.clamp(1.0 - (dist - 72) / 38, 0.01, 1.0);
      const targetScale = THREE.MathUtils.smoothstep(appearFactor, 0, 1);
      cloud.visualScale = THREE.MathUtils.lerp(cloud.visualScale, targetScale, Math.min(1, dt * 6));
      cloud.group.scale.setScalar(cloud.visualScale * cloud.pulseScale);
      cloud.group.visible = cloud.visualScale > 0.03;
    }

    if (chunkChanged) {
      this._syncStructureRainbowBridges();
    }

    for (const bridge of this.rainbowBridges) {
      bridge.updateVisibility();
    }

    for (const st of this.structures) {
      st.update(this.time, dt, playerPos, partnerPos);
    }

    if (isGuest && remoteHeartState) {
      this.heartBuddy.applySyncState(remoteHeartState, this.time, dt);
    } else {
      const home = this.heartBuddy.homeCloud;
      const homeMissing = !home || !this.clouds.includes(home);
      const tooFar = home
        ? Math.hypot(playerPos.x - home.position.x, playerPos.z - home.position.z) > 120
        : false;

      if (homeMissing || tooFar) {
        this._assignHeartHomeCloud(playerPos);
      }
      this.heartBuddy.update(this.time, dt, playerPos);
    }

    if (isGuest && remoteStarState) {
      this.starBuddy.applySyncState(remoteStarState, dt, this);
    } else {
      const starTooFar =
        Math.hypot(playerPos.x - this.starBuddy.position.x, playerPos.z - this.starBuddy.position.z) > 110;
      const safeMissing = this.starBuddy.safeCloud && !this.clouds.includes(this.starBuddy.safeCloud);
      if (starTooFar || safeMissing) {
        this._assignStarHomeCloud(playerPos);
      }
      this.starBuddy.update(dt, playerPos, this, partnerPos);
    }

    this.purpleBuddy.update(this.time, dt, playerPos);
    this.pinkBuddy.update(this.time, dt, playerPos);
    this._updateAngels(dt, playerPos);
  }

  _updateAngels(dt, playerPos) {
    const usedClouds = new Set();
    for (const angel of this.angels) {
      if (angel.homeType !== 'cloud') continue;
      if (angel.homeCloud) {
        const missing = !this.clouds.includes(angel.homeCloud);
        const dist = Math.hypot(
          angel.homeCloud.position.x - playerPos.x,
          angel.homeCloud.position.z - playerPos.z
        );
        if (missing || dist > 82) {
          angel.setHomeCloud(null);
        } else {
          usedClouds.add(angel.homeCloud);
        }
      }
    }

    for (const angel of this.angels) {
      if (angel.homeType === 'cloud' && !angel.homeCloud) {
        let bestCloud = null;
        let bestScore = Infinity;

        for (const c of this.clouds) {
          if ((c.type !== 'island' && c.type !== 'normal') || usedClouds.has(c)) continue;
          if (c.isHeartHome) continue;
          const d = Math.hypot(c.position.x - playerPos.x, c.position.z - playerPos.z);
          if (d < 6 || d > 72) continue;
          const score = Math.abs(d - 20) + (c.type === 'island' ? 0 : 6);
          if (score < bestScore) {
            bestScore = score;
            bestCloud = c;
          }
        }

        if (bestCloud) {
          angel.setHomeCloud(bestCloud);
          usedClouds.add(bestCloud);
        }
      }

      angel.update(this.time, dt, playerPos);
    }
  }

  resolveStructureCollisions(pos, vel, radius) {
    let hitGround = false;
    let hardLandingVn = 0;
    let hitStructure = null;

    for (const st of this.structures) {
      const res = st.resolveCollisions(pos, vel, radius);
      if (res.hitGround) {
        hitGround = true;
        hitStructure = st;
      }
      if (res.hardLandingVn < hardLandingVn) hardLandingVn = res.hardLandingVn;
    }

    for (const bridge of this.rainbowBridges) {
      const res = bridge.resolveCollision(pos, vel, radius);
      if (res.hitGround) hitGround = true;
      if (res.hardLandingVn < hardLandingVn) hardLandingVn = res.hardLandingVn;
    }

    return { hitGround, hardLandingVn, hitStructure };
  }

  checkStructureEntrances(playerPos) {
    for (const st of this.structures) {
      const targetArea = st.checkEntrance(playerPos);
      if (targetArea) return targetArea;
    }
    return null;
  }

  _canPlaceYellowCloud(wx, wz, chunkClouds) {
    for (const st of this.structures) {
      if (st.noCloudRadius > 0) {
        if (Math.hypot(wx - st.position.x, wz - st.position.z) < st.noCloudRadius) {
          return false;
        }
      }
    }
    for (const c of chunkClouds) {
      const minGap = (c.colliders[0] ? c.colliders[0].rx : 4.5) + 5.2;
      if (Math.hypot(wx - c.basePos.x, wz - c.basePos.z) < minGap) {
        return false;
      }
    }
    return true;
  }

  _generateChunk(gx, gz, key) {
    const chunkClouds = [];

    if (gx === 0 && gz === 0) {
      chunkClouds.push(this._createCloud(0, 0, 0, 'island', 0, false));
      chunkClouds.push(this._createCloud(0, 1.0, -14, 'normal', 1, false));
      chunkClouds.push(this._createCloud(10, 2.0, -19, 'bouncy', 2, false));
      chunkClouds.push(this._createCloud(-9, 1.5, -21, 'moving', 3, false));
      chunkClouds.push(this._createCloud(15, 0.8, 4, 'island', 4, 'single_corner'));
      chunkClouds.push(this._createCloud(-14, 1.0, 8, 'normal', 5, 'single_small'));
      chunkClouds.push(this._createCloud(0, 1.6, 16, 'bouncy', 6, false));

      // お店へ渡りやすい足場用の白い雲
      chunkClouds.push(this._createCloud(-13.5, 1.2, -12.5, 'normal', 18, false));

      chunkClouds.push(this._createCloud(10, 1.5, -7, 'yellow', 201, false));
      chunkClouds.push(this._createCloud(-15, 1.4, -3.5, 'yellow', 202, false));
      chunkClouds.push(this._createCloud(9.5, 1.5, 15.5, 'yellow', 203, false));
    } else if (gx === 0 && gz === -1) {
      const heartIsland = this._createCloud(16, 1.5, -42, 'island', 77, false);
      heartIsland.isHeartHome = true;
      chunkClouds.push(heartIsland);
      chunkClouds.push(this._createCloud(8, 1.2, -29, 'normal', 78, 'single_small'));
      chunkClouds.push(this._createCloud(-8, 1.8, -36, 'bouncy', 79, false));
      chunkClouds.push(this._createCloud(-14, 1.2, -52, 'island', 80, 'cluster'));
      chunkClouds.push(this._createCloud(18, 2.2, -62, 'moving', 81, false));

      chunkClouds.push(this._createCloud(-2, 1.5, -45, 'yellow', 204, false));
    } else {
      if (gx === 0 && gz === 2) {
        chunkClouds.push(this._createCloud(0, 0.8, 108, 'island', 91, false));
      } else if (gx === 1 && gz === -1) {
        chunkClouds.push(this._createCloud(32, 1.5, -34, 'island', 92, false));
      }

      const count = 5 + Math.floor(this._hash(gx, gz, 1) * 3);
      for (let i = 0; i < count; i++) {
        const rx = (this._hash(gx, gz, i * 10 + 2) - 0.5) * (this.chunkSize - 8);
        const rz = (this._hash(gx, gz, i * 10 + 3) - 0.5) * (this.chunkSize - 8);
        const ry = (this._hash(gx, gz, i * 10 + 4) - 0.45) * 8.0;

        const wx = gx * this.chunkSize + rx;
        const wz = gz * this.chunkSize + rz;

        if (gx === 0 && gz === 2 && Math.hypot(wx, wz - 108) < 16) {
          continue;
        }
        if (gx === 1 && gz === -1 && Math.hypot(wx - 32, wz + 34) < 15) {
          continue;
        }

        let tooCloseToStructure = false;
        for (const st of this.structures) {
          if (st.noCloudRadius > 0) {
            const distSt = Math.hypot(wx - st.position.x, wz - st.position.z);
            if (distSt < st.noCloudRadius) {
              tooCloseToStructure = true;
              break;
            }
          }
        }
        if (tooCloseToStructure) continue;

        const rType = this._hash(gx, gz, i * 10 + 5);
        let type = 'normal';
        if (rType > 0.62) type = 'island';
        else if (rType > 0.44) type = 'bouncy';
        else if (rType > 0.28) type = 'moving';

        chunkClouds.push(this._createCloud(wx, ry, wz, type, i + gx * 3 + gz * 7, 'auto'));
      }

      for (let j = 0; j < 2; j++) {
        for (let attempt = 0; attempt < 5; attempt++) {
          const seedBase = 300 + j * 20 + attempt * 5;
          const rx = (this._hash(gx, gz, seedBase + 1) - 0.5) * (this.chunkSize - 6);
          const rz = (this._hash(gx, gz, seedBase + 2) - 0.5) * (this.chunkSize - 6);
          const ry = (this._hash(gx, gz, seedBase + 3) - 0.45) * 8.0;
          const wx = gx * this.chunkSize + rx;
          const wz = gz * this.chunkSize + rz;

          if (this._canPlaceYellowCloud(wx, wz, chunkClouds)) {
            chunkClouds.push(this._createCloud(wx, ry, wz, 'yellow', seedBase + gx * 5 + gz * 11, false));
            break;
          }
        }
      }
    }

    this.chunks.set(key, chunkClouds);
    for (const c of chunkClouds) {
      this.clouds.push(c);
      this.scene.add(c.group);
    }
  }

  _createCloud(x, y, z, type, seed, buildingMode = 'auto') {
    const group = new THREE.Group();
    group.position.set(x, y, z);

    const colliders = [];
    const mat = this.materials[type] || this.materials.normal;

    const addPuff = (lx, ly, lz, rx, ry, rz, customMat = mat) => {
      const mesh = new THREE.Mesh(this.puffGeo, customMat);
      mesh.position.set(lx, ly, lz);
      mesh.scale.set(rx, ry, rz);
      mesh.matrixAutoUpdate = false;
      mesh.updateMatrix();
      group.add(mesh);
      colliders.push({
        offset: new THREE.Vector3(lx, ly, lz),
        rx,
        ry,
        rz
      });
    };

    const h1 = this._hash(x, z, seed + 11);
    const h2 = this._hash(x, z, seed + 22);
    const h3 = this._hash(x, z, seed + 33);

    let wantsBuilding = false;
    if (buildingMode && buildingMode !== 'auto') {
      wantsBuilding = true;
    } else if (buildingMode === 'auto') {
      if (type === 'island' && h3 < 0.78) wantsBuilding = true;
      else if (type === 'normal' && h3 < 0.56) wantsBuilding = true;
    }

    let coinLocalSpot = null;

    if (type === 'island') {
      const baseR = 8.4 + h2 * 3.0;
      addPuff(0, 0, 0, baseR, 2.5, baseR, this.materials.island);
      addPuff(-baseR * 0.62, -0.25, baseR * 0.35, baseR * 0.58, 1.9, baseR * 0.58, this.materials.normalShade);
      addPuff(baseR * 0.64, -0.25, -baseR * 0.32, baseR * 0.6, 2.0, baseR * 0.6, this.materials.normalShade);
      addPuff(baseR * 0.4, -0.3, baseR * 0.58, baseR * 0.52, 1.7, baseR * 0.52, this.materials.island);
      addPuff(-baseR * 0.45, -0.3, -baseR * 0.55, baseR * 0.54, 1.8, baseR * 0.54, this.materials.island);

      if (!wantsBuilding) {
        coinLocalSpot = new THREE.Vector3(baseR * 0.38, 3.1, -baseR * 0.28);
      }
    } else if (type === 'bouncy') {
      const r = 4.2 + h2 * 1.4;
      addPuff(0, 0, 0, r, 1.8, r, this.materials.bouncy);
      addPuff(-r * 0.56, -0.2, 0.9, r * 0.62, 1.35, r * 0.62, this.materials.bouncy);
      addPuff(r * 0.58, -0.2, -0.8, r * 0.62, 1.35, r * 0.62, this.materials.bouncy);
    } else if (type === 'moving') {
      const r = 4.0 + h2 * 1.2;
      addPuff(0, 0, 0, r, 1.6, r * 0.92, this.materials.moving);
      addPuff(-r * 0.64, -0.15, 0.3, r * 0.62, 1.25, r * 0.62, this.materials.moving);
      addPuff(r * 0.64, -0.15, -0.3, r * 0.62, 1.25, r * 0.62, this.materials.moving);
    } else if (type === 'yellow') {
      const r = 3.2 + h2 * 0.9;
      addPuff(0, 0, 0, r, 1.45, r, this.materials.yellow);
      addPuff(-r * 0.52, -0.15, 0.4, r * 0.62, 1.15, r * 0.62, this.materials.yellowShade);
      addPuff(r * 0.52, -0.15, -0.4, r * 0.62, 1.15, r * 0.62, this.materials.yellowShade);
    } else {
      const shapeRoll = wantsBuilding ? (h1 < 0.5 ? 0.15 : 0.8) : h1;
      if (shapeRoll < 0.32) {
        const w = 6.8 + h2 * 2.4;
        const d = 5.8 + h1 * 2.2;
        addPuff(0, 0, 0, w, 2.0, d, mat);
        addPuff(-w * 0.55, -0.2, d * 0.3, w * 0.5, 1.5, d * 0.5, this.materials.normalShade);
        addPuff(w * 0.55, -0.2, -d * 0.3, w * 0.5, 1.5, d * 0.5, this.materials.normalShade);
      } else if (shapeRoll < 0.64) {
        const yaw = h2 * Math.PI;
        addPuff(0, 0, 0, 3.6, 1.65, 3.6, mat);
        for (const i of [-1, 1]) {
          const lx = Math.cos(yaw) * i * 3.8;
          const lz = -Math.sin(yaw) * i * 3.8;
          addPuff(lx, -0.1, lz, 3.4, 1.55, 3.4, this.materials.normalShade);
        }
      } else {
        const s = 5.2 + h2 * 2.0;
        addPuff(0, 0, 0, s, s * 0.44, s, mat);
        addPuff(-s * 0.55, -0.2, 0.4, s * 0.6, s * 0.36, s * 0.6, this.materials.normalShade);
        addPuff(s * 0.55, -0.2, -0.4, s * 0.6, s * 0.36, s * 0.6, this.materials.normalShade);
        addPuff(0.2, -0.2, s * 0.52, s * 0.55, s * 0.34, s * 0.55, mat);
      }
    }

    const moveAxis = h1 > 0.5 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, 1);
    const id = `${Math.round(x * 10)}_${Math.round(y * 10)}_${Math.round(z * 10)}`;

    const cloud = {
      id,
      type,
      group,
      basePos: new THREE.Vector3(x, y, z),
      position: new THREE.Vector3(x, y, z),
      prevPos: new THREE.Vector3(x, y, z),
      deltaPos: new THREE.Vector3(),
      colliders,
      buildingColliders: [],
      safeLocalSpot: null,
      bobPhase: h2 * Math.PI * 2,
      movePhase: h1 * Math.PI * 2,
      moveSpeed: 0.85 + h2 * 0.45,
      moveRange: 3.5 + h1 * 2.5,
      moveAxis,
      pulseMin: 0.55,
      pulseMax: 1.25,
      pulseSpeed: 0.38 + h2 * 0.16,
      pulsePhase: h1 * Math.PI * 2,
      pulseScale: 1.0,
      visualScale: 0.05
    };

    if (coinLocalSpot) {
      const coinId = `cloud_coin_${id}`;
      const coinEntry = this._createCoinEntry(coinId, coinLocalSpot, group, 'cloud', h1 * Math.PI * 2);
      coinEntry.cloud = cloud;
      const respawnAt = this.cloudCoinRespawnMap.get(coinId);
      if (respawnAt !== undefined && this.localCoinTime < respawnAt) {
        coinEntry.mesh.visible = false;
      }
      this.cloudCoins.push(coinEntry);
    }

    if (wantsBuilding && (type === 'island' || type === 'normal')) {
      this.buildingBuilder.attachBuildingsToCloud(cloud, seed + x * 0.37 + z * 0.71, buildingMode);
    }

    return cloud;
  }

  getShadowGroundInfo(px, py, pz) {
    let bestInfo = null;

    for (const st of this.structures) {
      const stShadow = st.getShadowInfo(px, py, pz, this._tmpBridgeNormal);
      if (stShadow && (bestInfo === null || stShadow.y > bestInfo.y)) {
        this._tmpShadowNormal.copy(stShadow.normal);
        bestInfo = { y: stShadow.y, normal: this._tmpShadowNormal };
      }
    }

    for (const bridge of this.rainbowBridges) {
      if (!bridge.mesh.visible) continue;
      const bShadow = bridge.getShadowInfo(px, py, pz, this._tmpBridgeNormal);
      if (bShadow && (bestInfo === null || bShadow.y > bestInfo.y)) {
        this._tmpShadowNormal.copy(bShadow.normal);
        bestInfo = { y: bShadow.y, normal: this._tmpShadowNormal };
      }
    }

    for (const cloud of this.clouds) {
      if (!cloud.group.visible) continue;
      if (Math.abs(cloud.position.x - px) > 28 || Math.abs(cloud.position.z - pz) > 28) {
        continue;
      }

      const ps = cloud.pulseScale || 1.0;

      for (const col of cloud.colliders) {
        const rx = col.rx * ps;
        const ry = col.ry * ps;
        const rz = col.rz * ps;
        const cx = cloud.position.x + col.offset.x * ps;
        const cy = cloud.position.y + col.offset.y * ps;
        const cz = cloud.position.z + col.offset.z * ps;

        const dx = px - cx;
        const dz = pz - cz;
        const nx = dx / rx;
        const nz = dz / rz;
        const sq = nx * nx + nz * nz;

        if (sq < 0.98) {
          const dy = ry * Math.sqrt(1.0 - sq);
          const surfaceY = cy + dy;

          if (surfaceY <= py + 0.3 && (bestInfo === null || surfaceY > bestInfo.y)) {
            const normX = dx / (rx * rx);
            const normY = dy / (ry * ry);
            const normZ = dz / (rz * rz);
            this._tmpShadowNormal.set(normX, normY, normZ).normalize();
            bestInfo = { y: surfaceY, normal: this._tmpShadowNormal };
          }
        }
      }

      if (cloud.buildingColliders && cloud.buildingColliders.length > 0) {
        const bShadow = CloudBuildingBuilder.getShadowInfo(cloud, px, py, pz, this._tmpBridgeNormal);
        if (bShadow && (bestInfo === null || bShadow.y > bestInfo.y)) {
          this._tmpShadowNormal.copy(bShadow.normal);
          bestInfo = { y: bShadow.y, normal: this._tmpShadowNormal };
        }
      }
    }

    return bestInfo;
  }
}