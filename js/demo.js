/* ============================================
   LUMERY ONE — INTERACTIVE 3D DEMO
   Procedural model, no external assets.
   ============================================ */

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const ACCENT = 0x69E7CE;

/* --------------------------------------------
   Renderer / scene bootstrap
   -------------------------------------------- */

const stage = document.getElementById('stage');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
} catch (e) {
  document.getElementById('fallback').hidden = false;
  document.getElementById('loading').remove();
  throw e;
}

renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(stage.clientWidth, stage.clientHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.25;
stage.appendChild(renderer.domElement);

const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(35, stage.clientWidth / stage.clientHeight, 0.1, 300);
camera.position.set(16, 6, 26);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 12;
controls.maxDistance = 60;
controls.maxPolarAngle = Math.PI * 0.92;
controls.target.set(0, 0, -1.5);
controls.autoRotate = !REDUCED_MOTION;
controls.autoRotateSpeed = 0.7;

/* Environment for metal reflections */
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.05).texture;

/* Lights */
const keyLight = new THREE.DirectionalLight(0xffffff, 3.0);
keyLight.position.set(8, 14, 10);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
keyLight.shadow.camera.left = -14;
keyLight.shadow.camera.right = 14;
keyLight.shadow.camera.top = 14;
keyLight.shadow.camera.bottom = -14;
keyLight.shadow.radius = 8;
scene.add(keyLight);

const rimLight = new THREE.DirectionalLight(0xbffef0, 1.6);
rimLight.position.set(-10, 5, -12);
scene.add(rimLight);

const fillLight = new THREE.DirectionalLight(0xdfe8ff, 0.7);
fillLight.position.set(-4, -2, 14);
scene.add(fillLight);

scene.add(new THREE.AmbientLight(0xffffff, 0.4));

/* Ground shadow catcher */
const shadowPlane = new THREE.Mesh(
  new THREE.PlaneGeometry(80, 80),
  new THREE.ShadowMaterial({ opacity: 0.28 })
);
shadowPlane.rotation.x = -Math.PI / 2;
shadowPlane.position.y = -2.7;
shadowPlane.receiveShadow = true;
scene.add(shadowPlane);
shadowPlane.material.opacity = 0.34;

/* --------------------------------------------
   Materials & colorways
   -------------------------------------------- */

const frameMat = new THREE.MeshStandardMaterial({ color: 0xd8dadd, metalness: 1.0, roughness: 0.16 });
const moduleMat = new THREE.MeshStandardMaterial({ color: 0x0d0e10, metalness: 0.3, roughness: 0.32 });
const padMat = new THREE.MeshPhysicalMaterial({
  color: 0xdedad6, metalness: 0, roughness: 0.5, transparent: true, opacity: 0.85
});

