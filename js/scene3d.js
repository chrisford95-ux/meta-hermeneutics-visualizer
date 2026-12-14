import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { AXIS_COLORS } from './presets.js';
import { getReaderVec, interpolateVec, projectPoint } from './validator.js';

const SQRT3 = Math.sqrt(3);

const CAMERA_PRESETS = {
  cube: [
    { id: 'iso', label: '3D Isometric', pos: [2.85, 2.25, 2.85], target: [0, 0, 0] },
    { id: 'a12', label: 'Axis 1 × 2', pos: [0, 0, 3.85], target: [0, 0, 0] },
    { id: 'a23', label: 'Axis 2 × 3', pos: [3.85, 0, 0], target: [0, 0, 0] },
    { id: 'a13', label: 'Axis 1 × 3', pos: [0, 3.85, 0.01], target: [0, 0, 0] }
  ],
  prism: [
    { id: 'iso', label: '3D Isometric', pos: [2.75, 2.05, 2.95], target: [0, 0, 0.1] },
    { id: 'top', label: 'Top-Down Ternary', pos: [0, 4.1, 0.12], target: [0, 0, 0.1] },
    { id: 'front', label: 'Behind ↔ Inside', pos: [0, 0.15, 3.9], target: [0, 0, 0.1] },
    { id: 'side', label: 'In Front Side', pos: [3.9, 0.15, 0.1], target: [0, 0, 0.1] }
  ]
};

export function getCameraPresetsForModel(modelId) {
  return modelId === 'v3' ? CAMERA_PRESETS.prism : CAMERA_PRESETS.cube;
}

function disposeGroup(group) {
  while (group.children.length > 0) {
    const child = group.children[0];
    group.remove(child);
    child.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });
  }
}

function makeLine(points, color, opacity = 0.65) {
  const geom = new THREE.BufferGeometry().setFromPoints(points);
  const mat = new THREE.LineBasicMaterial({
    color,
    transparent: opacity < 1,
    opacity
  });
  return new THREE.Line(geom, mat);
}

function makeArrowSegment(start, end, color, shaftRadius = 0.011, headLength = 0.085, headRadius = 0.032) {
  const dir = new THREE.Vector3().subVectors(end, start);
  const len = dir.length();
  if (len < 0.025) return null;

  const group = new THREE.Group();
  const unit = dir.clone().normalize();
  const actualHeadLen = Math.min(headLength, len * 0.42);
  const shaftLen = Math.max(0.005, len - actualHeadLen);

  const shaftMat = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.4,
    metalness: 0.15,
    transparent: true,
    opacity: 0.88
  });

  const shaftGeom = new THREE.CylinderGeometry(shaftRadius, shaftRadius, shaftLen, 10);
  const shaft = new THREE.Mesh(shaftGeom, shaftMat);
  const shaftMid = start.clone().addScaledVector(unit, shaftLen * 0.5);
  shaft.position.copy(shaftMid);
  shaft.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), unit);
  group.add(shaft);

  const coneGeom = new THREE.ConeGeometry(headRadius, actualHeadLen, 12);
  const cone = new THREE.Mesh(coneGeom, shaftMat.clone());
  const conePos = start.clone().addScaledVector(unit, shaftLen + actualHeadLen * 0.5);
  cone.position.copy(conePos);
  cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), unit);
  group.add(cone);

  return group;
}

