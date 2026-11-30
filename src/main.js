import * as THREE from 'three';
import './style.css';

const canvas = document.querySelector('#scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#1d2032');
scene.fog = new THREE.FogExp2('#302c3e', 0.0075);

function makeSkyTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 1024;
  const context = canvas.getContext('2d');
  const gradient = context.createLinearGradient(0, 0, 0, canvas.height);
  gradient.addColorStop(0, '#171b31');
  gradient.addColorStop(0.35, '#39314d');
  gradient.addColorStop(0.58, '#93637e');
  gradient.addColorStop(0.68, '#c4878c');
  gradient.addColorStop(0.77, '#54445c');
  gradient.addColorStop(1, '#181d2b');
  context.fillStyle = gradient;
  context.fillRect(0, 0, canvas.width, canvas.height);

  const afterglow = context.createRadialGradient(
    canvas.width * 0.28, canvas.height * 0.64, 10,
    canvas.width * 0.28, canvas.height * 0.64, canvas.width * 0.22,
  );
  afterglow.addColorStop(0, 'rgba(255, 190, 166, 0.34)');
  afterglow.addColorStop(1, 'rgba(255, 190, 166, 0)');
  context.fillStyle = afterglow;
  context.fillRect(0, 0, canvas.width, canvas.height);

  context.save();
  context.filter = 'blur(18px)';
  for (let cloud = 0; cloud < 20; cloud += 1) {
    const x = Math.random() * canvas.width;
    const y = canvas.height * (0.53 + Math.random() * 0.11);
    const width = 90 + Math.random() * 330;
    context.beginPath();
    context.ellipse(x, y, width, 3 + Math.random() * 9, 0, 0, Math.PI * 2);
    context.fillStyle = `rgba(222, 164, 174, ${0.025 + Math.random() * 0.05})`;
    context.fill();
  }
  context.restore();

  for (let star = 0; star < 150; star += 1) {
    const x = Math.random() * canvas.width;
    const y = Math.random() * canvas.height * 0.43;
    const radius = Math.random() * 1.4 + 0.3;
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fillStyle = `rgba(255, 239, 222, ${0.25 + Math.random() * 0.6})`;
    context.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

const sky = new THREE.Mesh(
  new THREE.SphereGeometry(420, 48, 32),
  new THREE.MeshBasicMaterial({
    map: makeSkyTexture(),
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  }),
);
scene.add(sky);

const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 500);
const clock = new THREE.Clock();
const train = new THREE.Group();
scene.add(train);

const materials = {
  engine: new THREE.MeshStandardMaterial({ color: '#245243', roughness: 0.32, metalness: 0.24 }),
  engineDark: new THREE.MeshStandardMaterial({ color: '#17201f', roughness: 0.38, metalness: 0.32 }),
  brass: new THREE.MeshStandardMaterial({ color: '#c29452', roughness: 0.28, metalness: 0.76 }),
  red: new THREE.MeshStandardMaterial({ color: '#70283d', roughness: 0.4, metalness: 0.18 }),
  wheel: new THREE.MeshStandardMaterial({ color: '#171716', roughness: 0.48, metalness: 0.5 }),
  glass: new THREE.MeshStandardMaterial({ color: '#d8a65e', emissive: '#b66b2e', emissiveIntensity: 0.8 }),
  rail: new THREE.MeshStandardMaterial({ color: '#393738', roughness: 0.28, metalness: 0.8 }),
};

const hemi = new THREE.HemisphereLight('#e4d7f0', '#24272d', 1.55);
scene.add(hemi);
const sun = new THREE.DirectionalLight('#ffc48f', 2.6);
sun.position.set(-14, 22, 10);
scene.add(sun);
const fill = new THREE.DirectionalLight('#9aaedb', 1.1);
fill.position.set(6, 8, -15);
scene.add(fill);

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(1200, 300),
  new THREE.MeshStandardMaterial({ color: '#252a27', roughness: 1 }),
);
ground.rotation.x = -Math.PI / 2;
ground.position.set(0, -0.07, -30);
ground.receiveShadow = true;
scene.add(ground);

