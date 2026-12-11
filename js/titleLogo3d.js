class TitleLogo3D {
  constructor(canvas) {
    this.canvas = canvas;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(36, 1.8, 0.1, 100);
    this.camera.position.set(0, 0.68, 12.5);
    this.camera.lookAt(0, 0.68, 0);

    this.time = 0;
    this.lastWidth = 0;
    this.lastHeight = 0;
    this.rootGroup = new THREE.Group();
    this.scene.add(this.rootGroup);

    this.letterItems = [];
    this.stars = [];
    this.clouds = [];
    this.wings = [];

    this._createLights();
    this._buildLogo();
  }

  _createLights() {
    const hemi = new THREE.HemisphereLight(0xffffff, 0xffd6ec, 0.78);
    this.scene.add(hemi);

    const keyDir = new THREE.DirectionalLight(0xffffff, 0.65);
    keyDir.position.set(6, 10, 12);
    this.scene.add(keyDir);
  }

  _appendRoundedContour(target, pts, radius = 0.065) {
    const n = pts.length;
    if (n < 3) return;

    const starts = [];
    const ends = [];

    for (let i = 0; i < n; i++) {
      const prev = pts[(i - 1 + n) % n];
      const curr = pts[i];
      const next = pts[(i + 1) % n];

      const v1x = prev[0] - curr[0];
      const v1y = prev[1] - curr[1];
      const v2x = next[0] - curr[0];
      const v2y = next[1] - curr[1];

      const len1 = Math.hypot(v1x, v1y) || 0.0001;
      const len2 = Math.hypot(v2x, v2y) || 0.0001;
      const r = Math.min(radius, len1 * 0.42, len2 * 0.42);

      starts.push([curr[0] + (v1x / len1) * r, curr[1] + (v1y / len1) * r]);
      ends.push([curr[0] + (v2x / len2) * r, curr[1] + (v2y / len2) * r]);
    }

    target.moveTo(starts[0][0], starts[0][1]);
    for (let i = 0; i < n; i++) {
      const curr = pts[i];
      const nextIdx = (i + 1) % n;
      target.quadraticCurveTo(curr[0], curr[1], ends[i][0], ends[i][1]);
      target.lineTo(starts[nextIdx][0], starts[nextIdx][1]);
    }
    target.closePath();
  }

  _createSmoothShape(pts, radius = 0.065) {
    const shape = new THREE.Shape();
    this._appendRoundedContour(shape, pts, radius);
    return shape;
  }

  _createSmoothPath(pts, radius = 0.045) {
    const path = new THREE.Path();
    this._appendRoundedContour(path, pts, radius);
    return path;
  }

  _getCharShapes(ch) {
    const shapes = [];

    if (ch === 'ま') {
      const outer = this._createSmoothShape([
        [-0.44, 0.42],
        [-0.08, 0.42],
        [-0.08, 0.54],
        [0.14, 0.54],
        [0.14, 0.42],
        [0.44, 0.42],
        [0.44, 0.24],
        [0.14, 0.24],
        [0.14, 0.14],
        [0.38, 0.14],
        [0.38, -0.04],
        [0.14, -0.04],
        [0.14, -0.17],
        [0.34, -0.24],
        [0.48, -0.34],
        [0.38, -0.49],
        [0.14, -0.38],
        [0.08, -0.47],
        [-0.12, -0.52],
        [-0.36, -0.46],
        [-0.45, -0.30],
        [-0.36, -0.15],
        [-0.12, -0.11],
        [-0.08, -0.11],
        [-0.08, -0.04],
        [-0.38, -0.04],
        [-0.38, 0.14],
        [-0.08, 0.14],
        [-0.08, 0.24],
        [-0.44, 0.24]
      ], 0.06);
      const hole = this._createSmoothPath([
        [-0.10, -0.25],
        [-0.22, -0.26],
        [-0.25, -0.32],
        [-0.18, -0.37],
        [-0.08, -0.35]
      ], 0.04);
      outer.holes.push(hole);
      shapes.push(outer);
    } else if (ch === 'い') {
      shapes.push(
        this._createSmoothShape([
          [-0.40, 0.44],
          [-0.20, 0.44],
          [-0.20, -0.14],
          [-0.14, -0.24],
          [-0.04, -0.12],
          [0.06, -0.24],
          [-0.14, -0.48],
          [-0.32, -0.42],
          [-0.40, -0.18]
        ], 0.065)
      );
      shapes.push(
        this._createSmoothShape([
          [0.12, 0.36],
          [0.32, 0.36],
          [0.42, 0.10],
          [0.42, -0.26],
          [0.22, -0.26],
          [0.22, 0.08]
        ], 0.065)
      );
    } else if (ch === 'ス') {
      shapes.push(
        this._createSmoothShape([
          [-0.38, 0.44],
          [0.38, 0.44],
          [0.42, 0.28],
          [0.24, 0.00],
          [0.46, -0.34],
          [0.30, -0.48],
          [0.06, -0.16],
          [-0.30, -0.48],
          [-0.46, -0.34],
          [-0.02, 0.04],
          [0.12, 0.24],
          [-0.38, 0.24]
        ], 0.065)
      );
    } else if (ch === 'カ') {
      shapes.push(
        this._createSmoothShape([
          [-0.12, 0.50],
          [0.08, 0.50],
          [0.08, 0.28],
          [0.42, 0.28],
          [0.40, -0.28],
          [0.24, -0.48],
          [0.04, -0.42],
          [0.06, -0.26],
          [0.19, -0.26],
          [0.21, 0.10],
          [0.04, 0.10],
          [-0.08, -0.20],
          [-0.28, -0.48],
          [-0.46, -0.36],
          [-0.24, -0.06],
          [-0.16, 0.10],
          [-0.42, 0.10],
          [-0.42, 0.28],
          [-0.12, 0.28]
        ], 0.06)
      );
    } else if (ch === 'イ') {
      shapes.push(
        this._createSmoothShape([
          [0.24, 0.50],
          [0.42, 0.36],
          [0.16, 0.12],
          [0.16, -0.48],
          [-0.04, -0.48],
          [-0.04, -0.04],
          [-0.32, -0.22],
          [-0.44, -0.06],
          [-0.02, 0.22]
        ], 0.065)
      );
    } else if (ch === 'ラ') {
      shapes.push(
        this._createSmoothShape([
          [-0.26, 0.48],
          [0.26, 0.48],
          [0.26, 0.30],
          [-0.26, 0.30]
        ], 0.065)
      );
      shapes.push(
        this._createSmoothShape([
          [-0.38, 0.18],
          [0.40, 0.18],
          [0.40, -0.06],
          [0.20, -0.34],
          [-0.16, -0.50],
          [-0.30, -0.34],
          [0.06, -0.18],
          [0.18, 0.00],
          [-0.38, 0.00]
        ], 0.065)
      );
    } else if (ch === 'ン') {
      shapes.push(
        this._createSmoothShape([
          [-0.36, 0.44],
          [-0.14, 0.44],
          [-0.04, 0.20],
          [-0.24, 0.10],
          [-0.40, 0.28]
        ], 0.065)
      );
      shapes.push(
        this._createSmoothShape([
          [-0.36, -0.28],
          [-0.22, -0.46],
          [0.16, -0.24],
          [0.44, 0.22],
          [0.26, 0.34],
          [0.02, -0.08]
        ], 0.065)
      );
    } else if (ch === 'ド') {
      shapes.push(
        this._createSmoothShape([
          [-0.28, 0.50],
          [-0.08, 0.50],
          [-0.08, 0.18],
          [0.26, 0.00],
          [0.16, -0.18],
          [-0.08, -0.04],
          [-0.08, -0.48],
          [-0.28, -0.48]
        ], 0.065)
      );
      shapes.push(
        this._createSmoothShape([
          [0.14, 0.42],
          [0.28, 0.42],
          [0.32, 0.24],
          [0.18, 0.24]
        ], 0.055)
      );
      shapes.push(
        this._createSmoothShape([
          [0.34, 0.46],
          [0.48, 0.46],
          [0.52, 0.28],
          [0.38, 0.28]
        ], 0.055)
      );
    }

    return shapes;
  }

  _createCharGroup(ch, frontColor, sideColor, outlineColor) {
    const shapes = this._getCharShapes(ch);
    const group = new THREE.Group();

    const bodySettings = {
      depth: 0.28,
      bevelEnabled: true,
      bevelThickness: 0.045,
      bevelSize: 0.036,
      bevelSegments: 3,
      curveSegments: 6
    };

    // 全輪郭に対して均一に太い縁線を出す専用の膨張ジオメトリ
    const outlineSettings = {
      depth: 0.30,
      bevelEnabled: true,
      bevelThickness: 0.075,
      bevelSize: 0.082,
      bevelSegments: 3,
      curveSegments: 6
    };

    const frontMat = new THREE.MeshBasicMaterial({ color: frontColor });
    const sideMat = new THREE.MeshLambertMaterial({ color: sideColor });
    const outMat = new THREE.MeshBasicMaterial({
      color: outlineColor,
      side: THREE.BackSide
    });

    for (const sh of shapes) {
      const geo = new THREE.ExtrudeGeometry(sh, bodySettings);
      geo.translate(0, 0, -0.14);

      const mesh = new THREE.Mesh(geo, [frontMat, sideMat]);
      group.add(mesh);

      const outGeo = new THREE.ExtrudeGeometry(sh, outlineSettings);
      outGeo.translate(0, 0, -0.16);
      const outMesh = new THREE.Mesh(outGeo, outMat);
      group.add(outMesh);
    }

    return group;
  }

  _buildLogo() {
    const rainbowColors = [0xff8ea3, 0xffbe73, 0xffe878, 0x87eb96, 0x7bdcff, 0xc79bff];
    const rainbowGroup = new THREE.Group();
    rainbowGroup.position.set(0, -0.52, -1.6);
    this.rootGroup.add(rainbowGroup);

    rainbowColors.forEach((col, idx) => {
      const r = 4.25 - idx * 0.19;
      const tube = new THREE.Mesh(
        new THREE.TorusGeometry(r, 0.095, 10, 48, Math.PI),
        new THREE.MeshBasicMaterial({ color: col })
      );
      rainbowGroup.add(tube);
    });

    const puffGeo = new THREE.SphereGeometry(1, 16, 12);
    const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const cloudShadeMat = new THREE.MeshBasicMaterial({ color: 0xdfeeff });
    const cloudOutMat = new THREE.MeshBasicMaterial({ color: 0x5c8ab8, side: THREE.BackSide });

    const makeLogoCloud = (cx, cy, cz, scale) => {
      const cg = new THREE.Group();
      cg.position.set(cx, cy, cz);
      cg.scale.setScalar(scale);

      const puffs = [
        [0, 0, 0, 1.25, 0.72, 0.85, cloudMat],
        [-0.85, -0.1, 0.08, 0.8, 0.56, 0.72, cloudShadeMat],
        [0.88, -0.08, -0.05, 0.85, 0.58, 0.72, cloudMat],
        [0.05, 0.34, 0.04, 0.72, 0.55, 0.68, cloudMat]
      ];
      for (const [px, py, pz, sx, sy, sz, mat] of puffs) {
        const m = new THREE.Mesh(puffGeo, mat);
        m.position.set(px, py, pz);
        m.scale.set(sx, sy, sz);
        cg.add(m);

        const o = new THREE.Mesh(puffGeo, cloudOutMat);
        o.position.set(px, py, pz - 0.03);
        o.scale.set(sx * 1.07, sy * 1.1, sz * 1.07);
        cg.add(o);
      }

      this.rootGroup.add(cg);
      this.clouds.push({ group: cg, baseY: cy, phase: cx * 0.7 });
    };

    makeLogoCloud(-4.55, -0.78, -1.05, 1.12);
    makeLogoCloud(4.55, -0.78, -1.05, 1.12);

    const wingShape = new THREE.Shape();
    wingShape.moveTo(0, 0);
    wingShape.bezierCurveTo(-0.22, 0.24, -0.58, 0.46, -0.92, 0.34);
    wingShape.bezierCurveTo(-1.08, 0.22, -0.96, -0.04, -0.68, -0.12);
    wingShape.bezierCurveTo(-0.76, -0.24, -0.60, -0.40, -0.32, -0.26);
    wingShape.bezierCurveTo(-0.16, -0.18, -0.06, -0.09, 0, -0.09);
    wingShape.closePath();

    const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
      depth: 0.08,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.02,
      bevelSegments: 2,
      curveSegments: 10
    });
    wingGeo.translate(0, 0, -0.04);
    const wingMat = new THREE.MeshBasicMaterial({ color: 0xf7fbff });
    const wingOutMat = new THREE.MeshBasicMaterial({ color: 0x3b486b, side: THREE.BackSide });

    [-1, 1].forEach((side) => {
      const wg = new THREE.Group();
      wg.position.set(side * 3.18, 1.48, -0.45);
      wg.scale.set(side * -1.22, 1.22, 1.22);
      wg.rotation.z = side * -0.18;
      wg.add(new THREE.Mesh(wingGeo, wingMat));
      const wo = new THREE.Mesh(wingGeo, wingOutMat);
      wo.position.z = -0.02;
      wo.scale.set(1.08, 1.08, 1.20);
      wg.add(wo);
      this.rootGroup.add(wg);
      this.wings.push({ group: wg, side, baseRotZ: side * -0.18 });
    });

    const topChars = ['ま', 'い', 'ま', 'い'];
    const topColors = [0xf22e52, 0xff4568, 0xf22e52, 0xff4568];
    const topSideColors = [0x9e112d, 0xb5193a, 0x9e112d, 0xb5193a];
    const topSpacing = 1.44;

    topChars.forEach((ch, idx) => {
      const cg = this._createCharGroup(ch, topColors[idx], topSideColors[idx], 0x380510);
      const offset = idx - (topChars.length - 1) * 0.5;
      const x = offset * topSpacing;
      const y = 1.32 + Math.cos(offset * 0.55) * 0.16;
      const z = 0.25 - Math.abs(offset) * 0.06;
      const rotZ = -offset * 0.065;

      cg.position.set(x, y, z);
      cg.rotation.z = rotZ;
      cg.scale.setScalar(1.30);
      this.rootGroup.add(cg);

      this.letterItems.push({
        group: cg,
        baseX: x,
        baseY: y,
        baseZ: z,
        baseRotZ: rotZ,
        phase: idx * 0.72,
        amp: 0.065
      });
    });

    const botChars = ['ス', 'カ', 'イ', 'ラ', 'ン', 'ド'];
    const botColors = [0x1595e8, 0x26aaee, 0x1595e8, 0x26aaee, 0x1595e8, 0x26aaee];
    const botSideColors = [0x0b5794, 0x1068ad, 0x0b5794, 0x1068ad, 0x0b5794, 0x1068ad];
    const botSpacing = 1.26;

    botChars.forEach((ch, idx) => {
      const cg = this._createCharGroup(ch, botColors[idx], botSideColors[idx], 0x082342);
      const offset = idx - (botChars.length - 1) * 0.5;
      const x = offset * botSpacing;
      const y = -0.18 - Math.cos(offset * 0.35) * 0.13;
      const z = 0.42 - Math.abs(offset) * 0.04;
      const rotZ = offset * 0.032;

      cg.position.set(x, y, z);
      cg.rotation.z = rotZ;
      cg.scale.setScalar(1.22);
      this.rootGroup.add(cg);

      this.letterItems.push({
        group: cg,
        baseX: x,
        baseY: y,
        baseZ: z,
        baseRotZ: rotZ,
        phase: idx * 0.58 + 1.1,
        amp: 0.055
      });
    });

    const starShape = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 + Math.PI / 2;
      const r = i % 2 === 0 ? 0.34 : 0.16;
      if (i === 0) starShape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else starShape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    starShape.closePath();

    const starGeo = new THREE.ExtrudeGeometry(starShape, {
      depth: 0.10,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.018,
      bevelSegments: 2,
      curveSegments: 6
    });
    starGeo.center();

    const starMatGold = new THREE.MeshBasicMaterial({ color: 0xffd026 });
    const starMatPink = new THREE.MeshBasicMaterial({ color: 0xff70a6 });
    const starOutMat = new THREE.MeshBasicMaterial({ color: 0x5c3206, side: THREE.BackSide });

    const starSpecs = [
      [-3.85, 2.25, 0.2, 1.0, true],
      [3.95, 2.15, 0.15, 0.92, false],
      [-4.25, 0.45, 0.55, 0.80, false],
      [4.35, 0.35, 0.50, 0.84, true],
      [0.0, 2.85, -0.25, 1.12, true],
      [-2.15, 2.52, 0.05, 0.70, false],
      [2.20, 2.48, 0.05, 0.70, true]
    ];

    starSpecs.forEach(([sx, sy, sz, sc, isGold], idx) => {
      const sg = new THREE.Group();
      sg.position.set(sx, sy, sz);
      sg.scale.setScalar(sc);
      sg.add(new THREE.Mesh(starGeo, isGold ? starMatGold : starMatPink));
      const so = new THREE.Mesh(starGeo, starOutMat);
      so.position.z = -0.015;
      so.scale.set(1.13, 1.13, 1.24);
      sg.add(so);
      this.rootGroup.add(sg);
      this.stars.push({ group: sg, baseY: sy, phase: idx * 0.9, baseScale: sc });
    });
  }

  update(dt) {
    this.time += dt;

    this.rootGroup.rotation.y = Math.sin(this.time * 0.85) * 0.10;
    this.rootGroup.rotation.x = Math.sin(this.time * 0.65) * 0.04;

    for (const item of this.letterItems) {
      item.group.position.y = item.baseY + Math.sin(this.time * 2.5 + item.phase) * item.amp;
      item.group.rotation.z = item.baseRotZ + Math.sin(this.time * 1.9 + item.phase) * 0.032;
    }

    for (const cl of this.clouds) {
      cl.group.position.y = cl.baseY + Math.sin(this.time * 1.6 + cl.phase) * 0.09;
    }

    for (const wg of this.wings) {
      const flap = Math.sin(this.time * 4.8) * 0.16;
      wg.group.rotation.y = wg.side * (0.22 + flap);
      wg.group.rotation.z = wg.baseRotZ + wg.side * flap * 0.35;
    }

    for (const st of this.stars) {
      st.group.position.y = st.baseY + Math.sin(this.time * 2.8 + st.phase) * 0.11;
      st.group.rotation.y = this.time * 1.6 + st.phase;
      const pulse = st.baseScale * (1.0 + Math.sin(this.time * 3.6 + st.phase) * 0.1);
      st.group.scale.setScalar(pulse);
    }
  }

  render(renderer) {
    if (!this.canvas || !renderer) return;
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.round(rect.width);
    const h = Math.round(rect.height);
    if (w <= 0 || h <= 0) return;

    if (w !== this.lastWidth || h !== this.lastHeight) {
      this.lastWidth = w;
      this.lastHeight = h;
      this.camera.aspect = w / h;
      const tanHalfFov = Math.tan(THREE.MathUtils.degToRad(this.camera.fov * 0.5));
      const needDistH = 3.08 / tanHalfFov;
      const needDistW = 6.45 / (tanHalfFov * this.camera.aspect);
      const dist = Math.max(needDistH, needDistW);
      this.camera.position.set(0, 1.08, dist);
      this.camera.lookAt(0, 1.08, 0);
      this.camera.updateProjectionMatrix();
    }

    const canvasW = renderer.domElement.clientWidth || window.innerWidth;
    const canvasH = renderer.domElement.clientHeight || window.innerHeight;
    const vpX = rect.left;
    const vpY = canvasH - rect.bottom;

    const prevAutoClear = renderer.autoClear;
    renderer.autoClear = false;
    renderer.setViewport(vpX, vpY, rect.width, rect.height);
    renderer.setScissor(vpX, vpY, rect.width, rect.height);
    renderer.setScissorTest(true);
    renderer.clearDepth();
    renderer.render(this.scene, this.camera);
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, canvasW, canvasH);
    renderer.autoClear = prevAutoClear;
  }
}