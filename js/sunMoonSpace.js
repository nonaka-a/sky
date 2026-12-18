class SunMoonSpace {
  constructor(initialNight = false) {
    this.scene = new THREE.Scene();
    this.time = 0;

    this.isNight = !!initialNight;
    this.nightRatio = this.isNight ? 1.0 : 0.0;

    this.cloudRadius = 14.5;
    this.doorZ = 12.6;
    this.openAmount = 0;
    this.doorOpenAngle = Math.PI * 0.58;
    this.doorFadeAlpha = 1.0;
    this.doorMaterials = [];

    this.celestialAnchor = new THREE.Vector3(0, 6.4, -18.5);
    this.celestialExitPos = new THREE.Vector3(-120.0, 26.0, -145.0);
    this.celestialEnterPos = new THREE.Vector3(120.0, 32.0, -145.0);

    this.shootingStars = [];
    this.shootingStarTimer = 1.2;
    this.bgClouds = [];

    this.sunBlinkTimer = 2.8;
    this.sunIsBlinking = false;
    this.moonBlinkTimer = 3.2;
    this.moonIsBlinking = false;

    this.swapEvent = {
      active: false,
      timer: 0,
      duration: 5.4,
      toNight: false,
      whooshOutPlayed: false,
      whooshInPlayed: false,
      envApplied: false,
      onComplete: null
    };

    this._tmpCamPos = new THREE.Vector3();
    this._tmpCamLook = new THREE.Vector3();
    this._tmpNormal = new THREE.Vector3(0, 1, 0);

    this._createMeteorTextures();
    this._createSkyAndLights();
    this._createPlatformCloud();
    this._createAmbientClouds();
    this._createReturnDoor();
    this._createSunAndMoon();
    this.syncNightState(this.isNight);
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

  _createSkyAndLights() {
    this.daySkyTop = new THREE.Color(0x37a8ff);
    this.daySkyMid = new THREE.Color(0x9be2ff);
    this.daySkyBot = new THREE.Color(0xe6f8ff);

    this.nightSkyTop = new THREE.Color(0x160a38);
    this.nightSkyMid = new THREE.Color(0x2f1a6b);
    this.nightSkyBot = new THREE.Color(0x502c94);

    this.dayFogColor = new THREE.Color(0xd8f4ff);
    this.nightFogColor = new THREE.Color(0x28175e);

    this.scene.fog = new THREE.Fog(this.dayFogColor.clone(), 95, 270);

    this.dayHemiSky = new THREE.Color(0xffffff);
    this.dayHemiGround = new THREE.Color(0xffd4eb);
    this.nightHemiSky = new THREE.Color(0xd8ccff);
    this.nightHemiGround = new THREE.Color(0x35226e);

    this.hemiLight = new THREE.HemisphereLight(this.dayHemiSky.clone(), this.dayHemiGround.clone(), 0.9);
    this.scene.add(this.hemiLight);

    this.dayDirColor = new THREE.Color(0xfffdf5);
    this.nightDirColor = new THREE.Color(0xffe8c8);
    this.dirLight = new THREE.DirectionalLight(this.dayDirColor.clone(), 0.8);
    this.dirLight.position.set(32, 60, 24);
    this.scene.add(this.dirLight);

    this.skyUniforms = {
      uTop: { value: this.daySkyTop.clone() },
      uMid: { value: this.daySkyMid.clone() },
      uBot: { value: this.daySkyBot.clone() }
    };

    const skyGeo = new THREE.SphereGeometry(280, 40, 28);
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
        uniform vec3 uTop;
        uniform vec3 uMid;
        uniform vec3 uBot;
        varying vec3 vDir;
        void main() {
          float h = vDir.y;
          vec3 col = mix(uMid, uTop, smoothstep(0.0, 0.65, h));
          col = mix(uBot, col, smoothstep(-0.35, 0.08, h));
          gl_FragColor = vec4(col, 1.0);
        }
      `
    });

    this.skyDome = new THREE.Mesh(skyGeo, skyMat);
    this.skyDome.renderOrder = -10;
    this.scene.add(this.skyDome);

    const starCount = 520;
    const starPositions = new Float32Array(starCount * 3);
    const starPhases = new Float32Array(starCount);
    const starSizes = new Float32Array(starCount);

    let seed = 83;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    for (let i = 0; i < starCount; i++) {
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(rand() * 1.45 - 0.45);
      const r = 210 + rand() * 45;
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

    this.starUniforms = {
      uTime: { value: 0 },
      uNight: { value: this.nightRatio }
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
          vAlpha = 0.48 + 0.52 * sin(uTime * 2.8 + aPhase);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = aSize * (270.0 / max(40.0, -mv.z));
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform float uNight;
        varying float vAlpha;
        void main() {
          vec2 c = gl_PointCoord - vec2(0.5);
          float d = length(c);
          if (d > 0.5) discard;
          float core = smoothstep(0.5, 0.05, d);
          gl_FragColor = vec4(1.0, 0.97, 0.85, core * vAlpha * uNight);
        }
      `
    });

    this.starsPoints = new THREE.Points(starGeo, starMat);
    this.starsPoints.renderOrder = -8;
    this.scene.add(this.starsPoints);
  }

  _createPlatformCloud() {
    this.dayPlatTop = new THREE.Color(0xffffff);
    this.dayPlatShade = new THREE.Color(0xe6f2ff);
    this.nightPlatTop = new THREE.Color(0x9b8ad6);
    this.nightPlatShade = new THREE.Color(0x6f5cb0);

    this.platTopMat = new THREE.MeshToonMaterial({ color: this.dayPlatTop.clone() });
    this.platShadeMat = new THREE.MeshToonMaterial({ color: this.dayPlatShade.clone() });

    const group = new THREE.Group();
    this.scene.add(group);

    // 城内と同サイズ（半径14.5m）の歩きやすい雲プラットフォーム上面
    const topDiskGeo = new THREE.CylinderGeometry(this.cloudRadius, this.cloudRadius * 0.95, 1.5, 48);
    const topDisk = new THREE.Mesh(topDiskGeo, this.platTopMat);
    topDisk.position.y = -0.75;
    group.add(topDisk);

    const puffGeo = new THREE.SphereGeometry(1, 16, 12);

    // 外周を囲むもくもくパフ
    const rimCount = 16;
    for (let i = 0; i < rimCount; i++) {
      const ang = (i / rimCount) * Math.PI * 2;
      const dist = this.cloudRadius - 0.5;
      const rx = 3.1 + (i % 3) * 0.35;
      const puff = new THREE.Mesh(puffGeo, i % 2 === 0 ? this.platTopMat : this.platShadeMat);
      puff.position.set(Math.cos(ang) * dist, -0.88, Math.sin(ang) * dist);
      puff.scale.set(rx, 1.32, rx);
      group.add(puff);
    }

    // 雲の下側の丸み（上面を突き抜けない高さに配置）
    const underPuff = new THREE.Mesh(puffGeo, this.platShadeMat);
    underPuff.position.set(0, -2.15, 0);
    underPuff.scale.set(this.cloudRadius * 0.88, 2.0, this.cloudRadius * 0.88);
    group.add(underPuff);
  }

  _createAmbientClouds() {
    this.dayBgCloudTop = new THREE.Color(0xffffff);
    this.dayBgCloudShade = new THREE.Color(0xeaf4ff);
    this.nightBgCloudTop = new THREE.Color(0x6249a8);
    this.nightBgCloudShade = new THREE.Color(0x422e7d);

    this.bgCloudTopMat = new THREE.MeshToonMaterial({ color: this.dayBgCloudTop.clone() });
    this.bgCloudShadeMat = new THREE.MeshToonMaterial({ color: this.dayBgCloudShade.clone() });

    const puffGeo = new THREE.SphereGeometry(1, 14, 10);
    const specs = [
      [-48, -6, -46, 2.4],
      [52, -4, -52, 2.6],
      [-64, 8, -12, 2.1],
      [66, 6, 12, 2.2],
      [-44, -10, 48, 2.3],
      [48, -8, 44, 2.4],
      [0, -14, -76, 2.8],
      [-88, 12, -88, 3.0],
      [90, 14, -84, 3.1]
    ];

    specs.forEach(([cx, cy, cz, sc], idx) => {
      const g = new THREE.Group();
      g.position.set(cx, cy, cz);
      g.scale.setScalar(sc);
      g.rotation.y = idx * 0.85;

      const p1 = new THREE.Mesh(puffGeo, this.bgCloudTopMat);
      p1.scale.set(5.4, 1.9, 4.4);
      g.add(p1);

      const p2 = new THREE.Mesh(puffGeo, this.bgCloudShadeMat);
      p2.position.set(-3.4, -0.35, 0.8);
      p2.scale.set(3.4, 1.4, 3.0);
      g.add(p2);

      const p3 = new THREE.Mesh(puffGeo, this.bgCloudShadeMat);
      p3.position.set(3.5, -0.3, -0.7);
      p3.scale.set(3.6, 1.45, 3.1);
      g.add(p3);

      this.scene.add(g);
      this.bgClouds.push({ group: g, baseY: cy, phase: idx * 0.7 });
    });
  }

  _createReturnDoor() {
    const stoneMat = new THREE.MeshToonMaterial({ color: 0xf6f2fa });
    const stoneTrimMat = new THREE.MeshToonMaterial({ color: 0xe6d8eb });
    const goldMat = new THREE.MeshToonMaterial({ color: 0xf5c042 });
    const woodDarkMat = new THREE.MeshToonMaterial({ color: 0x7a4728 });
    const woodFrameMat = new THREE.MeshToonMaterial({ color: 0x522b14 });
    const metalBeltMat = new THREE.MeshToonMaterial({ color: 0xd9a838 });
    const exitGlowMat = new THREE.MeshBasicMaterial({
      color: 0xfff9e6,
      side: THREE.DoubleSide
    });

    this.doorMaterials = [
      { mat: stoneMat, baseOpacity: 1.0, fadeScale: 1.0 },
      { mat: stoneTrimMat, baseOpacity: 1.0, fadeScale: 1.0 },
      { mat: goldMat, baseOpacity: 1.0, fadeScale: 1.0 },
      { mat: woodDarkMat, baseOpacity: 1.0, fadeScale: 1.0 },
      { mat: woodFrameMat, baseOpacity: 1.0, fadeScale: 1.0 },
      { mat: metalBeltMat, baseOpacity: 1.0, fadeScale: 1.0 },
      { mat: exitGlowMat, baseOpacity: 1.0, fadeScale: 0.55 }
    ];

    this.doorGroup = new THREE.Group();
    this.doorGroup.position.set(0, 0, this.doorZ);
    this.scene.add(this.doorGroup);

    const pillarL = new THREE.Mesh(new THREE.BoxGeometry(0.65, 4.1, 0.75), stoneMat);
    pillarL.position.set(-1.82, 2.05, 0);
    this.doorGroup.add(pillarL);

    const pillarR = new THREE.Mesh(new THREE.BoxGeometry(0.65, 4.1, 0.75), stoneMat);
    pillarR.position.set(1.82, 2.05, 0);
    this.doorGroup.add(pillarR);

    const lintel = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.65, 0.85), stoneTrimMat);
    lintel.position.set(0, 4.15, 0);
    this.doorGroup.add(lintel);

    const topGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), goldMat);
    topGem.position.set(0, 4.7, 0);
    topGem.scale.set(1.0, 1.2, 0.55);
    this.doorGroup.add(topGem);

    const portalGlow = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 3.65), exitGlowMat);
    portalGlow.position.set(0, 1.85, 0.18);
    this.doorGroup.add(portalGlow);

    const doorWidth = 1.47;
    const doorHeight = 3.56;
    const doorDepth = 0.22;

    const createLeaf = (side) => {
      const pivot = new THREE.Group();
      pivot.position.set(side * 1.485, 0, -0.14);

      const dir = -side;
      const leafGroup = new THREE.Group();
      leafGroup.position.set(dir * (doorWidth * 0.5), doorHeight * 0.5, 0);
      pivot.add(leafGroup);

      const frameThick = 0.14;

      leafGroup.add(
        new THREE.Mesh(
          new THREE.BoxGeometry(doorWidth - frameThick * 1.8, doorHeight - frameThick * 2.0, doorDepth),
          woodDarkMat
        )
      );

      const innerSpanW = doorWidth - frameThick * 2;
      const topF = new THREE.Mesh(new THREE.BoxGeometry(innerSpanW, frameThick, doorDepth + 0.04), woodFrameMat);
      topF.position.y = doorHeight * 0.5 - frameThick * 0.5;
      leafGroup.add(topF);

      const botF = new THREE.Mesh(new THREE.BoxGeometry(innerSpanW, frameThick * 1.2, doorDepth + 0.04), woodFrameMat);
      botF.position.y = -doorHeight * 0.5 + frameThick * 0.6;
      leafGroup.add(botF);

      const outerS = new THREE.Mesh(new THREE.BoxGeometry(frameThick, doorHeight, doorDepth + 0.04), woodFrameMat);
      outerS.position.x = -dir * (doorWidth * 0.5 - frameThick * 0.5);
      leafGroup.add(outerS);

      const innerS = new THREE.Mesh(new THREE.BoxGeometry(frameThick, doorHeight, doorDepth + 0.04), woodFrameMat);
      innerS.position.x = dir * (doorWidth * 0.5 - frameThick * 0.5);
      leafGroup.add(innerS);

      for (const by of [-0.88, 0.82]) {
        const strap = new THREE.Mesh(new THREE.BoxGeometry(doorWidth - 0.04, 0.18, doorDepth + 0.06), metalBeltMat);
        strap.position.y = by;
        leafGroup.add(strap);
      }

      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.028, 8, 16), goldMat);
      ring.position.set(dir * (doorWidth * 0.5 - 0.28), -0.22, -doorDepth * 0.5 - 0.05);
      leafGroup.add(ring);

      this.doorGroup.add(pivot);
      return pivot;
    };

    this.leftDoorPivot = createLeaf(-1);
    this.rightDoorPivot = createLeaf(1);
  }

  _createEyePair(eyeColor, highlightColor, eyeRadius, spacing) {
    const group = new THREE.Group();
    const eyeMat = new THREE.MeshBasicMaterial({ color: eyeColor });
    const whiteMat = new THREE.MeshBasicMaterial({ color: highlightColor });
    const eyeGeo = new THREE.SphereGeometry(eyeRadius, 20, 16);
    const hlBigGeo = new THREE.SphereGeometry(eyeRadius * 0.32, 12, 10);
    const hlSmallGeo = new THREE.SphereGeometry(eyeRadius * 0.16, 10, 8);

    const eyes = [];
    [-1, 1].forEach((side) => {
      const eyePivot = new THREE.Group();
      eyePivot.position.set(side * (spacing * 0.5), 0, 0);

      const pupil = new THREE.Mesh(eyeGeo, eyeMat);
      pupil.scale.set(0.88, 1.08, 0.35);
      eyePivot.add(pupil);

      const hl1 = new THREE.Mesh(hlBigGeo, whiteMat);
      hl1.position.set(-eyeRadius * 0.26, eyeRadius * 0.32, eyeRadius * 0.32);
      hl1.scale.set(1, 1, 0.45);
      eyePivot.add(hl1);

      const hl2 = new THREE.Mesh(hlSmallGeo, whiteMat);
      hl2.position.set(eyeRadius * 0.24, -eyeRadius * 0.26, eyeRadius * 0.32);
      hl2.scale.set(1, 1, 0.45);
      eyePivot.add(hl2);

      group.add(eyePivot);
      eyes.push(eyePivot);
    });

    return { group, eyes };
  }

  _createSunAndMoon() {
    // --- 太陽（大きく、目だけのデザイン） ---
    this.sunGroup = new THREE.Group();
    this.sunGroup.position.copy(this.celestialAnchor);
    this.scene.add(this.sunGroup);

    const sunHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.sparkGlowTex,
        color: 0xffc64d,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      })
    );
    sunHalo.scale.set(22, 22, 1);
    this.sunGroup.add(sunHalo);

    const sunBodyMat = new THREE.MeshToonMaterial({
      color: 0xff9b28,
      emissive: 0x6b2800
    });
    const sunBody = new THREE.Mesh(new THREE.SphereGeometry(5.1, 36, 28), sunBodyMat);
    this.sunGroup.add(sunBody);

    // 太陽のコロナ（三角の光トゲ）
    this.sunRaysGroup = new THREE.Group();
    this.sunGroup.add(this.sunRaysGroup);

    const rayGeo = new THREE.ConeGeometry(1.1, 2.5, 10);
    const rayMat = new THREE.MeshToonMaterial({
      color: 0xffd13b,
      emissive: 0x704200
    });
    const rayCount = 12;
    for (let i = 0; i < rayCount; i++) {
      const ang = (i / rayCount) * Math.PI * 2;
      const ray = new THREE.Mesh(rayGeo, rayMat);
      const rDist = 5.75;
      ray.position.set(Math.cos(ang) * rDist, Math.sin(ang) * rDist, -0.35);
      ray.rotation.z = ang - Math.PI / 2;
      this.sunRaysGroup.add(ray);
    }

    const sunEyePair = this._createEyePair(0x3a1404, 0xffffff, 0.56, 2.55);
    sunEyePair.group.position.set(0, 0.3, 5.05);
    this.sunGroup.add(sunEyePair.group);
    this.sunEyes = sunEyePair.eyes;

    // --- 月（大きな三日月、目だけのデザイン） ---
    this.moonGroup = new THREE.Group();
    this.moonGroup.position.copy(this.celestialAnchor);
    this.scene.add(this.moonGroup);

    const moonHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.sparkGlowTex,
        color: 0xfff0a6,
        transparent: true,
        opacity: 0.62,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      })
    );
    moonHalo.scale.set(20, 20, 1);
    this.moonGroup.add(moonHalo);

    // 太めで目がつきやすい三日月シェイプ
    const rOuter = 5.5;
    const rInner = 3.85;
    const offsetX = 2.85;
    const ix = (rInner * rInner - rOuter * rOuter - offsetX * offsetX) / (2 * offsetX);
    const iy = Math.sqrt(Math.max(0.001, rOuter * rOuter - ix * ix));
    const outerAngle = Math.atan2(iy, ix);
    const innerAngle = Math.atan2(iy, ix + offsetX);

    const crescentShape = new THREE.Shape();
    crescentShape.absarc(0, 0, rOuter, -outerAngle, outerAngle, false);
    crescentShape.absarc(-offsetX, 0, rInner, innerAngle, -innerAngle, true);
    crescentShape.closePath();

    const moonGeo = new THREE.ExtrudeGeometry(crescentShape, {
      depth: 1.5,
      bevelEnabled: true,
      bevelThickness: 0.55,
      bevelSize: 0.45,
      bevelSegments: 5,
      curveSegments: 40
    });
    moonGeo.center();

    const moonMat = new THREE.MeshToonMaterial({
      color: 0xfff08a,
      emissive: 0x5c4a12
    });
    this.moonMesh = new THREE.Mesh(moonGeo, moonMat);
    this.moonMesh.rotation.z = 0.22;
    this.moonGroup.add(this.moonMesh);

    const moonEyePair = this._createEyePair(0x2d1e4f, 0xffffff, 0.44, 1.52);
    moonEyePair.group.position.set(2.35, 0.55, 1.25);
    this.moonGroup.add(moonEyePair.group);
    this.moonEyes = moonEyePair.eyes;
  }

  _applyEnvironmentRatio(ratio) {
    const r = THREE.MathUtils.clamp(ratio, 0, 1);
    this.nightRatio = r;

    this.skyUniforms.uTop.value.lerpColors(this.daySkyTop, this.nightSkyTop, r);
    this.skyUniforms.uMid.value.lerpColors(this.daySkyMid, this.nightSkyMid, r);
    this.skyUniforms.uBot.value.lerpColors(this.daySkyBot, this.nightSkyBot, r);
    this.scene.fog.color.lerpColors(this.dayFogColor, this.nightFogColor, r);

    this.hemiLight.color.lerpColors(this.dayHemiSky, this.nightHemiSky, r);
    this.hemiLight.groundColor.lerpColors(this.dayHemiGround, this.nightHemiGround, r);
    this.hemiLight.intensity = THREE.MathUtils.lerp(0.9, 0.72, r);
    this.dirLight.color.lerpColors(this.dayDirColor, this.nightDirColor, r);
    this.dirLight.intensity = THREE.MathUtils.lerp(0.8, 0.56, r);

    this.platTopMat.color.lerpColors(this.dayPlatTop, this.nightPlatTop, r);
    this.platShadeMat.color.lerpColors(this.dayPlatShade, this.nightPlatShade, r);

    this.bgCloudTopMat.color.lerpColors(this.dayBgCloudTop, this.nightBgCloudTop, r);
    this.bgCloudShadeMat.color.lerpColors(this.dayBgCloudShade, this.nightBgCloudShade, r);

    this.starUniforms.uNight.value = r;
  }

  syncNightState(isNight) {
    this.isNight = !!isNight;
    if (!this.swapEvent.active) {
      this._applyEnvironmentRatio(this.isNight ? 1.0 : 0.0);
      this.sunGroup.visible = !this.isNight;
      this.sunGroup.position.copy(this.celestialAnchor);
      this.sunGroup.scale.setScalar(1.0);

      this.moonGroup.visible = this.isNight;
      this.moonGroup.position.copy(this.celestialAnchor);
      this.moonGroup.scale.setScalar(1.0);
    }
  }

  resetDoor() {
    this.openAmount = 0;
    this.leftDoorPivot.rotation.y = 0;
    this.rightDoorPivot.rotation.y = 0;
    this.doorFadeAlpha = 1.0;
    this._applyDoorAlpha(1.0);
  }

  _applyDoorAlpha(alpha) {
    const isTrans = alpha < 0.99;
    if (this.doorGroup) {
      this.doorGroup.renderOrder = isTrans ? 2 : 0;
    }
    for (const entry of this.doorMaterials) {
      const mat = entry.mat;
      if (mat.transparent !== isTrans) {
        mat.transparent = isTrans;
        mat.depthWrite = !isTrans;
        mat.needsUpdate = true;
      }
      mat.opacity = isTrans ? alpha * entry.fadeScale : entry.baseOpacity;
    }
  }

  _segmentIntersectsDoorBox(camPos, lookTarget) {
    if (!camPos || !lookTarget) return false;
    const minX = -2.75;
    const maxX = 2.75;
    const minY = -0.6;
    const maxY = 5.3;
    const minZ = this.doorZ - 1.6;
    const maxZ = this.doorZ + 1.0;

    const p0 = [camPos.x, camPos.y, camPos.z];
    const d = [lookTarget.x - camPos.x, lookTarget.y - camPos.y, lookTarget.z - camPos.z];
    const mins = [minX, minY, minZ];
    const maxs = [maxX, maxY, maxZ];

    let tMin = 0.0;
    let tMax = 1.0;

    for (let i = 0; i < 3; i++) {
      if (Math.abs(d[i]) < 1e-6) {
        if (p0[i] < mins[i] || p0[i] > maxs[i]) return false;
      } else {
        const invD = 1.0 / d[i];
        let t1 = (mins[i] - p0[i]) * invD;
        let t2 = (maxs[i] - p0[i]) * invD;
        if (t1 > t2) {
          const tmp = t1;
          t1 = t2;
          t2 = tmp;
        }
        tMin = Math.max(tMin, t1);
        tMax = Math.min(tMax, t2);
        if (tMin > tMax) return false;
      }
    }
    return true;
  }

  updateDoorVisibility(camPos, lookTarget, dt = 1.0) {
    const blocked = !this.swapEvent.active && this._segmentIntersectsDoorBox(camPos, lookTarget);
    const targetAlpha = blocked ? 0.14 : 1.0;
    const step = dt >= 1.0 ? 1.0 : Math.min(1, dt * 14.0);
    this.doorFadeAlpha = THREE.MathUtils.lerp(this.doorFadeAlpha, targetAlpha, step);
    if (Math.abs(this.doorFadeAlpha - targetAlpha) < 0.01) {
      this.doorFadeAlpha = targetAlpha;
    }
    this._applyDoorAlpha(this.doorFadeAlpha);
  }

  getSpawnPosition(playerRadius = 0.6) {
    return new THREE.Vector3(0, playerRadius, 9.6);
  }

  isPlayerNearCelestial(pos) {
    if (!pos || this.swapEvent.active) return false;
    return pos.z <= -8.4 && Math.abs(pos.x) <= 7.8 && pos.y >= -0.5 && pos.y <= 4.5;
  }

  isPlayerInExitDoor(pos) {
    if (!pos || this.swapEvent.active) return false;
    return this.openAmount >= 0.55 && Math.abs(pos.x) < 1.42 && pos.z >= this.doorZ - 0.15;
  }

  startSwapCutscene(toNight, onComplete = null) {
    this.swapEvent = {
      active: true,
      timer: 0,
      duration: 5.4,
      toNight: !!toNight,
      whooshOutPlayed: false,
      whooshInPlayed: false,
      envApplied: false,
      onComplete
    };
  }

  abortSwapCutscene() {
    this.swapEvent.active = false;
    this.syncNightState(this.isNight);
  }

  _updateShootingStars(dt, centerPos) {
    const showMeteors = this.nightRatio > 0.55;
    if (showMeteors) {
      this.shootingStarTimer -= dt;
      if (this.shootingStarTimer <= 0) {
        this.shootingStarTimer = 1.8 + Math.random() * 2.8;
        const flowDir = new THREE.Vector3(-0.8, -0.58, 0.12).normalize();
        const angleZ = Math.atan2(flowDir.y, flowDir.x);

        const group = new THREE.Group();
        const sx = centerPos.x + 15 + (Math.random() - 0.35) * 120;
        const sy = centerPos.y + 32 + Math.random() * 44;
        const sz = centerPos.z - 65 - Math.random() * 85;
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

        const speed = 50;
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

  _updateCelestialAnimations(dt, playerPos) {
    // まばたき
    this.sunBlinkTimer -= dt;
    if (this.sunBlinkTimer <= 0) {
      this.sunIsBlinking = !this.sunIsBlinking;
      this.sunBlinkTimer = this.sunIsBlinking ? 0.14 : (2.6 + Math.random() * 2.8);
      for (const eye of this.sunEyes) {
        eye.scale.y = this.sunIsBlinking ? 0.08 : 1.0;
      }
    }

    this.moonBlinkTimer -= dt;
    if (this.moonBlinkTimer <= 0) {
      this.moonIsBlinking = !this.moonIsBlinking;
      this.moonBlinkTimer = this.moonIsBlinking ? 0.15 : (3.0 + Math.random() * 3.0);
      for (const eye of this.moonEyes) {
        eye.scale.y = this.moonIsBlinking ? 0.08 : 1.0;
      }
    }

    // 太陽のコロナ回転
    if (this.sunRaysGroup) {
      this.sunRaysGroup.rotation.z = this.time * 0.22;
    }

    if (!this.swapEvent.active) {
      const floatSun = Math.sin(this.time * 1.4) * 0.42;
      const floatMoon = Math.sin(this.time * 1.35 + 0.8) * 0.42;

      this.sunGroup.position.set(
        this.celestialAnchor.x,
        this.celestialAnchor.y + floatSun,
        this.celestialAnchor.z
      );
      this.moonGroup.position.set(
        this.celestialAnchor.x,
        this.celestialAnchor.y + floatMoon,
        this.celestialAnchor.z
      );

      let targetYaw = 0;
      if (playerPos) {
        const dx = playerPos.x - this.celestialAnchor.x;
        const dz = playerPos.z - this.celestialAnchor.z;
        targetYaw = THREE.MathUtils.clamp(Math.atan2(dx, dz), -0.45, 0.45);
      }
      this.sunGroup.rotation.y = THREE.MathUtils.lerp(this.sunGroup.rotation.y, targetYaw, Math.min(1, dt * 4));
      this.moonGroup.rotation.y = THREE.MathUtils.lerp(this.moonGroup.rotation.y, targetYaw, Math.min(1, dt * 4));
    }
  }

  updateSwapCutscene(dt, camera, camLookTarget, player, sound) {
    const ev = this.swapEvent;
    if (!ev.active) return false;

    this.time += dt;
    ev.timer += dt;
    const t = ev.timer;

    this.starUniforms.uTime.value = this.time;
    this.skyDome.position.copy(player.position);
    this.starsPoints.position.copy(player.position);
    this._updateShootingStars(dt, player.position);
    this._updateCelestialAnimations(dt, player.position);

    for (const bc of this.bgClouds) {
      bc.group.position.y = bc.baseY + Math.sin(this.time * 0.75 + bc.phase) * 0.45;
    }

    const outGroup = ev.toNight ? this.sunGroup : this.moonGroup;
    const inGroup = ev.toNight ? this.moonGroup : this.sunGroup;

    // 退場：0.5s 〜 2.45s で西の空（左奥）へ弧を描いて飛んで消える
    if (t < 0.5) {
      outGroup.visible = true;
      outGroup.position.copy(this.celestialAnchor);
      outGroup.scale.setScalar(1.0);
      outGroup.rotation.y = THREE.MathUtils.lerp(outGroup.rotation.y, 0, Math.min(1, dt * 6));
      inGroup.visible = false;
    } else if (t < 2.45) {
      if (!ev.whooshOutPlayed && sound) {
        ev.whooshOutPlayed = true;
        sound.playTone(580, 180, 0.55, 'sine', 0.14);
      }
      const p = THREE.MathUtils.clamp((t - 0.5) / 1.95, 0, 1);
      const easeIn = p * p * p;
      outGroup.visible = p < 0.98;
      outGroup.position.lerpVectors(this.celestialAnchor, this.celestialExitPos, easeIn);
      outGroup.position.y += Math.sin(p * Math.PI) * 9.0;
      outGroup.scale.setScalar(Math.max(0.03, 1.0 - easeIn * 0.96));
      outGroup.rotation.y = -0.35 * easeIn;
      inGroup.visible = false;
    } else {
      outGroup.visible = false;
    }

    // 空の色変化：1.4s 〜 3.5s
    const startRatio = ev.toNight ? 0.0 : 1.0;
    const endRatio = ev.toNight ? 1.0 : 0.0;
    if (t >= 1.4 && t <= 3.5) {
      const envT = THREE.MathUtils.smoothstep(THREE.MathUtils.clamp((t - 1.4) / 2.1, 0, 1), 0, 1);
      this._applyEnvironmentRatio(THREE.MathUtils.lerp(startRatio, endRatio, envT));
    } else if (t > 3.5) {
      this._applyEnvironmentRatio(endRatio);
      if (!ev.envApplied) {
        ev.envApplied = true;
        this.isNight = ev.toNight;
      }
    }

    // 登場：2.55s 〜 4.5s で東の空（右奥）から弧を描いてやってくる
    if (t >= 2.55 && t < 4.5) {
      if (!ev.whooshInPlayed && sound) {
        ev.whooshInPlayed = true;
        sound.playTone(220, 740, 0.6, 'sine', 0.14);
      }
      const p = THREE.MathUtils.clamp((t - 2.55) / 1.95, 0, 1);
      const easeOut = 1 - Math.pow(1 - p, 3);
      inGroup.visible = true;
      inGroup.position.lerpVectors(this.celestialEnterPos, this.celestialAnchor, easeOut);
      inGroup.position.y += Math.sin(p * Math.PI) * 8.0;
      inGroup.scale.setScalar(THREE.MathUtils.lerp(0.04, 1.0, easeOut));
      inGroup.rotation.y = 0.35 * (1 - easeOut);
    } else if (t >= 4.5) {
      inGroup.visible = true;
      inGroup.position.copy(this.celestialAnchor);
      inGroup.scale.setScalar(1.0);
      inGroup.rotation.y = 0;
    }

    // カメラの引き画ワーク（東西の流れが見やすい構図）
    const wideCamPos = new THREE.Vector3(4.5, 10.8, 24.5);
    const wideLook = new THREE.Vector3(0, 6.2, -16.0);

    if (t < 1.0) {
      const p = THREE.MathUtils.smoothstep(t / 1.0, 0, 1);
      camera.position.lerp(wideCamPos, Math.min(1, dt * 4.5 + p * 0.08));
      camLookTarget.lerp(wideLook, Math.min(1, dt * 4.5 + p * 0.08));
    } else if (t < 4.5) {
      camera.position.lerp(wideCamPos, Math.min(1, dt * 6));
      camLookTarget.lerp(wideLook, Math.min(1, dt * 6));
    } else {
      const backRatio = THREE.MathUtils.smoothstep((t - 4.5) / 0.9, 0, 1);
      const normalLook = new THREE.Vector3(player.position.x, player.position.y + 0.9, player.position.z);
      const normalCam = new THREE.Vector3(player.position.x, player.position.y + 4.4, player.position.z + 9.8);
      camera.position.lerpVectors(wideCamPos, normalCam, backRatio);
      camLookTarget.lerpVectors(wideLook, normalLook, backRatio);
    }
    camera.lookAt(camLookTarget);

    if (t >= ev.duration) {
      ev.active = false;
      this.isNight = ev.toNight;
      this.syncNightState(this.isNight);
      if (sound) sound.playStarWin();
      if (typeof ev.onComplete === 'function') {
        const cb = ev.onComplete;
        ev.onComplete = null;
        cb(this.isNight);
      }
      return true;
    }

    return false;
  }

  update(dt, playerPos, partnerPos = null) {
    this.time += dt;
    this.starUniforms.uTime.value = this.time;
    this.skyDome.position.copy(playerPos);
    this.starsPoints.position.copy(playerPos);

    for (const bc of this.bgClouds) {
      bc.group.position.y = bc.baseY + Math.sin(this.time * 0.75 + bc.phase) * 0.45;
    }

    this._updateShootingStars(dt, playerPos);
    this._updateCelestialAnimations(dt, playerPos);

    // 戻り扉の自動開閉
    const distLocal = playerPos
      ? Math.hypot(playerPos.x, playerPos.z - this.doorZ)
      : Infinity;
    const distPartner = partnerPos
      ? Math.hypot(partnerPos.x, partnerPos.z - this.doorZ)
      : Infinity;
    const minDist = Math.min(distLocal, distPartner);

    let shouldOpen = this.openAmount > 0.5 ? minDist < 8.4 : minDist < 7.0;
    if (!shouldOpen && minDist < 3.2) {
      shouldOpen = true;
    }

    const target = shouldOpen ? 1.0 : 0.0;
    const speed = shouldOpen ? 3.2 : 2.4;
    if (this.openAmount < target) {
      this.openAmount = Math.min(target, this.openAmount + dt * speed);
    } else if (this.openAmount > target) {
      this.openAmount = Math.max(target, this.openAmount - dt * speed);
    }

    const eased = this.openAmount * this.openAmount * (3 - 2 * this.openAmount);
    this.leftDoorPivot.rotation.y = this.doorOpenAngle * eased;
    this.rightDoorPivot.rotation.y = -this.doorOpenAngle * eased;
  }

  resolveCollisions(pos, vel, radius) {
    let hitGround = false;
    let hardLandingVn = 0;

    // 雲の床面（y = 0）への着地
    const horizDist = Math.hypot(pos.x, pos.z);
    if (pos.y - radius <= 0.0 && horizDist <= this.cloudRadius + radius * 0.5) {
      if (vel.y < hardLandingVn) hardLandingVn = vel.y;
      pos.y = radius;
      if (vel.y < 0) vel.y = 0;
      hitGround = true;
    }

    // 扉の左右石柱の押し出し
    if (pos.y + radius > 0 && pos.y - radius < 4.4) {
      const pillars = [
        { minX: -2.15, maxX: -1.49, minZ: this.doorZ - 0.38, maxZ: this.doorZ + 0.38 },
        { minX: 1.49, maxX: 2.15, minZ: this.doorZ - 0.38, maxZ: this.doorZ + 0.38 }
      ];

      for (const col of pillars) {
        const qx = THREE.MathUtils.clamp(pos.x, col.minX, col.maxX);
        const qz = THREE.MathUtils.clamp(pos.z, col.minZ, col.maxZ);
        const dx = pos.x - qx;
        const dz = pos.z - qz;
        const distSq = dx * dx + dz * dz;
        if (distSq < radius * radius && distSq > 0.000001) {
          const dist = Math.sqrt(distSq);
          const nx = dx / dist;
          const nz = dz / dist;
          const pen = radius - dist;
          pos.x += nx * pen;
          pos.z += nz * pen;
          const vn = vel.x * nx + vel.z * nz;
          if (vn < 0) {
            vel.x -= nx * vn;
            vel.z -= nz * vn;
          }
        }
      }
    }

    // 扉が閉まっている間は扉を通れない
    if (this.openAmount < 0.55 && pos.y < 3.8) {
      const doorPlaneZ = this.doorZ - 0.25;
      if (Math.abs(pos.x) < 1.55 && pos.z + radius > doorPlaneZ) {
        pos.z = doorPlaneZ - radius;
        if (vel.z > 0) vel.z = 0;
      }
    }

    // 雲の外周の見えない壁（扉の通過時は除く）
    const inDoorwayCorridor = pos.z > this.cloudRadius - 3.2 && Math.abs(pos.x) < 1.42 && this.openAmount >= 0.55;
    if (!inDoorwayCorridor) {
      const maxWalkR = this.cloudRadius - radius - 0.2;
      const d = Math.hypot(pos.x, pos.z);
      if (d > maxWalkR && d > 0.0001) {
        const nx = pos.x / d;
        const nz = pos.z / d;
        pos.x = nx * maxWalkR;
        pos.z = nz * maxWalkR;
        const vn = vel.x * nx + vel.z * nz;
        if (vn > 0) {
          vel.x -= nx * vn;
          vel.z -= nz * vn;
        }
      }
    }

    return { hitGround, hardLandingVn };
  }

  getShadowGroundInfo(px, py, pz) {
    if (Math.hypot(px, pz) <= this.cloudRadius && py + 0.3 >= 0) {
      this._tmpNormal.set(0, 1, 0);
      return { y: 0, normal: this._tmpNormal };
    }
    return null;
  }
}