/* Marbled acetate for the temple tips (procedural, like the real product) */
function acetateTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#a89aa4';
  g.fillRect(0, 0, 256, 256);
  const cols = ['#6e5a6e', '#8f7d8a', '#4a3d4a', '#b3a2ad', '#5d4a57', '#3a3038', '#907888'];
  for (let i = 0; i < 260; i++) {
    g.save();
    g.translate(Math.random() * 256, Math.random() * 256);
    g.rotate(Math.random() * Math.PI);
    g.globalAlpha = 0.35 + Math.random() * 0.5;
    g.fillStyle = cols[(Math.random() * cols.length) | 0];
    g.beginPath();
    g.ellipse(0, 0, 6 + Math.random() * 26, 3 + Math.random() * 10, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const acetateMat = new THREE.MeshPhysicalMaterial({
  map: acetateTexture(), roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.15
});
const lensEdgeMat = new THREE.MeshPhysicalMaterial({
  color: 0xffffff, metalness: 0, roughness: 0.05, transparent: true, opacity: 0.45,
  envMapIntensity: 2.0
});
const lensMat = new THREE.MeshPhysicalMaterial({
  color: 0xe4f6f1, metalness: 0, roughness: 0.02,
  transparent: true, opacity: 0.09, clearcoat: 1, clearcoatRoughness: 0.04,
  envMapIntensity: 2.2, side: THREE.DoubleSide, depthWrite: false
});
const cameraGlassMat = new THREE.MeshPhysicalMaterial({
  color: 0x111318, metalness: 0, roughness: 0.02, clearcoat: 1, envMapIntensity: 1.6
});
const ledMat = new THREE.MeshStandardMaterial({
  color: 0x0a0a0a, emissive: ACCENT, emissiveIntensity: 1.6, roughness: 0.4
});
const displayMat = new THREE.MeshBasicMaterial({
  color: ACCENT, transparent: true, opacity: 0.12,
  blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false
});

const COLORWAYS = {
  black: { color: 0x1d1f22, metalness: 0.9, roughness: 0.3 },
  silver: { color: 0xd8dadd, metalness: 1.0, roughness: 0.16 },
  titanium: { color: 0x9fa2a6, metalness: 0.95, roughness: 0.3 }
};

/* --------------------------------------------
   Procedural glasses geometry
   Units ≈ centimeters; frame width ≈ 14.
   -------------------------------------------- */

const model = new THREE.Group();
scene.add(model);

/** Superellipse point (squircle-ish lens outline). */
function superPoint(t, a, b, n) {
  const c = Math.cos(t), s = Math.sin(t);
  return new THREE.Vector2(
    a * Math.sign(c) * Math.pow(Math.abs(c), 2 / n),
    b * Math.sign(s) * Math.pow(Math.abs(s), 2 / n)
  );
}

function lensOutline(a, b, n, count) {
  const pts = [];
  for (let i = 0; i < count; i++) {
    pts.push(superPoint((i / count) * Math.PI * 2, a, b, n));
  }
  return pts;
}

const LENS_A = 2.55, LENS_B = 1.8, LENS_N = 2.3, LENS_CX = 3.55;

/** Arc of the superellipse outline between angles t0..t1 (radians). */
function arcPoints(a, b, n, t0, t1, count, mirror) {
  const pts = [];
  for (let i = 0; i <= count; i++) {
    const p = superPoint(t0 + (t1 - t0) * (i / count), a, b, n);
    pts.push(new THREE.Vector3(mirror ? -p.x : p.x, p.y, 0));
  }
  return pts;
}

/* Half-rim design: metal only wraps the upper part of the lens; the lower
   edge is exposed polished glass — matching the real Lumery One frame. */
/* Outer end wraps the corner to the hinge; inner end stops high, where the
   brow bar takes over (no metal down the inner edge, as on the real frame). */
const RIM_T0 = -0.18, RIM_T1 = Math.PI - 0.35;

/** One lens assembly: upper half-rim + glass + exposed lens edge. */
function buildLensAssembly(side) {
  const group = new THREE.Group();
  const sign = side === 'right' ? 1 : -1;
  const mirror = side === 'left';

  // Upper rim — open tube over the top of the lens
  const rimCurve = new THREE.CatmullRomCurve3(
    arcPoints(LENS_A, LENS_B, LENS_N, RIM_T0, RIM_T1, 64, mirror), false, 'catmullrom', 0.5);
  const rim = new THREE.Mesh(new THREE.TubeGeometry(rimCurve, 120, 0.095, 14, false), frameMat);
  rim.castShadow = true;
  group.add(rim);

  // Exposed lower lens edge — thin bright line of polished glass
  const edgeCurve = new THREE.CatmullRomCurve3(
    arcPoints(LENS_A, LENS_B, LENS_N, RIM_T0, RIM_T1 - Math.PI * 2, 64, mirror), false, 'catmullrom', 0.5);
  const edge = new THREE.Mesh(new THREE.TubeGeometry(edgeCurve, 120, 0.028, 8, false), lensEdgeMat);
  group.add(edge);

  // End piece at the outer corner — flared plate with two rivets
  const wing = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.46, 0.13, 3, 0.06), frameMat);
  wing.position.set(mirror ? -2.4 : 2.4, -0.08, 0.01);
  wing.rotation.z = (mirror ? -1 : 1) * 0.28;
  wing.castShadow = true;
  group.add(wing);
  for (const dy of [0.13, -0.13]) {
    const rivet = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.16, 10), moduleMat);
    rivet.rotation.x = Math.PI / 2;
    rivet.position.set(wing.position.x + (mirror ? -0.05 : 0.05), -0.08 + dy, 0.03);
    group.add(rivet);
  }

  // Glass
  const shape = new THREE.Shape(lensOutline(LENS_A - 0.04, LENS_B - 0.04, LENS_N, 96));
  const glass = new THREE.Mesh(new THREE.ShapeGeometry(shape, 48), lensMat);
  glass.name = 'lens-glass';
  group.add(glass);

  // Waveguide display area on the right lens
  if (side === 'right') {
    const dShape = new THREE.Shape(lensOutline(1.15, 0.8, 2.8, 48));
    const display = new THREE.Mesh(new THREE.ShapeGeometry(dShape, 24), displayMat);
    display.position.set(0.7, 0.35, 0.03);
    display.name = 'display-area';
    group.add(display);
  }

  group.position.set(sign * LENS_CX, 0, 0);
  return group;
}

