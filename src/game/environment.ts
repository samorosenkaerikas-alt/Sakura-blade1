import * as THREE from 'three';
import { addInkOutline, createToonMat } from './materials';
import { createSakuraTree, createStoneLantern, createToriiGate } from './models';
import { GameTextures } from './textures';
import { HUB_RADIUS, TOWER_FLOORS, WORLD_RADIUS, WORLD_STATIONS } from './types';

export interface WorldHandles {
  arenaRadius: number;
  worldRadius: number;
  hubRadius: number;
  petalMesh: THREE.InstancedMesh;
  setOpenWorldVisible: (isOpenWorld: boolean) => void;
  applyFloorTheme: (floorNumber: number, lerpFactor?: number) => void;
  update: (time: number, dt: number, centerX?: number, centerZ?: number) => void;
  dispose: () => void;
}

interface PetalState {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  scale: number;
  phase: number;
}

const _dummy = new THREE.Object3D();
const _targetTop = new THREE.Color();
const _targetMid = new THREE.Color();
const _targetHor = new THREE.Color();
const _targetFog = new THREE.Color();
const _targetFloor = new THREE.Color();
const _targetCliff = new THREE.Color();
const _targetMtN = new THREE.Color();
const _targetMtF = new THREE.Color();
const _targetCurb = new THREE.Color();
const _targetPetal = new THREE.Color();

export function createTreasureChestMesh(toon3: THREE.DataTexture): THREE.Group {
  const g = new THREE.Group();
  const woodMat = createToonMat(0x6e3a1e, toon3);
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    roughness: 0.25,
    metalness: 0.85,
    emissive: 0x92400e,
    emissiveIntensity: 0.35,
  });
  const glowMat = new THREE.MeshBasicMaterial({
    color: 0xfde047,
    transparent: true,
    opacity: 0.55,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const base = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.72, 0.96), woodMat);
  base.position.y = 0.36;
  base.castShadow = true;
  addInkOutline(base, 1.045);
  g.add(base);

  const lid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.49, 0.49, 1.47, 10, 1, false, 0, Math.PI),
    woodMat
  );
  lid.rotation.z = Math.PI / 2;
  lid.rotation.x = -Math.PI / 2;
  lid.position.y = 0.72;
  lid.castShadow = true;
  lid.name = 'chestLid';
  addInkOutline(lid, 1.045);
  g.add(lid);

  // Gold straps & front clasp
  [-0.48, 0.48].forEach((bx) => {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.78, 1.02), goldMat);
    strap.position.set(bx, 0.4, 0);
    g.add(strap);
  });
  const lock = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.14), goldMat);
  lock.position.set(0, 0.56, 0.5);
  g.add(lock);

  const ring = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.35, 24), glowMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.04;
  ring.name = 'chestRing';
  g.add(ring);

  return g;
}

