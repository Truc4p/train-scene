import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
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
scene.fog = new THREE.FogExp2('#a9d0df', 0.008);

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
const skyClouds = Array.from({ length: 52 }, () => ({
  x: Math.random() * skyCanvas.width,
  y: skyCanvas.height * (0.3 + Math.random() * 0.2),
  width: 180 + Math.random() * 410,
  height: 30 + Math.random() * 70,
  opacity: 0.16 + Math.random() * 0.14,
  puffs: Array.from({ length: 5 + Math.floor(Math.random() * 6) }, () => ({
    x: Math.random() * 2 - 1,
    y: Math.random() * 0.6 - 0.3,
    scale: 0.28 + Math.random() * 0.5,
  })),
}));
const skyCirrus = Array.from({ length: 34 }, () => ({
  x: Math.random() * skyCanvas.width,
  y: skyCanvas.height * (0.18 + Math.random() * 0.25),
  width: 120 + Math.random() * 420,
  curve: (Math.random() - 0.5) * 28,
  opacity: 0.035 + Math.random() * 0.055,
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
    skyCanvas.width * (0.2 + progress * 0.55), skyCanvas.height * 0.5, 10,
    skyCanvas.width * (0.2 + progress * 0.55), skyCanvas.height * 0.5, skyCanvas.width * 0.22,
  );
  afterglow.addColorStop(0, `rgba(255, 200, 154, ${0.2 * (1 - progress)})`);
  afterglow.addColorStop(1, 'rgba(255, 190, 166, 0)');
  skyContext.fillStyle = afterglow;
  skyContext.fillRect(0, 0, skyCanvas.width, skyCanvas.height);

  skyContext.save();
  skyContext.filter = 'blur(14px)';
  const cloudLight = 1 - THREE.MathUtils.smoothstep(progress, 0.72, 1) * 0.76;
  for (const cloud of skyClouds) {
    for (const puff of cloud.puffs) {
      const x = cloud.x + puff.x * cloud.width * 0.42;
      const y = cloud.y + puff.y * cloud.height;
      const width = cloud.width * puff.scale;
      const height = cloud.height * puff.scale;
      const puffGradient = skyContext.createRadialGradient(x, y, 0, x, y, width);
      puffGradient.addColorStop(0, `rgba(255, 242, 224, ${cloud.opacity * cloudLight})`);
      puffGradient.addColorStop(0.68, `rgba(242, 215, 205, ${cloud.opacity * cloudLight * 0.55})`);
      puffGradient.addColorStop(1, 'rgba(230, 207, 204, 0)');
      skyContext.beginPath();
      skyContext.ellipse(x, y, width, height, 0, 0, Math.PI * 2);
      skyContext.fillStyle = puffGradient;
      skyContext.fill();
    }
  }
  skyContext.restore();

  const cirrusLight = 1 - THREE.MathUtils.smoothstep(progress, 0.73, 1) * 0.8;
  skyContext.save();
  skyContext.filter = 'blur(2px)';
  for (const streak of skyCirrus) {
    const gradient = skyContext.createLinearGradient(streak.x, streak.y, streak.x + streak.width, streak.y);
    gradient.addColorStop(0, 'rgba(255, 242, 222, 0)');
    gradient.addColorStop(0.35, `rgba(255, 242, 222, ${streak.opacity * cirrusLight})`);
    gradient.addColorStop(0.72, `rgba(255, 242, 222, ${streak.opacity * cirrusLight * 0.7})`);
    gradient.addColorStop(1, 'rgba(255, 242, 222, 0)');
    skyContext.beginPath();
    skyContext.moveTo(streak.x, streak.y);
    skyContext.quadraticCurveTo(
      streak.x + streak.width * 0.5,
      streak.y + streak.curve,
      streak.x + streak.width,
      streak.y + streak.curve * 0.25,
    );
    skyContext.strokeStyle = gradient;
    skyContext.lineWidth = 1.2 + streak.opacity * 12;
    skyContext.stroke();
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

function makeSunGlowTexture() {
  const size = 256;
  const sunCanvas = document.createElement('canvas');
  sunCanvas.width = size;
  sunCanvas.height = size;
  const context = sunCanvas.getContext('2d');
  const glow = context.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  glow.addColorStop(0, 'rgba(255, 249, 226, 1)');
  glow.addColorStop(0.13, 'rgba(255, 228, 172, 0.92)');
  glow.addColorStop(0.38, 'rgba(255, 199, 125, 0.3)');
  glow.addColorStop(1, 'rgba(255, 175, 105, 0)');
  context.fillStyle = glow;
  context.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(sunCanvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

const sunGlowMaterial = new THREE.SpriteMaterial({
  map: makeSunGlowTexture(),
  color: '#fff2d6',
  transparent: true,
  opacity: 0.9,
  depthWrite: false,
  fog: false,
  toneMapped: false,
});
const sunGlow = new THREE.Sprite(sunGlowMaterial);
sunGlow.scale.set(46, 46, 1);
scene.add(sunGlow);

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
const coachWheelGroups = [];
const coachCount = 3;
const coachSpacing = 7.7;
const firstCoachX = -12.1;

function makeCarpetTexture() {
  const size = 256;
  const canvasTexture = document.createElement('canvas');
  canvasTexture.width = size;
  canvasTexture.height = size;
  const context = canvasTexture.getContext('2d');
  context.fillStyle = '#28151b';
  context.fillRect(0, 0, size, size);
  context.strokeStyle = '#a7773e';
  context.lineWidth = 2;
  context.strokeRect(10, 10, size - 20, size - 20);
  context.strokeStyle = 'rgba(207, 165, 99, 0.55)';
  context.lineWidth = 1;
  context.strokeRect(16, 16, size - 32, size - 32);
  for (const x of [64, 192]) {
    for (const y of [64, 192]) {
      context.save();
      context.translate(x, y);
      context.fillStyle = '#b58a4b';
      for (let petal = 0; petal < 8; petal += 1) {
        context.rotate(Math.PI / 4);
        context.beginPath();
        context.ellipse(0, -16, 5, 12, 0, 0, Math.PI * 2);
        context.fill();
      }
      context.beginPath();
      context.arc(0, 0, 5, 0, Math.PI * 2);
      context.fillStyle = '#e2c17f';
      context.fill();
      context.restore();
    }
  }
  const texture = new THREE.CanvasTexture(canvasTexture);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(5, 2);
  return texture;
}

const materials = {
  engine: new THREE.MeshStandardMaterial({
    color: '#245243',
    emissive: '#071b12',
    emissiveIntensity: 0.16,
    roughness: 0.32,
    metalness: 0.24,
  }),
  engineDark: new THREE.MeshStandardMaterial({ color: '#17201f', roughness: 0.38, metalness: 0.32 }),
  brass: new THREE.MeshStandardMaterial({
    color: '#c29452',
    roughness: 0.28,
    metalness: 0.76,
    side: THREE.DoubleSide,
  }),
  red: new THREE.MeshStandardMaterial({
    color: '#8a2938',
    emissive: '#20070e',
    emissiveIntensity: 0.12,
    roughness: 0.4,
    metalness: 0.18,
  }),
  wheel: new THREE.MeshStandardMaterial({ color: '#171716', roughness: 0.48, metalness: 0.5 }),
  glass: new THREE.MeshStandardMaterial({ color: '#d8a65e', emissive: '#b66b2e', emissiveIntensity: 0.8 }),
  window: new THREE.MeshStandardMaterial({
    color: '#b88450',
    emissive: '#a85624',
    emissiveIntensity: 0.18,
    roughness: 0.22,
    metalness: 0.08,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    side: THREE.DoubleSide,
  }),
  upholstery: new THREE.MeshStandardMaterial({
    color: '#a12543',
    roughness: 0.78,
    side: THREE.DoubleSide,
  }),
  seatButton: new THREE.MeshStandardMaterial({ color: '#5d192f', roughness: 0.78 }),
  curtain: new THREE.MeshStandardMaterial({ color: '#c59a58', roughness: 0.88, side: THREE.DoubleSide }),
  carpet: new THREE.MeshStandardMaterial({ map: makeCarpetTexture(), roughness: 0.96 }),
  wood: new THREE.MeshStandardMaterial({ color: '#593b2d', roughness: 0.76 }),
  ceiling: new THREE.MeshStandardMaterial({ color: '#ddc9a7', roughness: 0.88, side: THREE.DoubleSide }),
  lampshade: new THREE.MeshStandardMaterial({ color: '#f0d9aa', roughness: 0.72 }),
  tabletop: new THREE.MeshStandardMaterial({ color: '#e1d3b7', roughness: 0.72 }),
  china: new THREE.MeshStandardMaterial({ color: '#f4ecdc', roughness: 0.32 }),
  tea: new THREE.MeshStandardMaterial({ color: '#593321', roughness: 0.42 }),
  teaPot: new THREE.MeshStandardMaterial({ color: '#bd8b45', roughness: 0.36, metalness: 0.36 }),
  rail: new THREE.MeshStandardMaterial({ color: '#393738', roughness: 0.28, metalness: 0.8 }),
};

const hemi = new THREE.HemisphereLight('#f4e3cd', '#302922', 1.05);
scene.add(hemi);
const sun = new THREE.DirectionalLight('#ffe0ad', 3.2);
sun.position.set(-14, 22, 10);
scene.add(sun);
const fill = new THREE.DirectionalLight('#a5b5cf', 0.7);
fill.position.set(6, 8, -15);
scene.add(fill);

function makeMeadowTexture() {
  const size = 512;
  const meadowCanvas = document.createElement('canvas');
  meadowCanvas.width = size;
  meadowCanvas.height = size;
  const context = meadowCanvas.getContext('2d');
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, size, size);
  for (let i = 0; i < 2200; i += 1) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const shade = Math.random() < 0.5 ? 105 : 255;
    context.strokeStyle = `rgba(${shade}, ${shade}, ${shade}, ${0.025 + Math.random() * 0.075})`;
    context.lineWidth = 0.5 + Math.random() * 1.2;
    context.beginPath();
    context.moveTo(x, y);
    context.lineTo(x + Math.random() * 4, y - 2 - Math.random() * 7);
    context.stroke();
  }
  const texture = new THREE.CanvasTexture(meadowCanvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(18, 5);
  texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return texture;
}

function terrainHeight(x, z) {
  const blend = THREE.MathUtils.smoothstep(Math.abs(z), 4, 30);
  const rolling =
    Math.sin(x * 0.009 + z * 0.035) * 2.1
    + Math.sin(x * 0.023 - z * 0.071) * 0.9
    + Math.cos(z * 0.11 + x * 0.004) * 0.4;
  const shoreline = THREE.MathUtils.smoothstep(-z, 25, 48);
  return blend * rolling - shoreline * 1.75;
}

const groundGeometry = new THREE.PlaneGeometry(1200, 300, 240, 80);
const groundPositions = groundGeometry.attributes.position;
const groundColors = new Float32Array(groundPositions.count * 3);
for (let vertex = 0; vertex < groundPositions.count; vertex += 1) {
  const x = groundPositions.getX(vertex);
  const z = -groundPositions.getY(vertex) - 30;
  groundPositions.setZ(vertex, terrainHeight(x, z));
  const broadVariation = Math.sin(x * 0.017 + z * 0.025) * 0.035
    + Math.sin(x * 0.043 - z * 0.038) * 0.022
    + Math.sin((x + z) * 0.13) * 0.012;
  const trackShade = THREE.MathUtils.smoothstep(Math.abs(z), 2.2, 8.5) * 0.1;
  const fieldWarmth = THREE.MathUtils.smoothstep(z, 8, 24) * 0.045;
  const shade = THREE.MathUtils.clamp(0.94 + broadVariation - trackShade + fieldWarmth, 0.76, 1.04);
  groundColors[vertex * 3] = shade;
  groundColors[vertex * 3 + 1] = shade;
  groundColors[vertex * 3 + 2] = shade;
}
groundGeometry.setAttribute('color', new THREE.BufferAttribute(groundColors, 3));
groundGeometry.computeVertexNormals();
const groundMaterial = new THREE.MeshStandardMaterial({
  color: '#526b4c',
  map: makeMeadowTexture(),
  roughness: 1,
  vertexColors: true,
});
const ground = new THREE.Mesh(groundGeometry, groundMaterial);
ground.rotation.x = -Math.PI / 2;
ground.position.set(0, -0.07, -30);
ground.receiveShadow = true;
scene.add(ground);

const coastalScenery = new THREE.Group();
coastalScenery.visible = false;
scene.add(coastalScenery);
const beachGeometry = new THREE.PlaneGeometry(1200, 12, 240, 8);
const beachPositions = beachGeometry.attributes.position;
for (let vertex = 0; vertex < beachPositions.count; vertex += 1) {
  const x = beachPositions.getX(vertex);
  const shorelineCurve = Math.sin(x * 0.018) * 2.4 + Math.sin(x * 0.047) * 0.9;
  const z = -30 - beachPositions.getY(vertex) + shorelineCurve;
  beachPositions.setZ(vertex, terrainHeight(x, z) + 0.035);
}
beachGeometry.computeVertexNormals();
beachGeometry.rotateX(-Math.PI / 2);
const beachMaterial = new THREE.MeshStandardMaterial({
  color: '#d8c291',
  roughness: 0.96,
  transparent: true,
  opacity: 0,
});
const beach = new THREE.Mesh(beachGeometry, beachMaterial);
beach.position.z = -30;
beach.receiveShadow = true;
coastalScenery.add(beach);

function makeOceanTexture() {
  const size = 512;
  const oceanCanvas = document.createElement('canvas');
  oceanCanvas.width = size;
  oceanCanvas.height = size;
  const context = oceanCanvas.getContext('2d');
  const gradient = context.createLinearGradient(0, 0, 0, size);
  gradient.addColorStop(0, '#d4e5d9');
  gradient.addColorStop(0.12, '#65c2c8');
  gradient.addColorStop(0.5, '#228caa');
  gradient.addColorStop(1, '#176386');
  context.fillStyle = gradient;
  context.fillRect(0, 0, size, size);
  for (let wave = 0; wave < 520; wave += 1) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const length = 14 + Math.random() * 70;
    context.beginPath();
    context.moveTo(x, y);
    context.quadraticCurveTo(x + length * 0.5, y - 1 - Math.random() * 2, x + length, y);
    context.strokeStyle = `rgba(226, 248, 239, ${0.04 + Math.random() * 0.18})`;
    context.lineWidth = 0.6 + Math.random() * 1.8;
    context.stroke();
  }
  const texture = new THREE.CanvasTexture(oceanCanvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(18, 1);
  texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return texture;
}

const oceanGeometry = new THREE.PlaneGeometry(1200, 220);
oceanGeometry.rotateX(-Math.PI / 2);
const oceanMaterial = new THREE.MeshStandardMaterial({
  color: '#b7ded1',
  map: makeOceanTexture(),
  roughness: 0.34,
  metalness: 0.08,
  transparent: true,
  opacity: 0,
});
const ocean = new THREE.Mesh(oceanGeometry, oceanMaterial);
ocean.position.set(0, -0.12, -146);
coastalScenery.add(ocean);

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

function addTrainBadge(parent, position, size, label) {
  const badgeCanvas = document.createElement('canvas');
  badgeCanvas.width = 256;
  badgeCanvas.height = 128;
  const context = badgeCanvas.getContext('2d');
  context.fillStyle = '#173b30';
  context.fillRect(0, 0, badgeCanvas.width, badgeCanvas.height);
  context.strokeStyle = '#d5ad68';
  context.lineWidth = 7;
  context.strokeRect(7, 7, badgeCanvas.width - 14, badgeCanvas.height - 14);
  context.strokeRect(17, 17, badgeCanvas.width - 34, badgeCanvas.height - 34);
  context.fillStyle = '#f1d49a';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.font = '600 27px Georgia';
  context.fillText('THE GOLDEN LINE', 128, 45);
  context.font = '600 42px Georgia';
  context.fillText(label, 128, 91);
  const texture = new THREE.CanvasTexture(badgeCanvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const badge = new THREE.Mesh(
    new THREE.PlaneGeometry(size[0], size[1]),
    new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }),
  );
  badge.position.set(...position);
  parent.add(badge);
}

function addSeatBadge(parent, position) {
  const badgeCanvas = document.createElement('canvas');
  badgeCanvas.width = 128;
  badgeCanvas.height = 96;
  const context = badgeCanvas.getContext('2d');
  context.fillStyle = '#f2e8d4';
  context.fillRect(0, 0, badgeCanvas.width, badgeCanvas.height);
  context.strokeStyle = '#c29452';
  context.lineWidth = 2;
  context.setLineDash([2, 3]);
  context.strokeRect(5, 5, badgeCanvas.width - 10, badgeCanvas.height - 10);
  context.setLineDash([]);
  context.fillStyle = '#9b7440';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.font = 'italic 600 42px Georgia';
  context.fillText('GL', 64, 43);
  context.font = '600 9px Georgia';
  context.fillText('GOLDEN LINE', 64, 70);
  for (const x of [9, 20, 31, 42, 53, 75, 86, 97, 108, 119]) {
    context.beginPath();
    context.arc(x, 88, 2, 0, Math.PI * 2);
    context.fill();
  }
  const texture = new THREE.CanvasTexture(badgeCanvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const badge = new THREE.Mesh(
    new THREE.PlaneGeometry(0.4, 0.2),
    new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      alphaTest: 0.1,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  badge.position.set(...position);
  badge.rotation.y = Math.PI / 2;
  parent.add(badge);
}

function makeCoachRoofGeometry() {
  const lengthSegments = 24;
  const archSegments = 24;
  const positions = [];
  const indices = [];
  for (let xIndex = 0; xIndex <= lengthSegments; xIndex += 1) {
    const x = -3.45 + (xIndex / lengthSegments) * 6.9;
    for (let archIndex = 0; archIndex <= archSegments; archIndex += 1) {
      const angle = -Math.PI / 2 + (archIndex / archSegments) * Math.PI;
      positions.push(x, 2.95 + 0.38 * Math.cos(angle), 1.18 * Math.sin(angle));
    }
  }
  for (let xIndex = 0; xIndex < lengthSegments; xIndex += 1) {
    for (let archIndex = 0; archIndex < archSegments; archIndex += 1) {
      const vertex = xIndex * (archSegments + 1) + archIndex;
      indices.push(vertex, vertex + archSegments + 1, vertex + 1);
      indices.push(vertex + 1, vertex + archSegments + 1, vertex + archSegments + 2);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function buildLocomotive() {
  const body = new THREE.Group();
  train.add(body);

  // Boiler, handrails and fine brass bands.
  box(body, [7.6, 0.35, 2.45], materials.engineDark, [0.2, 1.05, 0]);
  cylinder(body, 0.86, 0.86, 4.5, materials.engine, [1.05, 2.35, 0], [0, 0, Math.PI / 2], 32);
  for (const x of [-1.05, -0.1, 0.85, 1.8, 2.75]) {
    cylinder(body, 0.89, 0.89, 0.055, materials.brass, [x, 2.35, 0], [0, 0, Math.PI / 2], 32);
  }
  cylinder(body, 0.81, 0.81, 0.16, materials.brass, [3.33, 2.35, 0], [0, 0, Math.PI / 2], 32);
  cylinder(body, 0.74, 0.74, 0.12, materials.engineDark, [3.45, 2.35, 0], [0, 0, Math.PI / 2], 32);
  cylinder(body, 0.79, 0.79, 0.055, materials.brass, [3.54, 2.35, 0], [0, 0, Math.PI / 2], 32);
  cylinder(body, 0.24, 0.28, 1.05, materials.engineDark, [2.55, 3.18, 0], [0, 0, -0.08], 24);
  cylinder(body, 0.31, 0.22, 0.15, materials.brass, [2.55, 3.72, 0], [0, 0, -0.08], 24);
  cylinder(body, 0.36, 0.47, 0.56, materials.engine, [0.1, 3.02, 0], [0, 0, 0], 24);
  cylinder(body, 0.37, 0.37, 0.08, materials.brass, [0.1, 3.33, 0], [0, 0, 0], 24);
  const domeCap = new THREE.Mesh(new THREE.SphereGeometry(0.36, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), materials.engine);
  domeCap.position.set(0.1, 3.3, 0);
  body.add(domeCap);
  cylinder(body, 0.12, 0.14, 0.45, materials.brass, [0.72, 3.19, 0], [0, 0, 0], 16);
  cylinder(body, 0.13, 0.13, 0.4, materials.brass, [1.58, 3.18, 0], [0, 0, 0], 16);
  for (const z of [-0.86, 0.86]) {
    cylinder(body, 0.045, 0.045, 3.75, materials.brass, [0.95, 2.06, z], [0, 0, Math.PI / 2], 10);
  }
  for (const z of [-1.24, 1.24]) {
    for (const x of [-3.3, -2.5, -1.7, -0.8, 0, 0.8, 1.6, 2.4, 3.2]) {
      const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), materials.brass);
      rivet.position.set(x, 1.25, z);
      body.add(rivet);
    }
  }

  // Cab glazing, brass edging and a railway nameplate.
  box(body, [1.95, 1.9, 2.35], materials.engine, [-2.7, 2.02, 0]);
  box(body, [2.15, 0.16, 2.48], materials.engineDark, [-2.7, 3.02, 0]);
  box(body, [1.78, 0.08, 0.05], materials.brass, [-2.7, 2.92, 1.2]);
  box(body, [1.78, 0.08, 0.05], materials.brass, [-2.7, 1.65, 1.2]);
  for (const z of [-1.2, 1.2]) {
    box(body, [0.08, 1.28, 0.05], materials.brass, [-3.55, 2.28, z]);
    box(body, [0.08, 1.28, 0.05], materials.brass, [-1.85, 2.28, z]);
    box(body, [1.7, 0.92, 0.035], materials.window, [-2.7, 2.29, z]);
    box(body, [0.05, 0.92, 0.04], materials.brass, [-2.7, 2.29, z]);
    addTrainBadge(body, [-2.7, 1.35, z * 1.01], [0.92, 0.34], '1927');
  }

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
      const wheel = new THREE.Group();
      wheel.position.set(x, 0.86, z);
      body.add(wheel);
      cylinder(wheel, 0.72, 0.72, 0.18, materials.wheel, [0, 0, 0], [Math.PI / 2, 0, 0], 32);
      cylinder(wheel, 0.2, 0.2, 0.2, materials.brass, [0, 0, Math.sign(z) * 0.13], [Math.PI / 2, 0, 0], 16);
      for (let spoke = 0; spoke < 10; spoke += 1) {
        const angle = (spoke / 10) * Math.PI * 2;
        const spokeMesh = box(
          wheel,
          [0.075, 0.58, 0.075],
          materials.brass,
          [Math.sin(angle) * 0.31, Math.cos(angle) * 0.31, Math.sign(z) * 0.12],
          [0, 0, -angle],
        );
        spokeMesh.castShadow = false;
      }
      wheels.push(wheel);
    }
  }
  const rods = [];
  for (const z of [-1.34, 1.34]) {
    const rod = box(body, [3.35, 0.1, 0.1], materials.brass, [0.17, 0.86, z]);
    rods.push(rod);
  }

  // Coal tender and a three-coach passenger train.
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
  const firstCoach = buildCarriage(body, firstCoachX);
  firstCoach.traverse((child) => {
    if (child.name === 'coach-wheel') coachWheelGroups.push(child);
  });
  for (let index = 1; index < coachCount; index += 1) {
    const coach = firstCoach.clone(true);
    coach.position.x = firstCoachX - index * coachSpacing;
    body.add(coach);
    coach.traverse((child) => {
      if (child.name === 'coach-wheel') coachWheelGroups.push(child);
    });
  }

  return { body, wheels, rods };
}

function buildCarriage(parent, x) {
  const carriage = new THREE.Group();
  carriage.position.x = x;
  parent.add(carriage);
  box(carriage, [6.9, 0.48, 2.35], materials.red, [0, 1.13, 0]);
  const roof = new THREE.Mesh(makeCoachRoofGeometry(), materials.ceiling);
  roof.receiveShadow = true;
  carriage.add(roof);
  box(carriage, [0.24, 2.28, 2.35], materials.red, [-3.33, 2.16, 0]);
  box(carriage, [0.24, 2.28, 2.35], materials.red, [3.33, 2.16, 0]);
  box(carriage, [7.05, 0.12, 2.42], materials.brass, [0, 0.88, 0]);
  for (const z of [-1.2, 1.2]) {
    for (const y of [1.47, 2.95]) {
      box(carriage, [6.75, 0.055, 0.055], materials.brass, [0, y, z]);
    }
  }
  const windowPositions = [-2.45, -0.82, 0.82, 2.45];
  for (const z of [-1.19, 1.19]) {
    for (const wx of windowPositions) {
      box(carriage, [0.76, 1.12, 0.035], materials.window, [wx, 2.27, z]);
      for (const offset of [-0.43, 0.43]) {
        box(carriage, [0.055, 1.24, 0.06], materials.brass, [wx + offset, 2.27, z * 1.015]);
        box(carriage, [0.12, 0.98, 0.07], materials.red, [wx + offset, 2.27, z * 0.91]);
        box(carriage, [0.17, 0.06, 0.075], materials.brass, [wx + offset, 2.03, z * 0.93]);
      }
      for (const y of [1.65, 2.89]) {
        box(carriage, [0.91, 0.055, 0.06], materials.brass, [wx, y, z * 1.015]);
      }
      box(carriage, [0.035, 1.02, 0.04], materials.engineDark, [wx, 2.27, z * 1.03]);
      box(carriage, [0.72, 0.035, 0.04], materials.engineDark, [wx, 2.27, z * 1.03]);
    }
  }
  box(carriage, [6.65, 0.16, 2.1], materials.wood, [0, 1.48, 0]);
  box(carriage, [6.45, 0.035, 2.02], materials.carpet, [0, 1.58, 0]);
  for (const patternX of [-2.4, -1.2, 0, 1.2, 2.4]) {
    for (const patternZ of [-0.75, 0, 0.75]) {
      box(
        carriage,
        [0.1, 0.012, 0.1],
        materials.brass,
        [patternX, 1.604, patternZ],
        [0, Math.PI / 4, 0],
      );
    }
  }
  for (const ribX of [-2.7, -1.35, 0, 1.35, 2.7]) {
    const archPoints = [];
    for (let index = 0; index <= 16; index += 1) {
      const angle = -Math.PI / 2 + (index / 16) * Math.PI;
      archPoints.push(new THREE.Vector3(ribX, 2.95 + 0.38 * Math.cos(angle), 1.18 * Math.sin(angle)));
    }
    const rib = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(archPoints), 24, 0.018, 6, false),
      materials.wood,
    );
    carriage.add(rib);
  }
  const seatCushionGeometry = new RoundedBoxGeometry(0.52, 0.22, 0.64, 4, 0.07);
  const seatBackGeometry = new RoundedBoxGeometry(0.2, 0.62, 0.64, 4, 0.08);
  const armrestGeometry = new RoundedBoxGeometry(0.48, 0.1, 0.08, 3, 0.04);
  const armrestTrimGeometry = new RoundedBoxGeometry(0.4, 0.014, 0.018, 2, 0.006);
  const seatTrimGeometry = new RoundedBoxGeometry(0.018, 0.5, 0.018, 2, 0.006);
  const tuftGeometry = new THREE.SphereGeometry(0.018, 8, 6);
  for (const seatX of [-2.4, -0.8, 0.8, 2.4]) {
    const sides = seatX === 2.4 ? [1] : [-1, 1];
    for (const side of sides) {
      const seatZ = side * 0.68;
      box(carriage, [0.56, 0.06, 0.72], materials.brass, [seatX, 1.54, seatZ]);
      const seatCushion = new THREE.Mesh(seatCushionGeometry, materials.upholstery);
      seatCushion.position.set(seatX, 1.73, seatZ);
      seatCushion.castShadow = true;
      carriage.add(seatCushion);
      const seatBack = new THREE.Mesh(seatBackGeometry, materials.upholstery);
      seatBack.position.set(seatX - 0.38, 2.12, seatZ);
      seatBack.castShadow = true;
      carriage.add(seatBack);
      for (const trimSide of [-1, 1]) {
        const seatTrim = new THREE.Mesh(seatTrimGeometry, materials.brass);
        seatTrim.position.set(seatX - 0.27, 2.12, seatZ + trimSide * 0.28);
        carriage.add(seatTrim);
      }
      addSeatBadge(carriage, [seatX - 0.265, 2.3, seatZ]);
      for (const tuftZ of [-0.22, 0, 0.22]) {
        const tuft = new THREE.Mesh(tuftGeometry, materials.seatButton);
        tuft.position.set(seatX - 0.27, 2.1, seatZ + tuftZ * 0.78);
        tuft.scale.set(0.45, 1, 1);
        carriage.add(tuft);
      }
      for (const armrestSide of [-1, 1]) {
        const armrest = new THREE.Mesh(armrestGeometry, materials.wood);
        armrest.position.set(seatX + 0.02, 1.92, seatZ + armrestSide * 0.35);
        carriage.add(armrest);
        const trim = new THREE.Mesh(armrestTrimGeometry, materials.brass);
        trim.position.set(seatX + 0.02, 1.978, seatZ + armrestSide * 0.35);
        carriage.add(trim);
      }
    }
  }
  for (const z of [-1.2, 1.2]) {
    box(carriage, [6.8, 0.045, 0.055], materials.brass, [0, 1.06, z]);
    const coachLamp = new THREE.PointLight('#ffbb70', 1.15, 5, 2);
    coachLamp.position.set(0, 2.55, z * 0.58);
    carriage.add(coachLamp);
    for (const wx of windowPositions) {
      for (const offset of [-0.5, 0.5]) {
        box(carriage, [0.2, 1, 0.045], materials.curtain, [wx + offset, 2.38, z * 0.94]);
      }
      box(carriage, [1.05, 0.14, 0.05], materials.upholstery, [wx, 2.86, z * 0.94]);
      for (const offset of [-0.43, 0.43]) {
        box(carriage, [0.045, 1.18, 0.035], materials.brass, [wx + offset, 2.27, z * 0.94]);
      }
      for (const y of [1.65, 2.89]) {
        box(carriage, [0.9, 0.04, 0.035], materials.brass, [wx, y, z * 0.94]);
      }
      box(carriage, [0.2, 0.045, 0.055], materials.brass, [wx, 2.35, z * 0.94]);
    }
  }
  for (const lampX of [-1.6, 0]) {
    cylinder(carriage, 0.018, 0.018, 0.1, materials.brass, [lampX, 2.72, 0]);
    cylinder(carriage, 0.05, 0.085, 0.11, materials.lampshade, [lampX, 2.62, 0], [0, 0, 0], 16);
    const coachLight = new THREE.PointLight('#ffbb70', 1.5, 5, 2);
    coachLight.position.set(lampX, 2.52, 0);
    carriage.add(coachLight);
  }
  const tableTop = new THREE.Mesh(
    new RoundedBoxGeometry(1, 0.06, 0.8, 4, 0.06),
    materials.tabletop,
  );
  tableTop.position.set(1.7, 2.02, -0.65);
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;
  carriage.add(tableTop);
  for (const z of [-1, 1]) {
    box(carriage, [0.9, 0.012, 0.018], materials.brass, [1.7, 2.058, -0.65 + z * 0.35]);
  }
  for (const x of [-1, 1]) {
    box(carriage, [0.018, 0.012, 0.68], materials.brass, [1.7 + x * 0.44, 2.058, -0.65]);
  }
  for (const tableX of [1.32, 2.08]) {
    for (const tableZ of [-0.9, -0.4]) {
      box(carriage, [0.045, 0.45, 0.045], materials.brass, [tableX, 1.78, tableZ]);
    }
  }
  cylinder(carriage, 0.12, 0.12, 0.018, materials.china, [1.48, 2.06, -0.73], [0, 0, 0], 24);
  cylinder(carriage, 0.045, 0.035, 0.085, materials.china, [1.94, 2.11, -0.63], [0, 0, 0], 16);
  cylinder(carriage, 0.03, 0.03, 0.008, materials.tea, [1.94, 2.156, -0.63], [0, 0, 0], 16);
  const teapot = new THREE.Mesh(
    new THREE.LatheGeometry([
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.055, 0.012),
      new THREE.Vector2(0.11, 0.045),
      new THREE.Vector2(0.12, 0.085),
      new THREE.Vector2(0.095, 0.13),
      new THREE.Vector2(0.045, 0.16),
      new THREE.Vector2(0, 0.16),
    ], 24),
    materials.teaPot,
  );
  teapot.position.set(1.7, 2.06, -0.48);
  carriage.add(teapot);
  cylinder(carriage, 0.03, 0.04, 0.018, materials.teaPot, [1.7, 2.235, -0.48], [0, 0, 0], 16);
  cylinder(carriage, 0.012, 0.02, 0.14, materials.teaPot, [1.7, 2.15, -0.35], [Math.PI / 2, 0, 0], 12);
  const teapotHandle = new THREE.Mesh(
    new THREE.TorusGeometry(0.065, 0.012, 8, 20, Math.PI),
    materials.teaPot,
  );
  teapotHandle.position.set(1.81, 2.14, -0.48);
  teapotHandle.rotation.z = Math.PI / 2;
  carriage.add(teapotHandle);
  for (const wx of [-1.65, 0, 1.65]) {
    box(carriage, [0.045, 0.7, 0.055], materials.brass, [wx, 1.55, 1.2]);
    box(carriage, [0.045, 0.7, 0.055], materials.brass, [wx, 1.55, -1.2]);
  }
  addTrainBadge(carriage, [0, 2.96, 1.22], [1.05, 0.3], 'FIRST CLASS');
  box(carriage, [0.06, 1.3, 0.78], materials.engineDark, [-3.19, 2.1, 0]);
  for (const z of [-0.42, 0.42]) {
    box(carriage, [0.045, 1.4, 0.045], materials.brass, [-3.13, 2.1, z]);
  }
  for (const y of [1.4, 2.8]) {
    box(carriage, [0.045, 0.045, 0.88], materials.brass, [-3.13, y, 0]);
  }
  addTrainBadge(carriage, [-3.12, 2.35, 0], [0.44, 0.28], 'G.L.');
  box(carriage, [6.65, 0.2, 2.12], materials.engineDark, [0, 0.76, 0]);
  for (const z of [-1.12, 1.12]) {
    box(carriage, [6.55, 0.1, 0.08], materials.brass, [0, 0.79, z]);
  }
  for (const wx of [-2.4, 2.4]) {
    for (const z of [-1.22, 1.22]) {
      const wheel = new THREE.Group();
      wheel.name = 'coach-wheel';
      wheel.position.set(wx, 0.72, z);
      carriage.add(wheel);
      cylinder(wheel, 0.64, 0.64, 0.17, materials.wheel, [0, 0, 0], [Math.PI / 2, 0, 0], 20);
      cylinder(
        wheel,
        0.16,
        0.16,
        0.12,
        materials.brass,
        [0, 0, Math.sign(z) * 0.12],
        [Math.PI / 2, 0, 0],
        16,
      );
      for (let spoke = 0; spoke < 8; spoke += 1) {
        const angle = (spoke / 8) * Math.PI * 2;
        box(
          wheel,
          [0.06, 0.48, 0.045],
          materials.brass,
          [
            Math.sin(angle) * 0.27,
            Math.cos(angle) * 0.27,
            Math.sign(z) * 0.105,
          ],
          [0, 0, -angle],
        );
      }
    }
  }
  cylinder(carriage, 0.12, 0.12, 0.72, materials.engineDark, [-3.55, 0.76, 0], [0, 0, Math.PI / 2], 12);
  cylinder(carriage, 0.12, 0.12, 0.72, materials.engineDark, [3.55, 0.76, 0], [0, 0, Math.PI / 2], 12);
  return carriage;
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
function makeHill(color, z, y, scale, seed, paletteIndex, x = 0, parent = scene) {
  const shape = new THREE.Shape();
  shape.moveTo(-260, -12);
  for (let x = -260; x <= 260; x += 4) {
    const h = y
      + Math.sin(x * 0.014 + seed) * 8
      + Math.sin(x * 0.05 + seed * 1.4) * 4
      + Math.sin(x * 0.13 + seed * 0.71) * 1.6
      + Math.sin(x * 0.29 + seed * 0.5) * 0.5;
    shape.lineTo(x, h);
  }
  shape.lineTo(260, -12);
  shape.closePath();
  const material = new THREE.MeshStandardMaterial({
    color,
    roughness: 1,
    side: THREE.DoubleSide,
    transparent: parent === coastalScenery,
    opacity: parent === coastalScenery ? 0 : 1,
  });
  hillMaterials.push({ material, paletteIndex, coastal: parent === coastalScenery });
  const hill = new THREE.Mesh(new THREE.ShapeGeometry(shape), material);
  hill.position.set(x, -1, z);
  hill.scale.setScalar(scale);
  parent.add(hill);
}
makeHill('#688363', -110, 9, 1.15, 2.2, 1);
makeHill('#536d59', -88, 6, 1.02, 5.1, 2);
makeHill('#738066', -70, 5, 0.94, 8.3, 1);
makeHill('#536d59', -54, 2, 0.9, 11.7, 2);
makeHill('#3d554b', -39, 0, 0.78, 14.3, 3);
makeHill('#60846d', -252, 8, 0.72, 21.4, 1, -225, coastalScenery);
makeHill('#76916e', -264, 11, 0.62, 28.1, 2, 225, coastalScenery);
makeHill('#4f745f', -278, -6, 0.32, 34.8, 3, 0, coastalScenery);

// Forest uses instancing so the large landscape stays inexpensive to render.
function makeInstanced(geometry, material, count) {
  const mesh = new THREE.InstancedMesh(geometry, material, count);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  scene.add(mesh);
  return mesh;
}

const treeCount = 1200;
const coniferCount = Math.floor(treeCount * 0.4);
const trees = [];
const trunkMesh = makeInstanced(
  new THREE.CylinderGeometry(0.08, 0.19, 2.1, 9),
  new THREE.MeshStandardMaterial({ color: '#302a2b', roughness: 1 }),
  treeCount,
);
const branches = makeInstanced(
  new THREE.CylinderGeometry(0.035, 0.11, 1, 7),
  new THREE.MeshStandardMaterial({ color: '#493b30', roughness: 1 }),
  treeCount * 3,
);
function makeLeafTexture() {
  const size = 512;
  const leafCanvas = document.createElement('canvas');
  leafCanvas.width = size;
  leafCanvas.height = size;
  const context = leafCanvas.getContext('2d');
  context.fillStyle = '#dedede';
  context.fillRect(0, 0, size, size);
  for (let leaf = 0; leaf < 2600; leaf += 1) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const shade = 125 + Math.floor(Math.random() * 126);
    const length = 2 + Math.random() * 8;
    context.save();
    context.translate(x, y);
    context.rotate(Math.random() * Math.PI);
    context.fillStyle = `rgba(${shade}, ${shade}, ${shade}, ${0.38 + Math.random() * 0.52})`;
    context.beginPath();
    context.ellipse(0, 0, length, length * (0.25 + Math.random() * 0.22), 0, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }
  const texture = new THREE.CanvasTexture(leafCanvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return texture;
}
const foliageTexture = makeLeafTexture();
const leafMeshes = ['#526d4d', '#68804c', '#405a3d'].map((color) => makeInstanced(
  new THREE.IcosahedronGeometry(1, 2),
  new THREE.MeshStandardMaterial({
    color,
    map: foliageTexture,
    roughness: 0.95,
  }),
  (treeCount - coniferCount) * 15,
));
const coniferMeshes = Array.from({ length: 4 }, (_, tier) => makeInstanced(
  new THREE.ConeGeometry(1, 1, 9, 1),
  new THREE.MeshStandardMaterial({
    color: tier % 2 ? '#3d5845' : '#49634a',
    roughness: 0.98,
  }),
  coniferCount,
));
for (let i = 0; i < treeCount; i += 1) {
  const conifer = i < coniferCount;
  trees.push({
    x: (Math.random() - 0.5) * 230,
    z: -13 - Math.random() * 68,
    height: 3.2 + Math.random() * 3.8,
    width: 0.8 + Math.random() * 1.05,
    phase: Math.random() * Math.PI * 2,
    conifer,
    branches: Array.from({ length: 3 }, (_, branch) => ({
      angle: Math.random() * Math.PI * 2,
      height: 0.28 + branch * 0.16 + Math.random() * 0.08,
      length: 0.35 + Math.random() * 0.3,
    })),
    leafClusters: conifer ? [] : Array.from({ length: 15 }, () => ({
      x: (Math.random() - 0.5) * 0.68,
      y: (Math.random() - 0.5) * 0.24,
      z: (Math.random() - 0.5) * 0.68,
      size: 0.52 + Math.random() * 0.26,
      tone: Math.floor(Math.random() * 3),
    })),
  });
}

const palmFrondShape = new THREE.Shape();
const palmFrondPoints = [];
for (let step = 0; step <= 20; step += 1) {
  const t = step / 20;
  const x = t * 3.8;
  const y = 0.12 + Math.sin(t * Math.PI) * 0.55 - t * t * 1.45;
  const leaflet = Math.sin(t * Math.PI) * 0.55;
  palmFrondPoints.push([x - leaflet * 0.15, y + leaflet]);
}
palmFrondPoints.push([3.9, -1.35]);
for (let step = 20; step >= 0; step -= 1) {
  const t = step / 20;
  const x = t * 3.8;
  const y = 0.12 + Math.sin(t * Math.PI) * 0.55 - t * t * 1.45;
  const leaflet = Math.sin(t * Math.PI) * 0.55;
  palmFrondPoints.push([x - leaflet * 0.15, y - leaflet]);
}
palmFrondShape.moveTo(...palmFrondPoints[0]);
palmFrondPoints.slice(1).forEach(([x, y]) => palmFrondShape.lineTo(x, y));
palmFrondShape.closePath();
const palmFrondGeometry = new THREE.ShapeGeometry(palmFrondShape);
const palmFrondMaterial = new THREE.MeshStandardMaterial({
  color: '#39724e',
  side: THREE.DoubleSide,
  roughness: 0.9,
  transparent: true,
  opacity: 0,
});
const palmTrunkMaterial = new THREE.MeshStandardMaterial({
  color: '#76573e',
  roughness: 1,
  transparent: true,
  opacity: 0,
});
const palms = [];
for (let index = 0; index < 16; index += 1) {
  const palm = new THREE.Group();
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.12, 1.4, 0),
    new THREE.Vector3(0.38, 3, 0),
    new THREE.Vector3(0.54, 4.7, 0),
    new THREE.Vector3(0.48, 5.9, 0),
  ]);
  palm.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.16, 6, false), palmTrunkMaterial));
  for (let frond = 0; frond < 8; frond += 1) {
    const leaf = new THREE.Mesh(palmFrondGeometry, palmFrondMaterial);
    leaf.position.set(0.48, 5.65, 0);
    leaf.rotation.y = (frond / 8) * Math.PI * 2;
    palm.add(leaf);
  }
  const side = index < 8 ? -1 : 1;
  const x = side * (26 + (index % 8) * 11) + (Math.random() - 0.5) * 8 + 115;
  const z = -23 - Math.random() * 12;
  const scale = 0.82 + Math.random() * 0.5;
  palm.scale.setScalar(scale);
  palm.position.set(x, terrainHeight(x, z) - 0.07, z);
  coastalScenery.add(palm);
  palms.push({ palm, x, z });
}
const coastalMaterials = [beachMaterial, oceanMaterial, palmFrondMaterial, palmTrunkMaterial];
let coastalAmount = 0;

sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -34;
sun.shadow.camera.right = 34;
sun.shadow.camera.top = 18;
sun.shadow.camera.bottom = -8;
sun.shadow.camera.near = 0.1;
sun.shadow.camera.far = 80;
sun.shadow.bias = -0.00015;
sun.shadow.radius = 3;

// Telegraph poles and their fine wires add scale and a stronger sense of travel.
const poleCount = 24;
const poleSpacing = 24;
const poleLoopLength = poleCount * poleSpacing;
const poleHeight = 6.4;
const poleZ = -7.5;
const wireOffsets = [-0.55, 0, 0.55];
const wirePointCount = 9;
const poleGroundHeights = new Float32Array(poleCount);
const poles = [];
const poleMaterial = new THREE.MeshStandardMaterial({ color: '#503728', roughness: 0.88 });
const poleMesh = makeInstanced(new THREE.CylinderGeometry(0.08, 0.12, poleHeight, 8), poleMaterial, poleCount);
const crossbarMesh = makeInstanced(new THREE.BoxGeometry(0.16, 0.13, 1.7), poleMaterial, poleCount);
const insulatorMesh = makeInstanced(
  new THREE.CylinderGeometry(0.035, 0.055, 0.18, 6),
  new THREE.MeshStandardMaterial({ color: '#c4b99e', roughness: 0.72 }),
  poleCount * wireOffsets.length,
);
insulatorMesh.castShadow = false;
const wireMaterial = new THREE.LineBasicMaterial({
  color: '#302c2c',
  transparent: true,
  opacity: 0.72,
});
const wireSpans = [];
for (let i = 0; i < poleCount; i += 1) {
  poles.push({ x: -poleLoopLength / 2 + i * poleSpacing });
  for (let wire = 0; wire < wireOffsets.length; wire += 1) {
    const geometry = new THREE.BufferGeometry();
    const position = new THREE.BufferAttribute(new Float32Array(wirePointCount * 3), 3);
    position.setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute('position', position);
    const line = new THREE.Line(geometry, wireMaterial);
    line.frustumCulled = false;
    scene.add(line);
    wireSpans.push({ poleIndex: i, wireIndex: wire, position });
  }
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
  { progress: 0, colors: ['#607b4e', '#71866a', '#5c755f', '#4b6556', '#58794d', '#405f48', '#98a45e', '#b0aa66', '#81945a', '#a88d55', '#b49a5d', '#c2a049', '#d0b152', '#a78636'] },
  { progress: 0.36, colors: ['#72804f', '#788464', '#68745a', '#53604a', '#5c724b', '#455e47', '#99985a', '#afa061', '#829057', '#a38a50', '#a99659', '#ccb050', '#ddc05e', '#ae913e'] },
  { progress: 0.7, colors: ['#69634b', '#74695c', '#625a52', '#4e4b46', '#52624b', '#3d5244', '#86734b', '#99804c', '#776a43', '#8e7042', '#9d8250', '#947347', '#a8864b', '#80613a'] },
  { progress: 1, colors: ['#303843', '#373b4a', '#30343e', '#292e38', '#293b3b', '#243438', '#454638', '#534837', '#383f36', '#4b3b33', '#55453a', '#4a493d', '#565044', '#413b35'] },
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

const cropCount = 18000;
const cropColors = ['#c5a348', '#d2b45a', '#a88a3d'];
function makeFieldPlantGeometry() {
  const positions = [];
  const addTriangle = (a, b, c) => positions.push(...a, ...b, ...c);
  const addBlade = (angle, height, length, width, offsetX, offsetZ) => {
    const direction = new THREE.Vector2(Math.cos(angle), Math.sin(angle));
    const side = new THREE.Vector2(-direction.y, direction.x);
    const point = (distance, y, widthOffset) => [
      offsetX + direction.x * distance + side.x * widthOffset,
      y,
      offsetZ + direction.y * distance + side.y * widthOffset,
    ];
    const base = point(0, 0.06, 0);
    const middleLeft = point(length * 0.42, height * 0.55, -width);
    const middleRight = point(length * 0.42, height * 0.55, width);
    const tip = point(length, height, 0);
    addTriangle(base, middleLeft, middleRight);
    addTriangle(middleLeft, tip, middleRight);
  };
  const stalkOffsets = [[-0.1, -0.07], [0.09, -0.09], [-0.08, 0.1], [0.11, 0.09]];
  for (const [stalk, [offsetX, offsetZ]] of stalkOffsets.entries()) {
    const heightScale = 0.76 + (stalk % 3) * 0.11;
    for (let leaf = 0; leaf < 4; leaf += 1) {
      addBlade(
        (leaf / 4) * Math.PI * 2 + stalk * 0.47,
        (0.48 + (leaf % 2) * 0.12) * heightScale,
        0.1 + (leaf % 2) * 0.045,
        0.026,
        offsetX,
        offsetZ,
      );
    }

    addTriangle(
      [offsetX - 0.012, 0.02, offsetZ],
      [offsetX + 0.012, 0.02, offsetZ],
      [offsetX + 0.006, heightScale * 0.98, offsetZ],
    );
    addTriangle(
      [offsetX + 0.012, 0.02, offsetZ],
      [offsetX - 0.012, 0.02, offsetZ],
      [offsetX - 0.006, heightScale * 0.98, offsetZ],
    );
    for (let grain = 0; grain < 7; grain += 1) {
      const y = heightScale * (0.66 + grain * 0.042);
      const angle = grain * 2.4 + stalk;
      const direction = new THREE.Vector2(Math.cos(angle), Math.sin(angle));
      const side = new THREE.Vector2(-direction.y, direction.x);
      const base = [offsetX, y, offsetZ];
      const tip = [offsetX + direction.x * 0.075, y - 0.035, offsetZ + direction.y * 0.075];
      const left = [offsetX + side.x * 0.018, y - 0.015, offsetZ + side.y * 0.018];
      const right = [offsetX - side.x * 0.018, y - 0.015, offsetZ - side.y * 0.018];
      addTriangle(base, left, tip);
      addTriangle(base, tip, right);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  return geometry;
}
const fieldPlantGeometry = makeFieldPlantGeometry();
const cropMeshes = cropColors.map((color) => {
  const mesh = makeInstanced(
    fieldPlantGeometry,
    new THREE.MeshStandardMaterial({
      color,
      roughness: 1,
      flatShading: true,
      side: THREE.DoubleSide,
    }),
    cropCount,
  );
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  return mesh;
});
const cropsByType = cropColors.map(() => []);
for (let i = 0; i < cropCount; i += 1) {
  const crop = {
    x: (Math.random() - 0.5) * 220,
    z: Math.random() < 0.72
      ? 3.2 + Math.random() * 14
      : -3.2 - Math.random() * 10,
    height: 0.65 + Math.random() * 1.15,
    rotation: Math.random() * Math.PI,
    sway: Math.random() * Math.PI * 2,
    type: Math.floor(Math.random() * cropMeshes.length),
  };
  cropsByType[crop.type].push(crop);
}

function makeSmokeTexture() {
  const size = 128;
  const canvasTexture = document.createElement('canvas');
  canvasTexture.width = size;
  canvasTexture.height = size;
  const context = canvasTexture.getContext('2d');
  const gradient = context.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, 'rgba(255,244,226,0.96)');
  gradient.addColorStop(0.34, 'rgba(220,207,194,0.72)');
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
const smokeCount = 72;
const smokeSprites = [];
for (let i = 0; i < smokeCount; i += 1) {
  const sprite = new THREE.Sprite(smokeMaterial.clone());
  sprite.visible = false;
  scene.add(sprite);
  smokeSprites.push({ sprite, age: 99, offset: Math.random() * 0.7 });
}
let smokeIndex = 0;
let smokeTimer = 0;

const cameraModes = ['Side', 'Front', 'Cab', 'Interior'];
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
  { progress: 0, value: 0.008 },
  { progress: 0.5, value: 0.0065 },
  { progress: 0.78, value: 0.008 },
  { progress: 1, value: 0.009 },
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
  coastalAmount = THREE.MathUtils.smoothstep(progress, 0.3, 0.47);
  coastalScenery.visible = coastalAmount > 0;
  coastalMaterials.forEach((material) => { material.opacity = coastalAmount; });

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
  sunGlow.position.set(
    -52 + progress * 115,
    31 + Math.sin(progress * Math.PI) * 13,
    -190,
  );
  sunGlow.material.opacity = (1 - THREE.MathUtils.smoothstep(progress, 0.73, 0.94));

  const daylight = interpolateStops(daylightStops, progress);
  hemi.intensity = 0.2 + daylight * 1.02;
  sun.intensity = 0.08 + daylight * 3.2;
  sun.position.set(-24 + progress * 48, 4 + Math.sin(progress * Math.PI) * 25, 10);
  fill.intensity = 0.18 + (1 - daylight) * 0.58;
  renderer.toneMappingExposure = 0.94 + daylight * 0.12;

  const landscapeColors = interpolateStops(landscapeStops, progress);
  groundMaterial.color.copy(landscapeColors[0]);
  hillMaterials.forEach(({ material, paletteIndex, coastal }) => {
    material.color.copy(landscapeColors[paletteIndex]);
    const opacity = coastal ? coastalAmount : 1 - coastalAmount;
    material.transparent = opacity < 1;
    material.opacity = opacity;
    material.depthWrite = opacity >= 1;
  });
  oceanMaterial.color.copy(interpolateStops([
    { progress: 0, colors: ['#b7ded1'] },
    { progress: 0.45, colors: ['#d3e2d0'] },
    { progress: 0.76, colors: ['#b38d8b'] },
    { progress: 1, colors: ['#384352'] },
  ], progress)[0]);
  beachMaterial.color.copy(interpolateStops([
    { progress: 0, colors: ['#d8c291'] },
    { progress: 0.72, colors: ['#c5a77f'] },
    { progress: 1, colors: ['#49464a'] },
  ], progress)[0]);
  const goldenLight = THREE.MathUtils.smoothstep(progress, 0.5, 0.76)
    * (1 - THREE.MathUtils.smoothstep(progress, 0.84, 0.97));
  palmFrondMaterial.color.copy(landscapeColors[4]).lerp(new THREE.Color('#a97838'), goldenLight * 0.35);
  const foliage = landscapeColors[4].clone().lerp(new THREE.Color('#a97838'), goldenLight * 0.48);
  leafMeshes[0].material.color.copy(foliage);
  leafMeshes[1].material.color.copy(foliage).lerp(new THREE.Color('#d2a64e'), 0.1);
  leafMeshes[2].material.color.copy(foliage).lerp(new THREE.Color('#26382c'), 0.16);
  coniferMeshes.forEach((mesh, index) => {
    mesh.material.color.copy(landscapeColors[5]).lerp(
      new THREE.Color(index % 2 ? '#263d32' : '#71804a'),
      index % 2 ? 0.18 : 0.12,
    );
  });
  grassMeshes.forEach((mesh, index) => mesh.material.color.copy(landscapeColors[index + 6]));
  cropMeshes.forEach((mesh, index) => mesh.material.color.copy(landscapeColors[index + 11]));
}

function setCameraMode() {
  cameraButton.innerHTML = `C&nbsp; Camera: ${cameraModes[cameraMode]}`;
}

function updateInstancedScenery(time) {
  const leafIndices = [0, 0, 0];
  const coniferIndices = [0, 0, 0, 0];
  let branchIndex = 0;
  for (const [treeIndex, tree] of trees.entries()) {
    const x = THREE.MathUtils.euclideanModulo(tree.x - travelled, 230) - 115;
    const rootY = terrainHeight(x, tree.z) - 0.07;
    const treeVisibility = 1 - coastalAmount * THREE.MathUtils.smoothstep(-tree.z, 12, 34);
    dummy.position.set(x, rootY + tree.height * 0.5, tree.z);
    dummy.rotation.set(0, tree.phase, 0);
    dummy.scale.set(
      (0.42 + tree.width * 0.09) * treeVisibility,
      (tree.height / 2.1) * treeVisibility,
      (0.42 + tree.width * 0.09) * treeVisibility,
    );
    dummy.updateMatrix();
    trunkMesh.setMatrixAt(treeIndex, dummy.matrix);

    for (const branch of tree.branches) {
      const direction = new THREE.Vector3(
        Math.cos(branch.angle) * branch.length * tree.width,
        branch.length * tree.height * 0.52,
        Math.sin(branch.angle) * branch.length * tree.width,
      );
      const start = new THREE.Vector3(
        x,
        rootY + tree.height * branch.height,
        tree.z,
      );
      dummy.position.copy(start).addScaledVector(direction, 0.5);
      dummy.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.clone().normalize());
      dummy.scale.set(0.7 * treeVisibility, direction.length() * treeVisibility, 0.7 * treeVisibility);
      dummy.updateMatrix();
      branches.setMatrixAt(branchIndex, dummy.matrix);
      branchIndex += 1;
    }

    if (tree.conifer) {
      for (let tier = 0; tier < coniferMeshes.length; tier += 1) {
        dummy.position.set(
          x,
          rootY + tree.height * (0.53 + tier * 0.135),
          tree.z,
        );
        dummy.rotation.set(0, tree.phase, 0);
        const spread = 1.12 - tier * 0.18;
        dummy.scale.set(
          tree.width * spread * treeVisibility,
          tree.height * 0.34 * treeVisibility,
          tree.width * spread * treeVisibility,
        );
        dummy.updateMatrix();
        coniferMeshes[tier].setMatrixAt(coniferIndices[tier], dummy.matrix);
        coniferIndices[tier] += 1;
      }
    } else {
      for (const cluster of tree.leafClusters) {
        dummy.position.set(
          x + cluster.x * tree.width,
          rootY + tree.height * (0.79 + cluster.y * 0.34),
          tree.z + cluster.z * tree.width,
        );
        dummy.rotation.set(cluster.z * 0.5, tree.phase, cluster.x * 0.25);
        dummy.scale.set(
          tree.width * cluster.size * treeVisibility,
          tree.height * (0.12 + cluster.size * 0.045) * treeVisibility,
          tree.width * cluster.size * 0.92 * treeVisibility,
        );
        dummy.updateMatrix();
        leafMeshes[cluster.tone].setMatrixAt(leafIndices[cluster.tone], dummy.matrix);
        leafIndices[cluster.tone] += 1;
      }
    }
  }
  trunkMesh.instanceMatrix.needsUpdate = true;
  branches.instanceMatrix.needsUpdate = true;
  leafMeshes.forEach((mesh) => { mesh.instanceMatrix.needsUpdate = true; });
  coniferMeshes.forEach((mesh) => { mesh.instanceMatrix.needsUpdate = true; });

  for (const { palm, x: originalX, z } of palms) {
    const x = THREE.MathUtils.euclideanModulo(originalX - travelled, 230) - 115;
    palm.position.set(x, terrainHeight(x, z) - 0.07, z);
  }

  poles.forEach((pole, i) => {
    const x = THREE.MathUtils.euclideanModulo(pole.x - travelled, poleLoopLength) - poleLoopLength / 2;
    const groundY = terrainHeight(x, poleZ) - 0.07;
    poleGroundHeights[i] = groundY;
    dummy.position.set(x, groundY + poleHeight / 2, poleZ);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    poleMesh.setMatrixAt(i, dummy.matrix);
    dummy.position.set(x, groundY + poleHeight - 0.06, poleZ);
    dummy.updateMatrix();
    crossbarMesh.setMatrixAt(i, dummy.matrix);
    for (let wire = 0; wire < wireOffsets.length; wire += 1) {
      dummy.position.set(x, groundY + poleHeight + 0.09, poleZ + wireOffsets[wire]);
      dummy.updateMatrix();
      insulatorMesh.setMatrixAt(i * wireOffsets.length + wire, dummy.matrix);
    }
  });
  poleMesh.instanceMatrix.needsUpdate = true;
  crossbarMesh.instanceMatrix.needsUpdate = true;
  insulatorMesh.instanceMatrix.needsUpdate = true;

  wireSpans.forEach(({ poleIndex, wireIndex, position }) => {
    const startX = THREE.MathUtils.euclideanModulo(
      poles[poleIndex].x - travelled,
      poleLoopLength,
    ) - poleLoopLength / 2;
    const endX = startX + poleSpacing;
    const startY = poleGroundHeights[poleIndex] + poleHeight + 0.18;
    const endY = terrainHeight(endX, poleZ) - 0.07 + poleHeight + 0.18;
    const wireZ = poleZ + wireOffsets[wireIndex];
    for (let point = 0; point < wirePointCount; point += 1) {
      const progress = point / (wirePointCount - 1);
      const sag = 0.28 * 4 * progress * (1 - progress);
      position.setXYZ(
        point,
        THREE.MathUtils.lerp(startX, endX, progress),
        THREE.MathUtils.lerp(startY, endY, progress) - sag,
        wireZ,
      );
    }
    position.needsUpdate = true;
  });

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
      dummy.position.set(x, terrainHeight(x, blade.z) - 0.07 + blade.height * 0.45, blade.z);
      dummy.rotation.set(sway, blade.rotation, 0);
      dummy.scale.set(1, blade.height, 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(index, dummy.matrix);
      index += 1;
    }
    mesh.instanceMatrix.needsUpdate = true;
  }

  for (const [type, mesh] of cropMeshes.entries()) {
    let index = 0;
    for (const crop of cropsByType[type]) {
      const x = THREE.MathUtils.euclideanModulo(crop.x - travelled, 220) - 110;
      const sway = Math.sin(time * 1.2 + crop.sway) * 0.035;
      dummy.position.set(x, terrainHeight(x, crop.z) - 0.065, crop.z);
      dummy.rotation.set(sway, crop.rotation, 0);
      dummy.scale.set(1, crop.height, 1);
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
  particle.sprite.scale.setScalar(1.7 + Math.random() * 0.7);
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
    const life = particle.age / 5.5;
    if (life >= 1) {
      particle.sprite.visible = false;
      continue;
    }
    particle.sprite.position.x = 2.55 + particle.offset - life * (1.6 + speed * 0.05);
    particle.sprite.position.y = 3.95 + life * 5.2;
    particle.sprite.position.z = Math.sin(particle.age * 1.8 + particle.offset) * 0.48;
    const size = 1.2 + life * 6;
    particle.sprite.scale.set(size, size * 0.86, 1);
    particle.sprite.material.opacity = Math.sin(Math.PI * life) * 0.84;
    particle.sprite.material.color.set(life < 0.4 ? '#fff5e8' : '#cbbeb5');
  }
}

function updateCamera(dt) {
  const fieldOfView = cameraMode === 3 ? 64 : 42;
  if (camera.fov !== fieldOfView) {
    camera.fov = fieldOfView;
    camera.updateProjectionMatrix();
  }
  const target = new THREE.Vector3(0, 2.05, 0);
  let position;
  if (cameraMode === 1) {
    position = new THREE.Vector3(10, 4.2, 17);
    target.set(1.8, 2.1, 0);
  } else if (cameraMode === 2) {
    position = new THREE.Vector3(-1.85, 3.1, 0);
    target.set(10, 3.1, 0);
  } else if (cameraMode === 3) {
    position = new THREE.Vector3(-10.1, 2.35, 0.15);
    target.set(-13.7, 1.7, -1.25);
  } else {
    const lastCoachRearX = firstCoachX - (coachCount - 1) * coachSpacing - 3.45;
    const trainCenterX = (4.3 + lastCoachRearX) / 2;
    const halfWidth = (4.3 - lastCoachRearX) / 2 + 4.5;
    const distance = Math.max(
      22,
      halfWidth / (Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect),
    );
    position = new THREE.Vector3(trainCenterX + 8.5, 12.8, distance);
    target.set(trainCenterX, 1.9, 0);
  }
  const direction = position.clone().sub(target);
  const spherical = new THREE.Spherical().setFromVector3(direction);
  spherical.theta += cameraYaw;
  const maxOrbitPhi = cameraMode < 2 ? Math.PI / 2 - 0.05 : Math.PI - 0.2;
  spherical.phi = THREE.MathUtils.clamp(spherical.phi - cameraPitch, 0.2, maxOrbitPhi);
  const desired = new THREE.Vector3().setFromSpherical(spherical).add(target);
  if (cameraMode === 2) {
    camera.position.copy(position);
    camera.position.x += cameraYaw * -3;
    camera.position.y += cameraPitch * 2;
    camera.lookAt(target.x, target.y + cameraPitch * 3, target.z);
  } else if (cameraMode === 3) {
    const viewDirection = target.clone().sub(position);
    const interiorView = new THREE.Spherical().setFromVector3(viewDirection);
    interiorView.theta += cameraYaw;
    interiorView.phi = THREE.MathUtils.clamp(interiorView.phi - cameraPitch, 0.2, Math.PI - 0.2);
    camera.position.copy(position);
    camera.lookAt(position.clone().add(new THREE.Vector3().setFromSpherical(interiorView)));
  } else {
    camera.position.lerp(desired, 1 - Math.exp(-dt * 3.5));
    const groundLevel = terrainHeight(camera.position.x, camera.position.z) - 0.07;
    camera.position.y = Math.max(camera.position.y, groundLevel + 1.5);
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
    coachWheelGroups.forEach((wheel) => {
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