const leftLens = buildLensAssembly('left');
const rightLens = buildLensAssembly('right');
model.add(leftLens, rightLens);

/* Bridge assembly: continuous brow bar joining both upper rims, with an
   inverted-U bridge descending over the nose — as on the real frame. */
const bridgeGroup = new THREE.Group();
{
  // Brow bar with a gentle dip at the center
  const brow = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.45, 1.06, 0),
    new THREE.Vector3(0.7, 1.0, -0.04),
    new THREE.Vector3(0, 0.88, -0.06),
    new THREE.Vector3(-0.7, 1.0, -0.04),
    new THREE.Vector3(-1.45, 1.06, 0)
  ]), 48, 0.095, 12), frameMat);
  brow.castShadow = true;
  bridgeGroup.add(brow);

  // Inverted-U nose bridge merging into the brow center
  const noseU = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.74, 0.02, -0.05),
    new THREE.Vector3(0.66, 0.66, -0.06),
    new THREE.Vector3(0, 0.87, -0.07),
    new THREE.Vector3(-0.66, 0.66, -0.06),
    new THREE.Vector3(-0.74, 0.02, -0.05)
  ]), 48, 0.075, 12), frameMat);
  noseU.castShadow = true;
  bridgeGroup.add(noseU);

  // Nose pads on short arms from the U legs
  for (const s of [-1, 1]) {
    const pad = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.44, 6, 12), padMat);
    pad.position.set(s * 0.86, -0.42, -0.38);
    pad.rotation.z = s * 0.3;
    bridgeGroup.add(pad);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.55), frameMat);
    arm.position.set(s * 0.8, -0.18, -0.2);
    arm.rotation.z = s * 0.45;
    arm.rotation.x = 0.45;
    bridgeGroup.add(arm);
  }
}
model.add(bridgeGroup);

/* Temples (arms). Right temple carries the compute module + camera. */
function buildTemple(side) {
  const sign = side === 'right' ? 1 : -1;
  const group = new THREE.Group();
  const hingeX = sign * (LENS_CX + LENS_A + 0.2);
  group.position.set(hingeX, 0.2, 0);

  // Hinge block
  const hinge = new THREE.Mesh(new RoundedBoxGeometry(0.3, 0.5, 0.3, 3, 0.08), frameMat);
  hinge.castShadow = true;
  group.add(hinge);

  // Arm — metal front section sweeping back
  const armCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, -0.1),
    new THREE.Vector3(sign * 0.25, 0.05, -3.2),
    new THREE.Vector3(sign * 0.2, 0, -6.3)
  ]);
  const arm = new THREE.Mesh(new THREE.TubeGeometry(armCurve, 48, 0.16, 12), frameMat);
  arm.scale.set(0.6, 1.25, 1);
  arm.castShadow = true;
  group.add(arm);

  // Marbled acetate tip hooking down behind the ear
  const tipCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(sign * 0.2, 0, -6.0),
    new THREE.Vector3(sign * 0.1, -0.35, -8.2),
    new THREE.Vector3(sign * 0.05, -1.5, -9.1)
  ]);
  const tip = new THREE.Mesh(new THREE.TubeGeometry(tipCurve, 48, 0.19, 12), acetateMat);
  tip.scale.set(0.7, 1.2, 1);
  tip.castShadow = true;
  group.add(tip);

  // Speaker slots near the ear (open-ear audio)
  for (let i = 0; i < 3; i++) {
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.08, 0.5), moduleMat);
    slot.position.set(sign * 0.28, -0.05, -4.3 - i * 0.6);
    group.add(slot);
  }

  if (side === 'right') {
    // Compute module — thicker section at the temple front
    const module = new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.72, 2.6, 4, 0.16), moduleMat);
    module.position.set(sign * 0.12, -0.02, -1.5);
    module.castShadow = true;
    group.add(module);

    // Camera ring + lens on the front face of the module
    const camGroup = new THREE.Group();
    camGroup.position.set(sign * 0.12, 0.05, -0.18);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.05, 12, 32), frameMat);
    camGroup.add(ring);
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.06, 24), cameraGlassMat);
    glass.rotation.x = Math.PI / 2;
    camGroup.add(glass);
    group.add(camGroup);

    // Capture LED
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 12), ledMat);
    led.position.set(sign * 0.12, 0.42, -0.2);
    group.add(led);

    // Touch strip on the outer face
    const strip = new THREE.Mesh(new RoundedBoxGeometry(0.04, 0.24, 2.2, 2, 0.02), cameraGlassMat);
    strip.position.set(sign * 0.38, 0.05, -2.4);
    group.add(strip);
  } else {
    // Battery module on the left temple
    const battery = new THREE.Mesh(new RoundedBoxGeometry(0.44, 0.6, 1.8, 4, 0.14), moduleMat);
    battery.position.set(sign * 0.1, -0.02, -1.6);
    battery.castShadow = true;
    group.add(battery);
  }

  return group;
}

