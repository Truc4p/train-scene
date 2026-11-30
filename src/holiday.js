import * as THREE from 'three';

const canvas = document.querySelector('#scene');
const loading = document.querySelector('#loading');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.18;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#d7d0c0');
scene.fog = new THREE.Fog('#d7d0c0', 25, 48);

const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 100);
const clock = new THREE.Clock();

const materials = {
  plaster: new THREE.MeshStandardMaterial({ color: '#e8e1d3', roughness: 0.92 }),
  trim: new THREE.MeshStandardMaterial({ color: '#f0e9dc', roughness: 0.72 }),
  warmStone: new THREE.MeshStandardMaterial({ color: '#c9baa1', roughness: 0.9 }),
  wood: new THREE.MeshStandardMaterial({ color: '#63432d', roughness: 0.42 }),
  darkWood: new THREE.MeshStandardMaterial({ color: '#30231b', roughness: 0.43 }),
  brass: new THREE.MeshStandardMaterial({ color: '#b18a4d', roughness: 0.3, metalness: 0.72 }),
  evergreen: ['#263d2d', '#314c35', '#3b5739', '#1d3529'].map((color) => (
    new THREE.MeshStandardMaterial({ color, roughness: 0.94 })
  )),
  berry: new THREE.MeshStandardMaterial({ color: '#8b2631', roughness: 0.35 }),
  ribbon: new THREE.MeshStandardMaterial({ color: '#8e2636', roughness: 0.48 }),
  blueRibbon: new THREE.MeshStandardMaterial({ color: '#7392a2', roughness: 0.5 }),
  linen: new THREE.MeshStandardMaterial({ color: '#e9e3d6', roughness: 0.93 }),
  upholstery: new THREE.MeshStandardMaterial({ color: '#eee8dd', roughness: 0.86 }),
  glass: new THREE.MeshPhysicalMaterial({
    color: '#d8e0d2',
    roughness: 0.18,
    metalness: 0.04,
    transparent: true,
    opacity: 0.38,
    side: THREE.DoubleSide,
  }),
  flame: new THREE.MeshBasicMaterial({ color: '#ff9b43', toneMapped: false }),
  candle: new THREE.MeshStandardMaterial({ color: '#f4e9cd', roughness: 0.7 }),
  orange: new THREE.MeshStandardMaterial({ color: '#df7628', roughness: 0.47 }),
};

const hemi = new THREE.HemisphereLight('#fff4df', '#6c5845', 2);
scene.add(hemi);
const windowLight = new THREE.DirectionalLight('#fff0d4', 2.5);
windowLight.position.set(-5, 11, 8);
windowLight.castShadow = true;
windowLight.shadow.mapSize.set(1024, 1024);
windowLight.shadow.camera.left = -12;
windowLight.shadow.camera.right = 12;
windowLight.shadow.camera.top = 12;
windowLight.shadow.camera.bottom = -8;
scene.add(windowLight);

const fireLight = new THREE.PointLight('#ff8c43', 10, 13, 1.7);
fireLight.position.set(0, 1.65, -4.25);
scene.add(fireLight);

function box(parent, size, material, position, rotation = [0, 0, 0], options = {}) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  mesh.position.set(...position);
  mesh.rotation.set(...rotation);
  mesh.castShadow = options.castShadow ?? true;
  mesh.receiveShadow = options.receiveShadow ?? true;
  parent.add(mesh);
  return mesh;
}

function cylinder(parent, radiusTop, radiusBottom, height, material, position, segments = 20) {
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(radiusTop, radiusBottom, height, segments),
    material,
  );
  mesh.position.set(...position);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function sphere(parent, radius, material, position, scale = [1, 1, 1], segments = 12) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, segments, Math.max(8, segments - 2)), material);
  mesh.position.set(...position);
  mesh.scale.set(...scale);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