export function buildAnimeShrineWorld(
  scene: THREE.Scene,
  textures: GameTextures
): WorldHandles {
  const arenaRadius = HUB_RADIUS - 1;
  const worldRadius = WORLD_RADIUS;

  // Horizon-matched warm sunset twilight fog (blends vast outer mountains seamlessly!)
  const fog = new THREE.FogExp2(0xe49d9d, 0.0062);
  scene.fog = fog;

  // Stylized Anime Sunset Sky Dome Shader (larger for open world!)
  const skyGeo = new THREE.SphereGeometry(290, 32, 20);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      topColor: { value: new THREE.Color('#2b325b') },
      midColor: { value: new THREE.Color('#9c5b7c') },
      horizonColor: { value: new THREE.Color('#ffb7a5') },
      sunDir: { value: new THREE.Vector3(0.2, 0.2, -1).normalize() },
    },
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 horizonColor;
      uniform vec3 sunDir;
      varying vec3 vWorldDir;
      void main() {
        float h = clamp(vWorldDir.y, 0.0, 1.0);
        vec3 col = mix(horizonColor, midColor, smoothstep(0.0, 0.28, h));
        col = mix(col, topColor, smoothstep(0.22, 0.85, h));
        float sunAmt = max(dot(normalize(vWorldDir), sunDir), 0.0);
        col += vec3(1.0, 0.78, 0.55) * pow(sunAmt, 14.0) * 0.55;
        float disk = smoothstep(0.991, 0.994, sunAmt);
        col = mix(col, vec3(1.0, 0.96, 0.86), disk);
        float band = sin(vWorldDir.x * 9.0 + vWorldDir.z * 3.0) * 0.5 + 0.5;
        float cloudMask = smoothstep(0.05, 0.16, h) * (1.0 - smoothstep(0.22, 0.42, h)) * smoothstep(0.52, 0.82, band);
        col = mix(col, vec3(1.0, 0.84, 0.82), cloudMask * 0.35);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  scene.add(skyDome);

  // === Central Sakura Shrine Plaza (Safe Hub & Tower Arena!) ===
  const floorMat = createToonMat(0xffffff, textures.toon4, {
    map: textures.stoneFloor,
  });
  const arenaTop = new THREE.Mesh(
    new THREE.CylinderGeometry(arenaRadius + 1.2, arenaRadius + 2.4, 2.2, 48),
    floorMat
  );
  arenaTop.position.y = -1.08;
  arenaTop.receiveShadow = true;
  scene.add(arenaTop);

  // Center Shrine Mandala Seal
  const sealMat = new THREE.MeshBasicMaterial({
    map: textures.shrineSeal,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const seal = new THREE.Mesh(new THREE.PlaneGeometry(18, 18), sealMat);
  seal.rotation.x = -Math.PI / 2;
  seal.position.y = 0.04;
  scene.add(seal);

  // Rocky cliff underside (shown in Tower mode as floating island!)
  const cliffMat = createToonMat(0x56465b, textures.toon3);
  const cliffUnder = new THREE.Mesh(
    new THREE.CylinderGeometry(arenaRadius + 2.1, arenaRadius * 0.45, 16, 18),
    cliffMat
  );
  cliffUnder.position.y = -10.2;
  scene.add(cliffUnder);

  // Tower-mode curb posts ring
  const stoneCurbMat = createToonMat(0x8e8380, textures.toon3);
  const curbCount = 32;
  const curbInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1.1, 0.75, 0.6),
    stoneCurbMat,
    curbCount
  );
  for (let i = 0; i < curbCount; i++) {
    const angle = (i / curbCount) * Math.PI * 2;
    const isGate =
      Math.abs(Math.sin(angle)) < 0.14 || Math.abs(Math.cos(angle)) < 0.14;
    const r = isGate ? arenaRadius + 999 : arenaRadius + 0.9; // Leave 4 clean cardinal gates open!
    _dummy.position.set(Math.cos(angle) * r, 0.35, Math.sin(angle) * r);
    _dummy.rotation.set(0, -angle + Math.PI / 2, 0);
    _dummy.scale.set(1, 0.9 + (i % 3) * 0.12, 1);
    _dummy.updateMatrix();
    curbInst.setMatrixAt(i, _dummy.matrix);
  }
  curbInst.instanceMatrix.needsUpdate = true;
  curbInst.computeBoundingSphere();
  curbInst.castShadow = true;
  curbInst.receiveShadow = true;
  scene.add(curbInst);

  // 4 Cardinal Torii Gates framing roads to the 4 outer Open World biomes!
  const mainToriiN = createToriiGate(textures.toon3, 1.38);
  mainToriiN.position.set(0, 0, -arenaRadius - 0.2);
  scene.add(mainToriiN);

  const mainToriiS = createToriiGate(textures.toon3, 1.2);
  mainToriiS.position.set(0, 0, arenaRadius + 0.2);
  mainToriiS.rotation.y = Math.PI;
  scene.add(mainToriiS);

  const sideToriiL = createToriiGate(textures.toon3, 1.15);
  sideToriiL.position.set(-arenaRadius + 0.2, 0, 0);
  sideToriiL.rotation.y = Math.PI / 2;
  scene.add(sideToriiL);

  const sideToriiR = createToriiGate(textures.toon3, 1.15);
  sideToriiR.position.set(arenaRadius - 0.2, 0, 0);
  sideToriiR.rotation.y = -Math.PI / 2;
  scene.add(sideToriiR);

  // Warm stone lanterns around the shrine circle
  [-2.4, -1.9, -1.25, -0.7, 0.7, 1.25, 1.9, 2.4].forEach((a) => {
    const lantern = createStoneLantern(textures.toon3);
    lantern.position.set(
      Math.sin(a) * (arenaRadius - 1.1),
      0,
      Math.cos(a) * (arenaRadius - 1.1)
    );
    lantern.rotation.y = a;
    scene.add(lantern);
  });

  // Framing Sakura Trees around the hub
  const hubTrees: Array<[number, number, number]> = [
    [-16, -18, 1.2],
    [16, -18, 1.28],
    [-22, -10, 1.08],
    [22, -10, 1.15],
    [-21, 12, 1.22],
    [21, 12, 1.18],
    [-12, 20, 1.05],
    [12, 20, 1.12],
  ];
  hubTrees.forEach(([x, z, s], idx) => {
    const tree = createSakuraTree(textures.toon3, idx + 1);
    tree.position.set(x, -0.15, z);
    tree.scale.setScalar(s);
    tree.rotation.y = idx * 1.1;
    scene.add(tree);
  });

  // === VAST OPEN WORLD GROUP (4 Interconnected Biomes + Village Stations!) ===
  const openWorldGroup = new THREE.Group();
  scene.add(openWorldGroup);

  // Vast surrounding ocean / mist sea beneath the outer mountains
  const seaMat = new THREE.MeshBasicMaterial({
    color: 0x3b4d71,
    transparent: true,
    opacity: 0.78,
  });
  const sea = new THREE.Mesh(new THREE.CircleGeometry(280, 48), seaMat);
  sea.rotation.x = -Math.PI / 2;
  sea.position.y = -2.2;
  openWorldGroup.add(sea);

  // Main Open World Base Continent Disc (y = -0.12 so hub plaza sits crisply on top!)
  const baseContinent = new THREE.Mesh(
    new THREE.CylinderGeometry(worldRadius + 8, worldRadius + 16, 4.0, 64),
    createToonMat(0x526b54, textures.toon3)
  );
  baseContinent.position.y = -2.14;
  baseContinent.receiveShadow = true;
  openWorldGroup.add(baseContinent);

  // 4 Seamless Biome Sector Wedge Grounds (Bamboo N, Golden E, Volcano S, Ice W)
  const addSectorGround = (color: number, startAngle: number) => {
    const mat = createToonMat(color, textures.toon3);
    const geo = new THREE.CircleGeometry(worldRadius + 4, 24, startAngle, Math.PI / 2);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = -0.09;
    mesh.receiveShadow = true;
    openWorldGroup.add(mesh);
  };
  // In Three.js CircleGeometry rotated -PI/2 around X:
  // theta = 0 -> +X (Golden East), PI/2 -> -Z (Bamboo North), PI -> -X (Ice West), 3PI/2 -> +Z (Volcano South)
  addSectorGround(0xc89a5c, -Math.PI / 4); // East: Auksinė Audra
  addSectorGround(0x4b7f52, Math.PI / 4); // North: Bambukų Rūkas
  addSectorGround(0x9fc4e8, (3 * Math.PI) / 4); // West: Ledinė Sostinė
  addSectorGround(0x423035, (5 * Math.PI) / 4); // South: Vulkano Viršūnė

  // 4 Cardinal Cobblestone Roads leading from Hub to each Biome Boss Sanctuary
  const roadMat = createToonMat(0x9c8e82, textures.toon3);
  [
    { x: 0, z: -50, w: 6.4, d: 62 }, // North
    { x: 0, z: 50, w: 6.4, d: 62 }, // South
    { x: 50, z: 0, w: 62, d: 6.4 }, // East
    { x: -50, z: 0, w: 62, d: 6.4 }, // West
  ].forEach((r) => {
    const road = new THREE.Mesh(new THREE.BoxGeometry(r.w, 0.08, r.d), roadMat);
    road.position.set(r.x, -0.04, r.z);
    road.receiveShadow = true;
    openWorldGroup.add(road);
  });

  // 4 Biome Boss Sanctuaries (ornate stone circles at r = 58!)
  const sanctConfigs: Array<[number, number, number]> = [
    [0, -58, 0x34d399], // Bamboo
    [58, 0, 0xfbbf24], // Golden
    [-58, 0, 0x38bdf8], // Ice
    [0, 58, 0xf97316], // Volcano
  ];
  sanctConfigs.forEach(([sx, sz, hex]) => {
    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(11.5, 12.6, 0.16, 28),
      createToonMat(0x6e6875, textures.toon3)
    );
    pad.position.set(sx, -0.02, sz);
    pad.receiveShadow = true;
    openWorldGroup.add(pad);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(9.2, 10.1, 32),
      new THREE.MeshBasicMaterial({
        color: hex,
        transparent: true,
        opacity: 0.6,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(sx, 0.08, sz);
    openWorldGroup.add(ring);

    const l = createStoneLantern(textures.toon3);
    l.position.set(sx - 8.5, 0, sz - 6.5);
    openWorldGroup.add(l);
    const l2 = createStoneLantern(textures.toon3);
    l2.position.set(sx + 8.5, 0, sz + 6.5);
    openWorldGroup.add(l2);
  });

  // === Biome Landmarks (InstancedMesh for crisp FPS everywhere!) ===

  // 1. North: Towering Bamboo Grove (88 stalks!)
  const bambooMat = createToonMat(0x3f8f4f, textures.toon3);
  const bambooInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.28, 0.36, 11.5, 7),
    bambooMat,
    88
  );
  const bColor = new THREE.Color();
  for (let i = 0; i < 88; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const x = side * (7.5 + Math.random() * 44);
    const z = -(26 + Math.random() * 62);
    const h = 0.72 + Math.random() * 0.65;
    if (Math.hypot(x, z + 58) < 13.5) {
      _dummy.position.set(x + side * 14, 5.5 * h, z);
    } else {
      _dummy.position.set(x, 5.5 * h, z);
    }
    _dummy.rotation.set((Math.random() - 0.5) * 0.08, Math.random() * 6, (Math.random() - 0.5) * 0.08);
    _dummy.scale.set(1, h, 1);
    _dummy.updateMatrix();
    bambooInst.setMatrixAt(i, _dummy.matrix);
    bColor.setHSL(0.32 + (Math.random() - 0.5) * 0.05, 0.52, 0.38 + Math.random() * 0.14);
    bambooInst.setColorAt(i, bColor);
  }
  bambooInst.instanceMatrix.needsUpdate = true;
  if (bambooInst.instanceColor) bambooInst.instanceColor.needsUpdate = true;
  bambooInst.computeBoundingSphere();
  openWorldGroup.add(bambooInst);

  // 2. East: Golden Autumn Maple Trees (28 trunks + golden canopies!)
  const trunkMat = createToonMat(0x523428, textures.toon3);
  const autumnMat = createToonMat(0xf59e0b, textures.toon3);
  const aTrunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.45, 0.68, 4.6, 6), trunkMat, 28);
  const aCrowns = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(2.8, 0), autumnMat, 28);
  const aCol = new THREE.Color();
  for (let i = 0; i < 28; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    let x = 27 + Math.random() * 60;
    let z = side * (8 + Math.random() * 42);
    if (Math.hypot(x - 58, z) < 13.5) z += side * 14;
    const sc = 0.8 + Math.random() * 0.65;
    _dummy.position.set(x, 2.2 * sc, z);
    _dummy.rotation.set(0, Math.random() * 6, 0);
    _dummy.scale.setScalar(sc);
    _dummy.updateMatrix();
    aTrunks.setMatrixAt(i, _dummy.matrix);

    _dummy.position.set(x, 5.1 * sc, z);
    _dummy.scale.set(sc * 1.15, sc * 0.82, sc * 1.15);
    _dummy.updateMatrix();
    aCrowns.setMatrixAt(i, _dummy.matrix);
    aCol.setHSL(0.06 + Math.random() * 0.08, 0.9, 0.52 + Math.random() * 0.12);
    aCrowns.setColorAt(i, aCol);
  }
  aTrunks.instanceMatrix.needsUpdate = true;
  aCrowns.instanceMatrix.needsUpdate = true;
  if (aCrowns.instanceColor) aCrowns.instanceColor.needsUpdate = true;
  aTrunks.computeBoundingSphere();
  aCrowns.computeBoundingSphere();
  openWorldGroup.add(aTrunks, aCrowns);

  // 3. West: Ice Crystal Spires (38 glowing cyan monoliths!)
  const iceMat = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    roughness: 0.18,
    metalness: 0.35,
    emissive: 0x0284c7,
    emissiveIntensity: 0.38,
  });
  const iceInst = new THREE.InstancedMesh(new THREE.ConeGeometry(1.5, 8.8, 5), iceMat, 38);
  for (let i = 0; i < 38; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    let x = -(27 + Math.random() * 60);
    let z = side * (8 + Math.random() * 44);
    if (Math.hypot(x + 58, z) < 13.5) z += side * 14;
    const sc = 0.7 + Math.random() * 0.95;
    _dummy.position.set(x, 3.6 * sc, z);
    _dummy.rotation.set((Math.random() - 0.5) * 0.28, Math.random() * 6, (Math.random() - 0.5) * 0.28);
    _dummy.scale.set(sc * 0.9, sc * 1.15, sc * 0.9);
    _dummy.updateMatrix();
    iceInst.setMatrixAt(i, _dummy.matrix);
  }
  iceInst.instanceMatrix.needsUpdate = true;
  iceInst.computeBoundingSphere();
  openWorldGroup.add(iceInst);

  // 4. South: Volcanic Basalt Spires & Glowing Lava Pools!
  const basaltMat = createToonMat(0x282026, textures.toon3);
  const basaltInst = new THREE.InstancedMesh(new THREE.ConeGeometry(2.2, 9.5, 6), basaltMat, 32);
  for (let i = 0; i < 32; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    let x = side * (9 + Math.random() * 44);
    let z = 27 + Math.random() * 60;
    if (Math.hypot(x, z - 58) < 14) x += side * 14;
    const sc = 0.75 + Math.random() * 0.9;
    _dummy.position.set(x, 4.0 * sc, z);
    _dummy.rotation.set((Math.random() - 0.5) * 0.16, Math.random() * 6, (Math.random() - 0.5) * 0.16);
    _dummy.scale.setScalar(sc);
    _dummy.updateMatrix();
    basaltInst.setMatrixAt(i, _dummy.matrix);
  }
  basaltInst.instanceMatrix.needsUpdate = true;
  basaltInst.computeBoundingSphere();
  openWorldGroup.add(basaltInst);

  const lavaMat = new THREE.MeshBasicMaterial({
    color: 0xff5a1f,
    transparent: true,
    opacity: 0.88,
  });
  [
    [-19, 44, 5.2],
    [22, 52, 6.4],
    [-26, 68, 5.8],
    [18, 76, 4.8],
    [-10, 82, 5.5],
  ].forEach(([lx, lz, lr]) => {
    const pool = new THREE.Mesh(new THREE.CircleGeometry(lr, 16), lavaMat);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(lx, 0.03, lz);
    openWorldGroup.add(pool);
  });

  // === 3 Interactive Village Stations inside the Sakura Hub ===
  const shopSt = WORLD_STATIONS.find((s) => s.id === 'shop')!;
  const upgSt = WORLD_STATIONS.find((s) => s.id === 'upgrades')!;
  const twrSt = WORLD_STATIONS.find((s) => s.id === 'tower')!;

  // Shop Stall Tent (West Hub)
  const shopGroup = new THREE.Group();
  shopGroup.position.set(shopSt.x, 0, shopSt.z);
  const counter = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.15, 1.3), createToonMat(0x6e4228, textures.toon3));
  counter.position.y = 0.58;
  counter.castShadow = true;
  addInkOutline(counter, 1.04);
  shopGroup.add(counter);
  [-1.65, 1.65].forEach((px) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 3.0, 6), createToonMat(0x3a241c, textures.toon3));
    post.position.set(px, 1.5, -0.5);
    shopGroup.add(post);
  });
  const awning = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.35, 2.8), createToonMat(0xdc2626, textures.toon3));
  awning.position.set(0, 3.05, 0.1);
  awning.rotation.x = 0.18;
  addInkOutline(awning, 1.03);
  shopGroup.add(awning);
  const shopRing = new THREE.Mesh(
    new THREE.RingGeometry(2.7, 3.15, 28),
    new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.65, side: THREE.DoubleSide, depthWrite: false })
  );
  shopRing.rotation.x = -Math.PI / 2;
  shopRing.position.y = 0.06;
  shopGroup.add(shopRing);
  openWorldGroup.add(shopGroup);

  // Upgrade Shrine Crystal Altar (East Hub)
  const upgGroup = new THREE.Group();
  upgGroup.position.set(upgSt.x, 0, upgSt.z);
  const altar = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.5, 1.2, 8), createToonMat(0x524961, textures.toon3));
  altar.position.y = 0.6;
  addInkOutline(altar, 1.04);
  upgGroup.add(altar);
  const altarCrystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.75, 0),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.9,
      roughness: 0.15,
      metalness: 0.35,
    })
  );
  altarCrystal.position.y = 2.35;
  upgGroup.add(altarCrystal);
  const upgRing = new THREE.Mesh(
    new THREE.RingGeometry(2.6, 3.05, 28),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.65, side: THREE.DoubleSide, depthWrite: false })
  );
  upgRing.rotation.x = -Math.PI / 2;
  upgRing.position.y = 0.06;
  upgGroup.add(upgRing);
  openWorldGroup.add(upgGroup);

  // Tower Portal Vortex Gate (North Hub)
  const portalGroup = new THREE.Group();
  portalGroup.position.set(twrSt.x, 0, twrSt.z);
  const portalRingOuter = new THREE.Mesh(
    new THREE.TorusGeometry(2.15, 0.22, 10, 32),
    new THREE.MeshStandardMaterial({
      color: 0xf472b6,
      emissive: 0xe11d48,
      emissiveIntensity: 0.95,
      roughness: 0.2,
    })
  );
  portalRingOuter.position.y = 2.4;
  portalGroup.add(portalRingOuter);
  const portalDisc = new THREE.Mesh(
    new THREE.CircleGeometry(1.95, 28),
    new THREE.MeshBasicMaterial({
      color: 0xa855f7,
      transparent: true,
      opacity: 0.52,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  portalDisc.position.y = 2.4;
  portalGroup.add(portalDisc);
  const portalFloor = new THREE.Mesh(
    new THREE.RingGeometry(2.5, 3.1, 28),
    new THREE.MeshBasicMaterial({ color: 0xf472b6, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false })
  );
  portalFloor.rotation.x = -Math.PI / 2;
  portalFloor.position.y = 0.06;
  portalGroup.add(portalFloor);
  openWorldGroup.add(portalGroup);

  // Distant monumental mountain range encircling the entire Open World continent!
  const mtMatNear = createToonMat(0x6d4c6b, textures.toon3);
  const mtMatFar = createToonMat(0x4c4068, textures.toon3);
  for (let i = 0; i < 20; i++) {
    const angle = (i / 20) * Math.PI * 2;
    const dist = i % 2 === 0 ? 128 : 168;
    const height = i % 2 === 0 ? 44 + (i % 5) * 10 : 68 + (i % 4) * 14;
    const rad = i % 2 === 0 ? 34 : 48;
    const peak = new THREE.Mesh(
      new THREE.ConeGeometry(rad, height, 6),
      i % 2 === 0 ? mtMatNear : mtMatFar
    );
    peak.position.set(
      Math.cos(angle) * dist,
      height * 0.36 - 16,
      Math.sin(angle) * dist
    );
    peak.rotation.y = i * 0.7;
    scene.add(peak);
  }

  // Decorative outer perimeter boulders around continent edge
  const rockMat = createToonMat(0x7d727c, textures.toon3);
  const rockInst = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(2.4, 0), rockMat, 36);
  const rockColor = new THREE.Color();
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2 + 0.08;
    const r = worldRadius + 2.4 + (i % 3) * 1.4;
    _dummy.position.set(Math.cos(a) * r, 0.3, Math.sin(a) * r);
    _dummy.rotation.set(i * 0.4, i * 0.9, i * 0.3);
    const sc = 0.8 + (i % 4) * 0.35;
    _dummy.scale.set(sc * 1.4, sc * 0.95, sc * 1.1);
    _dummy.updateMatrix();
    rockInst.setMatrixAt(i, _dummy.matrix);
    rockColor.setHSL(0.92, 0.08, 0.38 + (i % 3) * 0.06);
    rockInst.setColorAt(i, rockColor);
  }
  rockInst.instanceMatrix.needsUpdate = true;
  if (rockInst.instanceColor) rockInst.instanceColor.needsUpdate = true;
  rockInst.computeBoundingSphere();
  openWorldGroup.add(rockInst);

  // Swirling falling Sakura Petals / Leaves / Embers following the hero across the Open World!
  const petalCount = 200;
  const petalGeo = new THREE.PlaneGeometry(0.42, 0.42);
  const petalMat = new THREE.MeshBasicMaterial({
    map: textures.petal,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    alphaTest: 0.1,
  });
  const petalMesh = new THREE.InstancedMesh(petalGeo, petalMat, petalCount);
  petalMesh.frustumCulled = false;

  const petals: PetalState[] = [];
  for (let i = 0; i < petalCount; i++) {
    petals.push({
      x: (Math.random() - 0.5) * 58,
      y: Math.random() * 18 + 0.5,
      z: (Math.random() - 0.5) * 58,
      vx: -0.9 - Math.random() * 0.9,
      vy: -0.55 - Math.random() * 0.55,
      vz: 0.35 + Math.random() * 0.65,
      rx: Math.random() * Math.PI * 2,
      ry: Math.random() * Math.PI * 2,
      rz: Math.random() * Math.PI * 2,
      scale: 0.65 + Math.random() * 0.85,
      phase: Math.random() * Math.PI * 2,
    });
  }
  scene.add(petalMesh);

  const setOpenWorldVisible = (isOpenWorld: boolean) => {
    openWorldGroup.visible = isOpenWorld;
    cliffUnder.visible = !isOpenWorld;
    curbInst.visible = !isOpenWorld;
    fog.density = isOpenWorld ? 0.0058 : 0.0085;
  };

  const applyFloorTheme = (floorNumber: number, lerpFactor = 1) => {
    const def = TOWER_FLOORS.find((f) => f.floor === floorNumber) ?? TOWER_FLOORS[0];
    _targetTop.set(def.topSky);
    _targetMid.set(def.midSky);
    _targetHor.set(def.horizonSky);
    _targetFog.setHex(def.fogColor);
    _targetFloor.setHex(def.floorTint);
    _targetCliff.setHex(def.cliffTint);
    _targetMtN.setHex(def.mtNear);
    _targetMtF.setHex(def.mtFar);
    _targetCurb.setHex(def.curbTint);
    _targetPetal.setHex(def.petalTint);

    const t = Math.max(0.01, Math.min(1, lerpFactor));
    skyMat.uniforms.topColor.value.lerp(_targetTop, t);
    skyMat.uniforms.midColor.value.lerp(_targetMid, t);
    skyMat.uniforms.horizonColor.value.lerp(_targetHor, t);
    fog.color.lerp(_targetFog, t);
    if (scene.background instanceof THREE.Color) {
      scene.background.lerp(_targetFog, t);
    }
    floorMat.color.lerp(_targetFloor, t);
    cliffMat.color.lerp(_targetCliff, t);
    mtMatNear.color.lerp(_targetMtN, t);
    mtMatFar.color.lerp(_targetMtF, t);
    stoneCurbMat.color.lerp(_targetCurb, t);
    petalMat.color.lerp(_targetPetal, t);
  };

  const update = (time: number, dt: number, centerX = 0, centerZ = 0) => {
    // Animate interactive village stations
    if (openWorldGroup.visible) {
      altarCrystal.rotation.y = time * 1.6;
      altarCrystal.position.y = 2.35 + Math.sin(time * 2.5) * 0.22;
      portalRingOuter.rotation.z = time * 1.3;
      portalDisc.rotation.z = -time * 1.8;
      lavaMat.opacity = 0.78 + Math.sin(time * 2.2) * 0.14;
    }

    // Wrap drifting petals seamlessly around player position
    for (let i = 0; i < petalCount; i++) {
      const p = petals[i];
      p.x += (p.vx + Math.sin(time * 1.1 + p.phase) * 0.65) * dt;
      p.y += p.vy * dt;
      p.z += (p.vz + Math.cos(time * 0.9 + p.phase) * 0.45) * dt;
      p.rx += 1.4 * dt;
      p.ry += 1.1 * dt;
      p.rz += 0.9 * dt;

      if (
        p.y < 0.1 ||
        Math.abs(p.x - centerX) > 32 ||
        Math.abs(p.z - centerZ) > 32
      ) {
        p.x = centerX + (Math.random() - 0.5) * 56;
        p.y = 14 + Math.random() * 8;
        p.z = centerZ + (Math.random() - 0.5) * 56;
      }

      _dummy.position.set(p.x, p.y, p.z);
      _dummy.rotation.set(p.rx, p.ry, p.rz);
      _dummy.scale.setScalar(p.scale);
      _dummy.updateMatrix();
      petalMesh.setMatrixAt(i, _dummy.matrix);
    }
    petalMesh.instanceMatrix.needsUpdate = true;
  };

  const dispose = () => {
    skyGeo.dispose();
    skyMat.dispose();
    petalGeo.dispose();
    petalMat.dispose();
  };

  return {
    arenaRadius,
    worldRadius,
    hubRadius: HUB_RADIUS,
    petalMesh,
    setOpenWorldVisible,
    applyFloorTheme,
    update,
    dispose,
  };
}