const rightTemple = buildTemple('right');
const leftTemple = buildTemple('left');
model.add(rightTemple, leftTemple);

/* --------------------------------------------
   Explode configuration
   -------------------------------------------- */

const EXPLODABLE = [
  { obj: leftLens, offset: new THREE.Vector3(-0.6, 0, 3.2), rot: new THREE.Euler(0, 0, 0) },
  { obj: rightLens, offset: new THREE.Vector3(0.6, 0, 3.2), rot: new THREE.Euler(0, 0, 0) },
  { obj: bridgeGroup, offset: new THREE.Vector3(0, 2.2, 1.2), rot: new THREE.Euler(0, 0, 0) },
  { obj: rightTemple, offset: new THREE.Vector3(2.6, 0, -1.2), rot: new THREE.Euler(0, -0.45, 0) },
  { obj: leftTemple, offset: new THREE.Vector3(-2.6, 0, -1.2), rot: new THREE.Euler(0, 0.45, 0) }
];

for (const e of EXPLODABLE) {
  e.basePos = e.obj.position.clone();
  e.baseRot = e.obj.rotation.clone();
}

let explodeTarget = 0;
let explodeFactor = 0;

function applyExplode(f) {
  for (const e of EXPLODABLE) {
    e.obj.position.set(
      e.basePos.x + e.offset.x * f,
      e.basePos.y + e.offset.y * f,
      e.basePos.z + e.offset.z * f
    );
    e.obj.rotation.set(
      e.baseRot.x + e.rot.x * f,
      e.baseRot.y + e.rot.y * f,
      e.baseRot.z + e.rot.z * f
    );
  }
}

/* --------------------------------------------
   Hotspots & feature panel
   -------------------------------------------- */

