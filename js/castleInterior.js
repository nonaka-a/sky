class CastleInterior {
  constructor() {
    this.scene = new THREE.Scene();
    this.floorRadius = 14.5;
    this.time = 0;

    this.doorZ = 14.1;
    this.portalZ = -11.6;
    this.flyPortalX = 5.8;
    this.flyPortalZ = -10.0;
    this.pinballPortalX = -5.8;
    this.pinballPortalZ = -10.0;
    this.hideSeekPortalX = -10.2;
    this.hideSeekPortalZ = -5.6;
    this.grandPrixPortalX = 10.2;
    this.grandPrixPortalZ = -5.6;
    this.openAmount = 0;
    this.doorOpenAngle = Math.PI * 0.58;
    this.isFloorHidden = false;

    this.thetaStart = -0.26;
    this.thetaTop = -Math.PI * 1.5;
    this.thetaLandingEnd = this.thetaTop - 0.34;
    this.thetaDoor = this.thetaTop - 0.25;
    this.stairInnerR = 11.9;
    this.stairOuterR = 14.35;
    this.stairMidR = (this.stairInnerR + this.stairOuterR) * 0.5;
    this.stairWidth = this.stairOuterR - this.stairInnerR;
    this.stairTopY = 10.5;
    this.upperDoorOpenAmount = 0;
    this.upperDoorPos = new THREE.Vector3();
    this.upperDoorYaw = 0;

    this.reflectionPool = new Map();
    this.transparentCoins = [];
    this.collectedTransparentCoins = new Set();

    this._createLighting();
    this._createDayNightSky();
    this._createMarbleFloor();
    this._createFloatingDoor();
    this._createSpiralStairs();
    this._createWarpPortal();
    this._createFlyWarpPortal();
    this._createPinballWarpPortal();
    this._createHideSeekWarpPortal();
    this._createGrandPrixWarpPortal();
    this._createTransparentCoins();
  }

  _getContinuousTheta(x, z) {
    let th = Math.atan2(x, z);
    if (th > 0.2) th -= Math.PI * 2;
    return th;
  }

  _getStairSurfaceY(th) {
    if (th >= this.thetaTop) {
      const t = THREE.MathUtils.clamp(
        (this.thetaStart - th) / (this.thetaStart - this.thetaTop),
        0,
        1
      );
      return t * this.stairTopY;
    }
    return this.stairTopY;
  }

  _createSpiralStairs() {
    const marbleTopMat = new THREE.MeshToonMaterial({ color: 0xf7f3fb });
    const marbleSideMat = new THREE.MeshToonMaterial({ color: 0xe6e0f0 });
    const goldMat = new THREE.MeshToonMaterial({ color: 0xebc25c });

    const reflStairMat = new THREE.MeshBasicMaterial({
      color: 0xf2ecf8,
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
      depthTest: true,
      side: THREE.BackSide,
      stencilWrite: true,
      stencilRef: 1,
      stencilFunc: THREE.EqualStencilFunc
    });

    this.stairGroup = new THREE.Group();
    this.scene.add(this.stairGroup);

    this.stairReflectGroup = new THREE.Group();
    this.stairReflectGroup.scale.set(1, -1, 1);
    this.stairReflectGroup.renderOrder = -1;
    this.scene.add(this.stairReflectGroup);

    const numSteps = 56;
    const stepSpan = (this.thetaStart - this.thetaTop) / numSteps;
    const arcLen = this.stairMidR * stepSpan * 1.18;
    const stepH = 0.44;
    const stepGeo = new THREE.BoxGeometry(arcLen, stepH, this.stairWidth);
    const trimGeo = new THREE.BoxGeometry(arcLen * 1.02, 0.08, 0.09);

    for (let i = 0; i < numSteps; i++) {
      const th = this.thetaStart - (i + 0.5) * stepSpan;
      const topY = ((i + 1) / numSteps) * this.stairTopY;
      const sx = this.stairMidR * Math.sin(th);
      const sy = topY - stepH * 0.5;
      const sz = this.stairMidR * Math.cos(th);

      const stepMesh = new THREE.Mesh(stepGeo, i % 2 === 0 ? marbleTopMat : marbleSideMat);
      stepMesh.position.set(sx, sy, sz);
      stepMesh.rotation.y = th;
      stepMesh.matrixAutoUpdate = false;
      stepMesh.updateMatrix();
      this.stairGroup.add(stepMesh);

      const trimMesh = new THREE.Mesh(trimGeo, goldMat);
      trimMesh.position.set(
        (this.stairInnerR + 0.04) * Math.sin(th),
        topY - 0.03,
        (this.stairInnerR + 0.04) * Math.cos(th)
      );
      trimMesh.rotation.y = th;
      trimMesh.matrixAutoUpdate = false;
      trimMesh.updateMatrix();
      this.stairGroup.add(trimMesh);

      const reflStep = new THREE.Mesh(stepGeo, reflStairMat);
      reflStep.position.set(sx, sy, sz);
      reflStep.rotation.y = th;
      reflStep.matrixAutoUpdate = false;
      reflStep.updateMatrix();
      this.stairReflectGroup.add(reflStep);
    }

    const landingSegs = 6;
    const landingSpan = (this.thetaTop - this.thetaLandingEnd) / landingSegs;
    const landingArcLen = this.stairMidR * landingSpan * 1.24;
    const landingGeo = new THREE.BoxGeometry(landingArcLen, stepH, this.stairWidth);
    const landingTrimGeo = new THREE.BoxGeometry(landingArcLen * 1.02, 0.08, 0.09);

    for (let i = 0; i < landingSegs; i++) {
      const th = this.thetaTop - (i + 0.5) * landingSpan;
      const sx = this.stairMidR * Math.sin(th);
      const sy = this.stairTopY - stepH * 0.5;
      const sz = this.stairMidR * Math.cos(th);

      const lMesh = new THREE.Mesh(landingGeo, marbleTopMat);
      lMesh.position.set(sx, sy, sz);
      lMesh.rotation.y = th;
      lMesh.matrixAutoUpdate = false;
      lMesh.updateMatrix();
      this.stairGroup.add(lMesh);

      const lTrim = new THREE.Mesh(landingTrimGeo, goldMat);
      lTrim.position.set(
        (this.stairInnerR + 0.04) * Math.sin(th),
        this.stairTopY - 0.03,
        (this.stairInnerR + 0.04) * Math.cos(th)
      );
      lTrim.rotation.y = th;
      lTrim.matrixAutoUpdate = false;
      lTrim.updateMatrix();
      this.stairGroup.add(lTrim);

      const reflLanding = new THREE.Mesh(landingGeo, reflStairMat);
      reflLanding.position.set(sx, sy, sz);
      reflLanding.rotation.y = th;
      reflLanding.matrixAutoUpdate = false;
      reflLanding.updateMatrix();
      this.stairReflectGroup.add(reflLanding);
    }

    const fwdX = -Math.cos(this.thetaDoor);
    const fwdZ = Math.sin(this.thetaDoor);
    this.upperDoorPos.set(
      this.stairMidR * Math.sin(this.thetaDoor),
      this.stairTopY,
      this.stairMidR * Math.cos(this.thetaDoor)
    );
    this.upperDoorYaw = Math.atan2(fwdX, fwdZ);

    const stoneMat = new THREE.MeshToonMaterial({ color: 0xf6f2fa });
    const stoneTrimMat = new THREE.MeshToonMaterial({ color: 0xe6d8eb });
    const woodDarkMat = new THREE.MeshToonMaterial({ color: 0x7a4728 });
    const woodFrameMat = new THREE.MeshToonMaterial({ color: 0x522b14 });
    const metalBeltMat = new THREE.MeshToonMaterial({ color: 0xd9a838 });
    const sunGlowMat = new THREE.MeshBasicMaterial({
      color: 0xfff5d4,
      side: THREE.DoubleSide
    });

    this.upperDoorGroup = new THREE.Group();
    this.upperDoorGroup.position.copy(this.upperDoorPos);
    this.upperDoorGroup.rotation.y = this.upperDoorYaw;
    this.upperDoorGroup.scale.setScalar(0.68);
    this.scene.add(this.upperDoorGroup);

    const pillarL = new THREE.Mesh(new THREE.BoxGeometry(0.65, 4.1, 0.75), stoneMat);
    pillarL.position.set(-1.82, 2.05, 0);
    this.upperDoorGroup.add(pillarL);

    const pillarR = new THREE.Mesh(new THREE.BoxGeometry(0.65, 4.1, 0.75), stoneMat);
    pillarR.position.set(1.82, 2.05, 0);
    this.upperDoorGroup.add(pillarR);

    const lintel = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.65, 0.85), stoneTrimMat);
    lintel.position.set(0, 4.15, 0);
    this.upperDoorGroup.add(lintel);

    const topGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.4, 0), goldMat);
    topGem.position.set(0, 4.72, 0);
    topGem.scale.set(1.0, 1.2, 0.55);
    this.upperDoorGroup.add(topGem);

    const portalGlow = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 3.65), sunGlowMat);
    portalGlow.position.set(0, 1.85, 0.18);
    this.upperDoorGroup.add(portalGlow);

    const doorWidth = 1.47;
    const doorHeight = 3.56;
    const doorDepth = 0.22;

    const buildUpperLeaves = (parentGroup, isReflection = false) => {
      const makeMat = (mat) => {
        if (!isReflection) return mat;
        return new THREE.MeshBasicMaterial({
          color: mat.color.getHex(),
          transparent: true,
          opacity: 0.22,
          depthWrite: false,
          depthTest: true,
          side: THREE.BackSide,
          stencilWrite: true,
          stencilRef: 1,
          stencilFunc: THREE.EqualStencilFunc
        });
      };

      const mDark = makeMat(woodDarkMat);
      const mFrame = makeMat(woodFrameMat);
      const mBelt = makeMat(metalBeltMat);
      const mGold = makeMat(goldMat);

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
            mDark
          )
        );

        const innerSpanW = doorWidth - frameThick * 2;
        const topF = new THREE.Mesh(new THREE.BoxGeometry(innerSpanW, frameThick, doorDepth + 0.04), mFrame);
        topF.position.y = doorHeight * 0.5 - frameThick * 0.5;
        leafGroup.add(topF);

        const botF = new THREE.Mesh(new THREE.BoxGeometry(innerSpanW, frameThick * 1.2, doorDepth + 0.04), mFrame);
        botF.position.y = -doorHeight * 0.5 + frameThick * 0.6;
        leafGroup.add(botF);

        const outerS = new THREE.Mesh(new THREE.BoxGeometry(frameThick, doorHeight, doorDepth + 0.04), mFrame);
        outerS.position.x = -dir * (doorWidth * 0.5 - frameThick * 0.5);
        leafGroup.add(outerS);

        const innerS = new THREE.Mesh(new THREE.BoxGeometry(frameThick, doorHeight, doorDepth + 0.04), mFrame);
        innerS.position.x = dir * (doorWidth * 0.5 - frameThick * 0.5);
        leafGroup.add(innerS);

        for (const by of [-0.88, 0.82]) {
          const strap = new THREE.Mesh(new THREE.BoxGeometry(doorWidth - 0.04, 0.18, doorDepth + 0.06), mBelt);
          strap.position.y = by;
          leafGroup.add(strap);
        }

        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.028, 8, 16), mGold);
        ring.position.set(dir * (doorWidth * 0.5 - 0.28), -0.22, -doorDepth * 0.5 - 0.05);
        leafGroup.add(ring);

        parentGroup.add(pivot);
        return pivot;
      };

      return {
        left: createLeaf(-1),
        right: createLeaf(1)
      };
    };

    const upperLeaves = buildUpperLeaves(this.upperDoorGroup, false);
    this.upperLeftDoorPivot = upperLeaves.left;
    this.upperRightDoorPivot = upperLeaves.right;

    this.upperDoorReflectGroup = new THREE.Group();
    this.upperDoorReflectGroup.position.set(this.upperDoorPos.x, -this.stairTopY, this.upperDoorPos.z);
    this.upperDoorReflectGroup.rotation.y = this.upperDoorYaw;
    this.upperDoorReflectGroup.scale.set(0.68, -0.68, 0.68);
    this.upperDoorReflectGroup.renderOrder = -1;
    this.scene.add(this.upperDoorReflectGroup);

    const reflStoneMat = new THREE.MeshBasicMaterial({
      color: 0xf6f2fa,
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
      depthTest: true,
      side: THREE.BackSide,
      stencilWrite: true,
      stencilRef: 1,
      stencilFunc: THREE.EqualStencilFunc
    });

    const urpL = new THREE.Mesh(new THREE.BoxGeometry(0.65, 4.1, 0.75), reflStoneMat);
    urpL.position.set(-1.82, 2.05, 0);
    this.upperDoorReflectGroup.add(urpL);

    const urpR = new THREE.Mesh(new THREE.BoxGeometry(0.65, 4.1, 0.75), reflStoneMat);
    urpR.position.set(1.82, 2.05, 0);
    this.upperDoorReflectGroup.add(urpR);

    const urLintel = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.65, 0.85), reflStoneMat);
    urLintel.position.set(0, 4.15, 0);
    this.upperDoorReflectGroup.add(urLintel);

    const reflUpperLeaves = buildUpperLeaves(this.upperDoorReflectGroup, true);
    this.reflUpperLeftDoorPivot = reflUpperLeaves.left;
    this.reflUpperRightDoorPivot = reflUpperLeaves.right;
  }

  isPlayerInUpperDoor(pos) {
    if (!pos || this.upperDoorOpenAmount < 0.55) return false;
    const dy = pos.y - this.stairTopY;
    if (dy < -0.5 || dy > 3.2) return false;
    const dx = pos.x - this.upperDoorPos.x;
    const dz = pos.z - this.upperDoorPos.z;
    const cosY = Math.cos(this.upperDoorYaw);
    const sinY = Math.sin(this.upperDoorYaw);
    const lx = dx * cosY - dz * sinY;
    const lz = dx * sinY + dz * cosY;
    return Math.abs(lx) < 1.05 && lz >= -0.15 && lz <= 1.25;
  }

  getUpperDoorSpawnInfo(playerRadius = 0.6) {
    const cosY = Math.cos(this.upperDoorYaw);
    const sinY = Math.sin(this.upperDoorYaw);
    const localZ = -1.75;
    const spawnPos = new THREE.Vector3(
      this.upperDoorPos.x + localZ * sinY,
      this.stairTopY + playerRadius,
      this.upperDoorPos.z + localZ * cosY
    );
    return {
      position: spawnPos,
      facingYaw: this.upperDoorYaw + Math.PI
    };
  }

  _createLighting() {
    const hemi = new THREE.HemisphereLight(0xf6f8ff, 0x3b4875, 0.9);
    this.scene.add(hemi);

    // 左側（昼・太陽側）から差し込む柔らかい光
    const sunDir = new THREE.DirectionalLight(0xfff5dc, 0.78);
    sunDir.position.set(-45, 55, -35);
    this.scene.add(sunDir);
  }

  _createDayNightSky() {
    // 昼（左: -X）と夜（右: +X）が中央で滑らかに繋がるスカイドーム
    const skyGeo = new THREE.SphereGeometry(280, 48, 32);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        dayTop: { value: new THREE.Color(0x37a8ff) },
        dayMid: { value: new THREE.Color(0x9be2ff) },
        dayBot: { value: new THREE.Color(0xe6f8ff) },
        twilightCol: { value: new THREE.Color(0xc58be8) },
        twilightHorizon: { value: new THREE.Color(0xffb5c8) },
        nightTop: { value: new THREE.Color(0x160a38) },
        nightMid: { value: new THREE.Color(0x2f1a6b) },
        nightBot: { value: new THREE.Color(0x502c94) }
      },
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          vec4 wp = modelMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 dayTop;
        uniform vec3 dayMid;
        uniform vec3 dayBot;
        uniform vec3 twilightCol;
        uniform vec3 twilightHorizon;
        uniform vec3 nightTop;
        uniform vec3 nightMid;
        uniform vec3 nightBot;
        varying vec3 vDir;

        void main() {
          float h = vDir.y;
          float side = smoothstep(-0.36, 0.36, vDir.x);

          vec3 dCol = mix(dayMid, dayTop, smoothstep(0.0, 0.65, h));
          dCol = mix(dayBot, dCol, smoothstep(-0.35, 0.08, h));

          vec3 nCol = mix(nightMid, nightTop, smoothstep(0.0, 0.65, h));
          nCol = mix(nightBot, nCol, smoothstep(-0.35, 0.08, h));

          // 中央の境界付近を夕暮れ・薄明のグラデーションで繋ぐ
          float band = exp(-pow(vDir.x * 3.4, 2.0));
          vec3 baseCol = mix(dCol, nCol, side);
          vec3 twi = mix(twilightHorizon, twilightCol, smoothstep(-0.15, 0.55, h));
          vec3 finalCol = mix(baseCol, twi, band * 0.52);

          gl_FragColor = vec4(finalCol, 1.0);
        }
      `
    });
    this.skyDome = new THREE.Mesh(skyGeo, skyMat);
    this.skyDome.renderOrder = -10;
    this.scene.add(this.skyDome);

    // 左側上空の太陽と光の輪
    const sunPos = new THREE.Vector3(-92, 82, -96);
    const sunHaloCanvas = document.createElement('canvas');
    sunHaloCanvas.width = 256;
    sunHaloCanvas.height = 256;
    const sCtx = sunHaloCanvas.getContext('2d');
    const sGrad = sCtx.createRadialGradient(128, 128, 12, 128, 128, 126);
    sGrad.addColorStop(0, 'rgba(255, 250, 210, 1.0)');
    sGrad.addColorStop(0.28, 'rgba(255, 232, 145, 0.85)');
    sGrad.addColorStop(0.6, 'rgba(255, 210, 110, 0.28)');
    sGrad.addColorStop(1, 'rgba(255, 210, 110, 0.0)');
    sCtx.fillStyle = sGrad;
    sCtx.fillRect(0, 0, 256, 256);

    const sunTex = new THREE.CanvasTexture(sunHaloCanvas);
    sunTex.encoding = THREE.sRGBEncoding;

    this.sunGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: sunTex,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      })
    );
    this.sunGlow.position.copy(sunPos);
    this.sunGlow.scale.set(56, 56, 1);
    this.sunGlow.renderOrder = -6;
    this.scene.add(this.sunGlow);

    const sunCore = new THREE.Mesh(
      new THREE.SphereGeometry(8.5, 24, 18),
      new THREE.MeshBasicMaterial({ color: 0xfff3b0, depthWrite: false })
    );
    sunCore.position.copy(sunPos);
    sunCore.renderOrder = -5;
    this.scene.add(sunCore);

    // 右側上空の三日月と月光ハロー
    const moonPos = new THREE.Vector3(92, 84, -96);
    const moonHaloCanvas = document.createElement('canvas');
    moonHaloCanvas.width = 256;
    moonHaloCanvas.height = 256;
    const mCtx = moonHaloCanvas.getContext('2d');
    const mGrad = mCtx.createRadialGradient(128, 128, 10, 128, 128, 126);
    mGrad.addColorStop(0, 'rgba(255, 250, 215, 0.65)');
    mGrad.addColorStop(0.35, 'rgba(220, 235, 255, 0.28)');
    mGrad.addColorStop(1, 'rgba(180, 210, 255, 0.0)');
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
    moonGlow.scale.set(42, 42, 1);
    moonGlow.renderOrder = -6;
    this.scene.add(moonGlow);

    // 2つの円の厳密な交点から先端まで綺麗な三日月シェイプを作成
    const rOuter = 9.2;
    const rInner = 8.0;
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
      new THREE.MeshBasicMaterial({ color: 0xfff4ba, depthWrite: false })
    );
    moonMesh.position.copy(moonPos);
    moonMesh.lookAt(0, 2, 0);
    moonMesh.rotateZ(0.24);
    moonMesh.renderOrder = -5;
    this.scene.add(moonMesh);

    // 右側（夜側）に輝く大小の星々
    const starCount = 220;
    const starPositions = new Float32Array(starCount * 3);
    const starPhases = new Float32Array(starCount);
    const starSizes = new Float32Array(starCount);

    let idx = 0;
    let seed = 17;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    while (idx < starCount) {
      const dir = new THREE.Vector3(
        (rand() * 1.12) - 0.08,
        (rand() * 1.18) - 0.22,
        (rand() - 0.5) * 2.0
      ).normalize();

      if (dir.x < -0.05 && rand() < 0.7) continue;

      const r = 215 + rand() * 35;
      starPositions[idx * 3] = dir.x * r;
      starPositions[idx * 3 + 1] = dir.y * r;
      starPositions[idx * 3 + 2] = dir.z * r;
      starPhases[idx] = rand() * Math.PI * 2;
      starSizes[idx] = 2.4 + rand() * 4.4;
      idx++;
    }

    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    starGeo.setAttribute('aPhase', new THREE.BufferAttribute(starPhases, 1));
    starGeo.setAttribute('aSize', new THREE.BufferAttribute(starSizes, 1));

    this.starUniforms = {
      uTime: { value: 0 }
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
          vAlpha = 0.52 + 0.48 * sin(uTime * 2.6 + aPhase);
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
          float glow = smoothstep(0.5, 0.05, d);
          gl_FragColor = vec4(1.0, 0.98, 0.86, glow * vAlpha);
        }
      `
    });

    const starPoints = new THREE.Points(starGeo, starMat);
    starPoints.renderOrder = -7;
    this.scene.add(starPoints);
  }

  _createMarbleTexture() {
    const size = 1024;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    const cx = size * 0.5;
    const cy = size * 0.5;

    // 上品な白〜極淡ブルー＆クリームの大理石ベース
    const bg = ctx.createRadialGradient(cx, cy, 40, cx, cy, size * 0.5);
    bg.addColorStop(0, '#fcfaff');
    bg.addColorStop(0.68, '#f3f1f8');
    bg.addColorStop(1, '#e6e2f0');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size, size);

    // 大理石のマーブル脈
    let seed = 42;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    for (let i = 0; i < 34; i++) {
      ctx.beginPath();
      let x = rand() * size;
      let y = rand() * size;
      let ang = rand() * Math.PI * 2;
      ctx.moveTo(x, y);
      for (let s = 0; s < 14; s++) {
        ang += (rand() - 0.5) * 0.85;
        x += Math.cos(ang) * 48;
        y += Math.sin(ang) * 48;
        ctx.lineTo(x, y);
      }
      ctx.strokeStyle = i % 3 === 0
        ? 'rgba(210, 195, 224, 0.34)'
        : (i % 3 === 1 ? 'rgba(176, 196, 222, 0.28)' : 'rgba(228, 200, 152, 0.26)');
      ctx.lineWidth = 1.5 + rand() * 5.5;
      ctx.lineCap = 'round';
      ctx.stroke();
    }

    // 中央のさりげない金の魔法陣風リング
    ctx.strokeStyle = 'rgba(218, 178, 92, 0.48)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.44, 0, Math.PI * 2);
    ctx.stroke();

    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.38, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.14, 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * size * 0.14, cy + Math.sin(a) * size * 0.14);
      ctx.lineTo(cx + Math.cos(a) * size * 0.38, cy + Math.sin(a) * size * 0.38);
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  _createMarbleFloor() {
    const marbleTex = this._createMarbleTexture();

    // transparent: true(opacity:1), depthWrite: false にして実体オブジェクト描画後に描くことで、
    // 実体キャラクターの上に反射が上書きされるのを防ぐ
    const topGeo = new THREE.CircleGeometry(this.floorRadius, 64);
    topGeo.rotateX(-Math.PI / 2);

    const topMat = new THREE.MeshBasicMaterial({
      map: marbleTex,
      transparent: true,
      opacity: 1.0,
      depthTest: true,
      depthWrite: false,
      stencilWrite: true,
      stencilRef: 1,
      stencilFunc: THREE.AlwaysStencilFunc,
      stencilZPass: THREE.ReplaceStencilOp
    });

    this.floorTopMesh = new THREE.Mesh(topGeo, topMat);
    this.floorTopMesh.position.y = 0;
    this.floorTopMesh.renderOrder = -2;
    this.scene.add(this.floorTopMesh);

    // 大理石プラットフォームの厚み・底面（下から浮いているように見える台座）
    const baseGeo = new THREE.CylinderGeometry(this.floorRadius, this.floorRadius * 0.9, 0.72, 64);
    const baseMat = new THREE.MeshToonMaterial({ color: 0xd9d4e8 });
    this.floorBaseMesh = new THREE.Mesh(baseGeo, baseMat);
    this.floorBaseMesh.position.y = -0.37;
    this.floorBaseMesh.renderOrder = 0;
    this.scene.add(this.floorBaseMesh);

    // 外周の金の縁取りリング
    const rimGeo = new THREE.TorusGeometry(this.floorRadius, 0.14, 12, 64);
    rimGeo.rotateX(Math.PI / 2);
    const rimMat = new THREE.MeshToonMaterial({ color: 0xebc25c });
    this.floorRimMesh = new THREE.Mesh(rimGeo, rimMat);
    this.floorRimMesh.position.y = 0.02;
    this.floorRimMesh.renderOrder = 0;
    this.scene.add(this.floorRimMesh);
  }

  _createFloatingDoor() {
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

    // 床の縁の少し先（z = doorZ）に浮いている門と扉
    this.doorGroup = new THREE.Group();
    this.doorGroup.position.set(0, 0.16, this.doorZ);
    this.scene.add(this.doorGroup);

    // 浮遊する石造り門枠（左右ピラー＋アーチ上枠）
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

    // 扉の向こう側の光の幕
    const portalGlow = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 3.65), exitGlowMat);
    portalGlow.position.set(0, 1.85, 0.18);
    this.doorGroup.add(portalGlow);

    // 両開きの重厚な木の扉（内側 -Z 方向へ開く）
    const doorWidth = 1.47;
    const doorHeight = 3.56;
    const doorDepth = 0.22;

    const buildDoorPair = (parentGroup, isReflection = false) => {
      const makeMat = (mat) => {
        if (!isReflection) return mat;
        return new THREE.MeshBasicMaterial({
          color: mat.color.getHex(),
          transparent: true,
          opacity: 0.24,
          depthWrite: false,
          depthTest: true,
          side: THREE.BackSide,
          stencilWrite: true,
          stencilRef: 1,
          stencilFunc: THREE.EqualStencilFunc
        });
      };

      const mDark = makeMat(woodDarkMat);
      const mFrame = makeMat(woodFrameMat);
      const mBelt = makeMat(metalBeltMat);
      const mGold = makeMat(goldMat);

      const createLeaf = (side) => {
        const pivot = new THREE.Group();
        pivot.position.set(side * 1.485, 0, -0.14);

        const dir = -side;
        const leafGroup = new THREE.Group();
        leafGroup.position.set(dir * (doorWidth * 0.5), doorHeight * 0.5, 0);
        pivot.add(leafGroup);

        const frameThick = 0.14;

        // 板本体を枠より内側に収めて側面・上下端でのZファイティングを防止
        leafGroup.add(
          new THREE.Mesh(
            new THREE.BoxGeometry(doorWidth - frameThick * 1.8, doorHeight - frameThick * 2.0, doorDepth),
            mDark
          )
        );

        // 上下の横枠は左右縦枠の内側に収め、角の面重なりをなくす
        const innerSpanW = doorWidth - frameThick * 2;
        const topF = new THREE.Mesh(new THREE.BoxGeometry(innerSpanW, frameThick, doorDepth + 0.04), mFrame);
        topF.position.y = doorHeight * 0.5 - frameThick * 0.5;
        leafGroup.add(topF);

        const botF = new THREE.Mesh(new THREE.BoxGeometry(innerSpanW, frameThick * 1.2, doorDepth + 0.04), mFrame);
        botF.position.y = -doorHeight * 0.5 + frameThick * 0.6;
        leafGroup.add(botF);

        const outerS = new THREE.Mesh(new THREE.BoxGeometry(frameThick, doorHeight, doorDepth + 0.04), mFrame);
        outerS.position.x = -dir * (doorWidth * 0.5 - frameThick * 0.5);
        leafGroup.add(outerS);

        const innerS = new THREE.Mesh(new THREE.BoxGeometry(frameThick, doorHeight, doorDepth + 0.04), mFrame);
        innerS.position.x = dir * (doorWidth * 0.5 - frameThick * 0.5);
        leafGroup.add(innerS);

        for (const by of [-0.88, 0.82]) {
          const strap = new THREE.Mesh(new THREE.BoxGeometry(doorWidth - 0.04, 0.18, doorDepth + 0.06), mBelt);
          strap.position.y = by;
          leafGroup.add(strap);
        }

        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.028, 8, 16), mGold);
        ring.position.set(dir * (doorWidth * 0.5 - 0.28), -0.22, -doorDepth * 0.5 - 0.05);
        leafGroup.add(ring);

        parentGroup.add(pivot);
        return pivot;
      };

      return {
        left: createLeaf(-1),
        right: createLeaf(1)
      };
    };

    const realLeaves = buildDoorPair(this.doorGroup, false);
    this.leftDoorPivot = realLeaves.left;
    this.rightDoorPivot = realLeaves.right;

    // 扉と門枠の床面反射メッシュ
    this.doorReflectGroup = new THREE.Group();
    this.doorReflectGroup.position.set(0, -0.16, this.doorZ);
    this.doorReflectGroup.scale.set(1, -1, 1);
    this.doorReflectGroup.renderOrder = -1;
    this.scene.add(this.doorReflectGroup);

    const reflStoneMat = new THREE.MeshBasicMaterial({
      color: 0xf6f2fa,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      depthTest: true,
      side: THREE.BackSide,
      stencilWrite: true,
      stencilRef: 1,
      stencilFunc: THREE.EqualStencilFunc
    });

    const rpL = new THREE.Mesh(new THREE.BoxGeometry(0.65, 4.1, 0.75), reflStoneMat);
    rpL.position.set(-1.82, 2.05, 0);
    this.doorReflectGroup.add(rpL);

    const rpR = new THREE.Mesh(new THREE.BoxGeometry(0.65, 4.1, 0.75), reflStoneMat);
    rpR.position.set(1.82, 2.05, 0);
    this.doorReflectGroup.add(rpR);

    const rLintel = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.65, 0.85), reflStoneMat);
    rLintel.position.set(0, 4.15, 0);
    this.doorReflectGroup.add(rLintel);

    const reflLeaves = buildDoorPair(this.doorReflectGroup, true);
    this.reflLeftDoorPivot = reflLeaves.left;
    this.reflRightDoorPivot = reflLeaves.right;
  }

  _createWarpPortal() {
    // 扉と反対側（z = -11.6）に浮く軽量な光の円形ワープポータル
    const portalCanvas = document.createElement('canvas');
    portalCanvas.width = 256;
    portalCanvas.height = 256;
    const ctx = portalCanvas.getContext('2d');

    const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 124);
    grad.addColorStop(0.0, 'rgba(255, 255, 255, 0.96)');
    grad.addColorStop(0.35, 'rgba(148, 232, 255, 0.86)');
    grad.addColorStop(0.72, 'rgba(255, 165, 224, 0.65)');
    grad.addColorStop(0.92, 'rgba(130, 225, 255, 0.42)');
    grad.addColorStop(1.0, 'rgba(130, 225, 255, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    // 淡い渦巻き模様
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 4;
    for (let i = 0; i < 3; i++) {
      const a0 = (i / 3) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(128, 128, 52 + i * 16, a0, a0 + Math.PI * 0.9);
      ctx.stroke();
    }

    const portalTex = new THREE.CanvasTexture(portalCanvas);
    portalTex.encoding = THREE.sRGBEncoding;

    this.portalGroup = new THREE.Group();
    this.portalGroup.position.set(0, 1.75, this.portalZ);
    this.scene.add(this.portalGroup);

    this.portalDisc = new THREE.Mesh(
      new THREE.CircleGeometry(1.48, 36),
      new THREE.MeshBasicMaterial({
        map: portalTex,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide
      })
    );
    this.portalGroup.add(this.portalDisc);

    this.portalOuterRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.5, 0.075, 10, 40),
      new THREE.MeshBasicMaterial({ color: 0xbef2ff })
    );
    this.portalGroup.add(this.portalOuterRing);

    this.portalInnerRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.22, 0.035, 8, 36),
      new THREE.MeshBasicMaterial({ color: 0xffd0ee })
    );
    this.portalGroup.add(this.portalInnerRing);

    // 床面反射用ポータル
    this.portalReflectGroup = new THREE.Group();
    this.portalReflectGroup.position.set(0, -1.75, this.portalZ);
    this.portalReflectGroup.scale.set(1, -1, 1);
    this.portalReflectGroup.renderOrder = -1;
    this.scene.add(this.portalReflectGroup);

    this.portalReflectDisc = new THREE.Mesh(
      new THREE.CircleGeometry(1.48, 28),
      new THREE.MeshBasicMaterial({
        map: portalTex,
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
        depthTest: true,
        side: THREE.DoubleSide,
        stencilWrite: true,
        stencilRef: 1,
        stencilFunc: THREE.EqualStencilFunc
      })
    );
    this.portalReflectGroup.add(this.portalReflectDisc);

    const reflRingMat = new THREE.MeshBasicMaterial({
      color: 0xbef2ff,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      depthTest: true,
      side: THREE.BackSide,
      stencilWrite: true,
      stencilRef: 1,
      stencilFunc: THREE.EqualStencilFunc
    });
    const reflOuterRing = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.075, 8, 32), reflRingMat);
    this.portalReflectGroup.add(reflOuterRing);
  }

  isPlayerInPortal(pos) {
    if (!pos) return false;
    const dx = pos.x;
    const dz = pos.z - this.portalZ;
    return Math.hypot(dx, dz) < 1.38 && pos.y >= 0 && pos.y < 3.4;
  }

  _createFlyWarpPortal() {
    // 夜空側（x = 11.6, z = 0）に浮く星と月色の円形ワープポータル
    const portalCanvas = document.createElement('canvas');
    portalCanvas.width = 256;
    portalCanvas.height = 256;
    const ctx = portalCanvas.getContext('2d');

    const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 124);
    grad.addColorStop(0.0, 'rgba(255, 250, 232, 0.98)');
    grad.addColorStop(0.32, 'rgba(245, 205, 255, 0.88)');
    grad.addColorStop(0.68, 'rgba(164, 108, 255, 0.76)');
    grad.addColorStop(0.92, 'rgba(116, 62, 224, 0.48)');
    grad.addColorStop(1.0, 'rgba(116, 62, 224, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    ctx.strokeStyle = 'rgba(255, 248, 200, 0.65)';
    ctx.lineWidth = 4;
    for (let i = 0; i < 3; i++) {
      const a0 = (i / 3) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(128, 128, 52 + i * 16, a0, a0 + Math.PI * 0.9);
      ctx.stroke();
    }

    const portalTex = new THREE.CanvasTexture(portalCanvas);
    portalTex.encoding = THREE.sRGBEncoding;

    this.flyPortalGroup = new THREE.Group();
    this.flyPortalGroup.position.set(this.flyPortalX, 1.75, this.flyPortalZ);
    this.flyPortalGroup.rotation.y = -Math.atan2(this.flyPortalX, -this.flyPortalZ);
    this.scene.add(this.flyPortalGroup);

    this.flyPortalDisc = new THREE.Mesh(
      new THREE.CircleGeometry(1.48, 36),
      new THREE.MeshBasicMaterial({
        map: portalTex,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide
      })
    );
    this.flyPortalGroup.add(this.flyPortalDisc);

    const outerRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.5, 0.075, 10, 40),
      new THREE.MeshBasicMaterial({ color: 0xffe17d })
    );
    this.flyPortalGroup.add(outerRing);

    const innerRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.22, 0.035, 8, 36),
      new THREE.MeshBasicMaterial({ color: 0xc99eff })
    );
    this.flyPortalGroup.add(innerRing);

    // 床面反射用ポータル
    this.flyPortalReflectGroup = new THREE.Group();
    this.flyPortalReflectGroup.position.set(this.flyPortalX, -1.75, this.flyPortalZ);
    this.flyPortalReflectGroup.rotation.y = -Math.atan2(this.flyPortalX, -this.flyPortalZ);
    this.flyPortalReflectGroup.scale.set(1, -1, 1);
    this.flyPortalReflectGroup.renderOrder = -1;
    this.scene.add(this.flyPortalReflectGroup);

    this.flyPortalReflectDisc = new THREE.Mesh(
      new THREE.CircleGeometry(1.48, 28),
      new THREE.MeshBasicMaterial({
        map: portalTex,
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
        depthTest: true,
        side: THREE.DoubleSide,
        stencilWrite: true,
        stencilRef: 1,
        stencilFunc: THREE.EqualStencilFunc
      })
    );
    this.flyPortalReflectGroup.add(this.flyPortalReflectDisc);

    const reflRingMat = new THREE.MeshBasicMaterial({
      color: 0xffe17d,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      depthTest: true,
      side: THREE.BackSide,
      stencilWrite: true,
      stencilRef: 1,
      stencilFunc: THREE.EqualStencilFunc
    });
    const reflOuterRing = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.075, 8, 32), reflRingMat);
    this.flyPortalReflectGroup.add(reflOuterRing);
  }

  isPlayerInFlyPortal(pos) {
    if (!pos) return false;
    const dx = pos.x - this.flyPortalX;
    const dz = pos.z - this.flyPortalZ;
    return Math.hypot(dx, dz) < 1.38 && pos.y >= 0 && pos.y < 3.4;
  }

  _createPinballWarpPortal() {
    // 昼空側（x = -5.8, z = -10.0）に浮く太陽とスーパーボールグミ色の円形ワープポータル
    const portalCanvas = document.createElement('canvas');
    portalCanvas.width = 256;
    portalCanvas.height = 256;
    const ctx = portalCanvas.getContext('2d');

    const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 124);
    grad.addColorStop(0.0, 'rgba(255, 255, 245, 0.98)');
    grad.addColorStop(0.32, 'rgba(255, 212, 138, 0.90)');
    grad.addColorStop(0.68, 'rgba(255, 112, 152, 0.78)');
    grad.addColorStop(0.92, 'rgba(255, 178, 92, 0.45)');
    grad.addColorStop(1.0, 'rgba(255, 178, 92, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    ctx.strokeStyle = 'rgba(255, 252, 224, 0.7)';
    ctx.lineWidth = 4;
    for (let i = 0; i < 3; i++) {
      const a0 = (i / 3) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(128, 128, 52 + i * 16, a0, a0 + Math.PI * 0.9);
      ctx.stroke();
    }

    const portalTex = new THREE.CanvasTexture(portalCanvas);
    portalTex.encoding = THREE.sRGBEncoding;

    this.pinballPortalGroup = new THREE.Group();
    this.pinballPortalGroup.position.set(this.pinballPortalX, 1.75, this.pinballPortalZ);
    this.pinballPortalGroup.rotation.y = -Math.atan2(this.pinballPortalX, -this.pinballPortalZ);
    this.scene.add(this.pinballPortalGroup);

    this.pinballPortalDisc = new THREE.Mesh(
      new THREE.CircleGeometry(1.48, 36),
      new THREE.MeshBasicMaterial({
        map: portalTex,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide
      })
    );
    this.pinballPortalGroup.add(this.pinballPortalDisc);

    const outerRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.5, 0.075, 10, 40),
      new THREE.MeshBasicMaterial({ color: 0xff7aa8 })
    );
    this.pinballPortalGroup.add(outerRing);

    const innerRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.22, 0.035, 8, 36),
      new THREE.MeshBasicMaterial({ color: 0xffe073 })
    );
    this.pinballPortalGroup.add(innerRing);

    // 床面反射用ポータル
    this.pinballPortalReflectGroup = new THREE.Group();
    this.pinballPortalReflectGroup.position.set(this.pinballPortalX, -1.75, this.pinballPortalZ);
    this.pinballPortalReflectGroup.rotation.y = -Math.atan2(this.pinballPortalX, -this.pinballPortalZ);
    this.pinballPortalReflectGroup.scale.set(1, -1, 1);
    this.pinballPortalReflectGroup.renderOrder = -1;
    this.scene.add(this.pinballPortalReflectGroup);

    this.pinballPortalReflectDisc = new THREE.Mesh(
      new THREE.CircleGeometry(1.48, 28),
      new THREE.MeshBasicMaterial({
        map: portalTex,
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
        depthTest: true,
        side: THREE.DoubleSide,
        stencilWrite: true,
        stencilRef: 1,
        stencilFunc: THREE.EqualStencilFunc
      })
    );
    this.pinballPortalReflectGroup.add(this.pinballPortalReflectDisc);

    const reflRingMat = new THREE.MeshBasicMaterial({
      color: 0xff7aa8,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      depthTest: true,
      side: THREE.BackSide,
      stencilWrite: true,
      stencilRef: 1,
      stencilFunc: THREE.EqualStencilFunc
    });
    const reflOuterRing = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.075, 8, 32), reflRingMat);
    this.pinballPortalReflectGroup.add(reflOuterRing);
  }

  isPlayerInPinballPortal(pos) {
    if (!pos) return false;
    const dx = pos.x - this.pinballPortalX;
    const dz = pos.z - this.pinballPortalZ;
    return Math.hypot(dx, dz) < 1.38 && pos.y >= 0 && pos.y < 3.4;
  }

  _createHideSeekWarpPortal() {
    // 昼空側・一番左（x = -10.2, z = -5.6）に浮くとうめい＆水色サングラスのワープポータル
    const portalCanvas = document.createElement('canvas');
    portalCanvas.width = 256;
    portalCanvas.height = 256;
    const ctx = portalCanvas.getContext('2d');

    const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 124);
    grad.addColorStop(0.0, 'rgba(240, 255, 255, 0.98)');
    grad.addColorStop(0.34, 'rgba(170, 246, 255, 0.90)');
    grad.addColorStop(0.68, 'rgba(72, 212, 248, 0.78)');
    grad.addColorStop(0.92, 'rgba(120, 190, 255, 0.44)');
    grad.addColorStop(1.0, 'rgba(120, 190, 255, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.lineWidth = 4;
    for (let i = 0; i < 3; i++) {
      const a0 = (i / 3) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(128, 128, 52 + i * 16, a0, a0 + Math.PI * 0.9);
      ctx.stroke();
    }

    const portalTex = new THREE.CanvasTexture(portalCanvas);
    portalTex.encoding = THREE.sRGBEncoding;

    this.hideSeekPortalGroup = new THREE.Group();
    this.hideSeekPortalGroup.position.set(this.hideSeekPortalX, 1.75, this.hideSeekPortalZ);
    this.hideSeekPortalGroup.rotation.y = -Math.atan2(this.hideSeekPortalX, -this.hideSeekPortalZ);
    this.scene.add(this.hideSeekPortalGroup);

    this.hideSeekPortalDisc = new THREE.Mesh(
      new THREE.CircleGeometry(1.48, 36),
      new THREE.MeshBasicMaterial({
        map: portalTex,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide
      })
    );
    this.hideSeekPortalGroup.add(this.hideSeekPortalDisc);

    const outerRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.5, 0.075, 10, 40),
      new THREE.MeshBasicMaterial({ color: 0x62e5ff })
    );
    this.hideSeekPortalGroup.add(outerRing);

    const innerRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.22, 0.035, 8, 36),
      new THREE.MeshBasicMaterial({ color: 0xdafaff })
    );
    this.hideSeekPortalGroup.add(innerRing);

    // 床面反射用ポータル
    this.hideSeekPortalReflectGroup = new THREE.Group();
    this.hideSeekPortalReflectGroup.position.set(this.hideSeekPortalX, -1.75, this.hideSeekPortalZ);
    this.hideSeekPortalReflectGroup.rotation.y = -Math.atan2(this.hideSeekPortalX, -this.hideSeekPortalZ);
    this.hideSeekPortalReflectGroup.scale.set(1, -1, 1);
    this.hideSeekPortalReflectGroup.renderOrder = -1;
    this.scene.add(this.hideSeekPortalReflectGroup);

    this.hideSeekPortalReflectDisc = new THREE.Mesh(
      new THREE.CircleGeometry(1.48, 28),
      new THREE.MeshBasicMaterial({
        map: portalTex,
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
        depthTest: true,
        side: THREE.DoubleSide,
        stencilWrite: true,
        stencilRef: 1,
        stencilFunc: THREE.EqualStencilFunc
      })
    );
    this.hideSeekPortalReflectGroup.add(this.hideSeekPortalReflectDisc);

    const reflRingMat = new THREE.MeshBasicMaterial({
      color: 0x62e5ff,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      depthTest: true,
      side: THREE.BackSide,
      stencilWrite: true,
      stencilRef: 1,
      stencilFunc: THREE.EqualStencilFunc
    });
    const reflOuterRing = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.075, 8, 32), reflRingMat);
    this.hideSeekPortalReflectGroup.add(reflOuterRing);
  }

  isPlayerInHideSeekPortal(pos) {
    if (!pos) return false;
    const dx = pos.x - this.hideSeekPortalX;
    const dz = pos.z - this.hideSeekPortalZ;
    return Math.hypot(dx, dz) < 1.38 && pos.y >= 0 && pos.y < 3.4;
  }

  _createGrandPrixWarpPortal() {
    // 夜空側・一番右（x = 10.2, z = -5.6）に浮くマジカルフライグランプリのワープポータル
    const portalCanvas = document.createElement('canvas');
    portalCanvas.width = 256;
    portalCanvas.height = 256;
    const ctx = portalCanvas.getContext('2d');

    const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 124);
    grad.addColorStop(0.0, 'rgba(255, 255, 240, 0.98)');
    grad.addColorStop(0.32, 'rgba(130, 248, 185, 0.90)');
    grad.addColorStop(0.66, 'rgba(72, 206, 255, 0.80)');
    grad.addColorStop(0.92, 'rgba(255, 210, 96, 0.48)');
    grad.addColorStop(1.0, 'rgba(255, 210, 96, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.lineWidth = 4;
    for (let i = 0; i < 3; i++) {
      const a0 = (i / 3) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(128, 128, 52 + i * 16, a0, a0 + Math.PI * 0.9);
      ctx.stroke();
    }

    const portalTex = new THREE.CanvasTexture(portalCanvas);
    portalTex.encoding = THREE.sRGBEncoding;

    this.grandPrixPortalGroup = new THREE.Group();
    this.grandPrixPortalGroup.position.set(this.grandPrixPortalX, 1.75, this.grandPrixPortalZ);
    this.grandPrixPortalGroup.rotation.y = -Math.atan2(this.grandPrixPortalX, -this.grandPrixPortalZ);
    this.scene.add(this.grandPrixPortalGroup);

    this.grandPrixPortalDisc = new THREE.Mesh(
      new THREE.CircleGeometry(1.48, 36),
      new THREE.MeshBasicMaterial({
        map: portalTex,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide
      })
    );
    this.grandPrixPortalGroup.add(this.grandPrixPortalDisc);

    const outerRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.5, 0.075, 10, 40),
      new THREE.MeshBasicMaterial({ color: 0x52f298 })
    );
    this.grandPrixPortalGroup.add(outerRing);

    const innerRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.22, 0.035, 8, 36),
      new THREE.MeshBasicMaterial({ color: 0xffe473 })
    );
    this.grandPrixPortalGroup.add(innerRing);

    // 床面反射用ポータル
    this.grandPrixPortalReflectGroup = new THREE.Group();
    this.grandPrixPortalReflectGroup.position.set(this.grandPrixPortalX, -1.75, this.grandPrixPortalZ);
    this.grandPrixPortalReflectGroup.rotation.y = -Math.atan2(this.grandPrixPortalX, -this.grandPrixPortalZ);
    this.grandPrixPortalReflectGroup.scale.set(1, -1, 1);
    this.grandPrixPortalReflectGroup.renderOrder = -1;
    this.scene.add(this.grandPrixPortalReflectGroup);

    this.grandPrixPortalReflectDisc = new THREE.Mesh(
      new THREE.CircleGeometry(1.48, 28),
      new THREE.MeshBasicMaterial({
        map: portalTex,
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
        depthTest: true,
        side: THREE.DoubleSide,
        stencilWrite: true,
        stencilRef: 1,
        stencilFunc: THREE.EqualStencilFunc
      })
    );
    this.grandPrixPortalReflectGroup.add(this.grandPrixPortalReflectDisc);

    const reflRingMat = new THREE.MeshBasicMaterial({
      color: 0x52f298,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      depthTest: true,
      side: THREE.BackSide,
      stencilWrite: true,
      stencilRef: 1,
      stencilFunc: THREE.EqualStencilFunc
    });
    const reflOuterRing = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.075, 8, 32), reflRingMat);
    this.grandPrixPortalReflectGroup.add(reflOuterRing);
  }

  isPlayerInGrandPrixPortal(pos) {
    if (!pos) return false;
    const dx = pos.x - this.grandPrixPortalX;
    const dz = pos.z - this.grandPrixPortalZ;
    return Math.hypot(dx, dz) < 1.38 && pos.y >= 0 && pos.y < 3.4;
  }

  _createTransparentCoinGlowTexture() {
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

  _createTransparentCoins() {
    const coinGeo = new THREE.OctahedronGeometry(0.55, 0);
    coinGeo.scale(0.92, 1.12, 0.55);
    const coinMat = new THREE.MeshBasicMaterial({
      color: 0xbef6ff,
      transparent: true,
      opacity: 0.88
    });
    const glowTex = this._createTransparentCoinGlowTexture();
    const glowMat = new THREE.SpriteMaterial({
      map: glowTex,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    const count = 10;
    const ringRadius = 6.6;
    const baseY = 1.6;

    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2;
      const basePos = new THREE.Vector3(
        Math.cos(ang) * ringRadius,
        baseY,
        Math.sin(ang) * ringRadius
      );
      const group = new THREE.Group();
      group.position.copy(basePos);

      const mesh = new THREE.Mesh(coinGeo, coinMat);
      group.add(mesh);

      const glow = new THREE.Sprite(glowMat);
      glow.scale.set(2.0, 2.0, 1);
      group.add(glow);

      group.visible = false;
      this.scene.add(group);

      this.transparentCoins.push({
        id: `castle_interior_tcoin_${i}`,
        group,
        mesh,
        basePos,
        phase: i * 0.65,
        collecting: false,
        collectAge: 0
      });
    }
  }

  resetTransparentCoins() {
    this.collectedTransparentCoins.clear();
    for (const coin of this.transparentCoins) {
      coin.collecting = false;
      coin.collectAge = 0;
      coin.group.scale.setScalar(1.0);
      coin.group.position.copy(coin.basePos);
      coin.group.visible = false;
    }
  }

  updateTransparentCoins(dt, playerPos, playerRadius, isSunglassesOn, canCollect) {
    let collectedCount = 0;
    const hitDist = playerRadius + 0.98;
    const hitDistSq = hitDist * hitDist;

    for (const coin of this.transparentCoins) {
      if (coin.collecting) {
        coin.collectAge += dt;
        const t = coin.collectAge / 0.34;
        if (t >= 1.0) {
          coin.collecting = false;
          coin.group.visible = false;
          coin.group.scale.setScalar(1.0);
          coin.group.position.copy(coin.basePos);
        } else {
          coin.group.visible = isSunglassesOn;
          coin.group.position.y = coin.basePos.y + Math.sin(t * Math.PI * 0.5) * 1.45;
          coin.mesh.rotation.y += dt * 16.0;
          const sc = t < 0.25
            ? THREE.MathUtils.lerp(1.0, 1.35, t / 0.25)
            : THREE.MathUtils.lerp(1.35, 0.0, (t - 0.25) / 0.75);
          coin.group.scale.setScalar(Math.max(0.001, sc));
        }
        continue;
      }

      if (!isSunglassesOn || this.collectedTransparentCoins.has(coin.id)) {
        coin.group.visible = false;
        continue;
      }

      coin.group.visible = true;
      const bob = Math.sin(this.time * 2.6 + coin.phase) * 0.14;
      coin.group.position.y = coin.basePos.y + bob;
      coin.mesh.rotation.y = this.time * 2.2 + coin.phase;
      coin.group.scale.setScalar(1.0);

      if (canCollect && playerPos) {
        const dx = playerPos.x - coin.basePos.x;
        const dy = playerPos.y - (coin.basePos.y + bob);
        const dz = playerPos.z - coin.basePos.z;
        if (dx * dx + dy * dy + dz * dz <= hitDistSq) {
          coin.collecting = true;
          coin.collectAge = 0;
          this.collectedTransparentCoins.add(coin.id);
          collectedCount++;
        }
      }
    }

    return collectedCount;
  }

  _syncPlayerReflection(key, playerObj, visible) {
    let entry = this.reflectionPool.get(key);
    if (!entry && playerObj) {
      const root = new THREE.Group();
      root.scale.set(1, -1, 1);
      root.renderOrder = -1;

      const bodyPivot = new THREE.Group();
      root.add(bodyPivot);

      const rollHolder = new THREE.Group();
      bodyPivot.add(rollHolder);

      const geo = new THREE.SphereGeometry(playerObj.radius, 28, 24);
      const mat = new THREE.MeshBasicMaterial({
        map: playerObj.faceTexture,
        transparent: true,
        opacity: 0.30,
        depthWrite: false,
        depthTest: true,
        side: THREE.BackSide,
        stencilWrite: true,
        stencilRef: 1,
        stencilFunc: THREE.EqualStencilFunc
      });

      const sphere = new THREE.Mesh(geo, mat);
      sphere.rotation.y = -Math.PI / 2;
      rollHolder.add(sphere);

      this.scene.add(root);
      entry = { root, bodyPivot, rollHolder, mat };
      this.reflectionPool.set(key, entry);
    }

    if (!entry) return;

    if (!visible || !playerObj || this.isFloorHidden) {
      entry.root.visible = false;
      return;
    }

    if (entry.mat.map !== playerObj.faceTexture) {
      entry.mat.map = playerObj.faceTexture;
      entry.mat.needsUpdate = true;
    }

    entry.root.visible = true;
    const xzScale = 1 / Math.sqrt(playerObj.squashY);
    entry.bodyPivot.scale.set(xzScale, playerObj.squashY, xzScale);

    const bottomOffset = (playerObj.squashY - 1.0) * playerObj.radius * 0.65;
    entry.root.position.set(
      playerObj.position.x,
      -(playerObj.position.y + bottomOffset),
      playerObj.position.z
    );
    entry.rollHolder.quaternion.copy(playerObj.rollQuat);
  }

  updateFloorVisibility(camPos, lookTarget) {
    let hideFloor = false;
    if (camPos && lookTarget && camPos.y < 0.08) {
      const denom = lookTarget.y - camPos.y;
      if (denom > 0.001) {
        const t = THREE.MathUtils.clamp((0.0 - camPos.y) / denom, 0, 1);
        const ix = camPos.x + (lookTarget.x - camPos.x) * t;
        const iz = camPos.z + (lookTarget.z - camPos.z) * t;
        if (Math.hypot(ix, iz) <= this.floorRadius + 0.8) {
          hideFloor = true;
        }
      } else {
        hideFloor = true;
      }
    }

    this.isFloorHidden = hideFloor;
    this.floorTopMesh.visible = !hideFloor;
    this.floorBaseMesh.visible = !hideFloor;
    this.floorRimMesh.visible = !hideFloor;
    this.doorReflectGroup.visible = !hideFloor;
    this.stairReflectGroup.visible = !hideFloor;
    this.upperDoorReflectGroup.visible = !hideFloor;
    this.portalReflectGroup.visible = !hideFloor;
    this.flyPortalReflectGroup.visible = !hideFloor;
    this.pinballPortalReflectGroup.visible = !hideFloor;
    this.hideSeekPortalReflectGroup.visible = !hideFloor;
    this.grandPrixPortalReflectGroup.visible = !hideFloor;

    if (hideFloor) {
      for (const entry of this.reflectionPool.values()) {
        entry.root.visible = false;
      }
    }
    return hideFloor;
  }

  resetDoor() {
    this.openAmount = 0;
    this.leftDoorPivot.rotation.y = 0;
    this.rightDoorPivot.rotation.y = 0;
    this.reflLeftDoorPivot.rotation.y = 0;
    this.reflRightDoorPivot.rotation.y = 0;

    this.upperDoorOpenAmount = 0;
    this.upperLeftDoorPivot.rotation.y = 0;
    this.upperRightDoorPivot.rotation.y = 0;
    this.reflUpperLeftDoorPivot.rotation.y = 0;
    this.reflUpperRightDoorPivot.rotation.y = 0;
  }

  update(dt, playerPos, partnerPos, localPlayer, remotePlayer, isPartnerInCastle) {
    this.time += dt;
    this.starUniforms.uTime.value = this.time;

    // 浮いている扉がふわふわわずかに揺れる
    const floatY = Math.sin(this.time * 1.4) * 0.08;
    this.doorGroup.position.y = 0.16 + floatY;
    this.doorReflectGroup.position.y = -(0.16 + floatY);

    // ワープポータルのアニメーション
    const portalFloatY = Math.sin(this.time * 1.8) * 0.09;
    const pulse = 1.0 + Math.sin(this.time * 2.6) * 0.035;
    this.portalGroup.position.y = 1.75 + portalFloatY;
    this.portalGroup.scale.setScalar(pulse);
    this.portalDisc.rotation.z = this.time * 0.85;
    this.portalReflectGroup.position.y = -(1.75 + portalFloatY);
    this.portalReflectGroup.scale.set(pulse, -pulse, pulse);
    this.portalReflectDisc.rotation.z = this.time * 0.85;

    // 夜空側（フライコンテスト）ポータルのアニメーション
    const flyFloatY = Math.sin(this.time * 1.8 + 1.2) * 0.09;
    const flyPulse = 1.0 + Math.sin(this.time * 2.6 + 1.2) * 0.035;
    this.flyPortalGroup.position.y = 1.75 + flyFloatY;
    this.flyPortalGroup.scale.setScalar(flyPulse);
    this.flyPortalDisc.rotation.z = -this.time * 0.85;
    this.flyPortalReflectGroup.position.y = -(1.75 + flyFloatY);
    this.flyPortalReflectGroup.scale.set(flyPulse, -flyPulse, flyPulse);
    this.flyPortalReflectDisc.rotation.z = -this.time * 0.85;

    // 昼空側（ピンボールパニック）ポータルのアニメーション
    const pinFloatY = Math.sin(this.time * 1.8 + 2.4) * 0.09;
    const pinPulse = 1.0 + Math.sin(this.time * 2.6 + 2.4) * 0.035;
    this.pinballPortalGroup.position.y = 1.75 + pinFloatY;
    this.pinballPortalGroup.scale.setScalar(pinPulse);
    this.pinballPortalDisc.rotation.z = this.time * 0.95;
    this.pinballPortalReflectGroup.position.y = -(1.75 + pinFloatY);
    this.pinballPortalReflectGroup.scale.set(pinPulse, -pinPulse, pinPulse);
    this.pinballPortalReflectDisc.rotation.z = this.time * 0.95;

    // 昼空側・一番左（とうめいかくれんぼ）ポータルのアニメーション
    const hsFloatY = Math.sin(this.time * 1.8 + 3.6) * 0.09;
    const hsPulse = 1.0 + Math.sin(this.time * 2.6 + 3.6) * 0.035;
    this.hideSeekPortalGroup.position.y = 1.75 + hsFloatY;
    this.hideSeekPortalGroup.scale.setScalar(hsPulse);
    this.hideSeekPortalDisc.rotation.z = -this.time * 0.9;
    this.hideSeekPortalReflectGroup.position.y = -(1.75 + hsFloatY);
    this.hideSeekPortalReflectGroup.scale.set(hsPulse, -hsPulse, hsPulse);
    this.hideSeekPortalReflectDisc.rotation.z = -this.time * 0.9;

    // 夜空側・一番右（マジカルフライグランプリ）ポータルのアニメーション
    const gpFloatY = Math.sin(this.time * 1.8 + 4.8) * 0.09;
    const gpPulse = 1.0 + Math.sin(this.time * 2.6 + 4.8) * 0.035;
    this.grandPrixPortalGroup.position.y = 1.75 + gpFloatY;
    this.grandPrixPortalGroup.scale.setScalar(gpPulse);
    this.grandPrixPortalDisc.rotation.z = this.time * 0.95;
    this.grandPrixPortalReflectGroup.position.y = -(1.75 + gpFloatY);
    this.grandPrixPortalReflectGroup.scale.set(gpPulse, -gpPulse, gpPulse);
    this.grandPrixPortalReflectDisc.rotation.z = this.time * 0.95;

    // 扉の自動開閉（内側 -Z 側に開くため広めに反応）
    const distLocal = playerPos
      ? Math.hypot(playerPos.x, playerPos.z - this.doorZ)
      : Infinity;
    const distPartner = partnerPos
      ? Math.hypot(partnerPos.x, partnerPos.z - this.doorZ)
      : Infinity;
    const minDist = Math.min(distLocal, distPartner);

    let shouldOpen = this.openAmount > 0.5 ? minDist < 9.0 : minDist < 7.6;
    if (!shouldOpen && minDist < 3.4) {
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
    this.reflLeftDoorPivot.rotation.y = this.doorOpenAngle * eased;
    this.reflRightDoorPivot.rotation.y = -this.doorOpenAngle * eased;

    // 階段上の扉の自動開閉
    const getUpperDist = (pos) => {
      if (!pos) return Infinity;
      const dy = pos.y - this.stairTopY;
      if (dy < -2.2 || dy > 4.5) return Infinity;
      return Math.hypot(pos.x - this.upperDoorPos.x, pos.z - this.upperDoorPos.z);
    };
    const minUpperDist = Math.min(getUpperDist(playerPos), getUpperDist(partnerPos));
    const upperShouldOpen = this.upperDoorOpenAmount > 0.5 ? minUpperDist < 6.2 : minUpperDist < 5.0;
    const upperTarget = upperShouldOpen ? 1.0 : 0.0;
    const upperSpeed = upperShouldOpen ? 3.2 : 2.4;
    if (this.upperDoorOpenAmount < upperTarget) {
      this.upperDoorOpenAmount = Math.min(upperTarget, this.upperDoorOpenAmount + dt * upperSpeed);
    } else if (this.upperDoorOpenAmount > upperTarget) {
      this.upperDoorOpenAmount = Math.max(upperTarget, this.upperDoorOpenAmount - dt * upperSpeed);
    }

    const upperEased = this.upperDoorOpenAmount * this.upperDoorOpenAmount * (3 - 2 * this.upperDoorOpenAmount);
    this.upperLeftDoorPivot.rotation.y = this.doorOpenAngle * upperEased;
    this.upperRightDoorPivot.rotation.y = -this.doorOpenAngle * upperEased;
    this.reflUpperLeftDoorPivot.rotation.y = this.doorOpenAngle * upperEased;
    this.reflUpperRightDoorPivot.rotation.y = -this.doorOpenAngle * upperEased;

    // 床面へのプレイヤー反射を同期
    this._syncPlayerReflection('local', localPlayer, true);
    this._syncPlayerReflection('remote', remotePlayer, !!(remotePlayer && isPartnerInCastle));
  }

  resolveCollisions(pos, vel, radius) {
    let hitGround = false;
    let hardLandingVn = 0;

    // 大理石の床面（y = 0）への着地
    const horizDist = Math.hypot(pos.x, pos.z);
    if (pos.y - radius <= 0.0 && horizDist <= this.floorRadius + radius * 0.5) {
      if (vel.y < hardLandingVn) hardLandingVn = vel.y;
      pos.y = radius;
      if (vel.y < 0) vel.y = 0;
      hitGround = true;
    }

    // 螺旋階段・踊り場のスロープ当たり判定（内側は開放して落ちたら下の床へ）
    if (horizDist >= this.stairInnerR - radius * 0.45 && horizDist <= this.stairOuterR + radius * 0.65) {
      const th = this._getContinuousTheta(pos.x, pos.z);
      if (th <= this.thetaStart + 0.08 && th >= this.thetaLandingEnd - 0.06) {
        const surfY = this._getStairSurfaceY(th);
        if (pos.y - radius <= surfY + 0.14 && pos.y >= surfY - 0.95 && vel.y <= 3.5) {
          if (vel.y < hardLandingVn) hardLandingVn = vel.y;
          pos.y = surfY + radius;
          if (vel.y < 0) vel.y = 0;
          hitGround = true;
        } else if (pos.y < surfY - 0.48 && pos.y + radius > surfY - 0.62 && vel.y > 0) {
          pos.y = surfY - 0.62 - radius;
          vel.y = 0;
        }
      }
    }

    // 上のドア（石柱・閉じた扉）の当たり判定
    if (pos.y + radius > this.stairTopY - 0.2 && pos.y - radius < this.stairTopY + 3.4) {
      const dxD = pos.x - this.upperDoorPos.x;
      const dzD = pos.z - this.upperDoorPos.z;
      const cosY = Math.cos(this.upperDoorYaw);
      const sinY = Math.sin(this.upperDoorYaw);
      let lx = dxD * cosY - dzD * sinY;
      let lz = dxD * sinY + dzD * cosY;
      let lvx = vel.x * cosY - vel.z * sinY;
      let lvz = vel.x * sinY + vel.z * cosY;

      const s = 0.68;
      const pillars = [
        { minX: -2.15 * s, maxX: -1.49 * s, minZ: -0.38 * s, maxZ: 0.38 * s },
        { minX: 1.49 * s, maxX: 2.15 * s, minZ: -0.38 * s, maxZ: 0.38 * s }
      ];
      for (const col of pillars) {
        const qx = THREE.MathUtils.clamp(lx, col.minX, col.maxX);
        const qz = THREE.MathUtils.clamp(lz, col.minZ, col.maxZ);
        const dx = lx - qx;
        const dz = lz - qz;
        const distSq = dx * dx + dz * dz;
        if (distSq < radius * radius && distSq > 0.000001) {
          const dist = Math.sqrt(distSq);
          const nx = dx / dist;
          const nz = dz / dist;
          const pen = radius - dist;
          lx += nx * pen;
          lz += nz * pen;
          const vn = lvx * nx + lvz * nz;
          if (vn < 0) {
            lvx -= nx * vn;
            lvz -= nz * vn;
          }
        }
      }

      if (this.upperDoorOpenAmount < 0.55 && pos.y < this.stairTopY + 2.8) {
        const doorPlaneZ = -0.25 * s;
        if (Math.abs(lx) < 1.55 * s && lz + radius > doorPlaneZ) {
          lz = doorPlaneZ - radius;
          if (lvz > 0) lvz = 0;
        }
      }

      if (lz + radius > 0.85) {
        lz = 0.85 - radius;
        if (lvz > 0) lvz = 0;
      }

      pos.x = this.upperDoorPos.x + (lx * cosY + lz * sinY);
      pos.z = this.upperDoorPos.z + (-lx * sinY + lz * cosY);
      vel.x = lvx * cosY + lvz * sinY;
      vel.z = -lvx * sinY + lvz * cosY;
    }

    // 扉の左右の石柱の押し出し
    const pillarMinY = 0;
    const pillarMaxY = 4.4;
    if (pos.y + radius > pillarMinY && pos.y - radius < pillarMaxY) {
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

    // 外周の見えない壁（扉の開口部正面の脱出ゾーンを除き、丸い床・階段外周から絶対に落ちない）
    const inDoorwayCorridor = pos.y < 4.2 && pos.z > this.floorRadius - 2.0 && Math.abs(pos.x) < 1.42 && this.openAmount >= 0.55;
    if (!inDoorwayCorridor) {
      const maxWalkR = this.floorRadius - radius - 0.15;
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
    if (this.isFloorHidden) return null;
    const horizDist = Math.hypot(px, pz);
    let bestY = null;

    if (horizDist <= this.floorRadius && py + 0.3 >= 0) {
      bestY = 0;
    }

    if (horizDist >= this.stairInnerR - 0.2 && horizDist <= this.stairOuterR + 0.2) {
      const th = this._getContinuousTheta(px, pz);
      if (th <= this.thetaStart + 0.05 && th >= this.thetaLandingEnd - 0.04) {
        const sy = this._getStairSurfaceY(th);
        if (sy <= py + 0.3 && (bestY === null || sy > bestY)) {
          bestY = sy;
        }
      }
    }

    if (bestY === null) return null;
    return { y: bestY, normal: new THREE.Vector3(0, 1, 0) };
  }
}