export class HermeneuticsScene {
  constructor(canvas, viewportWrap, labelsLayer, onSelectReader) {
    this.canvas = canvas;
    this.viewportWrap = viewportWrap;
    this.labelsLayer = labelsLayer;
    this.onSelectReader = onSelectReader;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
    this.camera.position.set(2.85, 2.25, 2.85);

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.minDistance = 2.0;
    this.controls.maxDistance = 8.5;

    // Lighting
    this.scene.add(new THREE.AmbientLight(0xffffff, 0.72));
    const dir1 = new THREE.DirectionalLight(0xffffff, 0.85);
    dir1.position.set(4, 6, 5);
    this.scene.add(dir1);
    const dir2 = new THREE.DirectionalLight(0x93c5fd, 0.35);
    dir2.position.set(-4, -3, -4);
    this.scene.add(dir2);

    this.envelopeGroup = new THREE.Group();
    this.readersGroup = new THREE.Group();
    this.pairGroup = new THREE.Group();
    this.scene.add(this.envelopeGroup, this.readersGroup, this.pairGroup);

    this.poleLabels = [];
    this.readerLabels = [];
    this.pickables = [];
    this.raycaster = new THREE.Raycaster();
    this.pointerDownPos = null;
    this.cameraTween = null;

    this._bindEvents();
    this._handleResize();
    this._startLoop();
  }