const FEATURES = [
  {
    id: 'camera', index: '01', title: '12MP Camera',
    desc: 'Ultra-wide capture module for photos, video and visual context.',
    parent: rightTemple, anchor: new THREE.Vector3(0.12, 0.05, 0.1),
    labelOffset: [90, -60],
    view: { pos: [9, 2.5, 14], target: [5, 0.5, 0] }
  },
  {
    id: 'display', index: '02', title: 'Waveguide Display',
    desc: 'Monocular AR layer for glanceable, contextual assistance.',
    parent: rightLens, anchor: new THREE.Vector3(0.7, 0.35, 0.1),
    labelOffset: [-150, 55],
    view: { pos: [4, 1.5, 16], target: [3.5, 0.3, 0] }
  },
  {
    id: 'audio', index: '03', title: 'Open-Ear Audio',
    desc: 'Directional micro-speakers keep you aware of your surroundings.',
    parent: rightTemple, anchor: new THREE.Vector3(0.36, -0.05, -4.9),
    labelOffset: [100, 40],
    view: { pos: [14, 3, -6], target: [6, 0, -5] }
  },
  {
    id: 'mics', index: '04', title: 'Dual Mic Array',
    desc: 'Beam-forming microphones for voice commands and notes.',
    parent: bridgeGroup, anchor: new THREE.Vector3(0, 1.16, 0),
    labelOffset: [-110, -50],
    view: { pos: [0, 3, 17], target: [0, 0.5, 0] }
  },
  {
    id: 'touch', index: '05', title: 'Touch Interface',
    desc: 'Swipe and tap surface on the temple for silent control.',
    parent: rightTemple, anchor: new THREE.Vector3(0.4, 0.05, -2.4),
    labelOffset: [80, 70],
    view: { pos: [13, 4, 6], target: [6, 0.3, -2] }
  },
  {
    id: 'battery', index: '06', title: 'All-Day Battery',
    desc: 'Balanced cell in the left temple; pocketable charging case.',
    parent: leftTemple, anchor: new THREE.Vector3(-0.42, -0.02, -1.6),
    labelOffset: [-120, 20],
    view: { pos: [-13, 3, 8], target: [-6, 0.3, -2] }
  }
];

const hotspotLayer = document.getElementById('hotspots');
const linesSvg = document.getElementById('lines');
const featureList = document.getElementById('feature-list');
const raycaster = new THREE.Raycaster();

for (const f of FEATURES) {
  // 3D anchor object (follows explode animation)
  const anchorObj = new THREE.Object3D();
  anchorObj.position.copy(f.anchor);
  f.parent.add(anchorObj);
  f.anchorObj = anchorObj;

  // DOM dot + label
  const dot = document.createElement('div');
  dot.className = 'hotspot';
  dot.dataset.feature = f.id;
  dot.innerHTML = `<span class="hotspot__dot"></span>
    <span class="hotspot__label mono"><em>${f.index}</em>${f.title}</span>`;
  hotspotLayer.appendChild(dot);
  f.el = dot;

  const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
  line.setAttribute('class', 'leader');
  linesSvg.appendChild(line);
  f.line = line;

  // Panel entry
  const li = document.createElement('li');
  li.innerHTML = `<button class="panel__item" data-feature="${f.id}">
      <span class="mono panel__num">${f.index}</span>
      <span class="panel__body"><strong>${f.title}</strong><span>${f.desc}</span></span>
    </button>`;
  featureList.appendChild(li);
}

let activeFeature = null;

function setActiveFeature(id) {
  activeFeature = id === activeFeature ? null : id;
  for (const f of FEATURES) {
    f.el.classList.toggle('active', f.id === activeFeature);
  }
  document.querySelectorAll('.panel__item').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.feature === activeFeature);
  });
  const f = FEATURES.find(x => x.id === activeFeature);
  if (f) {
    const v = scaledView(f.view);
    flyTo(v.pos, v.target);
    setAutoRotate(false);
  }
}

featureList.addEventListener('click', e => {
  const btn = e.target.closest('.panel__item');
  if (btn) setActiveFeature(btn.dataset.feature);
});
hotspotLayer.addEventListener('click', e => {
  const dot = e.target.closest('.hotspot');
  if (dot) setActiveFeature(dot.dataset.feature);
});

/* --------------------------------------------
   Camera fly-to tween
   -------------------------------------------- */

let tween = null;

function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }

/* Narrow viewports need a longer camera distance to fit the frame width */
function fitScale() {
  return camera.aspect < 0.9 ? 1.9 : (camera.aspect < 1.4 ? 1.35 : 1);
}

function scaledView(v) {
  const target = new THREE.Vector3(...v.target);
  const pos = new THREE.Vector3(...v.pos).sub(target).multiplyScalar(fitScale()).add(target);
  return { pos, target };
}

function flyTo(pos, target, duration = REDUCED_MOTION ? 0 : 900) {
  if (duration === 0) {
    camera.position.copy(pos);
    controls.target.copy(target);
    return;
  }
  tween = {
    t0: performance.now(), duration,
    fromPos: camera.position.clone(), toPos: pos,
    fromTarget: controls.target.clone(), toTarget: target
  };
}

controls.addEventListener('start', () => { tween = null; });