function box(parent, size, material, position, rotation = [0, 0, 0]) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  mesh.position.set(...position);
  mesh.rotation.set(...rotation);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function cylinder(parent, radiusTop, radiusBottom, length, material, position, rotation = [0, 0, 0], segments = 20) {
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(radiusTop, radiusBottom, length, segments),
    material,
  );
  mesh.position.set(...position);
  mesh.rotation.set(...rotation);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function buildLocomotive() {
  const body = new THREE.Group();
  train.add(body);

  // Boiler and running board.
  box(body, [7.6, 0.35, 2.45], materials.engineDark, [0.2, 1.05, 0]);
  cylinder(body, 0.86, 0.86, 4.5, materials.engine, [1.05, 2.35, 0], [0, 0, Math.PI / 2], 32);
  for (const x of [-0.55, 0.55, 1.55, 2.45]) {
    cylinder(body, 0.88, 0.88, 0.1, materials.brass, [x, 2.35, 0], [0, 0, Math.PI / 2], 32);
  }
  cylinder(body, 0.81, 0.81, 0.16, materials.brass, [3.33, 2.35, 0], [0, 0, Math.PI / 2], 32);
  cylinder(body, 0.74, 0.74, 0.12, materials.engineDark, [3.45, 2.35, 0], [0, 0, Math.PI / 2], 32);
  cylinder(body, 0.23, 0.28, 1.05, materials.engineDark, [2.55, 3.18, 0], [0, 0, -0.08], 20);
  cylinder(body, 0.31, 0.22, 0.15, materials.brass, [2.55, 3.72, 0], [0, 0, -0.08], 20);
  cylinder(body, 0.12, 0.14, 0.45, materials.brass, [0.72, 3.19, 0], [0, 0, 0], 16);
  cylinder(body, 0.13, 0.13, 0.4, materials.brass, [1.58, 3.18, 0], [0, 0, 0], 16);
  box(body, [1.95, 1.9, 2.35], materials.engine, [-2.7, 2.02, 0]);
  box(body, [2.15, 0.16, 2.48], materials.engineDark, [-2.7, 3.02, 0]);
  box(body, [0.16, 1.15, 0.12], materials.brass, [-2.02, 2.3, 1.19]);
  box(body, [0.16, 1.15, 0.12], materials.brass, [-3.34, 2.3, 1.19]);
  box(body, [1.15, 0.14, 0.12], materials.brass, [-2.68, 2.85, 1.19]);

  // Front lamp and buffers.
  cylinder(body, 0.24, 0.24, 0.22, materials.brass, [3.85, 2.45, 0], [0, 0, Math.PI / 2], 16);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12), materials.glass);
  lamp.position.set(3.99, 2.45, 0);
  body.add(lamp);
  const headlight = new THREE.PointLight('#ffb86f', 18, 30, 2);
  headlight.position.set(4.08, 2.45, 0);
  body.add(headlight);
  box(body, [0.28, 0.22, 2.65], materials.red, [4.1, 1.27, 0]);
  for (const z of [-1.12, 1.12]) {
    cylinder(body, 0.2, 0.2, 0.22, materials.wheel, [4.17, 1.08, z], [Math.PI / 2, 0, 0], 16);
  }

  const wheels = [];
  for (const x of [-2.2, -0.65, 1.05, 2.55]) {
    for (const z of [-1.22, 1.22]) {
      const wheel = cylinder(body, 0.72, 0.72, 0.18, materials.wheel, [x, 0.86, z], [Math.PI / 2, 0, 0], 24);
      wheels.push(wheel);
      cylinder(body, 0.19, 0.19, 0.2, materials.brass, [x, 0.86, z * 1.08], [Math.PI / 2, 0, 0], 12);
      for (let spoke = 0; spoke < 8; spoke += 1) {
        const angle = (spoke / 8) * Math.PI * 2;
        const spokeMesh = box(
          body,
          [0.08, 0.62, 0.08],
          materials.wheel,
          [x + Math.sin(angle) * 0.31, 0.86 + Math.cos(angle) * 0.31, z],
          [0, 0, -angle],
        );
        spokeMesh.castShadow = false;
      }
    }
  }
  const rods = [];
  for (const z of [-1.34, 1.34]) {
    const rod = box(body, [3.35, 0.1, 0.1], materials.brass, [0.17, 0.86, z]);
    rods.push(rod);
  }

  // Coal tender and a passenger carriage.
  box(body, [3.4, 1.45, 2.3], materials.engine, [-6.25, 1.85, 0]);
  box(body, [3.42, 0.18, 2.34], materials.engineDark, [-6.25, 2.62, 0]);
  const coal = new THREE.Group();
  for (let i = 0; i < 32; i += 1) {
    const lump = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.22 + Math.random() * 0.16, 0),
      new THREE.MeshStandardMaterial({ color: ['#201f1d', '#302b27', '#181817'][i % 3], roughness: 1 }),
    );
    lump.position.set(-7.65 + Math.random() * 2.8, 2.58 + Math.random() * 0.38, -0.85 + Math.random() * 1.7);
    lump.castShadow = true;
    coal.add(lump);
  }
  body.add(coal);
  buildCarriage(body, -12.1);

  return { body, wheels, rods };
}