function makeCheckerTexture() {
  const size = 768;
  const tile = size / 8;
  const checker = document.createElement('canvas');
  checker.width = size;
  checker.height = size;
  const context = checker.getContext('2d');
  context.fillStyle = '#e5e0d4';
  context.fillRect(0, 0, size, size);
  for (let x = 0; x < 8; x += 1) {
    for (let y = 0; y < 8; y += 1) {
      if ((x + y) % 2 === 0) continue;
      context.fillStyle = '#383832';
      context.fillRect(x * tile, y * tile, tile, tile);
    }
  }
  for (let i = 0; i < 3000; i += 1) {
    const shade = Math.random() > 0.5 ? '#fff' : '#1c1c19';
    context.globalAlpha = Math.random() * 0.045;
    context.fillStyle = shade;
    context.fillRect(Math.random() * size, Math.random() * size, 1 + Math.random() * 4, 1 + Math.random() * 4);
  }
  context.globalAlpha = 1;
  const texture = new THREE.CanvasTexture(checker);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2.4, 2.4);
  texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return texture;
}

const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(19, 20),
  new THREE.MeshStandardMaterial({ map: makeCheckerTexture(), roughness: 0.66 }),
);
floor.rotation.x = -Math.PI / 2;
floor.position.set(0, 0.015, 0);
floor.receiveShadow = true;
scene.add(floor);
box(scene, [18, 8.5, 0.35], materials.plaster, [0, 4.25, -6.9]);
box(scene, [0.35, 8.5, 14], materials.plaster, [-9, 4.25, 0]);
box(scene, [0.35, 8.5, 14], materials.plaster, [9, 4.25, 0]);
box(scene, [18.2, 0.3, 0.38], materials.trim, [0, 7.95, -6.68]);
box(scene, [18.2, 0.3, 0.38], materials.trim, [0, 0.5, -6.68]);
box(scene, [0.38, 0.3, 14], materials.trim, [-8.68, 0.5, 0]);
box(scene, [0.38, 0.3, 14], materials.trim, [8.68, 0.5, 0]);

function addWindow(x) {
  const z = -6.68;
  const width = 3.55;
  const height = 5.45;
  box(scene, [width, height, 0.05], new THREE.MeshBasicMaterial({ color: '#b7c1af' }), [x, 4.72, z + 0.13], [0, 0, 0], { castShadow: false });
  box(scene, [width - 0.2, height - 0.2, 0.04], materials.glass, [x, 4.72, z + 0.08], [0, 0, 0], { castShadow: false });
  const outdoorGreens = ['#596952', '#718066', '#899075', '#4b5e49'];
  for (let i = 0; i < 12; i += 1) {
    const shrub = sphere(
      scene,
      0.45 + Math.random() * 0.35,
      new THREE.MeshBasicMaterial({ color: outdoorGreens[i % outdoorGreens.length] }),
      [x - 1.65 + Math.random() * 3.3, 2.15 + Math.random() * 2.1, z + 0.01],
      [0.9, 1.45, 0.3],
      8,
    );
    shrub.castShadow = false;
  }
  const frame = materials.trim;
  for (const edge of [-1, 1]) {
    box(scene, [0.15, height + 0.26, 0.16], frame, [x + edge * width / 2, 4.72, z - 0.08]);
    box(scene, [0.065, height, 0.11], materials.brass, [x + edge * 1.13, 4.72, z - 0.15]);
  }
  for (const y of [2.05, 7.4]) {
    box(scene, [width + 0.22, 0.17, 0.22], frame, [x, y, z - 0.08]);
  }
  box(scene, [width, 0.07, 0.12], materials.brass, [x, 4.7, z - 0.17]);
  box(scene, [0.11, height, 0.12], materials.trim, [x, 4.72, z - 0.17]);
  box(scene, [width + 0.55, 0.19, 0.36], materials.trim, [x, 2.0, z - 0.15]);
  const windowGlow = new THREE.PointLight('#fff1d2', 1.1, 9);
  windowGlow.position.set(x, 5.8, -4.6);
  scene.add(windowGlow);
}
addWindow(-5.45);
addWindow(5.45);