const VIEWS = {
  threequarter: { pos: [16, 6, 26], target: [0, 0, -1.5] },
  front: { pos: [0, 1.2, 30], target: [0, 0, 0] },
  side: { pos: [27, 2, 3], target: [0, 0, -3] },
  top: { pos: [0.01, 30, -2], target: [0, 0, -2.5] }
};

/* --------------------------------------------
   UI wiring
   -------------------------------------------- */

function setAutoRotate(on) {
  controls.autoRotate = on && !REDUCED_MOTION;
  const btn = document.getElementById('btn-rotate');
  btn.classList.toggle('active', controls.autoRotate);
  btn.setAttribute('aria-pressed', String(controls.autoRotate));
}

document.querySelectorAll('[data-view]').forEach(btn => {
  btn.addEventListener('click', () => {
    const v = scaledView(VIEWS[btn.dataset.view]);
    flyTo(v.pos, v.target);
    setAutoRotate(false);
  });
});

document.querySelectorAll('[data-colorway]').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('[data-colorway]').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    const c = COLORWAYS[btn.dataset.colorway];
    frameMat.color.setHex(c.color);
    frameMat.metalness = c.metalness;
    frameMat.roughness = c.roughness;
  });
});

document.getElementById('btn-rotate').addEventListener('click', () => {
  setAutoRotate(!controls.autoRotate);
});

document.getElementById('btn-explode').addEventListener('click', e => {
  explodeTarget = explodeTarget === 0 ? 1 : 0;
  e.currentTarget.classList.toggle('active', explodeTarget === 1);
  e.currentTarget.setAttribute('aria-pressed', String(explodeTarget === 1));
  document.getElementById('t-mode').textContent = explodeTarget === 1 ? 'EXPLODED' : 'ASSEMBLED';
});

let labelsOn = true;
document.getElementById('btn-labels').addEventListener('click', e => {
  labelsOn = !labelsOn;
  e.currentTarget.classList.toggle('active', labelsOn);
  e.currentTarget.setAttribute('aria-pressed', String(labelsOn));
  hotspotLayer.style.display = labelsOn ? '' : 'none';
  linesSvg.style.display = labelsOn ? '' : 'none';
});

controls.addEventListener('start', () => {
  document.getElementById('hint').classList.add('faded');
});

/* --------------------------------------------
   Per-frame update
   -------------------------------------------- */

const telAz = document.getElementById('t-az');
const telEl = document.getElementById('t-el');
const telDist = document.getElementById('t-dist');
const tmpV = new THREE.Vector3();
const tmpDir = new THREE.Vector3();
let frame = 0;

const panelEl = document.getElementById('panel');

function updateHotspots() {
  const w = stage.clientWidth, h = stage.clientHeight;
  const camPos = camera.position;
  const panelVisible = window.getComputedStyle(panelEl).display !== 'none';
  const maxRight = panelVisible ? panelEl.getBoundingClientRect().left - 16 : w - 8;
  const minY = 76, maxY = h - 110;
  const placed = [];

  for (const f of FEATURES) {
    f.anchorObj.getWorldPosition(tmpV);
    const anchorWorld = tmpV.clone();
    tmpV.project(camera);
    const x = (tmpV.x * 0.5 + 0.5) * w;
    const y = (-tmpV.y * 0.5 + 0.5) * h;
    const behind = tmpV.z > 1;
    f.screen = { x, y, behind };

    // Occlusion test every 4th frame
    if (frame % 4 === 0) {
      tmpDir.copy(anchorWorld).sub(camPos);
      const dist = tmpDir.length();
      raycaster.set(camPos, tmpDir.normalize());
      raycaster.far = dist - 0.5;
      const hits = raycaster.intersectObject(model, true);
      f.occluded = hits.some(hit => hit.object.name !== 'lens-glass' && hit.object.name !== 'display-area');
    }
  }

  // Lay out labels: desired offset → clamp to stage → resolve collisions top-down
  const layout = FEATURES
    .filter(f => !f.screen.behind)
    .map(f => {
      const label = f.el.querySelector('.hotspot__label');
      const lw = label.offsetWidth || 120, lh = label.offsetHeight || 26;
      let lx = f.screen.x + f.labelOffset[0] - (f.labelOffset[0] < 0 ? lw : 0);
      let ly = f.screen.y + f.labelOffset[1] - lh / 2;
      lx = Math.max(8, Math.min(lx, maxRight - lw));
      ly = Math.max(minY, Math.min(ly, maxY - lh));
      return { f, label, lx, ly, lw, lh };
    })
    .sort((a, b) => a.ly - b.ly);

  for (let i = 0; i < layout.length; i++) {
    for (let j = 0; j < i; j++) {
      const a = layout[j], b = layout[i];
      const overlapX = b.lx < a.lx + a.lw + 6 && a.lx < b.lx + b.lw + 6;
      const overlapY = b.ly < a.ly + a.lh + 4 && a.ly < b.ly + b.lh + 4;
      if (overlapX && overlapY) {
        b.ly = Math.min(a.ly + a.lh + 6, maxY - b.lh);
      }
    }
  }

  for (const f of FEATURES) {
    f.el.style.display = f.screen.behind ? 'none' : '';
    if (f.screen.behind) { f.line.style.opacity = 0; continue; }
    const dimmed = f.occluded && f.id !== activeFeature;
    f.el.classList.toggle('dim', dimmed);
    f.el.style.transform = `translate(${f.screen.x}px, ${f.screen.y}px)`;
    const item = layout.find(l => l.f === f);
    if (!item) continue;
    item.label.style.transform =
      `translate(${item.lx - f.screen.x}px, ${item.ly - f.screen.y}px)`;
    f.line.setAttribute('x1', f.screen.x);
    f.line.setAttribute('y1', f.screen.y);
    f.line.setAttribute('x2', item.lx + item.lw / 2);
    f.line.setAttribute('y2', item.ly + item.lh / 2);
    f.line.style.opacity = dimmed ? 0.12 : 0.5;
  }
}