function buildCarriage(parent, x) {
  const carriage = new THREE.Group();
  carriage.position.x = x;
  parent.add(carriage);
  box(carriage, [6.9, 2.35, 2.35], materials.red, [0, 2.05, 0]);
  box(carriage, [7.05, 0.16, 2.42], materials.engineDark, [0, 3.25, 0]);
  box(carriage, [7.05, 0.12, 2.42], materials.brass, [0, 0.88, 0]);
  for (const z of [-1.2, 1.2]) {
    box(carriage, [6.8, 0.055, 0.055], materials.brass, [0, 3.03, z]);
    box(carriage, [6.8, 0.045, 0.055], materials.brass, [0, 1.06, z]);
    for (const x of [-1.65, 0, 1.65]) {
      box(carriage, [0.045, 0.7, 0.055], materials.brass, [x, 1.55, z]);
    }
  }
  for (const wx of [-2.4, 2.4]) {
    for (const z of [-1.22, 1.22]) {
      cylinder(carriage, 0.64, 0.64, 0.17, materials.wheel, [wx, 0.72, z], [Math.PI / 2, 0, 0], 20);
    }
  }
  for (const wx of [-2.45, -0.85, 0.85, 2.45]) {
    const windowFrame = new THREE.MeshStandardMaterial({ color: '#c58a43', metalness: 0.55 });
    box(carriage, [0.86, 1.05, 0.1], windowFrame, [wx, 2.3, 1.19]);
    box(carriage, [0.66, 0.86, 0.08], materials.glass, [wx, 2.3, 1.25]);
    box(carriage, [0.045, 0.86, 0.035], materials.engineDark, [wx, 2.3, 1.3]);
    box(carriage, [0.66, 0.04, 0.035], materials.engineDark, [wx, 2.3, 1.3]);
  }
}

const { body: trainBody, wheels, rods } = buildLocomotive();

// Steel rails, sleepers and ballast form a long straight run beneath the moving scenery.
for (const z of [-1.12, 1.12]) {
  const rail = new THREE.Mesh(new THREE.BoxGeometry(600, 0.16, 0.16), materials.rail);
  rail.position.set(0, 0.19, z);
  rail.receiveShadow = true;
  scene.add(rail);
}
const sleeperCount = 300;
const sleeperGeometry = new THREE.BoxGeometry(0.38, 0.13, 3.4);
const sleeperMaterial = new THREE.MeshStandardMaterial({ color: '#493b2c', roughness: 0.92 });
const sleepers = new THREE.InstancedMesh(sleeperGeometry, sleeperMaterial, sleeperCount);
sleepers.receiveShadow = true;
const dummy = new THREE.Object3D();
scene.add(sleepers);

const ballast = new THREE.Mesh(
  new THREE.BoxGeometry(600, 0.24, 4.7),
  new THREE.MeshStandardMaterial({ color: '#554b43', roughness: 1 }),
);
ballast.position.set(0, -0.02, 0);
scene.add(ballast);

