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
scene.background = new THREE.Color('#a9d0df');
scene.fog = new THREE.FogExp2('#a9d0df', 0.0045);

const skyStops = [
  { progress: 0, colors: ['#78b4d2', '#b6dce5', '#f8d5a5', '#94bbc3'] },
  { progress: 0.2, colors: ['#4f9dc9', '#91c9e2', '#dce9df', '#8eb8b6'] },
  { progress: 0.48, colors: ['#438fc2', '#8abde0', '#e4e6d9', '#7ea7ab'] },
  { progress: 0.68, colors: ['#3a4969', '#896375', '#f2a66f', '#68515c'] },
  { progress: 0.84, colors: ['#20243c', '#55415e', '#d28a91', '#393141'] },
  { progress: 1, colors: ['#11182b', '#22263e', '#62475c', '#202532'] },
];
const skyCanvas = document.createElement('canvas');
skyCanvas.width = 2048;
skyCanvas.height = 1024;
const skyContext = skyCanvas.getContext('2d');
const skyClouds = Array.from({ length: 20 }, () => ({
  x: Math.random() * skyCanvas.width,
  y: skyCanvas.height * (0.53 + Math.random() * 0.11),
  width: 90 + Math.random() * 330,
  height: 3 + Math.random() * 9,
  opacity: 0.025 + Math.random() * 0.05,
}));
const skyStars = Array.from({ length: 150 }, () => ({
  x: Math.random() * skyCanvas.width,
  y: Math.random() * skyCanvas.height * 0.43,
  radius: Math.random() * 1.4 + 0.3,
  opacity: 0.25 + Math.random() * 0.6,
}));

function interpolateStops(stops, progress) {
  const upperIndex = stops.findIndex((stop) => stop.progress >= progress);
  if (upperIndex <= 0) {
    return Array.isArray(stops[0].colors)
      ? stops[0].colors.map((color) => new THREE.Color(color))
      : stops[0].value;
  }
  const lower = stops[upperIndex - 1];
  const upper = stops[upperIndex];
  const amount = (progress - lower.progress) / (upper.progress - lower.progress);
  if (Array.isArray(lower.colors)) {
    return lower.colors.map((color, index) => new THREE.Color(color).lerp(new THREE.Color(upper.colors[index]), amount));
  }
  return THREE.MathUtils.lerp(lower.value, upper.value, amount);
}

function paintSky(progress) {
  const colors = interpolateStops(skyStops, progress);
  const gradient = skyContext.createLinearGradient(0, 0, 0, skyCanvas.height);
  [0, 0.35, 0.6, 0.78].forEach((stop, index) => {
    gradient.addColorStop(stop, colors[index].getStyle(THREE.SRGBColorSpace));
  });
  gradient.addColorStop(1, colors[3].getStyle(THREE.SRGBColorSpace));
  skyContext.fillStyle = gradient;
  skyContext.fillRect(0, 0, skyCanvas.width, skyCanvas.height);

  const afterglow = skyContext.createRadialGradient(
    skyCanvas.width * (0.2 + progress * 0.55), skyCanvas.height * 0.65, 10,
    skyCanvas.width * (0.2 + progress * 0.55), skyCanvas.height * 0.65, skyCanvas.width * 0.22,
  );
  afterglow.addColorStop(0, `rgba(255, 200, 154, ${0.2 * (1 - progress)})`);
  afterglow.addColorStop(1, 'rgba(255, 190, 166, 0)');
  skyContext.fillStyle = afterglow;
  skyContext.fillRect(0, 0, skyCanvas.width, skyCanvas.height);

  skyContext.save();
  skyContext.filter = 'blur(18px)';
  for (const cloud of skyClouds) {
    skyContext.beginPath();
    skyContext.ellipse(cloud.x, cloud.y, cloud.width, cloud.height, 0, 0, Math.PI * 2);
    skyContext.fillStyle = `rgba(244, 215, 210, ${cloud.opacity})`;
    skyContext.fill();
  }
  skyContext.restore();

  const starsVisible = THREE.MathUtils.smoothstep(progress, 0.72, 0.96);
  for (const star of skyStars) {
    skyContext.beginPath();
    skyContext.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
    skyContext.fillStyle = `rgba(255, 245, 224, ${star.opacity * starsVisible})`;
    skyContext.fill();
  }
  skyTexture.needsUpdate = true;
}