function addWallPanel(x, width) {
  const z = -6.68;
  box(scene, [width, 4.5, 0.08], materials.warmStone, [x, 4.7, z - 0.15]);
  box(scene, [width - 0.22, 4.28, 0.05], materials.plaster, [x, 4.7, z - 0.21]);
  for (const edge of [-1, 1]) {
    box(scene, [0.1, 4.44, 0.1], materials.trim, [x + edge * width / 2, 4.7, z - 0.27]);
  }
  for (const y of [2.48, 6.92]) {
    box(scene, [width, 0.1, 0.1], materials.trim, [x, y, z - 0.27]);
  }
}
addWallPanel(-3.2, 2.5);
addWallPanel(3.2, 2.5);

function addFireplace() {
  const z = -6.25;
  box(scene, [4.5, 3.7, 0.76], materials.warmStone, [0, 2.13, z]);
  box(scene, [2.78, 2.02, 0.12], materials.darkWood, [0, 1.55, z + 0.42]);
  box(scene, [3.05, 0.15, 0.28], materials.trim, [0, 2.58, z + 0.37]);
  box(scene, [3.2, 0.16, 0.28], materials.trim, [0, 0.52, z + 0.37]);
  box(scene, [0.18, 2.0, 0.25], materials.trim, [-1.52, 1.55, z + 0.38]);
  box(scene, [0.18, 2.0, 0.25], materials.trim, [1.52, 1.55, z + 0.38]);
  box(scene, [5.15, 0.22, 0.88], materials.darkWood, [0, 3.93, z + 0.1]);
  box(scene, [4.9, 0.1, 0.65], materials.brass, [0, 3.78, z + 0.2]);
  box(scene, [2.2, 0.12, 0.18], materials.darkWood, [0, 0.58, z + 0.88]);
  for (const x of [-1.7, 1.7]) {
    box(scene, [0.7, 0.12, 0.44], materials.trim, [x, 3.28, z + 0.43]);
  }
  for (const x of [-1.35, 1.35]) {
    cylinder(scene, 0.025, 0.03, 1.45, materials.darkWood, [x, 1.45, z + 0.88], 8);
    sphere(scene, 0.15, materials.flame, [x, 2.1, z + 0.88], [0.28, 1.3, 0.28], 10);
  }
  const fire = new THREE.Group();
  fire.position.set(0, 0.78, z + 0.79);
  scene.add(fire);
  box(fire, [1.55, 0.16, 0.18], materials.darkWood, [0, 0.08, 0], [0.12, 0, -0.2]);
  box(fire, [1.42, 0.17, 0.18], materials.darkWood, [0, 0.12, 0.1], [-0.12, 0, 0.23]);
  for (let i = 0; i < 5; i += 1) {
    const width = 0.34 + Math.random() * 0.15;
    const height = 0.78 + Math.random() * 0.52;
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.bezierCurveTo(-width * 0.68, height * 0.16, -width * 0.58, height * 0.55, 0, height);
    shape.bezierCurveTo(width * 0.1, height * 0.73, width * 0.78, height * 0.48, width * 0.47, height * 0.19);
    shape.bezierCurveTo(width * 0.31, height * 0.06, width * 0.12, height * 0.03, 0, 0);
    const flame = new THREE.Mesh(
      new THREE.ShapeGeometry(shape, 12),
      new THREE.MeshBasicMaterial({ color: '#f67b32', side: THREE.DoubleSide, toneMapped: false }),
    );
    flame.position.set(-0.55 + i * 0.27, 0.11, 0.17);
    flame.userData.flicker = Math.random() * Math.PI * 2;
    fire.add(flame);

    const heart = new THREE.Mesh(
      new THREE.ShapeGeometry(shape, 12),
      new THREE.MeshBasicMaterial({ color: '#ffd36e', side: THREE.DoubleSide, toneMapped: false }),
    );
    heart.position.set(flame.position.x, 0.12, 0.185);
    heart.scale.set(0.46, 0.62, 1);
    heart.userData.baseScale = heart.scale.clone();
    fire.add(heart);
  }
}
addFireplace();