// Distant, layered hills are simple hand-shaped silhouettes.
function makeHill(color, z, y, scale, seed) {
  const shape = new THREE.Shape();
  shape.moveTo(-260, -8);
  shape.lineTo(-260, 12 + Math.sin(seed) * 4);
  for (let x = -260; x <= 260; x += 16) {
    const h = y + Math.sin(x * 0.019 + seed) * 5 + Math.sin(x * 0.047 + seed * 1.4) * 2.5;
    shape.lineTo(x, h);
  }
  shape.lineTo(260, -8);
  shape.closePath();
  const hill = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshStandardMaterial({
    color,
    roughness: 1,
    side: THREE.DoubleSide,
  }));
  hill.position.set(0, -1, z);
  hill.scale.setScalar(scale);
  scene.add(hill);
}
makeHill('#51445a', -75, 4, 1.1, 2.2);
makeHill('#39364b', -54, 2, 0.9, 5.1);
makeHill('#292e3b', -39, 0, 0.78, 8.3);

// Forest uses instancing so the large landscape stays inexpensive to render.
function makeInstanced(geometry, material, count) {
  const mesh = new THREE.InstancedMesh(geometry, material, count);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  scene.add(mesh);
  return mesh;
}

const treeCount = 150;
const coniferCount = Math.floor(treeCount * 0.4);
const trees = [];
const trunkMesh = makeInstanced(
  new THREE.CylinderGeometry(0.12, 0.24, 2.1, 7),
  new THREE.MeshStandardMaterial({ color: '#302a2b', roughness: 1 }),
  treeCount,
);
const crownMesh = makeInstanced(
  new THREE.IcosahedronGeometry(1, 1),
  new THREE.MeshStandardMaterial({ color: '#293b3b', roughness: 1, flatShading: true }),
  treeCount - coniferCount,
);
const crownMesh2 = makeInstanced(
  new THREE.ConeGeometry(1, 2.6, 7),
  new THREE.MeshStandardMaterial({ color: '#243438', roughness: 1, flatShading: true }),
  coniferCount,
);
for (let i = 0; i < treeCount; i += 1) {
  trees.push({
    x: (Math.random() - 0.5) * 230,
    z: -20 - Math.random() * 45,
    height: 2.8 + Math.random() * 3,
    width: 0.75 + Math.random() * 0.9,
    phase: Math.random() * Math.PI * 2,
    conifer: i < Math.floor(treeCount * 0.4),
  });
}
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -34;
sun.shadow.camera.right = 34;
sun.shadow.camera.top = 18;
sun.shadow.camera.bottom = -8;
sun.shadow.camera.near = 0.1;
sun.shadow.camera.far = 80;
sun.shadow.bias = -0.00015;

// Telegraph poles and their fine wires add scale and a stronger sense of travel.
const poleCount = 24;
const poles = [];
const poleMaterial = new THREE.MeshStandardMaterial({ color: '#503728', roughness: 0.88 });
const poleMesh = makeInstanced(new THREE.CylinderGeometry(0.08, 0.12, 6.4, 8), poleMaterial, poleCount);
const crossbarMesh = makeInstanced(new THREE.BoxGeometry(1.7, 0.13, 0.16), poleMaterial, poleCount);
for (let i = 0; i < poleCount; i += 1) poles.push({ x: -110 + i * 9.5 });
for (let wire = 0; wire < 3; wire += 1) {
  const points = [];
  for (let i = 0; i <= 160; i += 1) {
    const x = -150 + i * 1.9;
    const sag = Math.sin((i / 160) * Math.PI * 24) * 0.16;
    points.push(new THREE.Vector3(x, 6.3 - wire * 0.34 + sag, -7.5 - wire * 0.28));
  }
  const line = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(points),
    new THREE.LineBasicMaterial({ color: '#302c2c', transparent: true, opacity: 0.72 }),
  );
  scene.add(line);
}