const skyTexture = new THREE.CanvasTexture(skyCanvas);
skyTexture.colorSpace = THREE.SRGBColorSpace;
paintSky(0);

const sky = new THREE.Mesh(
  new THREE.SphereGeometry(420, 48, 32),
  new THREE.MeshBasicMaterial({
    map: skyTexture,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  }),
);
scene.add(sky);

const starPositions = new Float32Array(650 * 3);
for (let index = 0; index < 650; index += 1) {
  const azimuth = Math.random() * Math.PI * 2;
  const elevation = 0.06 + Math.random() * 1.24;
  const radius = 390;
  starPositions[index * 3] = radius * Math.cos(elevation) * Math.sin(azimuth);
  starPositions[index * 3 + 1] = radius * Math.sin(elevation);
  starPositions[index * 3 + 2] = radius * Math.cos(elevation) * Math.cos(azimuth);
}
const starGeometry = new THREE.BufferGeometry();
starGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
const starMaterial = new THREE.PointsMaterial({
  color: '#fff0d4',
  size: 2.4,
  sizeAttenuation: false,
  transparent: true,
  opacity: 0,
  depthWrite: false,
  toneMapped: false,
});
scene.add(new THREE.Points(starGeometry, starMaterial));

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

const groundMaterial = new THREE.MeshStandardMaterial({ color: '#526b4c', roughness: 1 });
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(1200, 300),
  groundMaterial,
);
ground.rotation.x = -Math.PI / 2;
ground.position.set(0, -0.07, -30);
ground.receiveShadow = true;
scene.add(ground);
const fogStops = [
  { progress: 0, colors: ['#9bbfc1'] },
  { progress: 0.42, colors: ['#9ebfc7'] },
  { progress: 0.7, colors: ['#8c7378'] },
  { progress: 0.86, colors: ['#514256'] },
  { progress: 1, colors: ['#242837'] },
];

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
const hillMaterials = [];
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
  const material = new THREE.MeshStandardMaterial({
    color,
    roughness: 1,
    side: THREE.DoubleSide,
  });
  hillMaterials.push(material);
  const hill = new THREE.Mesh(new THREE.ShapeGeometry(shape), material);
  hill.position.set(0, -1, z);
  hill.scale.setScalar(scale);
  scene.add(hill);
}
makeHill('#688363', -75, 4, 1.1, 2.2);
makeHill('#536d59', -54, 2, 0.9, 5.1);
makeHill('#3d554b', -39, 0, 0.78, 8.3);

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
  new THREE.MeshStandardMaterial({ color: '#526d4d', roughness: 1, flatShading: true }),
  treeCount - coniferCount,
);
const crownMesh2 = makeInstanced(
  new THREE.ConeGeometry(1, 2.6, 7),
  new THREE.MeshStandardMaterial({ color: '#3e5a48', roughness: 1, flatShading: true }),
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
const grassColors = ['#8c9a58', '#a8a15b', '#687b4d', '#a27c4b', '#b49a5d'];
const grassMeshes = grassColors.map((color) => makeInstanced(
  grassGeometry,
  new THREE.MeshStandardMaterial({ color, roughness: 1, flatShading: true }),
  grassCount,
));
const landscapeStops = [
  { progress: 0, colors: ['#607b4e', '#71866a', '#5c755f', '#4b6556', '#58794d', '#405f48', '#98a45e', '#b0aa66', '#81945a', '#a88d55', '#b49a5d'] },
  { progress: 0.36, colors: ['#72804f', '#788464', '#68745a', '#53604a', '#5c724b', '#455e47', '#99985a', '#afa061', '#829057', '#a38a50', '#a99659'] },
  { progress: 0.7, colors: ['#69634b', '#74695c', '#625a52', '#4e4b46', '#52624b', '#3d5244', '#86734b', '#99804c', '#776a43', '#8e7042', '#9d8250'] },
  { progress: 1, colors: ['#303843', '#373b4a', '#30343e', '#292e38', '#293b3b', '#243438', '#454638', '#534837', '#383f36', '#4b3b33', '#55453a'] },
];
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
const journeyLength = 4800;
const journeyDuration = 240;
let journeyElapsed = 0;
const routeStops = [
  { name: 'Brookfield', progress: 0.36, distanceKm: 14 },
  { name: 'Alderwick', progress: 0.7, distanceKm: 13 },
  { name: 'Kingsmere', progress: 1, distanceKm: 11 },
];
const dayPhases = [
  { progress: 0, name: 'EARLY MORNING', weather: 'Morning mist · clear skies' },
  { progress: 0.16, name: 'MORNING', weather: 'Clear skies · light breeze' },
  { progress: 0.4, name: 'MIDDAY', weather: 'Bright skies · soft cloud' },
  { progress: 0.62, name: 'AFTERNOON', weather: 'High cloud · gentle breeze' },
  { progress: 0.75, name: 'GOLDEN HOUR', weather: 'Warm evening · clear skies' },
  { progress: 0.88, name: 'BLUE HOUR', weather: 'Last light · stars appearing' },
  { progress: 0.96, name: 'NIGHT', weather: 'Clear night · stars out' },
];
const daylightStops = [
  { progress: 0, value: 0.82 },
  { progress: 0.12, value: 1 },
  { progress: 0.5, value: 1 },
  { progress: 0.68, value: 0.88 },
  { progress: 0.82, value: 0.54 },
  { progress: 0.92, value: 0.2 },
  { progress: 1, value: 0.1 },
];
const fogDensityStops = [
  { progress: 0, value: 0.0045 },
  { progress: 0.5, value: 0.004 },
  { progress: 0.78, value: 0.0055 },
  { progress: 1, value: 0.007 },
];
let lastJourneyUpdate = -1;

const cameraButton = document.querySelector('#camera-button');
const pauseButton = document.querySelector('#pause-button');
const speedInput = document.querySelector('#speed');
const speedValue = document.querySelector('#speed-value');
const soundButton = document.querySelector('#sound-button');
const loading = document.querySelector('#loading');
const app = document.querySelector('#app');
const clockReadout = document.querySelector('#clock');
const dayPhaseReadout = document.querySelector('#day-phase');
const weatherReadout = document.querySelector('#weather');
const stationLabel = document.querySelector('#station-label');
const stationName = document.querySelector('#station-name');
const stationProgress = document.querySelector('.station-progress');
const distanceReadout = document.querySelector('#distance');
const themeColor = document.querySelector('meta[name="theme-color"]');

function updateJourney(progress) {
  if (
    lastJourneyUpdate >= 0
    && Math.abs(progress - lastJourneyUpdate) < 0.002
    && !(progress >= 1 && lastJourneyUpdate < 1)
  ) return;
  lastJourneyUpdate = progress;

  const startMinutes = 7 * 60 + 10;
  const endMinutes = 21 * 60 + 15;
  const minutes = Math.round(THREE.MathUtils.lerp(startMinutes, endMinutes, progress));
  clockReadout.textContent = `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;

  const phase = dayPhases.reduce((current, candidate) => (
    progress >= candidate.progress ? candidate : current
  ), dayPhases[0]);
  dayPhaseReadout.textContent = phase.name;
  weatherReadout.textContent = phase.weather;

  const stopIndex = routeStops.findIndex((stop) => progress < stop.progress);
  const arrived = stopIndex === -1;
  const stop = arrived ? routeStops.at(-1) : routeStops[stopIndex];
  const segmentStart = stopIndex <= 0 ? 0 : routeStops[stopIndex - 1].progress;
  const segmentProgress = arrived ? 1 : THREE.MathUtils.clamp(
    (progress - segmentStart) / (stop.progress - segmentStart),
    0,
    1,
  );
  const remainingKm = arrived ? 0 : stop.distanceKm * (1 - segmentProgress);
  stationLabel.textContent = arrived ? 'TERMINUS' : 'NEXT STATION';
  stationName.textContent = stop.name;
  distanceReadout.textContent = arrived
    ? 'Journey complete'
    : remainingKm < 1
      ? `${Math.ceil(remainingKm * 1000)} m`
      : `${remainingKm.toFixed(1)} km`;
  stationProgress.style.setProperty('--route-progress', `${segmentProgress * 100}%`);
  pauseButton.disabled = arrived;
  speedInput.disabled = arrived;
  pauseButton.textContent = arrived ? 'Arrived' : paused ? 'Resume' : 'Pause';

  const nightAmount = interpolateStops([
    { progress: 0, value: 0 },
    { progress: 0.68, value: 0 },
    { progress: 0.82, value: 0.3 },
    { progress: 0.92, value: 0.76 },
    { progress: 1, value: 1 },
  ], progress);
  starMaterial.opacity = nightAmount;
  app.style.setProperty('--top-shade', (0.1 + nightAmount * 0.28).toFixed(3));
  app.style.setProperty('--bottom-shade', (0.18 + nightAmount * 0.48).toFixed(3));
  app.style.setProperty('--side-shade', (0.04 + nightAmount * 0.16).toFixed(3));
  themeColor.content = progress < 0.7 ? '#8fc2d7' : progress < 0.9 ? '#665166' : '#202532';

  scene.fog.color.copy(interpolateStops(fogStops, progress)[0]);
  scene.fog.density = interpolateStops(fogDensityStops, progress);
  paintSky(progress);

  const daylight = interpolateStops(daylightStops, progress);
  hemi.intensity = 0.28 + daylight * 1.3;
  sun.intensity = 0.05 + daylight * 2.65;
  sun.position.set(-24 + progress * 48, 4 + Math.sin(progress * Math.PI) * 25, 10);
  fill.intensity = 0.3 + (1 - daylight) * 0.8;
  renderer.toneMappingExposure = 0.82 + daylight * 0.3;

  const landscapeColors = interpolateStops(landscapeStops, progress);
  groundMaterial.color.copy(landscapeColors[0]);
  hillMaterials.forEach((material, index) => material.color.copy(landscapeColors[index + 1]));
  crownMesh.material.color.copy(landscapeColors[4]);
  crownMesh2.material.color.copy(landscapeColors[5]);
  grassMeshes.forEach((mesh, index) => mesh.material.color.copy(landscapeColors[index + 6]));
}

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
  const rawDelta = clock.getDelta();
  const dt = Math.min(rawDelta, 0.05);
  const elapsed = clock.elapsedTime;
  if (!paused && travelled < journeyLength) {
    journeyElapsed += rawDelta * (speed / 18);
    travelled = Math.min(journeyLength, (journeyElapsed / journeyDuration) * journeyLength);
    wheels.forEach((wheel) => {
      wheel.rotation.z -= speed * rawDelta * 1.35;
    });
    rods.forEach((rod, index) => {
      rod.position.y = 0.86 + Math.sin(travelled * 0.6) * 0.18;
      if (index === 1) rod.position.y = 0.86 - Math.sin(travelled * 0.6) * 0.18;
    });
    trainBody.position.y = Math.sin(elapsed * 7) * 0.018;
    if (audioContext && gain) oscillator.frequency.setTargetAtTime(55 + speed * 1.7, audioContext.currentTime, 0.2);
    updateSmoke(rawDelta);
    updateInstancedScenery(elapsed);
  }
  updateJourney(Math.min(travelled / journeyLength, 1));
  updateCamera(dt);
  renderer.render(scene, camera);
}

cameraButton.addEventListener('click', () => {
  cameraMode = (cameraMode + 1) % cameraModes.length;
  setCameraMode();
});
pauseButton.addEventListener('click', () => {
  if (travelled >= journeyLength) return;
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
    if (travelled >= journeyLength) return;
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
updateJourney(0);
loading.classList.add('hidden');
updateCamera(1);
animate();