function addGarlandLeaf(x, y, z, angle, scale = 1, tint) {
  const leaf = new THREE.Mesh(
    new THREE.SphereGeometry(0.12, 8, 6),
    materials.evergreen[tint ?? Math.floor(Math.random() * materials.evergreen.length)],
  );
  leaf.position.set(x, y, z);
  leaf.scale.set(0.6 * scale, 2 * scale, 0.34 * scale);
  leaf.rotation.z = angle;
  leaf.rotation.x = (Math.random() - 0.5) * 0.8;
  leaf.castShadow = true;
  scene.add(leaf);
}

function addBerryCluster(x, y, z, count = 4) {
  for (let i = 0; i < count; i += 1) {
    sphere(scene, 0.065, materials.berry, [x + (Math.random() - 0.5) * 0.2, y + (Math.random() - 0.5) * 0.18, z + (Math.random() - 0.5) * 0.12], [1, 1, 1], 10);
  }
}

function addRibbonBow(x, y, z, material = materials.ribbon, size = 1) {
  const knot = sphere(scene, 0.12 * size, material, [x, y, z], [1.25, 0.75, 0.55], 10);
  knot.castShadow = true;
  for (const side of [-1, 1]) {
    const loop = new THREE.Mesh(
      new THREE.TorusGeometry(0.27 * size, 0.055 * size, 8, 24, Math.PI * 1.6),
      material,
    );
    loop.position.set(x + side * 0.23 * size, y + 0.1 * size, z);
    loop.rotation.z = side * -0.42;
    loop.scale.set(1.05, 0.72, 0.5);
    scene.add(loop);
  }
  for (const side of [-1, 1]) {
    const tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(x + side * 0.08 * size, y - 0.05 * size, z),
      new THREE.Vector3(x + side * 0.2 * size, y - 0.38 * size, z + 0.03),
      new THREE.Vector3(x + side * 0.27 * size, y - 0.82 * size, z + 0.05),
      new THREE.Vector3(x + side * 0.18 * size, y - 1.2 * size, z + 0.02),
    ]);
    const tail = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 14, 0.045 * size, 6, false), material);
    scene.add(tail);
  }
}

function addMantelGarland() {
  for (let i = 0; i <= 70; i += 1) {
    const t = i / 70;
    const x = THREE.MathUtils.lerp(-2.75, 2.75, t);
    const y = 4.17 - Math.sin(Math.PI * t) * 0.52;
    for (const side of [-1, 1]) {
      addGarlandLeaf(
        x + (Math.random() - 0.5) * 0.09,
        y + (Math.random() - 0.5) * 0.12,
        -5.5 + side * 0.1,
        Math.sin(Math.PI * t) * side * 0.72 + (Math.random() - 0.5) * 0.55,
        0.8 + Math.random() * 0.45,
      );
    }
    if (i % 7 === 0) addBerryCluster(x, y - 0.05, -5.35, 3);
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i <= 28; i += 1) {
      const t = i / 28;
      const y = THREE.MathUtils.lerp(4.05, 1.3, t);
      for (const spread of [-1, 1]) {
        addGarlandLeaf(side * (2.72 + spread * 0.12), y, -5.45, spread * 0.72 + (Math.random() - 0.5) * 0.3, 0.85 + Math.random() * 0.35);
      }
      if (i % 8 === 1) addBerryCluster(side * 2.75, y, -5.3, 3);
    }
  }
  addRibbonBow(0, 4.35, -5.18, materials.ribbon, 1.1);
}
addMantelGarland();

function addWreath() {
  const centerX = 0;
  const centerY = 5.6;
  const centerZ = -5.96;
  const radius = 0.9;
  for (let i = 0; i < 44; i += 1) {
    const angle = (i / 44) * Math.PI * 2;
    const spread = (Math.random() - 0.5) * 0.1;
    const x = centerX + Math.cos(angle) * radius;
    const y = centerY + Math.sin(angle) * radius;
    addGarlandLeaf(x, y, centerZ + spread, angle, 0.9 + Math.random() * 0.35, i % 4);
    if (i % 4 === 0) addBerryCluster(x, y, centerZ + 0.08, 3);
  }
  addRibbonBow(centerX, centerY + 1.04, centerZ - 0.13, materials.ribbon, 0.8);
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.68, 0.04, 8, 48),
    materials.evergreen[0],
  );
  ring.position.set(centerX, centerY, centerZ + 0.07);
  scene.add(ring);
}
addWreath();