// Grass blades are tiny cones with varied height and color.
const grassCount = 1300;
const grassGeometry = new THREE.ConeGeometry(0.06, 0.42, 3);
const grassColors = ['#514b38', '#68563b', '#414537', '#5a4536', '#786447'];
const grassMeshes = grassColors.map((color) => makeInstanced(
  grassGeometry,
  new THREE.MeshStandardMaterial({ color, roughness: 1, flatShading: true }),
  grassCount,
));
const grass = [];
for (let i = 0; i < grassCount; i += 1) {
  grass.push({
    x: (Math.random() - 0.5) * 220,
    z: (Math.random() < 0.55 ? 3.1 : -2.8) + (Math.random() - 0.5) * 11,
    height: 0.55 + Math.random() * 1.4,
    rotation: Math.random() * Math.PI,
    sway: Math.random() * Math.PI * 2,
    type: Math.floor(Math.random() * grassMeshes.length),
  });
}

function makeSmokeTexture() {
  const size = 128;
  const canvasTexture = document.createElement('canvas');
  canvasTexture.width = size;
  canvasTexture.height = size;
  const context = canvasTexture.getContext('2d');
  const gradient = context.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, 'rgba(255,244,226,0.82)');
  gradient.addColorStop(0.34, 'rgba(220,207,194,0.55)');
  gradient.addColorStop(1, 'rgba(170,157,150,0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvasTexture);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

const smokeTexture = makeSmokeTexture();
const smokeMaterial = new THREE.SpriteMaterial({
  map: smokeTexture,
  color: '#f5e3d1',
  transparent: true,
  depthWrite: false,
  opacity: 0,
});
const smokeCount = 46;
const smokeSprites = [];
for (let i = 0; i < smokeCount; i += 1) {
  const sprite = new THREE.Sprite(smokeMaterial.clone());
  sprite.visible = false;
  scene.add(sprite);
  smokeSprites.push({ sprite, age: 99, offset: Math.random() * 0.7 });
}
let smokeIndex = 0;
let smokeTimer = 0;

const cameraModes = ['Side', 'Front', 'Cab'];
let cameraMode = 0;
let cameraYaw = 0;
let cameraPitch = 0.08;
let dragging = false;
let previousPointer = { x: 0, y: 0 };
let paused = false;
let speed = 18;
let travelled = 0;

const cameraButton = document.querySelector('#camera-button');
const pauseButton = document.querySelector('#pause-button');
const speedInput = document.querySelector('#speed');
const speedValue = document.querySelector('#speed-value');
const soundButton = document.querySelector('#sound-button');
const loading = document.querySelector('#loading');

function setCameraMode() {
  cameraButton.innerHTML = `C&nbsp; Camera: ${cameraModes[cameraMode]}`;
}

function updateInstancedScenery(time) {
  let crownIndex = 0;
  let broadleafIndex = 0;
  for (const [treeIndex, tree] of trees.entries()) {
    const x = THREE.MathUtils.euclideanModulo(tree.x - travelled, 230) - 115;
    dummy.position.set(x, tree.height * 0.5, tree.z);
    dummy.rotation.set(0, tree.phase, 0);
    dummy.scale.set(tree.width * 0.55, tree.height / 2.1, tree.width * 0.55);
    dummy.updateMatrix();
    trunkMesh.setMatrixAt(treeIndex, dummy.matrix);

    dummy.position.set(x, tree.height * 1.12, tree.z);
    dummy.rotation.set(0, tree.phase, 0);
    dummy.scale.set(tree.width, tree.height * 0.43, tree.width * 0.88);
    dummy.updateMatrix();
    if (tree.conifer) {
      crownMesh2.setMatrixAt(crownIndex, dummy.matrix);
      crownIndex += 1;
    } else {
      crownMesh.setMatrixAt(broadleafIndex, dummy.matrix);
      broadleafIndex += 1;
    }
  }
  trunkMesh.instanceMatrix.needsUpdate = true;
  crownMesh.instanceMatrix.needsUpdate = true;
  crownMesh2.instanceMatrix.needsUpdate = true;

  poles.forEach((pole, i) => {
    const x = THREE.MathUtils.euclideanModulo(pole.x - travelled, 230) - 115;
    dummy.position.set(x, 4, -7.5);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    poleMesh.setMatrixAt(i, dummy.matrix);
    dummy.position.set(x, 7.1, -7.5);
    dummy.updateMatrix();
    crossbarMesh.setMatrixAt(i, dummy.matrix);
  });
  poleMesh.instanceMatrix.needsUpdate = true;
  crossbarMesh.instanceMatrix.needsUpdate = true;

  const sleeperSpacing = 1.55;
  for (let i = 0; i < sleeperCount; i += 1) {
    const x = THREE.MathUtils.euclideanModulo(i * sleeperSpacing - travelled, sleeperCount * sleeperSpacing)
      - (sleeperCount * sleeperSpacing) / 2;
    dummy.position.set(x, 0.08, 0);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    sleepers.setMatrixAt(i, dummy.matrix);
  }
  sleepers.instanceMatrix.needsUpdate = true;

  for (const [type, mesh] of grassMeshes.entries()) {
    let index = 0;
    for (const blade of grass) {
      if (blade.type !== type) continue;
      const x = THREE.MathUtils.euclideanModulo(blade.x - travelled, 220) - 110;
      const sway = Math.sin(time * 1.7 + blade.sway) * 0.08;
      dummy.position.set(x, blade.height * 0.45, blade.z);
      dummy.rotation.set(sway, blade.rotation, 0);
      dummy.scale.set(1, blade.height, 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(index, dummy.matrix);
      index += 1;
    }
    mesh.instanceMatrix.needsUpdate = true;
  }
}

function emitSmoke() {
  const particle = smokeSprites[smokeIndex];
  smokeIndex = (smokeIndex + 1) % smokeCount;
  particle.age = 0;
  particle.sprite.visible = true;
  particle.sprite.position.set(2.55, 3.95, 0);
  particle.sprite.scale.setScalar(1.1 + Math.random() * 0.5);
  particle.offset = Math.random() * 0.7;
}

function updateSmoke(dt) {
  smokeTimer += dt;
  if (smokeTimer > Math.max(0.1, 0.56 - speed * 0.008)) {
    emitSmoke();
    smokeTimer = 0;
  }
  for (const particle of smokeSprites) {
    if (!particle.sprite.visible) continue;
    particle.age += dt;
    const life = particle.age / 4.8;
    if (life >= 1) {
      particle.sprite.visible = false;
      continue;
    }
    particle.sprite.position.x = 2.55 + particle.offset + life * (0.6 + speed * 0.025);
    particle.sprite.position.y = 3.95 + life * 4.4;
    particle.sprite.position.z = Math.sin(particle.age * 1.8 + particle.offset) * 0.48;
    const size = 0.9 + life * 4.7;
    particle.sprite.scale.set(size, size * 0.86, 1);
    particle.sprite.material.opacity = Math.sin(Math.PI * life) * 0.58;
    particle.sprite.material.color.set(life < 0.4 ? '#fff1df' : '#9d8a82');
  }
}

function updateCamera(dt) {
  const target = new THREE.Vector3(0, 2.05, 0);
  let position;
  if (cameraMode === 1) {
    position = new THREE.Vector3(10, 4.2, 17);
    target.set(1.8, 2.1, 0);
  } else if (cameraMode === 2) {
    position = new THREE.Vector3(-1.85, 3.1, 0);
    target.set(10, 3.1, 0);
  } else {
    const distance = Math.max(31, 17 / (Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect));
    position = new THREE.Vector3(1.1, 5.4, distance);
    target.set(0, 1.9, 0);
  }
  const direction = position.clone().sub(target);
  const spherical = new THREE.Spherical().setFromVector3(direction);
  spherical.theta += cameraYaw;
  spherical.phi = THREE.MathUtils.clamp(spherical.phi - cameraPitch, 0.2, Math.PI - 0.2);
  const desired = new THREE.Vector3().setFromSpherical(spherical).add(target);
  if (cameraMode === 2) {
    camera.position.copy(position);
    camera.position.x += cameraYaw * -3;
    camera.position.y += cameraPitch * 2;
    camera.lookAt(target.x, target.y + cameraPitch * 3, target.z);
  } else {
    camera.position.lerp(desired, 1 - Math.exp(-dt * 3.5));
    camera.lookAt(target);
  }
}

let audioContext;
let oscillator;
let gain;
let soundEnabled = false;

function setSoundEnabled(enabled) {
  soundEnabled = enabled;
  gain.gain.setTargetAtTime(enabled ? 0.06 : 0, audioContext.currentTime, 0.15);
  soundButton.textContent = enabled ? 'Sound on' : 'Sound off';
  soundButton.setAttribute('aria-pressed', String(enabled));
}

function toggleSound() {
  if (!audioContext) {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) {
      soundButton.textContent = 'Sound unavailable';
      return;
    }
    try {
      audioContext = new AudioContext();
      oscillator = audioContext.createOscillator();
      const filter = audioContext.createBiquadFilter();
      gain = audioContext.createGain();
      oscillator.type = 'sawtooth';
      oscillator.frequency.value = 58;
      filter.type = 'lowpass';
      filter.frequency.value = 520;
      gain.gain.value = 0;
      oscillator.connect(filter).connect(gain).connect(audioContext.destination);
      oscillator.start();
    } catch (error) {
      console.error('Unable to start train audio.', error);
      soundButton.textContent = 'Sound unavailable';
      return;
    }
  }
  if (soundEnabled) {
    setSoundEnabled(false);
    return;
  }
  setSoundEnabled(true);
  if (audioContext.state !== 'running') {
    audioContext.resume().catch((error) => {
      console.error('Unable to resume train audio.', error);
      if (soundEnabled) {
        setSoundEnabled(false);
        soundButton.textContent = 'Sound unavailable';
      }
    });
  }
}

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;
  if (!paused) {
    travelled += speed * dt;
    wheels.forEach((wheel) => {
      wheel.rotation.z -= speed * dt * 1.35;
    });
    rods.forEach((rod, index) => {
      rod.position.y = 0.86 + Math.sin(travelled * 0.6) * 0.18;
      if (index === 1) rod.position.y = 0.86 - Math.sin(travelled * 0.6) * 0.18;
    });
    trainBody.position.y = Math.sin(elapsed * 7) * 0.018;
    if (audioContext && gain) oscillator.frequency.setTargetAtTime(55 + speed * 1.7, audioContext.currentTime, 0.2);
    updateSmoke(dt);
    updateInstancedScenery(elapsed);
  }
  updateCamera(dt);
  renderer.render(scene, camera);
}

