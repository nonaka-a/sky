class MiniHideSeek {
  constructor() {
    this.scene = new THREE.Scene();
    this.time = 0;

    this.bestCounts = this._loadBestCounts();
    this.isNewRecord = false;
    this.timeOfDay = 'day'; // 'day' | 'night'

    // 進行状態: 'idle' | 'selecting' | 'countdown' | 'playing' | 'finished'
    this.runState = 'idle';
    this.stateTimer = 0;
    this.countdownStep = 3;

    this.duration = 90.0;
    this.timeLeft = 90.0;
    this.foundCount = 0;

    // 使い切りサングラス（拾得時に5秒チャージ＆自動装備）
    this.sunglassesMax = 5.0;
    this.sunglassesGauge = 0.0;
    this.sunglassesOn = false;
    this.sunglassesPickups = [];
    this.pickupRespawnDuration = 8.5;

    // 隠れまいまい状態
    this.hidingSpots = [];
    this.currentSpotIndex = 0;
    this.hiddenState = 'hiding'; // 'hiding' | 'found_fade'
    this.foundAnimTimer = 0;
    this.foundFadeDuration = 0.85;
    this.fadeAlpha = 1.0;
    this.timeSinceLastFind = 0;
    this.hintTimer = 0;
    this.bubbleVisible = false;
    this.bubbleText = '';

    this.staticColliders = [];
    this.cloudPlatforms = [];
    this.bgClouds = [];

    this.camYaw = 0;
    this.camPitch = 0.34;
    this.camDist = 10.5;
    this._tmpCamTarget = new THREE.Vector3();
    this._tmpNormal = new THREE.Vector3(0, 1, 0);
    this._tmpBubblePos = new THREE.Vector3();

    this.startPos = new THREE.Vector3(0, 1.2 + 0.6, 8.5);

    this._createSkyAndLights();
    this._buildSurroundingClouds();
    this._buildStage();
    this._buildSunglassesPickups();
    this._buildLeaderboardBoard();
    this._createHiddenMaimai();
    this._drawLeaderboardTexture(null);
    this.setTimeOfDay('day');
  }

  _loadBestCounts() {
    try {
      const raw = window.localStorage ? window.localStorage.getItem('maimai_hideSeek_top3') : null;
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter((v) => typeof v === 'number' && Number.isFinite(v) && v >= 0)
        .map((v) => Math.floor(v))
        .sort((a, b) => b - a)
        .slice(0, 3);
    } catch (e) {
      return [];
    }
  }

  _saveBestCounts() {
    try {
      if (window.localStorage) {
        window.localStorage.setItem('maimai_hideSeek_top3', JSON.stringify(this.bestCounts));
      }
    } catch (e) {}
  }

  _recordResult(count) {
    const val = Math.max(0, Math.floor(count));
    const prevFirst = this.bestCounts.length > 0 ? this.bestCounts[0] : -1;
    this.bestCounts.push(val);
    this.bestCounts.sort((a, b) => b - a);
    this.bestCounts = this.bestCounts.slice(0, 3);
    this._saveBestCounts();
    return val > 0 && val > prevFirst;
  }

  clearBestCounts() {
    this.bestCounts = [];
    try {
      if (window.localStorage) {
        window.localStorage.removeItem('maimai_hideSeek_top3');
      }
    } catch (e) {}
    this._drawLeaderboardTexture(null);
  }

  _createSkyAndLights() {
    this.skyUniforms = {
      uNight: { value: 0.0 }
    };

    const skyGeo = new THREE.SphereGeometry(280, 32, 24);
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
          vec3 dayTop = vec3(0.35, 0.78, 1.0);
          vec3 dayMid = vec3(0.81, 0.96, 1.0);
          vec3 dayBot = vec3(1.0, 0.94, 0.97);

          vec3 nightTop = vec3(0.06, 0.04, 0.22);
          vec3 nightMid = vec3(0.15, 0.10, 0.42);
          vec3 nightBot = vec3(0.28, 0.17, 0.56);

          vec3 dCol = mix(dayMid, dayTop, smoothstep(0.0, 0.65, h));
          dCol = mix(dayBot, dCol, smoothstep(-0.35, 0.08, h));

          vec3 nCol = mix(nightMid, nightTop, smoothstep(0.0, 0.65, h));
          nCol = mix(nightBot, nCol, smoothstep(-0.35, 0.08, h));

          gl_FragColor = vec4(mix(dCol, nCol, uNight), 1.0);
        }
      `
    });
    this.skyDome = new THREE.Mesh(skyGeo, skyMat);
    this.skyDome.renderOrder = -10;
    this.scene.add(this.skyDome);

    this.nightFollowGroup = new THREE.Group();
    this.scene.add(this.nightFollowGroup);

    // 夜モード用の星空
    const starCount = 420;
    const starPositions = new Float32Array(starCount * 3);
    const starPhases = new Float32Array(starCount);
    const starSizes = new Float32Array(starCount);
    let seed = 88;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
    for (let i = 0; i < starCount; i++) {
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(rand() * 1.45 - 0.45);
      const r = 210 + rand() * 40;
      starPositions[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
      starPositions[i * 3 + 1] = Math.cos(phi) * r;
      starPositions[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r;
      starPhases[i] = rand() * Math.PI * 2;
      starSizes[i] = 2.6 + rand() * 4.6;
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
          vAlpha = 0.45 + 0.55 * sin(uTime * 2.6 + aPhase);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = aSize * (260.0 / max(40.0, -mv.z));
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
    this.nightFollowGroup.add(stars);

    // 夜モード用の三日月
    const moonPos = new THREE.Vector3(64, 68, -140);
    const moonHaloCanvas = document.createElement('canvas');
    moonHaloCanvas.width = 256;
    moonHaloCanvas.height = 256;
    const mCtx = moonHaloCanvas.getContext('2d');
    const mGrad = mCtx.createRadialGradient(128, 128, 10, 128, 128, 126);
    mGrad.addColorStop(0, 'rgba(255, 248, 200, 0.72)');
    mGrad.addColorStop(0.35, 'rgba(210, 228, 255, 0.28)');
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
        blending: THREE.AdditiveBlending
      })
    );
    moonGlow.position.copy(moonPos);
    moonGlow.scale.set(48, 48, 1);
    moonGlow.renderOrder = -6;
    this.nightFollowGroup.add(moonGlow);

    const rOuter = 9.5;
    const rInner = 8.2;
    const offsetX = 3.8;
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
      new THREE.MeshBasicMaterial({ color: 0xfff3b8, depthWrite: false })
    );
    moonMesh.position.copy(moonPos);
    moonMesh.lookAt(0, 0, 0);
    moonMesh.rotateZ(0.28);
    moonMesh.renderOrder = -5;
    this.nightFollowGroup.add(moonMesh);

    this.nightFollowGroup.visible = false;

    this.scene.fog = new THREE.Fog(0xdff7ff, 80, 210);

    this.hemiLight = new THREE.HemisphereLight(0xffffff, 0xffdced, 0.9);
    this.scene.add(this.hemiLight);

    this.dirLight = new THREE.DirectionalLight(0xfffdf5, 0.78);
    this.dirLight.position.set(36, 64, 30);
    this.scene.add(this.dirLight);
  }

  setTimeOfDay(mode) {
    this.timeOfDay = mode === 'night' ? 'night' : 'day';
    const isNight = this.timeOfDay === 'night';

    this.skyUniforms.uNight.value = isNight ? 1.0 : 0.0;
    this.nightFollowGroup.visible = isNight;

    if (isNight) {
      this.scene.fog.color.setHex(0x22174a);
      this.hemiLight.color.setHex(0xc2ccff);
      this.hemiLight.groundColor.setHex(0x3b2c78);
      this.hemiLight.intensity = 0.85;
      this.dirLight.color.setHex(0xfff2d6);
      this.dirLight.intensity = 0.65;
      if (this.bgCloudMainMat) this.bgCloudMainMat.color.setHex(0x6854ad);
      if (this.bgCloudShadeMat) this.bgCloudShadeMat.color.setHex(0x4b398c);
    } else {
      this.scene.fog.color.setHex(0xdff7ff);
      this.hemiLight.color.setHex(0xffffff);
      this.hemiLight.groundColor.setHex(0xffdced);
      this.hemiLight.intensity = 0.9;
      this.dirLight.color.setHex(0xfffdf5);
      this.dirLight.intensity = 0.78;
      if (this.bgCloudMainMat) this.bgCloudMainMat.color.setHex(0xffffff);
      if (this.bgCloudShadeMat) this.bgCloudShadeMat.color.setHex(0xebf6ff);
    }
  }

  _buildSurroundingClouds() {
    const puffGeo = new THREE.SphereGeometry(1, 12, 10);
    this.bgCloudMainMat = new THREE.MeshToonMaterial({ color: 0xffffff });
    this.bgCloudShadeMat = new THREE.MeshToonMaterial({ color: 0xebf6ff });

    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2 + (i % 2) * 0.14;
      const dist = 62 + (i % 3) * 14;
      const baseY = -6 + (i % 4) * 5.2;
      const g = new THREE.Group();
      g.position.set(Math.cos(ang) * dist, baseY, Math.sin(ang) * dist);
      const scale = 2.6 + (i % 3) * 1.1;

      const puffs = [
        [0, 0, 0, 2.3, 1.35, 2.0, this.bgCloudMainMat],
        [-1.8, -0.2, 0.4, 1.5, 1.05, 1.5, this.bgCloudShadeMat],
        [1.9, -0.15, -0.3, 1.6, 1.1, 1.5, this.bgCloudMainMat]
      ];
      for (const [px, py, pz, rx, ry, rz, mat] of puffs) {
        const m = new THREE.Mesh(puffGeo, mat);
        m.position.set(px * scale, py * scale, pz * scale);
        m.scale.set(rx * scale, ry * scale, rz * scale);
        g.add(m);
      }
      this.scene.add(g);
      this.bgClouds.push({ group: g, baseY, phase: i * 0.7 });
    }
  }

  _addBoxCollider(cx, cy, cz, w, h, d) {
    this.staticColliders.push({
      kind: 'box',
      minX: cx - w * 0.5,
      maxX: cx + w * 0.5,
      minY: cy - h * 0.5,
      maxY: cy + h * 0.5,
      minZ: cz - d * 0.5,
      maxZ: cz + d * 0.5
    });
  }

  _addCylinderCollider(x, z, yMin, yMax, r) {
    this.staticColliders.push({
      kind: 'cylinder',
      x,
      z,
      yMin,
      yMax,
      r
    });
  }

  _addEllipsoidCollider(cx, cy, cz, rx, ry, rz) {
    this.staticColliders.push({
      kind: 'ellipsoid',
      cx,
      cy,
      cz,
      rx,
      ry,
      rz
    });
  }

  _createCraggyRockGeo(radius, detail = 1, yScale = 1.0, seed = 0, topFlatten = 1.0, maxLocalY = Infinity) {
    const geo = new THREE.IcosahedronGeometry(radius, detail);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      const n1 = Math.sin((vx + seed) * 2.13 + (vy - seed * 0.7) * 1.71 + (vz + seed * 1.3) * 2.57);
      const n2 = Math.cos((vx + seed) * 3.77 - (vy - seed * 0.7) * 2.91 + (vz + seed * 1.3) * 1.83);
      const scale = 1.0 + (n1 * 0.6 + n2 * 0.4) * 0.24;
      const yFactor = vy > 0 ? yScale * topFlatten : yScale;
      const ny = Math.min(maxLocalY, vy * scale * yFactor);
      pos.setXYZ(i, vx * scale, ny, vz * scale);
    }
    geo.computeVertexNormals();
    return geo;
  }

  _buildFloatingIsland(cx, baseY, cz, radius, groundLocalY) {
    const rScale = radius / 12.6;
    const rockMatMain = new THREE.MeshToonMaterial({ color: 0x8d99ae, flatShading: true });
    const rockMatDark = new THREE.MeshToonMaterial({ color: 0x6f7b91, flatShading: true });
    const rockMatLight = new THREE.MeshToonMaterial({ color: 0xa3afc2, flatShading: true });
    const soilMat = new THREE.MeshToonMaterial({ color: 0x9c7258 });
    const grassTopMat = new THREE.MeshToonMaterial({ color: 0x57c966 });
    const grassEdgeMat = new THREE.MeshToonMaterial({ color: 0x3da84e });

    const g = new THREE.Group();
    g.position.set(cx, baseY, cz);
    this.scene.add(g);

    const soilGeo = new THREE.CylinderGeometry(radius - 0.15 * rScale, radius - 1.0 * rScale, 0.9 * rScale, 32);
    const soilMesh = new THREE.Mesh(soilGeo, soilMat);
    soilMesh.position.set(0, groundLocalY - 0.7 * rScale, 0);
    g.add(soilMesh);

    const topCapY = groundLocalY - 0.5;
    const coreY = -0.35 * rScale;
    const coreRockGeo = this._createCraggyRockGeo(11.3 * rScale, 1, 0.38, 1.4 + cx, 0.35, topCapY - coreY);
    const coreRock = new THREE.Mesh(coreRockGeo, rockMatMain);
    coreRock.position.set(0, coreY, 0);
    g.add(coreRock);

    const sideCount = 12;
    for (let i = 0; i < sideCount; i++) {
      const ang = (i / sideCount) * Math.PI * 2 + (i % 2) * 0.12;
      const dist = (8.4 + (i % 3) * 0.85) * rScale;
      const rSize = (2.3 + (i % 3) * 0.45) * rScale;
      const posY = (-0.35 - (i % 2) * 0.32) * rScale;
      const rockGeo = this._createCraggyRockGeo(rSize, 0, 0.68 + (i % 2) * 0.16, i * 3.1 + cz, 0.48, topCapY - 0.05 - posY);
      const mat = i % 3 === 0 ? rockMatLight : (i % 2 === 0 ? rockMatMain : rockMatDark);
      const mesh = new THREE.Mesh(rockGeo, mat);
      mesh.position.set(Math.cos(ang) * dist, posY, Math.sin(ang) * dist);
      mesh.rotation.y = ang;
      g.add(mesh);
    }

    const midY = -2.8 * rScale;
    const midRockGeo = this._createCraggyRockGeo(8.2 * rScale, 1, 0.58, 4.2 + cx, 0.55, topCapY - 0.4 - midY);
    const midRock = new THREE.Mesh(midRockGeo, rockMatDark);
    midRock.position.set(0.3 * rScale, midY, -0.2 * rScale);
    g.add(midRock);

    const tipY = -6.0 * rScale;
    const tipRockGeo = this._createCraggyRockGeo(4.0 * rScale, 0, 0.9, 8.7 + cz, 0.5, 2.5 * rScale);
    const tipRock = new THREE.Mesh(tipRockGeo, rockMatDark);
    tipRock.position.set(-0.2 * rScale, tipY, 0.1 * rScale);
    g.add(tipRock);

    const grassGeo = new THREE.CylinderGeometry(radius, radius - 0.12 * rScale, 0.5, 36);
    const grassMesh = new THREE.Mesh(grassGeo, grassTopMat);
    grassMesh.position.set(0, groundLocalY - 0.25, 0);
    g.add(grassMesh);

    const rimGeo = new THREE.TorusGeometry(radius - 0.22, 0.24, 8, 36);
    const rimMesh = new THREE.Mesh(rimGeo, grassEdgeMat);
    rimMesh.rotation.x = Math.PI / 2;
    rimMesh.position.set(0, groundLocalY - 0.18, 0);
    g.add(rimMesh);

    this._addCylinderCollider(cx, cz, baseY - 4.0 * rScale, baseY + groundLocalY, radius);
    return g;
  }

  _buildCloudPad(cx, cy, cz, rx, ry, rz) {
    const puffGeo = new THREE.SphereGeometry(1, 18, 14);
    const mainMat = new THREE.MeshToonMaterial({ color: 0xffffff });
    const shadeMat = new THREE.MeshToonMaterial({ color: 0xecf6ff });

    const g = new THREE.Group();
    g.position.set(cx, cy, cz);
    this.scene.add(g);

    const addPuff = (lx, ly, lz, prx, pry, prz, mat) => {
      const m = new THREE.Mesh(puffGeo, mat);
      m.position.set(lx, ly, lz);
      m.scale.set(prx, pry, prz);
      g.add(m);
      this._addEllipsoidCollider(cx + lx, cy + ly, cz + lz, prx, pry, prz);
    };

    addPuff(0, 0, 0, rx, ry, rz, mainMat);
    addPuff(-rx * 0.52, -0.22, rz * 0.32, rx * 0.56, ry * 0.78, rz * 0.54, shadeMat);
    addPuff(rx * 0.54, -0.22, -rz * 0.28, rx * 0.56, ry * 0.78, rz * 0.54, shadeMat);

    this.cloudPlatforms.push({ center: new THREE.Vector3(cx, cy, cz), rx, ry, rz });
    return g;
  }

  _buildPastelHouse(cx, groundY, cz, rotY, wallColor, roofColor, withClimbSteps = false) {
    const wallMat = new THREE.MeshToonMaterial({ color: wallColor });
    const roofMat = new THREE.MeshToonMaterial({ color: roofColor });
    const plinthMat = new THREE.MeshToonMaterial({ color: 0xb89f8b });
    const windowMat = new THREE.MeshBasicMaterial({ color: 0x4b6a94 });
    const doorMat = new THREE.MeshBasicMaterial({ color: 0x7aa9cc });
    const whiteMat = new THREE.MeshToonMaterial({ color: 0xffffff });
    const goldMat = new THREE.MeshToonMaterial({ color: 0xffdf5e });

    const house = new THREE.Group();
    house.position.set(cx, groundY, cz);
    house.rotation.y = rotY;
    this.scene.add(house);

    const w = 4.2;
    const h = 2.6;
    const d = 3.8;

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.36, 0.34, d + 0.36), plinthMat);
    plinth.position.y = 0.17;
    house.add(plinth);

    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
    body.position.y = h * 0.5;
    house.add(body);

    const eave = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.22, d + 0.5), roofMat);
    eave.position.y = h + 0.11;
    house.add(eave);

    const roofUpper = new THREE.Mesh(new THREE.BoxGeometry(w * 0.76, 0.55, d * 0.76), roofMat);
    roofUpper.position.y = h + 0.45;
    house.add(roofUpper);

    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), goldMat);
    finial.position.set(0, h + 0.85, 0);
    house.add(finial);

    const door = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.45, 0.1), doorMat);
    door.position.set(0, 0.82, d * 0.5 + 0.03);
    house.add(door);

    const winPositions = [
      [-1.25, 1.45, d * 0.5 + 0.03, 0],
      [1.25, 1.45, d * 0.5 + 0.03, 0],
      [0, 1.45, -d * 0.5 - 0.03, 0],
      [w * 0.5 + 0.03, 1.45, 0, Math.PI * 0.5],
      [-w * 0.5 - 0.03, 1.45, 0, Math.PI * 0.5]
    ];
    for (const [wx, wy, wz, wr] of winPositions) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.72, 0.08), windowMat);
      win.position.set(wx, wy, wz);
      win.rotation.y = wr;
      house.add(win);
    }

    const rotRight = Math.abs(Math.sin(rotY)) > 0.7;
    const cw = rotRight ? d : w;
    const cd = rotRight ? w : d;
    this._addBoxCollider(cx, groundY + h * 0.5, cz, cw, h, cd);
    this._addBoxCollider(cx, groundY + h + 0.11, cz, cw + 0.5, 0.22, cd + 0.5);

    if (withClimbSteps) {
      const stepMat = new THREE.MeshToonMaterial({ color: 0xf7e7d4 });
      const steps = [
        { ox: -w * 0.5 - 0.75, oy: 0.45, oz: 0.7, sx: 1.1, sy: 0.9, sz: 1.1 },
        { ox: -w * 0.5 - 0.75, oy: 0.95, oz: -0.65, sx: 1.1, sy: 1.9, sz: 1.1 }
      ];
      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);
      for (const st of steps) {
        const m = new THREE.Mesh(new THREE.BoxGeometry(st.sx, st.sy, st.sz), stepMat);
        m.position.set(st.ox, st.oy, st.oz);
        house.add(m);

        const wx = cx + st.ox * cosY + st.oz * sinY;
        const wz = cz - st.ox * sinY + st.oz * cosY;
        const sw = rotRight ? st.sz : st.sx;
        const sd = rotRight ? st.sx : st.sz;
        this._addBoxCollider(wx, groundY + st.oy, wz, sw, st.sy, sd);
      }

      const roofFlower = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), whiteMat);
      roofFlower.position.set(1.2, h + 0.28, 1.1);
      house.add(roofFlower);
    }

    return { roofTopY: groundY + h + 0.22 };
  }

  _buildDomeHouse(cx, groundY, cz, radius, wallH, wallColor, roofColor) {
    const wallMat = new THREE.MeshToonMaterial({ color: wallColor });
    const roofMat = new THREE.MeshToonMaterial({ color: roofColor });
    const plinthMat = new THREE.MeshToonMaterial({ color: 0xb89f8b });
    const doorMat = new THREE.MeshBasicMaterial({ color: 0x7aa9cc });

    const g = new THREE.Group();
    g.position.set(cx, groundY, cz);
    this.scene.add(g);

    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.06, radius * 1.08, 0.3, 8), plinthMat);
    plinth.position.y = 0.15;
    g.add(plinth);

    const wall = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 1.02, wallH, 8), wallMat);
    wall.position.y = wallH * 0.5;
    g.add(wall);

    const eave = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.08, radius * 1.08, 0.2, 8), roofMat);
    eave.position.y = wallH + 0.1;
    g.add(eave);

    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 0.96, 14, 9, 0, Math.PI * 2, 0, Math.PI * 0.5),
      roofMat
    );
    dome.position.y = wallH + 0.15;
    g.add(dome);

    const door = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.15, 0.1), doorMat);
    door.position.set(0, 0.65, radius * 0.94);
    g.add(door);

    this._addCylinderCollider(cx, cz, groundY, groundY + wallH + 0.2, radius * 1.04);
  }

  _buildTreeAndBushes(cx, groundY, cz, scale = 1.0) {
    const trunkMat = new THREE.MeshToonMaterial({ color: 0x8f5b3a });
    const leafMatA = new THREE.MeshToonMaterial({ color: 0x3ec25c });
    const leafMatB = new THREE.MeshToonMaterial({ color: 0x67de74 });

    const g = new THREE.Group();
    g.position.set(cx, groundY, cz);
    this.scene.add(g);

    const trunkH = 3.2 * scale;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.36 * scale, 0.52 * scale, trunkH, 10), trunkMat);
    trunk.position.y = trunkH * 0.5;
    g.add(trunk);

    const puffs = [
      [0, trunkH + 0.7 * scale, 0, 1.9 * scale, leafMatA],
      [-1.0 * scale, trunkH + 0.2 * scale, 0.6 * scale, 1.35 * scale, leafMatB],
      [1.0 * scale, trunkH + 0.25 * scale, -0.5 * scale, 1.4 * scale, leafMatB]
    ];
    for (const [px, py, pz, pr, mat] of puffs) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(pr, 12, 10), mat);
      m.position.set(px, py, pz);
      g.add(m);
    }

    this._addCylinderCollider(cx, cz, groundY, groundY + trunkH + 1.2 * scale, 0.52 * scale);
  }

  _buildBushCluster(positions, groundY) {
    const bushMatA = new THREE.MeshToonMaterial({ color: 0x3aa350 });
    const bushMatB = new THREE.MeshToonMaterial({ color: 0x6dd668 });
    const geo = new THREE.SphereGeometry(0.65, 10, 8);
    positions.forEach(([x, z, s], idx) => {
      const m = new THREE.Mesh(geo, idx % 2 === 0 ? bushMatA : bushMatB);
      m.position.set(x, groundY + 0.42 * s, z);
      m.scale.set(1.2 * s, 0.9 * s, 1.2 * s);
      this.scene.add(m);
    });
  }

  _buildRock(cx, groundY, cz, r = 1.6, seed = 1.0) {
    const mat = new THREE.MeshToonMaterial({ color: 0x93a2b8, flatShading: true });
    const geo = this._createCraggyRockGeo(r, 1, 0.85, seed, 0.65, r * 0.9);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(cx, groundY + r * 0.38, cz);
    this.scene.add(mesh);
    this._addEllipsoidCollider(cx, groundY + r * 0.38, cz, r * 0.95, r * 0.78, r * 0.95);
  }

  _buildCloudGazebo(cx, topY, cz) {
    const pillarMat = new THREE.MeshToonMaterial({ color: 0xf4f9ff });
    const archMat = new THREE.MeshToonMaterial({ color: 0x7fd2ff });
    const goldMat = new THREE.MeshToonMaterial({ color: 0xffe066 });

    const g = new THREE.Group();
    g.position.set(cx, topY, cz);
    this.scene.add(g);

    const offsets = [
      [-2.1, -2.1],
      [2.1, -2.1],
      [-2.1, 2.1],
      [2.1, 2.1]
    ];
    for (const [ox, oz] of offsets) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 3.0, 10), pillarMat);
      p.position.set(ox, 1.45, oz);
      g.add(p);
      this._addCylinderCollider(cx + ox, cz + oz, topY, topY + 2.95, 0.3);
    }

    const roof = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.6, 0.34, 8), archMat);
    roof.position.y = 3.05;
    g.add(roof);

    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(2.6, 14, 9, 0, Math.PI * 2, 0, Math.PI * 0.5),
      archMat
    );
    dome.position.y = 3.2;
    g.add(dome);

    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.35, 0), goldMat);
    star.position.y = 5.95;
    g.add(star);

    this._addCylinderCollider(cx, cz, topY + 2.9, topY + 3.4, 3.5);
  }

  _buildLantern(cx, topY, cz) {
    const postMat = new THREE.MeshToonMaterial({ color: 0xfff8f0 });
    const glowMat = new THREE.MeshBasicMaterial({ color: 0xfff199 });
    const capMat = new THREE.MeshToonMaterial({ color: 0xff8fbd });

    const g = new THREE.Group();
    g.position.set(cx, topY, cz);
    this.scene.add(g);

    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 2.2, 10), postMat);
    post.position.y = 1.05;
    g.add(post);

    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), glowMat);
    lamp.position.y = 2.35;
    g.add(lamp);

    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.45, 8), capMat);
    cap.position.y = 2.82;
    g.add(cap);

    this._addCylinderCollider(cx, cz, topY, topY + 2.7, 0.28);
  }

  _buildStage() {
    const mainGroundY = 1.2;
    this._buildFloatingIsland(0, 0, 0, 16.5, mainGroundY);

    const flowerColors = [0xff5c97, 0xffcf33, 0xffffff, 0x4ec3ff];
    const flowerGeo = new THREE.SphereGeometry(0.14, 8, 6);
    for (let i = 0; i < 24; i++) {
      const ang = i * 2.399;
      const dist = 3.5 + (i % 6) * 2.1;
      const fx = Math.cos(ang) * dist;
      const fz = Math.sin(ang) * dist;
      const fm = new THREE.Mesh(flowerGeo, new THREE.MeshBasicMaterial({ color: flowerColors[i % flowerColors.length] }));
      fm.position.set(fx, mainGroundY + 0.08, fz);
      fm.scale.set(1.2, 0.55, 1.2);
      this.scene.add(fm);
    }

    this._buildPastelHouse(-8.4, mainGroundY, -6.4, 0, 0xe4d5a3, 0x52a8f7, true);
    this._buildRock(11.4, mainGroundY, 4.6, 1.75, 2.5);
    this._buildTreeAndBushes(8.8, mainGroundY, -7.8, 1.2);
    this._buildBushCluster(
      [
        [-11.8, -8.8, 1.15],
        [-10.6, -9.8, 0.95],
        [10.2, -9.2, 1.1],
        [7.4, -9.4, 0.95],
        [-9.2, 8.8, 1.1],
        [11.0, 2.6, 0.95]
      ],
      mainGroundY
    );

    this._buildCloudPad(-19.5, 1.6, 2.0, 3.8, 1.5, 3.6);
    const westGroundY = 3.5;
    this._buildFloatingIsland(-31.0, 2.3, -5.0, 7.6, westGroundY - 2.3);
    this._buildDomeHouse(-32.2, westGroundY, -6.2, 1.85, 2.2, 0xe5bac4, 0xbfa3ff);
    this._buildBushCluster(
      [
        [-34.6, -8.8, 1.05],
        [-28.2, -1.8, 0.95]
      ],
      westGroundY
    );

    this._buildCloudPad(19.5, 1.8, -1.5, 3.8, 1.5, 3.6);
    const eastGroundY = 3.4;
    this._buildFloatingIsland(30.0, 2.2, 4.0, 7.6, eastGroundY - 2.2);
    this._buildPastelHouse(29.8, eastGroundY, 4.2, -Math.PI * 0.5, 0xdcc2aa, 0xff94bd, true);

    this._buildCloudPad(-2.5, 2.2, -19.5, 3.7, 1.5, 3.5);
    this._buildCloudPad(2.0, 3.0, -29.0, 7.5, 2.2, 6.5);
    this._buildCloudGazebo(2.0, 5.2, -29.0);

    this._buildCloudPad(3.5, 1.3, 18.2, 3.5, 1.4, 3.4);
    this._buildCloudPad(8.0, 1.6, 26.5, 6.2, 1.9, 5.8);
    this._buildLantern(6.8, 3.5, 25.4);
    this._buildBushCluster(
      [
        [9.8, 28.2, 1.15],
        [5.8, 28.4, 0.95]
      ],
      3.5
    );

    this.hidingSpots = [
      { name: 'おうちのうら', pos: new THREE.Vector3(-11.4, mainGroundY + 0.6, -9.4), yaw: 0.7 },
      { name: 'おうちのやね', pos: new THREE.Vector3(-8.4, mainGroundY + 2.82 + 0.6, -6.4), yaw: 0.2 },
      { name: 'いわのかげ', pos: new THREE.Vector3(13.2, mainGroundY + 0.6, 6.4), yaw: -0.9 },
      { name: 'きのした', pos: new THREE.Vector3(9.6, mainGroundY + 0.6, -9.8), yaw: -0.4 },
      { name: 'にしのくも', pos: new THREE.Vector3(-21.2, 3.1 + 0.6, 2.2), yaw: 1.2 },
      { name: 'にしじまのドームうら', pos: new THREE.Vector3(-34.6, westGroundY + 0.6, -9.0), yaw: 0.9 },
      { name: 'ひがしじまのおうちよこ', pos: new THREE.Vector3(33.3, eastGroundY + 0.6, 6.6), yaw: -1.1 },
      { name: 'ひがしじまのやね', pos: new THREE.Vector3(29.8, eastGroundY + 2.82 + 0.6, 4.2), yaw: -1.5 },
      { name: 'きたのくもアーチ', pos: new THREE.Vector3(2.0, 5.2 + 0.6, -29.0), yaw: 0.0 },
      { name: 'みなみのくもランタン', pos: new THREE.Vector3(9.2, 3.5 + 0.6, 28.0), yaw: -2.4 }
    ];
  }

  _createPickupGlowTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    grad.addColorStop(0.0, 'rgba(205, 250, 255, 0.95)');
    grad.addColorStop(0.45, 'rgba(84, 218, 255, 0.48)');
    grad.addColorStop(1.0, 'rgba(84, 218, 255, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  _createSunglassesPickupMesh(glowMat) {
    const root = new THREE.Group();
    const spinGroup = new THREE.Group();
    root.add(spinGroup);

    const frameMat = new THREE.MeshBasicMaterial({ color: 0x162238 });
    const lensMat = new THREE.MeshBasicMaterial({ color: 0x47ddff });
    const glareMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.65 });
    const rimMat = new THREE.MeshBasicMaterial({ color: 0x99f2ff });

    const lensShape = new THREE.Shape();
    const lw = 0.22;
    const lh = 0.15;
    const r = 0.055;
    lensShape.moveTo(-lw + r, -lh);
    lensShape.lineTo(lw - r, -lh);
    lensShape.quadraticCurveTo(lw, -lh, lw, -lh + r);
    lensShape.lineTo(lw, lh - r);
    lensShape.quadraticCurveTo(lw, lh, lw - r, lh);
    lensShape.lineTo(-lw + r, lh);
    lensShape.quadraticCurveTo(-lw, lh, -lw, lh - r);
    lensShape.lineTo(-lw, -lh + r);
    lensShape.quadraticCurveTo(-lw, -lh, -lw + r, -lh);

    const frameGeo = new THREE.ExtrudeGeometry(lensShape, {
      depth: 0.05,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.028,
      bevelSegments: 2,
      curveSegments: 8
    });
    frameGeo.center();

    const lensGeo = new THREE.PlaneGeometry(lw * 1.82, lh * 1.76);
    const glareGeo = new THREE.PlaneGeometry(0.11, 0.04);

    for (const side of [-1, 1]) {
      const pivot = new THREE.Group();
      pivot.position.set(side * 0.27, 0, 0);
      pivot.rotation.y = side * 0.12;

      const frame = new THREE.Mesh(frameGeo, frameMat);
      pivot.add(frame);

      for (const zDir of [1, -1]) {
        const lens = new THREE.Mesh(lensGeo, lensMat);
        lens.position.z = zDir * 0.052;
        if (zDir < 0) lens.rotation.y = Math.PI;
        pivot.add(lens);

        const glare = new THREE.Mesh(glareGeo, glareMat);
        glare.position.set(-0.07 * zDir, 0.05, zDir * 0.056);
        glare.rotation.z = 0.55;
        if (zDir < 0) glare.rotation.y = Math.PI;
        pivot.add(glare);
      }

      spinGroup.add(pivot);
    }

    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.055, 0.06), frameMat);
    bridge.position.set(0, 0.04, 0);
    spinGroup.add(bridge);

    // 周囲を回る小さな光リング
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.032, 8, 24), rimMat);
    ring.rotation.x = Math.PI * 0.45;
    spinGroup.add(ring);

    const glow = new THREE.Sprite(glowMat);
    glow.scale.set(2.3, 2.3, 1);
    root.add(glow);

    return { root, spinGroup };
  }

  _buildSunglassesPickups() {
    const glowMat = new THREE.SpriteMaterial({
      map: this._createPickupGlowTexture(),
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    const pickupSpots = [
      new THREE.Vector3(-4.8, 1.2 + 0.85, 5.2),
      new THREE.Vector3(5.8, 1.2 + 0.85, -5.8),
      new THREE.Vector3(-7.6, 1.2 + 0.85, -1.2),
      new THREE.Vector3(-19.5, 3.1 + 0.85, 2.0),
      new THREE.Vector3(-28.6, 3.5 + 0.85, -3.2),
      new THREE.Vector3(19.5, 3.3 + 0.85, -1.5),
      new THREE.Vector3(26.8, 3.4 + 0.85, 3.8),
      new THREE.Vector3(2.0, 5.2 + 0.85, -25.4),
      new THREE.Vector3(8.0, 3.5 + 0.85, 23.6)
    ];

    pickupSpots.forEach((pos, idx) => {
      const { root, spinGroup } = this._createSunglassesPickupMesh(glowMat);
      root.position.copy(pos);
      this.scene.add(root);
      this.sunglassesPickups.push({
        group: root,
        spinGroup,
        basePos: pos.clone(),
        phase: idx * 0.72,
        active: true,
        respawnTimer: 0
      });
    });
  }

  _resetSunglassesPickups() {
    for (const item of this.sunglassesPickups) {
      item.active = true;
      item.respawnTimer = 0;
      item.group.position.copy(item.basePos);
      item.group.scale.setScalar(1.0);
      item.group.visible = true;
    }
  }

  _buildLeaderboardBoard() {
    this.boardCanvas = document.createElement('canvas');
    this.boardCanvas.width = 512;
    this.boardCanvas.height = 384;
    this.boardCtx = this.boardCanvas.getContext('2d');
    this.boardTex = new THREE.CanvasTexture(this.boardCanvas);
    this.boardTex.encoding = THREE.sRGBEncoding;

    const boardGroup = new THREE.Group();
    boardGroup.position.set(0, 1.2, -3.2);
    boardGroup.scale.setScalar(0.76);
    this.scene.add(boardGroup);

    const frameMat = new THREE.MeshToonMaterial({ color: 0x4cc9eb });
    const creamMat = new THREE.MeshToonMaterial({ color: 0xf4fdff });
    const postGeo = new THREE.CylinderGeometry(0.16, 0.19, 3.6, 12);

    const postL = new THREE.Mesh(postGeo, frameMat);
    postL.position.set(-1.75, 1.8, 0);
    boardGroup.add(postL);
    const postR = new THREE.Mesh(postGeo, frameMat);
    postR.position.set(1.75, 1.8, 0);
    boardGroup.add(postR);

    const capGeo = new THREE.SphereGeometry(0.24, 12, 10);
    const capMat = new THREE.MeshToonMaterial({ color: 0xffe066 });
    const capL = new THREE.Mesh(capGeo, capMat);
    capL.position.set(-1.75, 3.72, 0);
    boardGroup.add(capL);
    const capR = new THREE.Mesh(capGeo, capMat);
    capR.position.set(1.75, 3.72, 0);
    boardGroup.add(capR);

    const frame = new THREE.Mesh(new THREE.BoxGeometry(4.55, 3.25, 0.24), frameMat);
    frame.position.set(0, 2.55, 0);
    boardGroup.add(frame);

    const innerFrame = new THREE.Mesh(new THREE.BoxGeometry(4.28, 3.0, 0.25), creamMat);
    innerFrame.position.set(0, 2.55, 0.01);
    boardGroup.add(innerFrame);

    const starOrnament = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.3, 0),
      new THREE.MeshToonMaterial({ color: 0xffd43b })
    );
    starOrnament.position.set(0, 4.38, 0.24);
    starOrnament.rotation.z = Math.PI / 4;
    boardGroup.add(starOrnament);

    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(4.0, 2.75),
      new THREE.MeshBasicMaterial({ map: this.boardTex })
    );
    face.position.set(0, 2.55, 0.15);
    boardGroup.add(face);

    this._addBoxCollider(0, 1.2 + 1.8, -3.2, 3.4, 3.6, 0.45);
  }

  _drawLeaderboardTexture(latestCount = null) {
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

    const drawStar = (cx, cy, outerR, innerR, color) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 === 0 ? outerR : innerR;
        const ang = -Math.PI / 2 + (i * Math.PI) / 5;
        const px = cx + Math.cos(ang) * rad;
        const py = cy + Math.sin(ang) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    };

    const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
    bgGrad.addColorStop(0, '#eefcff');
    bgGrad.addColorStop(1, '#fff9f2');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = 'rgba(110, 215, 248, 0.22)';
    for (let dy = 24; dy < h; dy += 36) {
      for (let dx = 24; dx < w; dx += 36) {
        ctx.beginPath();
        ctx.arc(dx + ((dy / 36) % 2) * 18, dy, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    roundRectPath(12, 12, w - 24, h - 24, 24);
    ctx.strokeStyle = '#73dcf5';
    ctx.lineWidth = 8;
    ctx.stroke();

    const headGrad = ctx.createLinearGradient(28, 24, w - 28, 24);
    headGrad.addColorStop(0, '#2bb8e8');
    headGrad.addColorStop(0.5, '#59d2f7');
    headGrad.addColorStop(1, '#84b9ff');
    roundRectPath(30, 24, w - 60, 62, 20);
    ctx.fillStyle = headGrad;
    ctx.fill();

    drawStar(64, 55, 14, 6.5, '#ffe875');
    drawStar(w - 64, 55, 14, 6.5, '#ffe875');

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 24px "M PLUS Rounded 1c", "Hiragino Maru Gothic ProN", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('KAKURENBO TOP 3', w * 0.5, 56);

    const rankColors = ['#f5b427', '#8aa0b8', '#d48653'];
    const rankBgColors = ['#fff5cc', '#eef4fb', '#fff0e6'];
    const rankLabels = ['1st', '2nd', '3rd'];
    let matchedHighlight = false;

    for (let i = 0; i < 3; i++) {
      const y = 132 + i * 78;
      const val = this.bestCounts[i];
      const isLatest = latestCount !== null && !matchedHighlight && typeof val === 'number' && val === latestCount;
      if (isLatest) matchedHighlight = true;

      roundRectPath(38, y - 28, w - 76, 62, 18);
      ctx.fillStyle = isLatest ? '#fff0ba' : '#ffffff';
      ctx.fill();
      ctx.strokeStyle = isLatest ? '#f5b427' : '#d2f1fa';
      ctx.lineWidth = isLatest ? 4 : 2.5;
      ctx.stroke();

      ctx.fillStyle = rankBgColors[i];
      ctx.beginPath();
      ctx.arc(74, y + 3, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = rankColors[i];
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.fillStyle = rankColors[i];
      ctx.font = '900 21px "M PLUS Rounded 1c", "Hiragino Maru Gothic ProN", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(rankLabels[i], 74, y + 4);

      if (isLatest) {
        drawStar(114, y + 3, 10, 4.8, '#2bb8e8');
      }

      ctx.fillStyle = typeof val === 'number' ? '#2c435c' : '#a3bac9';
      ctx.font = '900 30px "M PLUS Rounded 1c", "Hiragino Maru Gothic ProN", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(typeof val === 'number' ? `${val} 回` : '--- 回', w - 60, y + 4);
    }

    this.boardTex.needsUpdate = true;
  }

  _createHiddenMaimai() {
    this.hiddenMaimai = new TransparentMaimaiBuddy(this.hidingSpots[0].pos);
    this.scene.add(this.hiddenMaimai.group);
    this.scene.add(this.hiddenMaimai.dropShadow);
    this.hiddenMaimaiMaterials = [];
    this.hiddenMaimai.group.traverse((obj) => {
      if (obj.material && typeof obj.material.opacity === 'number') {
        this.hiddenMaimaiMaterials.push({
          mat: obj.material,
          baseOpacity: obj.material.opacity
        });
      }
    });
    if (this.hiddenMaimai.dropShadow && this.hiddenMaimai.dropShadow.material) {
      this.hiddenMaimaiMaterials.push({
        mat: this.hiddenMaimai.dropShadow.material,
        baseOpacity: this.hiddenMaimai.dropShadow.material.opacity
      });
    }
  }

  _applyHiddenMaimaiAlpha(alpha) {
    const a = THREE.MathUtils.clamp(alpha, 0, 1);
    for (const item of this.hiddenMaimaiMaterials) {
      item.mat.opacity = item.baseOpacity * a;
    }
  }

  _pickRandomSpotIndex(excludeIndex = -1) {
    if (this.hidingSpots.length <= 1) return 0;
    const candidates = [];
    for (let i = 0; i < this.hidingSpots.length; i++) {
      if (i !== excludeIndex) candidates.push(i);
    }
    return candidates[Math.floor(Math.random() * candidates.length)];
  }

  _placeHiddenMaimaiAtSpot(idx) {
    this.currentSpotIndex = idx;
    const spot = this.hidingSpots[idx];
    this.hiddenMaimai.anchorPos.copy(spot.pos);
    this.hiddenMaimai.baseYaw = spot.yaw;
    this.hiddenMaimai.facingYaw = spot.yaw;
    this.hiddenMaimai.group.position.copy(spot.pos);
    this.hiddenMaimai.dropShadow.position.set(
      spot.pos.x,
      spot.pos.y - this.hiddenMaimai.radius + 0.04,
      spot.pos.z
    );
    this.hiddenMaimai.exprTimer = 0;
    this.hiddenMaimai.setExpression('normal');
    this.fadeAlpha = 1.0;
    this._applyHiddenMaimaiAlpha(1.0);
  }

  prepareTimeSelection(player) {
    this.runState = 'selecting';
    this.stateTimer = 0;
    this.timeLeft = this.duration;
    this.foundCount = 0;
    this.sunglassesGauge = 0.0;
    this.sunglassesOn = false;
    this.bubbleVisible = false;
    this.bubbleText = '';
    this.hiddenMaimai.group.visible = false;
    this.hiddenMaimai.dropShadow.visible = false;
    this._resetSunglassesPickups();
    this._drawLeaderboardTexture(null);

    player.facingYaw = 0;
    player.resetTo(this.startPos);
    player.safeFallbackPos.copy(this.startPos);
    player.safeCloud = null;

    this.camYaw = 0;
    this.camPitch = 0.34;
    this.setTimeOfDay('day');
  }

  startNewRun(player, timeOfDay = null) {
    if (timeOfDay) {
      this.setTimeOfDay(timeOfDay);
    }
    this.runState = 'countdown';
    this.stateTimer = 0;
    this.countdownStep = 3;

    this.timeLeft = this.duration;
    this.foundCount = 0;
    this.isNewRecord = false;

    this.sunglassesGauge = 0.0;
    this.sunglassesOn = false;
    this._resetSunglassesPickups();

    this.hiddenState = 'hiding';
    this.foundAnimTimer = 0;
    this.timeSinceLastFind = 0;
    this.hintTimer = 0;
    this.bubbleVisible = false;
    this.bubbleText = '';

    const firstIdx = this._pickRandomSpotIndex(-1);
    this._placeHiddenMaimaiAtSpot(firstIdx);
    this.hiddenMaimai.group.visible = false;
    this.hiddenMaimai.dropShadow.visible = false;

    this._drawLeaderboardTexture(null);

    player.facingYaw = 0;
    player.resetTo(this.startPos);
    player.safeFallbackPos.copy(this.startPos);
    player.safeCloud = null;

    this.camYaw = 0;
    this.camPitch = 0.34;
  }

  toggleSunglasses(sound) {
    return false;
  }

  _resolveCollisions(player, wasGrounded, sound) {
    const pos = player.position;
    const vel = player.velocity;
    const radius = player.radius;
    let hitGround = false;
    let hardLandingVn = 0;

    for (const col of this.staticColliders) {
      if (col.kind === 'cylinder') {
        if (pos.y + radius <= col.yMin || pos.y - radius >= col.yMax) continue;
        const dx = pos.x - col.x;
        const dz = pos.z - col.z;
        const horizDist = Math.hypot(dx, dz);
        if (horizDist >= col.r + radius) continue;

        if (pos.y >= col.yMax - 0.85 && vel.y <= 3.5 && horizDist < col.r + radius * 0.88) {
          const penY = col.yMax + radius - pos.y;
          if (penY >= 0) {
            pos.y = col.yMax + radius;
            if (vel.y < hardLandingVn) hardLandingVn = vel.y;
            if (vel.y < 0) vel.y = 0;
            hitGround = true;
            continue;
          }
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
      } else if (col.kind === 'box') {
        const qx = THREE.MathUtils.clamp(pos.x, col.minX, col.maxX);
        const qy = THREE.MathUtils.clamp(pos.y, col.minY, col.maxY);
        const qz = THREE.MathUtils.clamp(pos.z, col.minZ, col.maxZ);
        const dx = pos.x - qx;
        const dy = pos.y - qy;
        const dz = pos.z - qz;
        const distSq = dx * dx + dy * dy + dz * dz;
        if (distSq >= radius * radius) continue;

        let nx = 0;
        let ny = 0;
        let nz = 0;
        let pen = 0;

        if (distSq > 0.000001) {
          const dist = Math.sqrt(distSq);
          nx = dx / dist;
          ny = dy / dist;
          nz = dz / dist;
          pen = radius - dist;
        } else {
          const dLeft = pos.x - col.minX;
          const dRight = col.maxX - pos.x;
          const dBottom = pos.y - col.minY;
          const dTop = col.maxY - pos.y;
          const dBack = pos.z - col.minZ;
          const dFront = col.maxZ - pos.z;
          const minOverlap = Math.min(dLeft, dRight, dBottom, dTop, dBack, dFront);
          if (minOverlap === dTop) { ny = 1; pen = radius + dTop; }
          else if (minOverlap === dBottom) { ny = -1; pen = radius + dBottom; }
          else if (minOverlap === dLeft) { nx = -1; pen = radius + dLeft; }
          else if (minOverlap === dRight) { nx = 1; pen = radius + dRight; }
          else if (minOverlap === dBack) { nz = -1; pen = radius + dBack; }
          else { nz = 1; pen = radius + dFront; }
        }

        if (pen > 0) {
          pos.x += nx * pen;
          pos.y += ny * pen;
          pos.z += nz * pen;
          const vn = vel.x * nx + vel.y * ny + vel.z * nz;
          if (vn < 0) {
            if (ny > 0.45 && vn < hardLandingVn) hardLandingVn = vn;
            vel.x -= nx * vn;
            vel.y -= ny * vn;
            vel.z -= nz * vn;
          }
          if (ny > 0.45) hitGround = true;
        }
      } else if (col.kind === 'ellipsoid') {
        const dx = pos.x - col.cx;
        const dy = pos.y - col.cy;
        const dz = pos.z - col.cz;
        const maxR = Math.max(col.rx, col.ry, col.rz) + radius;
        if (dx * dx + dy * dy + dz * dz > maxR * maxR) continue;

        const k0 = Math.sqrt(
          (dx / col.rx) * (dx / col.rx) +
          (dy / col.ry) * (dy / col.ry) +
          (dz / col.rz) * (dz / col.rz)
        );
        if (k0 < 0.0001) continue;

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
        if (pen > 0) {
          pos.x += nx * pen;
          pos.y += ny * pen;
          pos.z += nz * pen;
          const vn = vel.x * nx + vel.y * ny + vel.z * nz;
          if (vn < 0) {
            if (ny > 0.45 && vn < hardLandingVn) hardLandingVn = vn;
            vel.x -= nx * vn;
            vel.y -= ny * vn;
            vel.z -= nz * vn;
          }
          if (ny > 0.45) hitGround = true;
        }
      }
    }

    if (hitGround) {
      player.isGrounded = true;
      player.airJumpsLeft = player.getMaxAirJumps();
      if (!wasGrounded && hardLandingVn < -4.5) {
        player.triggerSquash(0.66);
        player.setExpression('land', 0.25);
        if (sound) sound.playLand();
      }
    }

    if (this.sunglassesOn && this.hiddenState === 'hiding' && this.runState === 'playing') {
      const touched = this.hiddenMaimai.resolveCollision(pos, vel, radius, true);
      if (touched) {
        return true;
      }
      const dist = pos.distanceTo(this.hiddenMaimai.group.position);
      if (dist <= radius + this.hiddenMaimai.radius + 0.35) {
        return true;
      }
    }
    return false;
  }

  _updatePickups(dt, playerPos, playerRadius, canPick, sound) {
    let picked = false;
    const hitDist = playerRadius + 0.92;
    const hitDistSq = hitDist * hitDist;

    for (const item of this.sunglassesPickups) {
      if (!item.active) {
        if (canPick) {
          item.respawnTimer -= dt;
          if (item.respawnTimer <= 0) {
            item.active = true;
            item.group.visible = true;
            item.group.scale.setScalar(1.0);
          }
        }
        continue;
      }

      item.group.visible = true;
      const bob = Math.sin(this.time * 2.8 + item.phase) * 0.16;
      item.group.position.set(item.basePos.x, item.basePos.y + bob, item.basePos.z);
      item.spinGroup.rotation.y = this.time * 2.2 + item.phase;

      if (canPick && playerPos) {
        const dx = playerPos.x - item.basePos.x;
        const dy = playerPos.y - (item.basePos.y + bob);
        const dz = playerPos.z - item.basePos.z;
        if (dx * dx + dy * dy + dz * dz <= hitDistSq) {
          item.active = false;
          item.respawnTimer = this.pickupRespawnDuration;
          item.group.visible = false;
          this.sunglassesOn = true;
          this.sunglassesGauge = this.sunglassesMax;
          picked = true;
          if (sound) sound.playSunglassesToggle(true);
        }
      }
    }

    return picked;
  }

  getShadowGroundInfo(px, py, pz) {
    let bestY = null;
    for (const col of this.staticColliders) {
      if (col.kind === 'cylinder') {
        if (Math.hypot(px - col.x, pz - col.z) <= col.r + 0.2 && col.yMax <= py + 0.35) {
          if (bestY === null || col.yMax > bestY) bestY = col.yMax;
        }
      } else if (col.kind === 'box') {
        if (
          px >= col.minX - 0.2 &&
          px <= col.maxX + 0.2 &&
          pz >= col.minZ - 0.2 &&
          pz <= col.maxZ + 0.2 &&
          col.maxY <= py + 0.35
        ) {
          if (bestY === null || col.maxY > bestY) bestY = col.maxY;
        }
      } else if (col.kind === 'ellipsoid') {
        const nx = (px - col.cx) / col.rx;
        const nz = (pz - col.cz) / col.rz;
        const sq = nx * nx + nz * nz;
        if (sq < 0.98) {
          const sy = col.cy + col.ry * Math.sqrt(1 - sq);
          if (sy <= py + 0.35 && (bestY === null || sy > bestY)) {
            bestY = sy;
          }
        }
      }
    }
    if (bestY === null) return null;
    return { y: bestY, normal: this._tmpNormal };
  }

  getMaimaiBubbleInfo() {
    if (!this.bubbleVisible || !this.bubbleText) {
      return { visible: false, text: '', position: null };
    }
    const gp = this.hiddenMaimai.group.position;
    this._tmpBubblePos.set(gp.x, gp.y + this.hiddenMaimai.radius + 0.35, gp.z);
    return {
      visible: true,
      text: this.bubbleText,
      position: this._tmpBubblePos
    };
  }

  update(dt, player, controls, physics, sound) {
    this.time += dt;
    this.starUniforms.uTime.value = this.time;

    for (const bc of this.bgClouds) {
      bc.group.position.y = bc.baseY + Math.sin(this.time * 0.8 + bc.phase) * 0.45;
    }

    let countdownText = '';
    let justFinished = false;
    let autoSunglassesOff = false;
    let pickedSunglasses = false;
    let fellOut = false;

    if (this.runState === 'selecting') {
      controls.consumeJump();
      controls.consumeJumpRelease();
      this._updatePickups(dt, player.position, player.radius, false, null);
      const shadowInfo = this.getShadowGroundInfo(player.position.x, player.position.y, player.position.z);
      player.updateVisuals(dt, shadowInfo);

      return {
        runState: this.runState,
        countdownText: '',
        timeLeft: this.timeLeft,
        foundCount: this.foundCount,
        sunglassesOn: false,
        gaugeRatio: 0,
        autoSunglassesOff: false,
        pickedSunglasses: false,
        justFinished: false,
        isNewRecord: false,
        fellOut: false
      };
    }

    if (this.runState === 'countdown') {
      this.stateTimer += dt;
      this._updatePickups(dt, player.position, player.radius, false, null);

      if (this.stateTimer < 1.0) {
        if (this.countdownStep === 3) {
          this.countdownStep = 2;
          if (sound) sound.playRaceCountdown(false);
        }
        countdownText = '3';
      } else if (this.stateTimer < 2.0) {
        if (this.countdownStep === 2) {
          this.countdownStep = 1;
          if (sound) sound.playRaceCountdown(false);
        }
        countdownText = '2';
      } else if (this.stateTimer < 3.0) {
        if (this.countdownStep === 1) {
          this.countdownStep = 0;
          if (sound) sound.playRaceCountdown(false);
        }
        countdownText = '1';
      } else {
        this.runState = 'playing';
        this.stateTimer = 0;
        countdownText = 'START!';
        if (sound) sound.playRaceCountdown(true);
      }

      controls.consumeJump();
      controls.consumeJumpRelease();
      const shadowInfo = this.getShadowGroundInfo(player.position.x, player.position.y, player.position.z);
      player.updateVisuals(dt, shadowInfo);

      return {
        runState: this.runState,
        countdownText,
        timeLeft: this.timeLeft,
        foundCount: this.foundCount,
        sunglassesOn: this.sunglassesOn,
        gaugeRatio: 0,
        autoSunglassesOff: false,
        pickedSunglasses: false,
        justFinished: false,
        isNewRecord: false,
        fellOut: false
      };
    }

    if (this.runState === 'playing') {
      this.stateTimer += dt;
      if (this.stateTimer < 0.85) {
        countdownText = 'START!';
      }

      this.timeLeft = Math.max(0, this.timeLeft - dt);

      // 効果時間（5秒）のカウントダウン
      if (this.sunglassesOn) {
        this.sunglassesGauge = Math.max(0, this.sunglassesGauge - dt);
        if (this.sunglassesGauge <= 0) {
          this.sunglassesGauge = 0;
          this.sunglassesOn = false;
          autoSunglassesOff = true;
          if (sound) sound.playSunglassesToggle(false);
        }
      }

      // プレイヤー移動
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
        this.camYaw,
        dt,
        sound,
        () => {},
        false,
        { enabled: false, isJumpHolding, jumpReleased }
      );

      const wasGrounded = player.isGrounded;
      player.isGrounded = false;
      player.groundCloud = null;

      pickedSunglasses = this._updatePickups(dt, player.position, player.radius, true, sound);
      const foundNow = this._resolveCollisions(player, wasGrounded, sound);

      if (player.position.y < -15.0) {
        fellOut = true;
        player.resetTo(this.startPos);
        if (sound) sound.playRespawn();
      }

      // 隠れまいまいの更新・発見・30秒ヒント
      if (foundNow && this.hiddenState === 'hiding') {
        this.foundCount += 1;
        this.hiddenState = 'found_fade';
        this.foundAnimTimer = 0;
        this.timeSinceLastFind = 0;
        this.hintTimer = 0;
        this.bubbleText = '見つかったぁ！';
        this.bubbleVisible = true;
        this.hiddenMaimai.setExpression('happy', 1.2);
        player.setExpression('happy', 0.9);
        if (sound) sound.playHideSeekFound();
      }

      if (this.hiddenState === 'found_fade') {
        this.foundAnimTimer += dt;
        const p = Math.min(1, this.foundAnimTimer / this.foundFadeDuration);
        const hopOffset = Math.sin(p * Math.PI) * 1.65;
        this.fadeAlpha = Math.max(0, 1.0 - p);

        const lookYaw = Math.atan2(
          player.position.x - this.hiddenMaimai.anchorPos.x,
          player.position.z - this.hiddenMaimai.anchorPos.z
        );
        this.hiddenMaimai.facingYaw = lookYaw;
        this.hiddenMaimai.group.rotation.y = lookYaw;
        this.hiddenMaimai.squashY = 1.0 + Math.sin(p * Math.PI * 2) * 0.16;
        const xzScale = 1 / Math.sqrt(this.hiddenMaimai.squashY);
        this.hiddenMaimai.bodyPivot.scale.set(xzScale, this.hiddenMaimai.squashY, xzScale);
        this.hiddenMaimai.group.position.set(
          this.hiddenMaimai.anchorPos.x,
          this.hiddenMaimai.anchorPos.y + hopOffset,
          this.hiddenMaimai.anchorPos.z
        );

        this.hiddenMaimai.group.visible = this.sunglassesOn && this.fadeAlpha > 0.01;
        this.hiddenMaimai.dropShadow.visible = this.sunglassesOn && this.fadeAlpha > 0.01;
        this._applyHiddenMaimaiAlpha(this.fadeAlpha);

        if (this.foundAnimTimer >= this.foundFadeDuration) {
          const nextIdx = this._pickRandomSpotIndex(this.currentSpotIndex);
          this._placeHiddenMaimaiAtSpot(nextIdx);
          this.hiddenState = 'hiding';
          this.bubbleVisible = false;
          this.bubbleText = '';
          this.hiddenMaimai.group.visible = this.sunglassesOn;
          this.hiddenMaimai.dropShadow.visible = this.sunglassesOn;
        }
      } else {
        this.timeSinceLastFind += dt;
        if (this.hintTimer > 0) {
          this.hintTimer -= dt;
          if (this.hintTimer <= 0) {
            this.hintTimer = 0;
            this.bubbleVisible = false;
            this.bubbleText = '';
          }
        } else if (this.timeSinceLastFind >= 30.0) {
          this.timeSinceLastFind = 0;
          this.hintTimer = 5.0;
          this.bubbleText = 'ここだよー';
          this.bubbleVisible = true;
          if (sound) sound.playHideSeekHint();
        }

        this.hiddenMaimai.update(this.time, dt, player.position, this.sunglassesOn);
      }

      if (this.timeLeft <= 0) {
        this.timeLeft = 0;
        this.runState = 'finished';
        this.stateTimer = 0;
        if (this.sunglassesOn) {
          this.sunglassesOn = false;
          autoSunglassesOff = true;
        }
        this.sunglassesGauge = 0;
        this.bubbleVisible = false;
        this.bubbleText = '';
        this.hiddenMaimai.group.visible = false;
        this.hiddenMaimai.dropShadow.visible = false;

        this.isNewRecord = this._recordResult(this.foundCount);
        this._drawLeaderboardTexture(this.foundCount);
        justFinished = true;
        if (sound) sound.playRaceFinish(this.foundCount > 0 ? 1 : 4);
      }
    } else if (this.runState === 'finished') {
      this.stateTimer += dt;
      this._updatePickups(dt, player.position, player.radius, false, null);
      controls.consumeJump();
      controls.consumeJumpRelease();
      player.velocity.x *= Math.exp(-6 * dt);
      player.velocity.z *= Math.exp(-6 * dt);
      player.velocity.y = Math.max(player.velocity.y - 32.0 * dt, -24);
      player.position.addScaledVector(player.velocity, dt);
      const wasGrounded = player.isGrounded;
      player.isGrounded = false;
      this._resolveCollisions(player, wasGrounded, sound);
    }

    const shadowInfo = this.getShadowGroundInfo(player.position.x, player.position.y, player.position.z);
    player.updateVisuals(dt, shadowInfo);

    return {
      runState: this.runState,
      countdownText,
      timeLeft: this.timeLeft,
      foundCount: this.foundCount,
      sunglassesOn: this.sunglassesOn,
      gaugeRatio: this.sunglassesGauge / this.sunglassesMax,
      autoSunglassesOff,
      pickedSunglasses,
      justFinished,
      isNewRecord: this.isNewRecord,
      fellOut
    };
  }

  updateCamera(camera, lookTarget, player, dt) {
    this._tmpCamTarget.set(player.position.x, player.position.y + 0.9, player.position.z);
    if (dt >= 1.0) {
      lookTarget.copy(this._tmpCamTarget);
    } else {
      lookTarget.lerp(this._tmpCamTarget, Math.min(1, dt * 10));
    }

    const horizDist = Math.cos(this.camPitch) * this.camDist;
    const vertDist = Math.sin(this.camPitch) * this.camDist;

    const camX = lookTarget.x + Math.sin(this.camYaw) * horizDist;
    const camY = lookTarget.y + vertDist;
    const camZ = lookTarget.z + Math.cos(this.camYaw) * horizDist;

    camera.position.set(camX, camY, camZ);
    camera.lookAt(lookTarget);
    this.skyDome.position.copy(camera.position);
    this.nightFollowGroup.position.copy(camera.position);
  }
}