function addTable() {
  const table = new THREE.Group();
  table.position.set(0, 0, 1.15);
  scene.add(table);
  box(table, [6.9, 0.19, 3.1], materials.wood, [0, 1.57, 0]);
  box(table, [6.65, 0.06, 2.85], materials.brass, [0, 1.45, 0]);
  for (const x of [-2.95, 2.95]) {
    for (const z of [-1.2, 1.2]) {
      box(table, [0.2, 1.38, 0.2], materials.darkWood, [x, 0.76, z]);
      box(table, [0.34, 0.12, 0.34], materials.wood, [x, 0.12, z]);
      cylinder(table, 0.1, 0.15, 0.22, materials.brass, [x, 1.4, z], 10);
    }
  }
  box(table, [5.6, 0.025, 0.65], materials.ribbon, [0, 1.68, 0.2]);
  box(table, [5.6, 0.018, 0.57], materials.linen, [0, 1.698, 0.2]);
  box(table, [4.5, 0.018, 0.045], materials.brass, [0, 1.711, -0.03]);

  const china = new THREE.MeshStandardMaterial({ color: '#f4f0e6', roughness: 0.24 });
  const plateRim = new THREE.MeshStandardMaterial({ color: '#b78c55', roughness: 0.3, metalness: 0.54 });
  for (const x of [-2.35, -0.8, 0.8, 2.35]) {
    for (const z of [-1.03, 1.03]) {
      cylinder(table, 0.48, 0.5, 0.045, plateRim, [x, 1.71, z], 32);
      cylinder(table, 0.41, 0.44, 0.055, china, [x, 1.76, z], 32);
      cylinder(table, 0.29, 0.31, 0.018, plateRim, [x, 1.797, z], 32);
      cylinder(table, 0.26, 0.28, 0.02, china, [x, 1.81, z], 32);
      box(table, [0.045, 0.04, 0.4], materials.brass, [x - 0.6, 1.81, z]);
      cylinder(table, 0.055, 0.055, 0.035, materials.brass, [x - 0.75, 1.81, z], 12);
      sphere(table, 0.12, new THREE.MeshPhysicalMaterial({ color: '#d7e1d6', roughness: 0.1, transparent: true, opacity: 0.44 }), [x + 0.36, 1.94, z + 0.13], [0.58, 1.4, 0.58], 12);
      cylinder(table, 0.14, 0.18, 0.045, materials.brass, [x + 0.36, 1.83, z + 0.13], 14);
    }
  }
  for (const x of [-1.55, 1.55]) {
    for (const z of [-0.03, 0.47]) {
      cylinder(table, 0.08, 0.09, 0.26, materials.brass, [x, 1.85, z], 14);
      cylinder(table, 0.11, 0.11, 0.025, materials.brass, [x, 1.99, z], 14);
      cylinder(table, 0.08, 0.06, 0.32, materials.candle, [x, 2.15, z], 14);
      const flame = sphere(table, 0.08, materials.flame, [x, 2.36, z], [0.6, 1.6, 0.6], 10);
      flame.userData.flicker = Math.random() * Math.PI * 2;
      flame.userData.baseScale = flame.scale.clone();
    }
  }

  cylinder(table, 0.44, 0.58, 0.2, materials.brass, [0, 1.79, 0.2], 24);
  cylinder(table, 0.1, 0.14, 0.45, materials.wood, [0, 2.03, 0.2], 16);
  for (let row = 0; row < 3; row += 1) {
    const count = 9 - row * 2;
    for (let i = 0; i < count; i += 1) {
      const x = (i - (count - 1) / 2) * 0.22;
      const y = 2.32 + row * 0.27;
      const z = 0.2 + ((i + row) % 2) * 0.12;
      sphere(table, 0.14, materials.orange, [x, y, z], [1, 0.93, 1], 12);
      sphere(table, 0.027, materials.evergreen[3], [x, y + 0.13, z], [1, 0.42, 1], 8);
    }
  }
  for (let i = 0; i < 15; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const x = Math.cos(angle) * (0.8 + Math.random() * 0.9);
    const z = 0.2 + Math.sin(angle) * 0.38;
    addGarlandLeaf(x, 1.91 + Math.random() * 0.06, z, angle, 0.7 + Math.random() * 0.35);
  }
  return table;
}
const table = addTable();