cameraButton.addEventListener('click', () => {
  cameraMode = (cameraMode + 1) % cameraModes.length;
  setCameraMode();
});
pauseButton.addEventListener('click', () => {
  paused = !paused;
  pauseButton.textContent = paused ? 'Resume' : 'Pause';
});
soundButton.addEventListener('click', toggleSound);
speedInput.addEventListener('input', () => {
  speed = Number(speedInput.value);
  const kmh = Math.round(speed * 3.6);
  speedValue.textContent = kmh;
});

canvas.addEventListener('pointerdown', (event) => {
  dragging = true;
  previousPointer = { x: event.clientX, y: event.clientY };
  canvas.setPointerCapture(event.pointerId);
});
canvas.addEventListener('pointermove', (event) => {
  if (!dragging) return;
  cameraYaw -= (event.clientX - previousPointer.x) * 0.004;
  cameraPitch += (event.clientY - previousPointer.y) * 0.003;
  cameraPitch = THREE.MathUtils.clamp(cameraPitch, -0.8, 0.8);
  previousPointer = { x: event.clientX, y: event.clientY };
});
canvas.addEventListener('pointerup', () => { dragging = false; });
canvas.addEventListener('pointercancel', () => { dragging = false; });
window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  const activeTag = document.activeElement?.tagName;
  if (event.repeat || activeTag === 'INPUT' || (activeTag === 'BUTTON' && key !== 'm')) return;
  if (key === 'c') {
    cameraMode = (cameraMode + 1) % cameraModes.length;
    setCameraMode();
  } else if (event.code === 'Space') {
    paused = !paused;
    pauseButton.textContent = paused ? 'Resume' : 'Pause';
  } else if (key === 'm') {
    toggleSound();
  }
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
});

updateInstancedScenery(0);
setCameraMode();
loading.classList.add('hidden');
updateCamera(1);
animate();