function updateTelemetry() {
  const sph = new THREE.Spherical().setFromVector3(
    tmpV.copy(camera.position).sub(controls.target)
  );
  const az = THREE.MathUtils.radToDeg(sph.theta);
  const el = 90 - THREE.MathUtils.radToDeg(sph.phi);
  telAz.textContent = `${(az < 0 ? az + 360 : az).toFixed(1).padStart(5, '0')}°`;
  telEl.textContent = `${el >= 0 ? '+' : ''}${el.toFixed(1)}°`;
  telDist.textContent = sph.radius.toFixed(1);
}

const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  frame++;

  // Explode easing
  const speed = REDUCED_MOTION ? 1000 : 4.5;
  explodeFactor += (explodeTarget - explodeFactor) * Math.min(1, dt * speed);
  if (Math.abs(explodeTarget - explodeFactor) < 0.001) explodeFactor = explodeTarget;
  applyExplode(explodeFactor);

  // Display pulse
  if (!REDUCED_MOTION) {
    displayMat.opacity = 0.1 + Math.sin(clock.elapsedTime * 1.8) * 0.05;
  }

  // Camera tween
  if (tween) {
    const t = Math.min(1, (performance.now() - tween.t0) / tween.duration);
    const k = easeOutCubic(t);
    camera.position.lerpVectors(tween.fromPos, tween.toPos, k);
    controls.target.lerpVectors(tween.fromTarget, tween.toTarget, k);
    if (t >= 1) tween = null;
  }

  controls.update();
  if (labelsOn) updateHotspots();
  if (frame % 3 === 0) updateTelemetry();

  renderer.render(scene, camera);
}

/* --------------------------------------------
   Resize / boot
   -------------------------------------------- */

function onResize() {
  const w = stage.clientWidth, h = stage.clientHeight;
  camera.aspect = w / h;
  // Shift the composition left when the feature panel occupies the right edge
  if (w > 1023) {
    camera.setViewOffset(w + 300, h, 300, 0, w, h);
  } else {
    camera.clearViewOffset();
  }
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
}
window.addEventListener('resize', onResize);
onResize();

/* Intro: assemble from exploded state, dolly in */
const home = scaledView(VIEWS.threequarter);
if (!REDUCED_MOTION) {
  explodeFactor = 1;
  applyExplode(1);
  camera.position.copy(home.pos).multiplyScalar(1.5);
  flyTo(home.pos, home.target, 1600);
} else {
  camera.position.copy(home.pos);
  controls.target.copy(home.target);
}

document.getElementById('loading').classList.add('done');
animate();