  _bindEvents() {
    this.resizeObserver = new ResizeObserver(() => this._handleResize());
    this.resizeObserver.observe(this.viewportWrap);

    this.canvas.addEventListener('pointerdown', (e) => {
      this.pointerDownPos = { x: e.clientX, y: e.clientY };
      this.cameraTween = null;
    });

    this.canvas.addEventListener('pointerup', (e) => {
      if (!this.pointerDownPos) return;
      const dx = e.clientX - this.pointerDownPos.x;
      const dy = e.clientY - this.pointerDownPos.y;
      this.pointerDownPos = null;
      if (Math.hypot(dx, dy) > 6) return;

      const rect = this.canvas.getBoundingClientRect();
      const ndc = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );
      this.raycaster.setFromCamera(ndc, this.camera);
      const hits = this.raycaster.intersectObjects(this.pickables, false);
      if (hits.length > 0 && hits[0].object.userData.readerId) {
        this.onSelectReader?.(hits[0].object.userData.readerId);
      }
    });
  }

  _handleResize() {
    const w = Math.max(1, this.viewportWrap.clientWidth);
    const h = Math.max(1, this.viewportWrap.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  _createLabelElement(text, className, borderColor = null) {
    const el = document.createElement('div');
    el.className = `scene-label ${className}`;
    el.textContent = text;
    if (borderColor) {
      el.style.borderColor = borderColor;
      el.style.color = borderColor;
    }
    this.labelsLayer.appendChild(el);
    return el;
  }

  _clearLabels(list) {
    for (const item of list) {
      item.el.remove();
    }
    list.length = 0;
  }

  setCameraView(posArr, targetArr = [0, 0, 0], instant = false) {
    const endPos = new THREE.Vector3(...posArr);
    const endTarget = new THREE.Vector3(...targetArr);
    if (instant) {
      this.camera.position.copy(endPos);
      this.controls.target.copy(endTarget);
      this.controls.update();
      this.cameraTween = null;
      return;
    }
    this.cameraTween = {
      startPos: this.camera.position.clone(),
      endPos,
      startTarget: this.controls.target.clone(),
      endTarget,
      startTime: performance.now(),
      duration: 420
    };
  }

  setModelEnvelope(modelId, modelsConfig) {
    disposeGroup(this.envelopeGroup);
    this._clearLabels(this.poleLabels);

    if (modelId === 'v3') {
      this._buildPrismEnvelope(modelsConfig.v3);
    } else {
      this._buildCubeEnvelope(modelsConfig[modelId]);
    }
  }

  _buildCubeEnvelope(modelSpec) {
    // Outer symmetric cube [-1, 1]^3
    const boxGeom = new THREE.BoxGeometry(2, 2, 2);
    const edges = new THREE.EdgesGeometry(boxGeom);
    boxGeom.dispose();
    const wire = new THREE.LineSegments(
      edges,
      new THREE.LineBasicMaterial({ color: 0x475569, transparent: true, opacity: 0.45 })
    );
    this.envelopeGroup.add(wire);

    // Subtle zero-plane crosshairs on bottom and center
    const gridColor = 0x334155;
    this.envelopeGroup.add(
      makeLine([new THREE.Vector3(-1, -1, 0), new THREE.Vector3(1, -1, 0)], gridColor, 0.35),
      makeLine([new THREE.Vector3(0, -1, -1), new THREE.Vector3(0, -1, 1)], gridColor, 0.35)
    );

    // Three color-coded axis rods matching the Visual Axis Key
    const dirs = [
      { v: new THREE.Vector3(1, 0, 0), color: AXIS_COLORS.cube[0] },
      { v: new THREE.Vector3(0, 1, 0), color: AXIS_COLORS.cube[1] },
      { v: new THREE.Vector3(0, 0, 1), color: AXIS_COLORS.cube[2] }
    ];

    dirs.forEach((d, idx) => {
      const start = d.v.clone().multiplyScalar(-1.08);
      const end = d.v.clone().multiplyScalar(1.08);
      const arrow = makeArrowSegment(start, end, d.color, 0.008, 0.075, 0.025);
      if (arrow) this.envelopeGroup.add(arrow);

      const ax = modelSpec.axes[idx];
      const posPos = d.v.clone().multiplyScalar(1.22);
      const negPos = d.v.clone().multiplyScalar(-1.22);
      this.poleLabels.push(
        { el: this._createLabelElement(ax.shortPos, 'pole-label', d.color), pos: posPos },
        { el: this._createLabelElement(ax.shortNeg, 'pole-label', d.color), pos: negPos }
      );
    });
  }

  _buildPrismEnvelope(v3Spec) {
    const zBack = -1 / SQRT3;
    const zFront = 2 / SQRT3;
    const tri = (y) => [
      new THREE.Vector3(-1, y, zBack), // Behind (pB = 1)
      new THREE.Vector3(1, y, zBack),  // Inside (pI = 1)
      new THREE.Vector3(0, y, zFront)  // In Front (pF = 1)
    ];

    // Horizontal triangles at y = -1, 0, +1
    [-1, 0, 1].forEach((y) => {
      const pts = tri(y);
      const loop = [...pts, pts[0]];
      this.envelopeGroup.add(makeLine(loop, y === 0 ? 0x38bdf8 : 0x475569, y === 0 ? 0.3 : 0.55));
    });

    // Subtle translucent base triangle floor
    const floorGeom = new THREE.BufferGeometry().setFromPoints(tri(-1));
    const floorMat = new THREE.MeshBasicMaterial({
      color: 0x1e293b,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.35,
      depthWrite: false
    });
    this.envelopeGroup.add(new THREE.Mesh(floorGeom, floorMat));

    // Ternary 25% / 50% / 75% gridlines on base simplex
    const bPts = tri(-1);
    for (const frac of [0.25, 0.5, 0.75]) {
      const a1 = new THREE.Vector3().lerpVectors(bPts[0], bPts[2], frac);
      const b1 = new THREE.Vector3().lerpVectors(bPts[1], bPts[2], frac);
      const a2 = new THREE.Vector3().lerpVectors(bPts[1], bPts[0], frac);
      const b2 = new THREE.Vector3().lerpVectors(bPts[2], bPts[0], frac);
      const a3 = new THREE.Vector3().lerpVectors(bPts[0], bPts[1], frac);
      const b3 = new THREE.Vector3().lerpVectors(bPts[2], bPts[1], frac);
      this.envelopeGroup.add(
        makeLine([a1, b1], 0x334155, 0.35),
        makeLine([a2, b2], 0x334155, 0.35),
        makeLine([a3, b3], 0x334155, 0.35)
      );
    }

    // Color-coded vertical corner pillars matching Visual Axis Key
    const pillarColors = [AXIS_COLORS.prism.pB, AXIS_COLORS.prism.pI, AXIS_COLORS.prism.pF];
    const bottomCorners = tri(-1);
    const topCorners = tri(1);
    const labelOffsets = [
      new THREE.Vector3(-1.18, -1.06, zBack - 0.14),
      new THREE.Vector3(1.18, -1.06, zBack - 0.14),
      new THREE.Vector3(0, -1.06, zFront + 0.18)
    ];

    for (let i = 0; i < 3; i++) {
      this.envelopeGroup.add(makeLine([bottomCorners[i], topCorners[i]], pillarColors[i], 0.85));
      this.poleLabels.push({
        el: this._createLabelElement(v3Spec.vertices[i].short, 'pole-label', pillarColors[i]),
        pos: labelOffsets[i]
      });
    }

    // Central vertical Stance axis (s)
    const sArrow = makeArrowSegment(
      new THREE.Vector3(0, -1.08, 0),
      new THREE.Vector3(0, 1.08, 0),
      AXIS_COLORS.prism.s,
      0.008,
      0.075,
      0.025
    );
    if (sArrow) this.envelopeGroup.add(sArrow);

    this.poleLabels.push(
      { el: this._createLabelElement(v3Spec.vertical.shortPos, 'pole-label', AXIS_COLORS.prism.s), pos: new THREE.Vector3(0, 1.22, 0) },
      { el: this._createLabelElement(v3Spec.vertical.shortNeg, 'pole-label', AXIS_COLORS.prism.s), pos: new THREE.Vector3(0, -1.22, 0) }
    );
  }

  renderReaders({ dataset, modelId, morphT, selectedId, compareId }) {
    disposeGroup(this.readersGroup);
    disposeGroup(this.pairGroup);
    this._clearLabels(this.readerLabels);
    this.pickables = [];

    if (!dataset || !Array.isArray(dataset.readers)) return;

    const hasTwoPassages = dataset.passages.length > 1;
    const activePositions = new Map();

    for (const reader of dataset.readers) {
      const vecP1 = getReaderVec(reader, 'P1', modelId);
      if (!vecP1) continue;

      const vecP2 = hasTwoPassages ? getReaderVec(reader, 'P2', modelId) : null;
      const activeVec = vecP2 ? interpolateVec(modelId, vecP1, vecP2, morphT) : vecP1;

      const ptP1 = projectPoint(modelId, vecP1);
      const ptAct = projectPoint(modelId, activeVec);
      if (!ptP1 || !ptAct) continue;

      const vP1 = new THREE.Vector3(ptP1.x, ptP1.y, ptP1.z);
      const vAct = new THREE.Vector3(ptAct.x, ptAct.y, ptAct.z);
      activePositions.set(reader.id, vAct);

      const isSelected = reader.id === selectedId;
      const isCompared = reader.id === compareId && compareId !== selectedId;
      const baseColor = isSelected ? 0x38bdf8 : (isCompared ? 0xf59e0b : 0xcbd5e1);

      // Active sphere styled by provenance tier
      const isExploratory = reader.provenance === 'exploratory';
      const coreRadius = isSelected ? 0.074 : (isCompared ? 0.068 : 0.060);
      const sphereMat = new THREE.MeshStandardMaterial({
        color: baseColor,
        roughness: 0.32,
        metalness: 0.15,
        emissive: isSelected ? 0x0284c7 : (isCompared ? 0xb45309 : 0x000000),
        emissiveIntensity: isSelected ? 0.45 : (isCompared ? 0.35 : 0),
        transparent: isExploratory,
        opacity: isExploratory ? 0.78 : 1.0
      });

      const sphere = new THREE.Mesh(new THREE.SphereGeometry(coreRadius, 24, 18), sphereMat);
      sphere.position.copy(vAct);
      sphere.userData.readerId = reader.id;
      this.readersGroup.add(sphere);
      this.pickables.push(sphere);

      // Reconstructed reference ring
      if (reader.provenance === 'reconstructed') {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(coreRadius + 0.028, 0.008, 10, 28),
          new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.85 })
        );
        ring.position.copy(vAct);
        ring.rotation.x = Math.PI / 2;
        this.readersGroup.add(ring);
      }

      // Exploratory uncertainty halo (enforced >= 0.25)
      if (isExploratory) {
        const haloRadius = coreRadius + reader.uncertainty * 0.44;
        const halo = new THREE.Mesh(
          new THREE.SphereGeometry(haloRadius, 24, 18),
          new THREE.MeshBasicMaterial({
            color: 0xa855f7,
            transparent: true,
            opacity: 0.17,
            depthWrite: false
          })
        );
        halo.position.copy(vAct);
        this.readersGroup.add(halo);
      }

      // Passage shift vector P1 -> pos(t)
      if (vecP2) {
        const originDot = new THREE.Mesh(
          new THREE.SphereGeometry(0.034, 14, 12),
          new THREE.MeshBasicMaterial({
            color: baseColor,
            transparent: true,
            opacity: 0.38
          })
        );
        originDot.position.copy(vP1);
        this.readersGroup.add(originDot);

        const shiftArrow = makeArrowSegment(
          vP1,
          vAct,
          isSelected ? 0x38bdf8 : (isCompared ? 0xf59e0b : 0x64748b),
          isSelected ? 0.013 : 0.008,
          0.08,
          isSelected ? 0.032 : 0.024
        );
        if (shiftArrow) this.readersGroup.add(shiftArrow);
      }

      // Vertical plumb-line in V3 Prism for instant ternary alignment
      if (modelId === 'v3') {
        const floorPt = new THREE.Vector3(vAct.x, -1, vAct.z);
        this.readersGroup.add(makeLine([vAct, floorPt], baseColor, isSelected ? 0.6 : 0.28));
        const foot = new THREE.Mesh(
          new THREE.SphereGeometry(0.02, 10, 8),
          new THREE.MeshBasicMaterial({ color: baseColor, transparent: true, opacity: 0.65 })
        );
        foot.position.copy(floorPt);
        this.readersGroup.add(foot);
      }

      // Crisp HTML floating label
      const labelClass = isSelected ? 'selected' : (isCompared ? 'compared' : '');
      const labelPos = vAct.clone().add(new THREE.Vector3(0, coreRadius + 0.095, 0));
      this.readerLabels.push({
        el: this._createLabelElement(reader.name, labelClass),
        pos: labelPos
      });
    }

    // Pairwise comparison connector
    const posA = activePositions.get(selectedId);
    const posB = activePositions.get(compareId);
    if (posA && posB && selectedId !== compareId) {
      this.pairGroup.add(makeLine([posA, posB], 0xfbbf24, 0.9));

      // In V3 Prism, draw faint right-triangle legs for horizontal locus vs vertical stance
      if (modelId === 'v3') {
        const corner = new THREE.Vector3(posB.x, posA.y, posB.z);
        this.pairGroup.add(
          makeLine([posA, corner], 0x10b981, 0.45),
          makeLine([corner, posB], 0x38bdf8, 0.45)
        );
      }
    }
  }

  _updateLabelPositions() {
    const w = this.viewportWrap.clientWidth;
    const h = this.viewportWrap.clientHeight;
    const proj = new THREE.Vector3();

    const projectList = (list) => {
      for (const item of list) {
        proj.copy(item.pos).project(this.camera);
        if (proj.z > 1) {
          item.el.style.display = 'none';
          continue;
        }
        item.el.style.display = 'block';
        const sx = (proj.x * 0.5 + 0.5) * w;
        const sy = (-proj.y * 0.5 + 0.5) * h;
        item.el.style.left = `${sx.toFixed(1)}px`;
        item.el.style.top = `${sy.toFixed(1)}px`;
      }
    };

    projectList(this.poleLabels);
    projectList(this.readerLabels);
  }

  _startLoop() {
    const tick = (now) => {
      this._rafId = requestAnimationFrame(tick);

      if (this.cameraTween) {
        const t = Math.min(1, (now - this.cameraTween.startTime) / this.cameraTween.duration);
        const eased = 1 - Math.pow(1 - t, 3);
        this.camera.position.lerpVectors(this.cameraTween.startPos, this.cameraTween.endPos, eased);
        this.controls.target.lerpVectors(this.cameraTween.startTarget, this.cameraTween.endTarget, eased);
        if (t >= 1) this.cameraTween = null;
      }

      this.controls.update();
      this.renderer.render(this.scene, this.camera);
      this._updateLabelPositions();
    };
    this._rafId = requestAnimationFrame(tick);
  }
}