function addChair(x, z, facing) {
  const chair = new THREE.Group();
  chair.position.set(x, 0, z);
  scene.add(chair);
  const direction = facing;
  const backZ = direction * -0.4;
  for (const side of [-1, 1]) {
    box(chair, [0.12, 0.78, 0.12], materials.wood, [side * 0.42, 0.46, direction * 0.37]);
    box(chair, [0.12, 1.08, 0.12], materials.wood, [side * 0.42, 1.25, backZ]);
    sphere(chair, 0.09, materials.brass, [side * 0.42, 1.84, backZ], [1, 1.5, 1], 8);
  }
  box(chair, [0.95, 0.17, 0.9], materials.wood, [0, 0.85, 0]);
  box(chair, [0.84, 0.16, 0.78], materials.upholstery, [0, 0.99, 0]);
  box(chair, [0.88, 0.88, 0.18], materials.upholstery, [0, 1.42, backZ]);
  box(chair, [0.92, 0.08, 0.24], materials.wood, [0, 1.87, backZ]);
  for (const legX of [-0.38, 0.38]) {
    for (const legZ of [-0.34, 0.34]) {
      box(chair, [0.11, 0.8, 0.11], materials.wood, [legX, 0.43, legZ]);
    }
  }
  box(chair, [0.08, 0.65, 0.035], materials.trim, [0, 1.39, backZ + direction * 0.1]);
}

for (const x of [-2.52, -0.85, 0.85, 2.52]) {
  addChair(x, 3.36, -1);
  addChair(x, -1.02, 1);
}

function addChandelier() {
  const fixture = new THREE.Group();
  fixture.position.set(0, 6.2, 0.3);
  scene.add(fixture);
  cylinder(fixture, 0.035, 0.035, 1.5, materials.brass, [0, 0.78, 0], 10);
  sphere(fixture, 0.1, materials.brass, [0, 0.02, 0], [1, 0.6, 1], 12);
  const arms = 8;
  for (let i = 0; i < arms; i += 1) {
    const angle = (i / arms) * Math.PI * 2;
    const x = Math.cos(angle) * 0.86;
    const z = Math.sin(angle) * 0.86;
    const arm = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.035, 8, 32, Math.PI * 0.76), materials.brass);
    arm.position.set(x * 0.48, 0.08, z * 0.48);
    arm.rotation.x = Math.PI / 2;
    arm.rotation.z = angle;
    fixture.add(arm);
    cylinder(fixture, 0.03, 0.04, 0.34, materials.brass, [x, 0.2, z], 10);
    sphere(fixture, 0.2, new THREE.MeshStandardMaterial({
      color: '#fff5dd',
      emissive: '#ffdda2',
      emissiveIntensity: 1.2,
      roughness: 0.18,
    }), [x, 0.46, z], [1, 1, 1], 16);
    const glow = new THREE.PointLight('#ffdda7', 0.35, 3.8, 2);
    glow.position.set(x, 0.5, z);
    fixture.add(glow);
  }
  const top = new THREE.Mesh(new THREE.TorusGeometry(1.16, 0.035, 8, 48), materials.brass);
  top.position.y = 0.02;
  top.rotation.x = Math.PI / 2;
  fixture.add(top);
}
addChandelier();

function addWallSconces() {
  for (const x of [-3.35, 3.35]) {
    const y = 3.3;
    const z = -5.97;
    box(scene, [0.35, 0.54, 0.12], materials.brass, [x, y - 0.17, z]);
    cylinder(scene, 0.035, 0.04, 0.26, materials.brass, [x, y + 0.13, z - 0.12], 10);
    sphere(scene, 0.13, materials.candle, [x, y + 0.33, z - 0.13], [0.65, 1.4, 0.65], 10);
    sphere(scene, 0.055, materials.flame, [x, y + 0.54, z - 0.13], [0.65, 1.3, 0.65], 8);
    const light = new THREE.PointLight('#ffd18c', 1.1, 5);
    light.position.set(x, y + 0.42, z - 0.25);
    scene.add(light);
  }
}
addWallSconces();

function addSmallDecor() {
  const vase = new THREE.MeshPhysicalMaterial({ color: '#e1d9c8', roughness: 0.2, metalness: 0.08 });
  for (const x of [-4.25, 4.25]) {
    cylinder(scene, 0.19, 0.32, 0.95, vase, [x, 0.55, -4.1], 24);
    sphere(scene, 0.55, materials.evergreen[1], [x, 1.28, -4.1], [0.92, 1.4, 0.92], 12);
    for (let i = 0; i < 18; i += 1) {
      const a = i * Math.PI * (3 - Math.sqrt(5));
      const y = 1.08 + i * 0.024;
      sphere(scene, 0.12, materials.evergreen[i % 4], [x + Math.cos(a) * 0.45, y, -4.1 + Math.sin(a) * 0.45], [1, 1.2, 1], 8);
    }
  }
  for (const x of [-2.5, 2.5]) {
    box(scene, [0.7, 0.12, 0.5], materials.darkWood, [x, 4.14, -5.55]);
    cylinder(scene, 0.11, 0.14, 0.34, materials.brass, [x, 4.37, -5.55], 16);
    sphere(scene, 0.11, new THREE.MeshBasicMaterial({ color: '#ffca76', toneMapped: false }), [x, 4.57, -5.55], [0.6, 1.2, 0.6], 10);
  }
  const vaseShape = new THREE.LatheGeometry([
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.22, 0.03),
    new THREE.Vector2(0.4, 0.18),
    new THREE.Vector2(0.36, 0.55),
    new THREE.Vector2(0.18, 0.83),
    new THREE.Vector2(0.14, 1.05),
    new THREE.Vector2(0, 1.05),
  ], 24);
  const centerpieceVase = new THREE.Mesh(vaseShape, new THREE.MeshStandardMaterial({ color: '#a65b38', roughness: 0.3, metalness: 0.26 }));
  centerpieceVase.position.set(-4.2, 0.2, 2.2);
  centerpieceVase.castShadow = true;
  scene.add(centerpieceVase);
  for (let i = 0; i < 14; i += 1) {
    const angle = i * 2.4;
    const start = new THREE.Vector3(-4.2, 1.1, 2.2);
    const end = new THREE.Vector3(-4.2 + Math.cos(angle) * (0.35 + Math.random() * 0.35), 2 + Math.random() * 0.8, 2.2 + Math.sin(angle) * 0.3);
    const stemCurve = new THREE.CatmullRomCurve3([start, start.clone().lerp(end, 0.55).add(new THREE.Vector3(0, 0.2, 0)), end]);
    const stem = new THREE.Mesh(new THREE.TubeGeometry(stemCurve, 8, 0.018, 5, false), materials.evergreen[3]);
    scene.add(stem);
    sphere(scene, 0.19, materials.linen, end.toArray(), [0.6, 1.7, 0.6], 10);
    sphere(scene, 0.08, materials.orange, [end.x, end.y + 0.1, end.z], [0.7, 1.4, 0.7], 10);
  }
}
addSmallDecor();

const initialTarget = new THREE.Vector3(0, 3.1, -0.25);
const cameraStops = [
  { position: new THREE.Vector3(10.2, 7.1, 14.8), target: initialTarget.clone(), label: 'The Christmas dining room' },
  { position: new THREE.Vector3(1.2, 5.2, 5.5), target: new THREE.Vector3(0, 3.5, -5.3), label: 'Evergreen by the firelight' },
  { position: new THREE.Vector3(-8.8, 6.2, 12.4), target: new THREE.Vector3(0, 3.1, -0.5), label: 'A table set for the season' },
  { position: new THREE.Vector3(0.2, 6.9, 16.4), target: new THREE.Vector3(0, 3.2, -1.2), label: 'Candlelight across the table' },
  { position: new THREE.Vector3(7.7, 5.1, 7.8), target: new THREE.Vector3(0, 3.5, -3.4), label: 'A closer look at the details' },
];
let viewIndex = 0;
let desiredPosition = cameraStops[0].position.clone();
let desiredTarget = cameraStops[0].target.clone();
camera.position.copy(desiredPosition);
camera.lookAt(desiredTarget);
const caption = document.querySelector('#scene-caption');
const viewNumber = document.querySelector('#view-index');

function changeView() {
  viewIndex = (viewIndex + 1) % cameraStops.length;
  desiredPosition = cameraStops[viewIndex].position.clone();
  desiredTarget = cameraStops[viewIndex].target.clone();
  caption.textContent = cameraStops[viewIndex].label;
  viewNumber.textContent = String(viewIndex + 1).padStart(2, '0');
}
document.querySelector('#view-button').addEventListener('click', changeView);
document.querySelector('#explore-button').addEventListener('click', changeView);

let pointerDown = false;
let previousPointer = { x: 0, y: 0 };
let yaw = 0;
let pitch = 0;
const orbitTarget = initialTarget.clone();
canvas.addEventListener('pointerdown', (event) => {
  pointerDown = true;
  previousPointer = { x: event.clientX, y: event.clientY };
  canvas.setPointerCapture(event.pointerId);
});
canvas.addEventListener('pointerup', () => { pointerDown = false; });
canvas.addEventListener('pointercancel', () => { pointerDown = false; });
canvas.addEventListener('pointermove', (event) => {
  if (!pointerDown) return;
  yaw -= (event.clientX - previousPointer.x) * 0.004;
  pitch = THREE.MathUtils.clamp(pitch + (event.clientY - previousPointer.y) * 0.003, -0.24, 0.28);
  previousPointer = { x: event.clientX, y: event.clientY };
});

const movingFlames = [];
scene.traverse((object) => {
  if (object.userData.flicker !== undefined) {
    object.userData.baseScale ??= object.scale.clone();
    movingFlames.push(object);
  }
});

function resize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.fov = window.innerWidth < 650 ? 49 : 42;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
}
window.addEventListener('resize', resize);

let elapsed = 0;
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  elapsed += dt;
  fireLight.intensity = 9.5 + Math.sin(elapsed * 8) * 0.75 + Math.sin(elapsed * 13.3) * 0.5;
  movingFlames.forEach((flame, index) => {
    const phase = flame.userData.flicker;
    const pulse = 1 + Math.sin(elapsed * (7 + index * 0.13) + phase) * 0.09;
    flame.scale.x = flame.userData.baseScale.x * (2 - pulse);
    flame.scale.y = flame.userData.baseScale.y * pulse;
  });
  const base = cameraStops[viewIndex];
  if (pointerDown) {
    desiredPosition.copy(base.position);
    desiredTarget.copy(base.target);
  }
  const offset = desiredPosition.clone().sub(desiredTarget);
  const spherical = new THREE.Spherical().setFromVector3(offset);
  spherical.theta += yaw;
  spherical.phi = THREE.MathUtils.clamp(spherical.phi - pitch, 0.4, Math.PI - 0.4);
  const adjusted = new THREE.Vector3().setFromSpherical(spherical).add(desiredTarget);
  camera.position.lerp(adjusted, 1 - Math.exp(-dt * 2.5));
  orbitTarget.lerp(desiredTarget, 1 - Math.exp(-dt * 2.5));
  camera.lookAt(orbitTarget);
  renderer.render(scene, camera);
}

renderer.render(scene, camera);
loading.classList.add('hidden');
animate();
