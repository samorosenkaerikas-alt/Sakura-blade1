import * as THREE from 'three';
import { addInkOutline, createToonMat } from './materials';
import { BladeSkin, ItemRarity } from './types';

export interface HeroEquipmentVisualOptions {
  weaponRarity?: ItemRarity | null;
  weaponHex?: number;
  helmetRarity?: ItemRarity | null;
  helmetHex?: number;
  armorRarity?: ItemRarity | null;
  armorHex?: number;
  glovesRarity?: ItemRarity | null;
  glovesHex?: number;
  bootsRarity?: ItemRarity | null;
  bootsHex?: number;
  amuletRarity?: ItemRarity | null;
  amuletHex?: number;
}

export interface HeroRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  upperBody: THREE.Group;
  headGroup: THREE.Group;
  ponytailPivot: THREE.Group;
  leftArm: THREE.Group;
  leftElbow: THREE.Group;
  rightArm: THREE.Group;
  rightElbow: THREE.Group;
  swordPivot: THREE.Group;
  bladeMat: THREE.MeshToonMaterial;
  scarfMat: THREE.MeshToonMaterial;
  scarfTail1: THREE.Group;
  scarfTail2: THREE.Group;
  coatBackFlap: THREE.Mesh;
  leftLeg: THREE.Group;
  leftKnee: THREE.Group;
  rightLeg: THREE.Group;
  rightKnee: THREE.Group;
  hairSpikes: THREE.Group;
  contactShadow: THREE.Mesh;
  applyBladeSkin: (skin: BladeSkin) => void;
  applyEquipmentVisuals: (opts: HeroEquipmentVisualOptions) => void;
  updateRainbowVisuals: (elapsed: number) => void;
}

export function createHeroModel(
  toon3: THREE.DataTexture,
  contactShadowTex: THREE.Texture,
  initialSkin: BladeSkin
): HeroRig {
  const root = new THREE.Group();

  // Contact shadow disc grounded at y=0.025 (stays on floor while hero jumps!)
  const shadowGeo = new THREE.PlaneGeometry(1.9, 1.9);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: contactShadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.72,
  });
  const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.025;
  root.add(contactShadow);

  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // Palette directly matching the attached reference image
  const jacketMat = new THREE.MeshStandardMaterial({
    color: 0x262932,
    roughness: 0.72,
    metalness: 0.06,
  });
  const jacketTrimMat = new THREE.MeshStandardMaterial({
    color: 0x1c1f27,
    roughness: 0.68,
    metalness: 0.1,
  });
  const shirtWhiteMat = createToonMat(0xf4f5f7, toon3);
  const patchWhiteMat = createToonMat(0xf1f5f9, toon3);
  const beltBrownMat = new THREE.MeshStandardMaterial({
    color: 0x82341c,
    roughness: 0.52,
    metalness: 0.12,
  });
  const silverMat = new THREE.MeshStandardMaterial({
    color: 0xe5e7eb,
    roughness: 0.25,
    metalness: 0.82,
  });
  const jeansMat = new THREE.MeshStandardMaterial({
    color: 0x2b4368,
    roughness: 0.84,
    metalness: 0.03,
  });
  const jeansDarkMat = new THREE.MeshStandardMaterial({
    color: 0x1f3250,
    roughness: 0.88,
    metalness: 0.02,
  });
  const shoeBlackMat = new THREE.MeshStandardMaterial({
    color: 0x1d2028,
    roughness: 0.6,
    metalness: 0.08,
  });
  const shoeWhiteMat = createToonMat(0xf3f4f6, toon3);
  const skinMat = createToonMat(0xf7dac6, toon3);
  const skinShadowMat = createToonMat(0xe5bfa7, toon3);
  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x262228,
    roughness: 0.52,
    metalness: 0.1,
  });
  const hairHighlightMat = new THREE.MeshStandardMaterial({
    color: 0x3b343e,
    roughness: 0.45,
    metalness: 0.14,
  });
  const gloveMat = new THREE.MeshStandardMaterial({
    color: 0x3b312d,
    roughness: 0.42,
    metalness: 0.45,
  });
  const gloveTrimMat = new THREE.MeshStandardMaterial({
    color: 0xe5c158,
    roughness: 0.25,
    metalness: 0.85,
  });
  const helmetMat = new THREE.MeshStandardMaterial({
    color: 0x322930,
    roughness: 0.3,
    metalness: 0.72,
  });
  const armorPlateMat = new THREE.MeshStandardMaterial({
    color: 0x3a3240,
    roughness: 0.34,
    metalness: 0.68,
  });
  const armorAccentMat = new THREE.MeshStandardMaterial({
    color: 0xf5c542,
    roughness: 0.24,
    metalness: 0.84,
  });
  const bootPlateMat = new THREE.MeshStandardMaterial({
    color: 0x2e2a34,
    roughness: 0.34,
    metalness: 0.66,
  });
  const bootAccentMat = new THREE.MeshStandardMaterial({
    color: 0xe5c158,
    roughness: 0.24,
    metalness: 0.82,
  });
  const weaponGuardMat = new THREE.MeshStandardMaterial({
    color: 0xe5e7eb,
    roughness: 0.22,
    metalness: 0.88,
  });
  const weaponAuraMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.36,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xd9a13c,
    roughness: 0.28,
    metalness: 0.8,
  });
  const amuletMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    roughness: 0.16,
    metalness: 0.48,
    emissive: 0xfbbf24,
    emissiveIntensity: 1.0,
  });
  const haloMat = new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const scarfMat = createToonMat(initialSkin.scarfColor, toon3, {
    emissive: initialSkin.emissive,
    emissiveIntensity: 0.22,
  });
  const bladeMat = createToonMat(initialSkin.bladeColor, toon3, {
    emissive: initialSkin.emissive,
    emissiveIntensity: 0.68,
  });
  const steelMat = createToonMat(0xdce3ec, toon3, {
    emissive: initialSkin.emissive,
    emissiveIntensity: 0.14,
  });

  // Track which equipped slots are currently Rainbow rarity for live hue cycling
  let activeSkin: BladeSkin = initialSkin;
  let rainbowHelmet = false;
  let rainbowArmor = false;
  let rainbowGloves = false;
  let rainbowBoots = false;
  let rainbowWeapon = false;
  let rainbowAmulet = false;
  const _rainbowColor = new THREE.Color();
  const _rainbowAccent = new THREE.Color();

  // Helper: Slim-straight dark indigo jeans + black-and-white sporty sneakers
  const makeLeg = (side: -1 | 1): { hip: THREE.Group; knee: THREE.Group } => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.135, 0.98, 0);

    // Upper thigh (slim straight denim)
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.102, 0.5, 12), jeansMat);
    thigh.position.y = -0.24;
    thigh.scale.set(1.0, 1, 1.08);
    thigh.castShadow = true;
    addInkOutline(thigh, 1.035);
    hip.add(thigh);

    // Subtle front seam crease
    const seam = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.46, 0.012), jeansDarkMat);
    seam.position.set(side * 0.105, -0.24, 0.01);
    hip.add(seam);

    // Articulated knee pivot
    const knee = new THREE.Group();
    knee.position.set(0, -0.49, 0);
    hip.add(knee);

    // Knee joint rounded cap for smooth bending
    const kneeBall = new THREE.Mesh(new THREE.SphereGeometry(0.099, 10, 8), jeansMat);
    kneeBall.scale.set(0.98, 1, 1.06);
    knee.add(kneeBall);

    // Lower shin denim slightly flared/stacked above sneaker
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.098, 0.108, 0.39, 12), jeansMat);
    shin.position.y = -0.2;
    shin.scale.set(1.0, 1, 1.08);
    shin.castShadow = true;
    addInkOutline(shin, 1.035);
    knee.add(shin);

    // Stacked cuff ring at ankle
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.102, 0.024, 6, 12), jeansDarkMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = -0.375;
    cuff.scale.set(1, 1.1, 1);
    knee.add(cuff);

    // Black-and-white sporty sneaker
    const shoeGroup = new THREE.Group();
    shoeGroup.position.set(0, -0.445, 0.055);
    knee.add(shoeGroup);

    // Black main upper
    const shoeBody = new THREE.Mesh(new THREE.BoxGeometry(0.142, 0.105, 0.24), shoeBlackMat);
    shoeBody.position.set(0, 0.02, -0.01);
    shoeBody.castShadow = true;
    addInkOutline(shoeBody, 1.045);
    shoeGroup.add(shoeBody);

    // White rounded toe cap
    const toeCap = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), shoeWhiteMat);
    toeCap.scale.set(0.98, 0.62, 1.25);
    toeCap.position.set(0, -0.005, 0.105);
    addInkOutline(toeCap, 1.045);
    shoeGroup.add(toeCap);

    // White tongue / laces strip on top of foot
    const tongue = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.052, 0.14), shoeWhiteMat);
    tongue.position.set(0, 0.058, 0.045);
    tongue.rotation.x = 0.28;
    shoeGroup.add(tongue);

    // Two subtle black lace bars across the white tongue
    [0.02, 0.065].forEach((lz) => {
      const lace = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.012, 0.018), shoeBlackMat);
      lace.position.set(0, 0.078 - lz * 0.2, lz);
      lace.rotation.x = 0.28;
      shoeGroup.add(lace);
    });

    // White midsole trim
    const midsole = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.026, 0.305), shoeWhiteMat);
    midsole.position.set(0, -0.028, 0.018);
    shoeGroup.add(midsole);

    // Dark rubber outsole
    const outsole = new THREE.Mesh(new THREE.BoxGeometry(0.148, 0.018, 0.3), shoeBlackMat);
    outsole.position.set(0, -0.048, 0.018);
    shoeGroup.add(outsole);

    // Optional equipped armored boots & shin greaves (suneate)
    const bootArmorGroup = new THREE.Group();
    bootArmorGroup.visible = false;
    const shinPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.122, 0.34, 10, 1, false, -0.95, 1.9), bootPlateMat);
    shinPlate.position.set(0, -0.18, 0.02);
    shinPlate.scale.set(1.06, 1, 1.18);
    addInkOutline(shinPlate, 1.04);
    bootArmorGroup.add(shinPlate);

    const kneeGuard = new THREE.Mesh(new THREE.OctahedronGeometry(0.088, 0), bootAccentMat);
    kneeGuard.position.set(0, 0.0, 0.118);
    kneeGuard.scale.set(1.05, 1.1, 0.55);
    addInkOutline(kneeGuard, 1.05);
    bootArmorGroup.add(kneeGuard);

    const bootToePlate = new THREE.Mesh(new THREE.BoxGeometry(0.168, 0.095, 0.285), bootPlateMat);
    bootToePlate.position.set(0, -0.425, 0.055);
    addInkOutline(bootToePlate, 1.04);
    bootArmorGroup.add(bootToePlate);

    const bootStrap = new THREE.Mesh(new THREE.BoxGeometry(0.175, 0.028, 0.22), bootAccentMat);
    bootStrap.position.set(0, -0.37, 0.065);
    bootArmorGroup.add(bootStrap);

    const bootWingGroup = new THREE.Group();
    bootWingGroup.visible = false;
    const ankleWing = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.22, 4), bootAccentMat);
    ankleWing.position.set(side * 0.115, -0.34, -0.055);
    ankleWing.rotation.set(-0.95, 0, side * -0.55);
    bootWingGroup.add(ankleWing);
    bootArmorGroup.add(bootWingGroup);

    knee.add(bootArmorGroup);
    bootOverlays.push({ base: bootArmorGroup, wings: bootWingGroup });

    return { hip, knee };
  };

  const bootOverlays: Array<{ base: THREE.Group; wings: THREE.Group }> = [];

  const lLeg = makeLeg(-1);
  const rLeg = makeLeg(1);
  const leftLeg = lLeg.hip;
  const leftKnee = lLeg.knee;
  const rightLeg = rLeg.hip;
  const rightKnee = rLeg.knee;
  bodyGroup.add(leftLeg);
  bodyGroup.add(rightLeg);

  // Jeans pelvis / hips
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.215, 0.22, 14), jeansMat);
  pelvis.position.y = 1.02;
  pelvis.scale.set(1.14, 1, 0.8);
  addInkOutline(pelvis, 1.035);
  bodyGroup.add(pelvis);

  // Articulated Upper Body group (leans into run, twists during slashes!)
  const upperBody = new THREE.Group();
  upperBody.position.set(0, 1.12, 0);
  bodyGroup.add(upperBody);

  // Warm reddish-brown leather belt with rectangular silver buckle
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.212, 0.212, 0.075, 16), beltBrownMat);
  belt.position.y = 0.01;
  belt.scale.set(1.14, 1, 0.82);
  addInkOutline(belt, 1.04);
  upperBody.add(belt);

  // Belt loops
  [-0.17, -0.08, 0.08, 0.17].forEach((lx) => {
    const loop = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.088, 0.025), jeansDarkMat);
    loop.position.set(lx, 0.01, 0.168 - Math.abs(lx) * 0.16);
    upperBody.add(loop);
  });

  // Silver rectangular buckle frame
  const buckleOuter = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.068, 0.024), silverMat);
  buckleOuter.position.set(0, 0.01, 0.182);
  upperBody.add(buckleOuter);
  const buckleInner = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.042, 0.028), beltBrownMat);
  buckleInner.position.set(0, 0.01, 0.184);
  upperBody.add(buckleInner);
  const bucklePin = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.048, 0.032), silverMat);
  bucklePin.position.set(0, 0.01, 0.186);
  upperBody.add(bucklePin);

  // White crew-neck inner t-shirt torso
  const tShirt = new THREE.Mesh(new THREE.CylinderGeometry(0.228, 0.195, 0.54, 14), shirtWhiteMat);
  tShirt.position.set(0, 0.31, 0.005);
  tShirt.scale.set(1.14, 1, 0.8);
  tShirt.castShadow = true;
  addInkOutline(tShirt, 1.03);
  upperBody.add(tShirt);

  // Cropped open charcoal-black jacket: Back panel
  const jacketBack = new THREE.Mesh(
    new THREE.CylinderGeometry(0.258, 0.232, 0.52, 14, 1, false, Math.PI * 0.48, Math.PI * 1.04),
    jacketMat
  );
  jacketBack.position.set(0, 0.34, -0.01);
  jacketBack.rotation.y = Math.PI;
  jacketBack.scale.set(1.18, 1, 0.88);
  jacketBack.castShadow = true;
  addInkOutline(jacketBack, 1.035);
  upperBody.add(jacketBack);

  // Slight jacket back hem flap (used by engine.ts coatBackFlap animation)
  const coatBackFlap = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 0.05), jacketMat);
  coatBackFlap.position.set(0, 1.24, -0.195);
  coatBackFlap.castShadow = true;
  addInkOutline(coatBackFlap, 1.04);
  bodyGroup.add(coatBackFlap);

  // Open jacket front panels (left & right), chest flap pockets, buttons, white shoulder patches
  [-1, 1].forEach((side) => {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.195, 0.5, 0.18), jacketMat);
    panel.position.set(side * 0.175, 0.35, 0.085);
    panel.rotation.y = side * -0.22;
    panel.castShadow = true;
    addInkOutline(panel, 1.035);
    upperBody.add(panel);

    // Side torso gusset joining front panel to back
    const sidePanel = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.5, 0.24), jacketMat);
    sidePanel.position.set(side * 0.235, 0.35, -0.015);
    sidePanel.castShadow = true;
    addInkOutline(sidePanel, 1.035);
    upperBody.add(sidePanel);

    // Front flap pocket with button
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.12, 0.028), jacketTrimMat);
    pocket.position.set(side * 0.175, 0.37, 0.188);
    pocket.rotation.y = side * -0.2;
    addInkOutline(pocket, 1.04);
    upperBody.add(pocket);

    const flap = new THREE.Mesh(new THREE.BoxGeometry(0.122, 0.045, 0.036), jacketMat);
    flap.position.set(side * 0.175, 0.425, 0.192);
    flap.rotation.y = side * -0.2;
    upperBody.add(flap);

    // Metal snap buttons along front edge
    [0.18, 0.35, 0.5].forEach((by) => {
      const btn = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.028, 0.022), silverMat);
      btn.position.set(side * 0.095, by, 0.196);
      upperBody.add(btn);
    });

    // Crisp WHITE rectangular shoulder patch (signature detail from reference!)
    const patch = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.032, 0.155), patchWhiteMat);
    patch.position.set(side * 0.215, 0.608, 0.015);
    patch.rotation.z = side * -0.18;
    addInkOutline(patch, 1.035);
    upperBody.add(patch);
  });

  // High popped stand-up jacket collar wrapping around neck (open in front)
  const collarPop = new THREE.Mesh(
    new THREE.CylinderGeometry(0.145, 0.135, 0.16, 14, 1, true, Math.PI * 0.26, Math.PI * 1.48),
    jacketMat
  );
  collarPop.material = jacketMat.clone();
  (collarPop.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
  collarPop.position.set(0, 0.665, -0.015);
  collarPop.rotation.y = Math.PI;
  collarPop.scale.set(1.16, 1, 0.96);
  upperBody.add(collarPop);

  // Subtle collar rim accent (reflects equipped armor rarity!)
  const collarRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.142, 0.012, 6, 16, Math.PI * 1.38),
    jacketTrimMat
  );
  collarRim.position.set(0, 0.74, -0.015);
  collarRim.rotation.x = Math.PI / 2;
  collarRim.rotation.z = Math.PI * 0.81;
  collarRim.scale.set(1.16, 0.96, 1);
  upperBody.add(collarRim);

  // === Visible Equipped Armor Set (Chestplate, Pauldrons, Tassets & Dorsal Halo) ===
  const armorGroup = new THREE.Group();
  armorGroup.visible = false;

  // Sculpted cuirass breastplate over torso
  const breastplate = new THREE.Mesh(
    new THREE.CylinderGeometry(0.282, 0.242, 0.52, 12, 1, false),
    armorPlateMat
  );
  breastplate.position.set(0, 0.34, 0.015);
  breastplate.scale.set(1.16, 1, 0.92);
  breastplate.castShadow = true;
  addInkOutline(breastplate, 1.035);
  armorGroup.add(breastplate);

  // Diagonal chest sash / crest plate
  const chestCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.072, 0), armorAccentMat);
  chestCore.position.set(0, 0.42, 0.258);
  chestCore.scale.set(1.05, 1.35, 0.45);
  armorGroup.add(chestCore);

  [-0.14, 0.14].forEach((cx) => {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.028, 0.04), armorAccentMat);
    rib.position.set(cx, 0.28, 0.238);
    rib.rotation.z = cx < 0 ? 0.2 : -0.2;
    armorGroup.add(rib);
  });

  // Layered armored shoulder pauldrons (sode)
  const armorEliteGroup = new THREE.Group();
  armorEliteGroup.visible = false;
  [-1, 1].forEach((side) => {
    const pauldron = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.19, 0.28),
      armorPlateMat
    );
    pauldron.position.set(side * 0.37, 0.58, 0.01);
    pauldron.rotation.z = side * -0.4;
    pauldron.castShadow = true;
    addInkOutline(pauldron, 1.045);
    armorGroup.add(pauldron);

    const pauldronTrim = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.036, 0.3),
      armorAccentMat
    );
    pauldronTrim.position.set(side * 0.39, 0.51, 0.01);
    pauldronTrim.rotation.z = side * -0.4;
    armorGroup.add(pauldronTrim);

    // Elite spiked shoulder extensions (epic/legendary/rainbow)
    const upperSode = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.26, 4), armorAccentMat);
    upperSode.position.set(side * 0.47, 0.69, 0.01);
    upperSode.rotation.z = side * -0.82;
    armorEliteGroup.add(upperSode);
  });

  // Armored waist tassets (kusazuri battle plates over belt/hips)
  [
    [0, 0.22, 0],
    [-0.19, 0.16, 0.42],
    [0.19, 0.16, -0.42],
    [0, -0.21, Math.PI],
  ].forEach(([tx, tz, ry]) => {
    const tasset = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.24, 0.042), armorPlateMat);
    tasset.position.set(tx, -0.1, tz);
    tasset.rotation.set(tz > 0 ? -0.22 : 0.22, ry, 0);
    addInkOutline(tasset, 1.04);
    armorGroup.add(tasset);

    const tTrim = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.032, 0.05), armorAccentMat);
    tTrim.position.set(tx, -0.2, tz * 1.08);
    tTrim.rotation.set(tz > 0 ? -0.22 : 0.22, ry, 0);
    armorGroup.add(tTrim);
  });

  // Floating divine dorsal halo ring for Legendary / Rainbow armor!
  const armorHaloGroup = new THREE.Group();
  armorHaloGroup.visible = false;
  const dorsalRing = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.032, 8, 28), haloMat);
  dorsalRing.position.set(0, 0.62, -0.28);
  armorHaloGroup.add(dorsalRing);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const node = new THREE.Mesh(new THREE.OctahedronGeometry(0.068, 0), armorAccentMat);
    node.position.set(Math.cos(a) * 0.56, 0.62 + Math.sin(a) * 0.56, -0.28);
    armorHaloGroup.add(node);
  }
  armorGroup.add(armorEliteGroup);
  armorGroup.add(armorHaloGroup);
  upperBody.add(armorGroup);

  // Glowing equipped Amulet necklace chain + pendant gem + orbiting crystal!
  const amuletGroup = new THREE.Group();
  amuletGroup.visible = false;
  const chainRing = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.011, 6, 18), armorAccentMat);
  chainRing.position.set(0, 0.61, 0.02);
  chainRing.rotation.x = Math.PI * 0.42;
  amuletGroup.add(chainRing);

  const amuletFrame = new THREE.Mesh(new THREE.TorusGeometry(0.064, 0.013, 6, 14), goldMat);
  amuletFrame.position.set(0, 0.45, 0.268);
  amuletGroup.add(amuletFrame);

  const amuletGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.056, 0), amuletMat);
  amuletGem.position.set(0, 0.45, 0.275);
  amuletGem.scale.set(0.85, 1.2, 0.65);
  amuletGroup.add(amuletGem);

  const amuletOrbitGroup = new THREE.Group();
  amuletOrbitGroup.visible = false;
  amuletOrbitGroup.position.set(0, 0.52, 0);
  const orbitGem1 = new THREE.Mesh(new THREE.OctahedronGeometry(0.062, 0), amuletMat);
  orbitGem1.position.set(0.58, 0.05, 0);
  const orbitGem2 = new THREE.Mesh(new THREE.OctahedronGeometry(0.062, 0), amuletMat);
  orbitGem2.position.set(-0.58, -0.05, 0);
  amuletOrbitGroup.add(orbitGem1, orbitGem2);
  amuletGroup.add(amuletOrbitGroup);
  upperBody.add(amuletGroup);

  // Keep scarfTail1/2 on HeroRig (hidden to preserve clean reference silhouette)
  const scarfTail1 = new THREE.Group();
  scarfTail1.visible = false;
  upperBody.add(scarfTail1);
  const scarfTail2 = new THREE.Group();
  scarfTail2.visible = false;
  upperBody.add(scarfTail2);

  // Neck (fair anime skin peeking above crew neck)
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.086, 0.19, 10), skinShadowMat);
  neck.position.set(0, 0.695, 0);
  addInkOutline(neck, 1.04);
  upperBody.add(neck);

  // Head group (~1:7 natural anime proportions)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.92, 0.01);
  upperBody.add(headGroup);

  // Equippable Samurai Kabuto Helmet with tiered rarity crests & horns!
  const helmetGroup = new THREE.Group();
  helmetGroup.visible = false;
  const kabutoDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.246, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
    helmetMat
  );
  kabutoDome.position.set(0, 0.065, -0.01);
  kabutoDome.scale.set(1.04, 0.98, 1.1);
  addInkOutline(kabutoDome, 1.04);
  helmetGroup.add(kabutoDome);

  const kabutoFlange = new THREE.Mesh(
    new THREE.CylinderGeometry(0.235, 0.34, 0.16, 12, 1, true, Math.PI * 0.22, Math.PI * 1.56),
    helmetMat
  );
  kabutoFlange.position.set(0, -0.015, -0.05);
  kabutoFlange.rotation.y = Math.PI;
  helmetGroup.add(kabutoFlange);

  const kabutoBrow = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.042, 0.12), armorAccentMat);
  kabutoBrow.position.set(0, 0.09, 0.2);
  kabutoBrow.rotation.x = 0.25;
  helmetGroup.add(kabutoBrow);

  // Rare+ Crescent Moon Crest (kuwagata)
  const helmetRareCrest = new THREE.Group();
  helmetRareCrest.visible = false;
  const crest = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.022, 6, 16, Math.PI), goldMat);
  crest.position.set(0, 0.255, 0.21);
  crest.rotation.z = Math.PI;
  crest.rotation.x = -0.22;
  helmetRareCrest.add(crest);
  helmetGroup.add(helmetRareCrest);

  // Epic+ Oni Demon Horns + forehead gem
  const helmetEpicHorns = new THREE.Group();
  helmetEpicHorns.visible = false;
  [-1, 1].forEach((side) => {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.28, 5), armorAccentMat);
    horn.position.set(side * 0.175, 0.28, 0.18);
    horn.rotation.z = side * -0.48;
    horn.rotation.x = 0.28;
    addInkOutline(horn, 1.06);
    helmetEpicHorns.add(horn);
  });
  const browGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.048, 0), amuletMat);
  browGem.position.set(0, 0.16, 0.245);
  helmetEpicHorns.add(browGem);
  helmetGroup.add(helmetEpicHorns);

  // Legendary / Rainbow Imperial Crown Halo!
  const helmetLegendCrown = new THREE.Group();
  helmetLegendCrown.visible = false;
  for (let i = -2; i <= 2; i++) {
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.22 - Math.abs(i) * 0.028, 4), goldMat);
    spike.position.set(i * 0.072, 0.24, 0.22 - Math.abs(i) * 0.015);
    spike.rotation.z = -i * 0.24;
    spike.rotation.x = 0.18;
    helmetLegendCrown.add(spike);
  }
  const crownHalo = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.018, 6, 24), haloMat);
  crownHalo.position.set(0, 0.34, -0.02);
  crownHalo.rotation.x = Math.PI * 0.42;
  helmetLegendCrown.add(crownHalo);
  helmetGroup.add(helmetLegendCrown);

  headGroup.add(helmetGroup);

  // Cranium + sharp tapered anime V-chin jawline
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.205, 16, 14), skinMat);
  cranium.scale.set(0.94, 1.02, 0.96);
  cranium.position.y = 0.02;
  cranium.castShadow = true;
  addInkOutline(cranium, 1.04);
  headGroup.add(cranium);

  const jaw = new THREE.Mesh(new THREE.ConeGeometry(0.158, 0.21, 8), skinMat);
  jaw.rotation.x = Math.PI;
  jaw.scale.set(0.98, 0.95, 0.8);
  jaw.position.set(0, -0.105, 0.045);
  addInkOutline(jaw, 1.04);
  headGroup.add(jaw);

  // Subtle sculpted anime nose
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.05, 4), skinShadowMat);
  nose.rotation.x = Math.PI * 0.44;
  nose.position.set(0, -0.032, 0.202);
  headGroup.add(nose);

  // Subtle confident mouth line
  const mouthMat = new THREE.MeshBasicMaterial({ color: 0x8f5954 });
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.009, 0.008), mouthMat);
  mouth.position.set(0.005, -0.095, 0.184);
  mouth.rotation.z = 0.06;
  headGroup.add(mouth);

  // Ears
  [-0.188, 0.188].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.042, 7, 7), skinShadowMat);
    ear.scale.set(0.5, 1.1, 0.72);
    ear.position.set(ex, -0.015, -0.01);
    headGroup.add(ear);
  });

  // Expressive anime eyes matching the reference (warm dark-brown/amber irises, crisp upper lashes)
  const scleraMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x18131a });
  const irisMat = new THREE.MeshBasicMaterial({ color: 0x4e322a });
  const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  [-0.076, 0.076].forEach((ex) => {
    const yRot = ex < 0 ? -0.18 : 0.18;
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(ex, 0.012, 0.188);
    eyeGroup.rotation.y = yRot;
    headGroup.add(eyeGroup);

    const sclera = new THREE.Mesh(new THREE.PlaneGeometry(0.074, 0.052), scleraMat);
    eyeGroup.add(sclera);

    const upperLash = new THREE.Mesh(new THREE.BoxGeometry(0.084, 0.018, 0.01), pupilMat);
    upperLash.position.set(0, 0.026, 0.004);
    upperLash.rotation.z = ex < 0 ? -0.12 : 0.12;
    eyeGroup.add(upperLash);

    const lowerLash = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.007, 0.008), pupilMat);
    lowerLash.position.set(0, -0.025, 0.004);
    eyeGroup.add(lowerLash);

    const iris = new THREE.Mesh(new THREE.PlaneGeometry(0.044, 0.044), irisMat);
    iris.position.set(0, -0.002, 0.003);
    eyeGroup.add(iris);

    const pupil = new THREE.Mesh(new THREE.PlaneGeometry(0.022, 0.026), pupilMat);
    pupil.position.set(0, 0, 0.005);
    eyeGroup.add(pupil);

    const glint = new THREE.Mesh(new THREE.PlaneGeometry(0.014, 0.014), glintMat);
    glint.position.set(0.012, 0.012, 0.007);
    eyeGroup.add(glint);

    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.014, 0.01), hairMat);
    brow.position.set(0, 0.058, 0.005);
    brow.rotation.z = ex < 0 ? -0.14 : 0.14;
    eyeGroup.add(brow);
  });

  // Short messy spiky charcoal-black anime hair (exact silhouette from user's reference!)
  const hairSpikes = new THREE.Group();
  headGroup.add(hairSpikes);

  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.228, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62),
    hairMat
  );
  hairCap.position.set(0, 0.048, -0.018);
  hairCap.scale.set(1.02, 1.0, 1.06);
  addInkOutline(hairCap, 1.045);
  hairSpikes.add(hairCap);

  // Back nape volume (short tapered spikes, NO ponytail!)
  const backHair = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.155, 0.2, 10), hairMat);
  backHair.position.set(0, -0.04, -0.09);
  backHair.scale.set(1.05, 1, 0.85);
  addInkOutline(backHair, 1.04);
  hairSpikes.add(backHair);

  const spikeGeo = new THREE.ConeGeometry(0.072, 1, 5);
  const spikeConfigs: Array<[number, number, number, number, number, number, number, boolean]> = [
    // Swept-up crown spikes (distinctive messy top silhouette)
    [-0.08, 0.23, -0.04, -0.35, 0.2, 0.42, 0.24, true],
    [0.04, 0.245, -0.02, -0.42, -0.15, -0.18, 0.26, true],
    [0.14, 0.21, -0.05, -0.5, -0.35, -0.55, 0.22, false],
    [-0.17, 0.16, -0.02, -0.25, 0.35, 0.82, 0.22, false],
    // Back angled spikes
    [0, 0.18, -0.19, -1.05, 0, 0, 0.25, true],
    [-0.12, 0.14, -0.18, -0.92, 0.4, 0.38, 0.23, false],
    [0.12, 0.14, -0.18, -0.92, -0.4, -0.38, 0.23, false],
    [0, 0.04, -0.21, -1.35, 0, 0, 0.2, false],
    [-0.1, 0.02, -0.19, -1.25, 0.45, 0.3, 0.18, false],
    [0.1, 0.02, -0.19, -1.25, -0.45, -0.3, 0.18, false],
    // Side jagged locks framing ears & cheeks
    [-0.195, 0.08, 0.02, 0.2, 0.15, 0.92, 0.18, false],
    [0.195, 0.08, 0.02, 0.2, -0.15, -0.92, 0.18, false],
    [-0.175, -0.04, 0.095, Math.PI + 0.14, 0, -0.22, 0.24, false],
    [0.175, -0.04, 0.095, Math.PI + 0.14, 0, 0.22, 0.24, false],
    // Layered forehead bangs sweeping over brow
    [-0.11, 0.11, 0.185, Math.PI - 0.32, 0.18, 0.28, 0.2, true],
    [-0.04, 0.118, 0.205, Math.PI - 0.28, 0.05, 0.1, 0.22, false],
    [0.03, 0.115, 0.205, Math.PI - 0.28, -0.05, -0.12, 0.21, true],
    [0.1, 0.11, 0.188, Math.PI - 0.34, -0.16, -0.26, 0.19, false],
  ];
  spikeConfigs.forEach(([x, y, z, rx, ry, rz, len, hi]) => {
    const spike = new THREE.Mesh(spikeGeo, hi ? hairHighlightMat : hairMat);
    spike.position.set(x, y, z);
    spike.rotation.set(rx, ry, rz);
    spike.scale.set(1.05, len, 0.65);
    addInkOutline(spike, 1.05);
    hairSpikes.add(spike);
  });

  // Hidden dummy ponytailPivot to satisfy HeroRig animation calls cleanly
  const ponytailPivot = new THREE.Group();
  ponytailPivot.visible = false;
  headGroup.add(ponytailPivot);

  // Articulated Arms (short charcoal jacket sleeve + bare smooth skin forearms & armored gauntlets when equipped!)
  const gloveOverlays: Array<{ base: THREE.Group; fins: THREE.Mesh }> = [];
  const makeArm = (side: -1 | 1): { shoulder: THREE.Group; elbow: THREE.Group; handPos: THREE.Vector3 } => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.315, 0.555, 0);

    // Short jacket sleeve cap & bicep tube
    const sleeveCap = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), jacketMat);
    sleeveCap.scale.set(1.0, 0.95, 1.05);
    sleeveCap.position.set(side * 0.01, 0.0, 0);
    sleeveCap.castShadow = true;
    addInkOutline(sleeveCap, 1.04);
    shoulder.add(sleeveCap);

    const shortSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.108, 0.22, 12), jacketMat);
    shortSleeve.position.set(side * 0.02, -0.1, 0);
    shortSleeve.castShadow = true;
    addInkOutline(shortSleeve, 1.04);
    shoulder.add(shortSleeve);

    // Bare upper arm peeking below sleeve
    const upperSkin = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.062, 0.14, 10), skinMat);
    upperSkin.position.set(side * 0.02, -0.25, 0);
    upperSkin.castShadow = true;
    addInkOutline(upperSkin, 1.045);
    shoulder.add(upperSkin);

    // Elbow pivot
    const elbow = new THREE.Group();
    elbow.position.set(side * 0.02, -0.31, 0);
    shoulder.add(elbow);

    const elbowBall = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), skinMat);
    elbow.add(elbowBall);

    // Bare smooth forearm
    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.048, 0.29, 10), skinMat);
    forearm.position.y = -0.145;
    forearm.castShadow = true;
    addInkOutline(forearm, 1.045);
    elbow.add(forearm);

    // Optional equipped armored gauntlet & kote bracer wrapping forearm + hand!
    const gauntletGroup = new THREE.Group();
    gauntletGroup.visible = false;
    const bracer = new THREE.Mesh(new THREE.CylinderGeometry(0.074, 0.066, 0.22, 10), gloveMat);
    bracer.position.y = -0.19;
    addInkOutline(bracer, 1.05);
    gauntletGroup.add(bracer);

    const cuffBand = new THREE.Mesh(new THREE.TorusGeometry(0.073, 0.015, 6, 12), gloveTrimMat);
    cuffBand.rotation.x = Math.PI / 2;
    cuffBand.position.y = -0.095;
    gauntletGroup.add(cuffBand);

    const handGauntlet = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), gloveMat);
    handGauntlet.position.set(0, -0.31, 0.015);
    handGauntlet.scale.set(0.95, 1.15, 1.12);
    addInkOutline(handGauntlet, 1.05);
    gauntletGroup.add(handGauntlet);

    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.2, 4), gloveTrimMat);
    fin.position.set(side * 0.088, -0.17, -0.01);
    fin.rotation.z = side * -0.45;
    fin.visible = false;
    gauntletGroup.add(fin);

    elbow.add(gauntletGroup);
    gloveOverlays.push({ base: gauntletGroup, fins: fin });

    // Hand (bare skin by default)
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.058, 9, 8), skinMat);
    hand.position.set(0, -0.31, 0.015);
    hand.scale.set(0.84, 1.08, 1.04);
    addInkOutline(hand, 1.05);
    elbow.add(hand);

    return { shoulder, elbow, handPos: new THREE.Vector3(0, -0.31, 0.055) };
  };

  const lArm = makeArm(-1);
  const rArm = makeArm(1);
  const leftArm = lArm.shoulder;
  const leftElbow = lArm.elbow;
  const rightArm = rArm.shoulder;
  const rightElbow = rArm.elbow;
  upperBody.add(leftArm);
  upperBody.add(rightArm);

  // Detailed Katana mounted in right hand
  const swordPivot = new THREE.Group();
  swordPivot.position.copy(rArm.handPos);

  const tsuka = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.028, 0.38, 8), jacketTrimMat);
  tsuka.rotation.x = Math.PI / 2;
  tsuka.position.z = -0.14;
  swordPivot.add(tsuka);

  const kashira = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.048, 8), weaponGuardMat);
  kashira.rotation.x = Math.PI / 2;
  kashira.position.z = -0.33;
  swordPivot.add(kashira);

  // Round ornate Tsuba guard (upgrades color/size with weapon rarity!)
  const tsuba = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.026, 12), weaponGuardMat);
  tsuba.rotation.x = Math.PI / 2;
  tsuba.position.z = 0.055;
  addInkOutline(tsuba, 1.08);
  swordPivot.add(tsuba);

  // Ornate wing crossguard visible on Epic / Legendary / Rainbow weapons
  const tsubaWingGroup = new THREE.Group();
  tsubaWingGroup.visible = false;
  [-1, 1].forEach((side) => {
    const wing = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.22, 4), weaponGuardMat);
    wing.position.set(side * 0.13, 0, 0.06);
    wing.rotation.z = side * -Math.PI * 0.5;
    tsubaWingGroup.add(wing);
  });
  swordPivot.add(tsubaWingGroup);

  const habaki = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.068, 0.075), goldMat);
  habaki.position.z = 0.095;
  swordPivot.add(habaki);

  // Curved steel spine + glowing elemental edge
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(0, -0.024);
  bladeShape.lineTo(1.56, -0.012);
  bladeShape.quadraticCurveTo(1.82, 0.014, 1.94, 0.068);
  bladeShape.lineTo(1.56, 0.042);
  bladeShape.lineTo(0, 0.034);
  bladeShape.closePath();

  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.018,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 1,
  });
  bladeGeo.translate(0, 0, -0.009);
  const bladeScaleGroup = new THREE.Group();
  swordPivot.add(bladeScaleGroup);

  const blade = new THREE.Mesh(bladeGeo, bladeMat);
  blade.rotation.y = -Math.PI / 2;
  blade.position.set(0, 0, 0.115);
  blade.castShadow = true;
  addInkOutline(blade, 1.035);
  bladeScaleGroup.add(blade);

  const spine = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.024, 1.5), steelMat);
  spine.position.set(0, 0.026, 0.84);
  bladeScaleGroup.add(spine);

  // Radiant blade energy sheath (visible on Rare / Epic / Legendary / Rainbow weapons!)
  const bladeAura = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.115, 1.85), weaponAuraMat);
  bladeAura.position.set(0, 0.012, 1.02);
  bladeAura.visible = false;
  bladeScaleGroup.add(bladeAura);

  rightElbow.add(swordPivot);

  // Sleek Scabbard (Saya) on left hip
  const sayaGroup = new THREE.Group();
  sayaGroup.position.set(-0.27, 1.0, -0.06);
  sayaGroup.rotation.set(1.18, 0.22, 0.16);
  const saya = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.03, 1.32, 8), jacketTrimMat);
  saya.position.y = -0.35;
  addInkOutline(saya, 1.06);
  sayaGroup.add(saya);
  const kojiri = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.028, 0.09, 8), silverMat);
  kojiri.position.y = -1.01;
  sayaGroup.add(kojiri);
  const sageo = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.015, 6, 10), scarfMat);
  sageo.rotation.x = Math.PI / 2;
  sageo.position.y = 0.08;
  sayaGroup.add(sageo);
  bodyGroup.add(sayaGroup);

  const applyBladeSkin = (skin: BladeSkin) => {
    activeSkin = skin;
    if (!rainbowWeapon) {
      bladeMat.color.set(skin.bladeColor);
      bladeMat.emissive.set(skin.emissive);
      steelMat.emissive.set(skin.emissive);
    }
    scarfMat.color.set(skin.scarfColor);
    scarfMat.emissive.set(skin.emissive);
  };

  const tierOf = (r?: ItemRarity | null): number =>
    r === 'rainbow' ? 5 : r === 'legendary' ? 4 : r === 'epic' ? 3 : r === 'rare' ? 2 : r === 'common' ? 1 : 0;

  const applyEquipmentVisuals: HeroRig['applyEquipmentVisuals'] = (opts) => {
    const hTier = tierOf(opts.helmetRarity);
    const aTier = tierOf(opts.armorRarity);
    const gTier = tierOf(opts.glovesRarity);
    const bTier = tierOf(opts.bootsRarity);
    const wTier = tierOf(opts.weaponRarity);
    const mTier = tierOf(opts.amuletRarity);

    rainbowHelmet = opts.helmetRarity === 'rainbow';
    rainbowArmor = opts.armorRarity === 'rainbow';
    rainbowGloves = opts.glovesRarity === 'rainbow';
    rainbowBoots = opts.bootsRarity === 'rainbow';
    rainbowWeapon = opts.weaponRarity === 'rainbow';
    rainbowAmulet = opts.amuletRarity === 'rainbow';

    // 1. Helmet (Kabuto -> Crescent -> Oni Horns -> Imperial Crown Halo!)
    helmetGroup.visible = hTier > 0;
    helmetRareCrest.visible = hTier >= 2;
    helmetEpicHorns.visible = hTier >= 3;
    helmetLegendCrown.visible = hTier >= 4;
    if (hTier > 0 && opts.helmetHex !== undefined && !rainbowHelmet) {
      helmetMat.color.setHex(opts.helmetHex).multiplyScalar(0.72);
      helmetMat.emissive.setHex(opts.helmetHex);
      helmetMat.emissiveIntensity = hTier >= 4 ? 0.32 : 0.16;
    }

    // 2. Armor (Breastplate + Pauldrons + Tassets + Elite Spikes + Dorsal Halo!)
    armorGroup.visible = aTier > 0;
    armorEliteGroup.visible = aTier >= 3;
    armorHaloGroup.visible = aTier >= 4;
    if (aTier > 0 && opts.armorHex !== undefined && !rainbowArmor) {
      armorPlateMat.color.setHex(opts.armorHex).multiplyScalar(0.68);
      armorPlateMat.emissive.setHex(opts.armorHex);
      armorPlateMat.emissiveIntensity = aTier >= 4 ? 0.34 : 0.16;
      armorAccentMat.color.setHex(aTier >= 4 ? 0xfde047 : opts.armorHex);
      armorAccentMat.emissive.setHex(opts.armorHex);
      armorAccentMat.emissiveIntensity = 0.28;
      jacketTrimMat.emissive.setHex(opts.armorHex);
      jacketTrimMat.emissiveIntensity = 0.26;
      haloMat.color.setHex(opts.armorHex);
    } else if (aTier === 0) {
      jacketTrimMat.emissive.setHex(0x000000);
      jacketTrimMat.emissiveIntensity = 0;
    }

    // 3. Gloves (Armored Kote Bracers + Gauntlet Hands + Energy Fins!)
    gloveOverlays.forEach((g) => {
      g.base.visible = gTier > 0;
      g.fins.visible = gTier >= 3;
    });
    if (gTier > 0 && opts.glovesHex !== undefined && !rainbowGloves) {
      gloveMat.color.setHex(opts.glovesHex).multiplyScalar(0.74);
      gloveMat.emissive.setHex(opts.glovesHex);
      gloveMat.emissiveIntensity = gTier >= 4 ? 0.3 : 0.14;
      gloveTrimMat.color.setHex(gTier >= 4 ? 0xfde047 : opts.glovesHex);
      gloveTrimMat.emissive.setHex(opts.glovesHex);
      gloveTrimMat.emissiveIntensity = 0.28;
    }

    // 4. Boots (Armored Suneate Greaves + Boot Plates + Ankle Wings!)
    bootOverlays.forEach((b) => {
      b.base.visible = bTier > 0;
      b.wings.visible = bTier >= 3;
    });
    if (bTier > 0 && opts.bootsHex !== undefined && !rainbowBoots) {
      bootPlateMat.color.setHex(opts.bootsHex).multiplyScalar(0.7);
      bootPlateMat.emissive.setHex(opts.bootsHex);
      bootPlateMat.emissiveIntensity = bTier >= 4 ? 0.28 : 0.14;
      bootAccentMat.color.setHex(bTier >= 4 ? 0xfde047 : opts.bootsHex);
      bootAccentMat.emissive.setHex(opts.bootsHex);
      bootAccentMat.emissiveIntensity = 0.24;
      shoeBlackMat.emissive.setHex(opts.bootsHex);
      shoeBlackMat.emissiveIntensity = 0.18;
    } else if (bTier === 0) {
      shoeBlackMat.emissive.setHex(0x000000);
      shoeBlackMat.emissiveIntensity = 0;
    }

    // 5. Weapon (Blade Length + Ornate Crossguard Wings + Radiant Energy Aura!)
    const bladeLen = wTier >= 5 ? 1.34 : wTier === 4 ? 1.26 : wTier === 3 ? 1.18 : wTier === 2 ? 1.09 : 1.0;
    const bladeWid = wTier >= 5 ? 1.3 : wTier === 4 ? 1.2 : wTier === 3 ? 1.12 : 1.0;
    bladeScaleGroup.scale.set(bladeWid, bladeWid, bladeLen);
    tsubaWingGroup.visible = wTier >= 3;
    bladeAura.visible = wTier >= 2;
    if (wTier > 0 && opts.weaponHex !== undefined && !rainbowWeapon) {
      weaponGuardMat.color.setHex(wTier >= 4 ? 0xfde047 : opts.weaponHex);
      weaponGuardMat.emissive.setHex(opts.weaponHex);
      weaponGuardMat.emissiveIntensity = 0.35;
      weaponAuraMat.color.setHex(opts.weaponHex);
      weaponAuraMat.opacity = wTier >= 4 ? 0.42 : 0.24;
      bladeMat.color.setHex(opts.weaponHex).lerp(new THREE.Color(0xffffff), 0.32);
      bladeMat.emissive.setHex(opts.weaponHex);
      bladeMat.emissiveIntensity = 0.85;
    } else if (wTier === 0) {
      weaponGuardMat.color.setHex(0xe5e7eb);
      weaponGuardMat.emissive.setHex(0x000000);
      weaponGuardMat.emissiveIntensity = 0;
      bladeMat.color.set(activeSkin.bladeColor);
      bladeMat.emissive.set(activeSkin.emissive);
      bladeMat.emissiveIntensity = 0.68;
    }

    // 6. Amulet (Necklace Chain + Pendant Gem + Orbiting Crystals!)
    amuletGroup.visible = mTier > 0;
    amuletOrbitGroup.visible = mTier >= 3;
    if (mTier > 0 && opts.amuletHex !== undefined && !rainbowAmulet) {
      amuletMat.color.setHex(opts.amuletHex);
      amuletMat.emissive.setHex(opts.amuletHex);
      amuletMat.emissiveIntensity = mTier >= 4 ? 1.25 : 0.9;
    }
  };

  const updateRainbowVisuals = (elapsed: number) => {
    // Rotate decorative halos & orbiting amulet crystals gently
    if (armorHaloGroup.visible) {
      armorHaloGroup.rotation.z = elapsed * 0.6;
    }
    if (amuletOrbitGroup.visible) {
      amuletOrbitGroup.rotation.y = elapsed * 2.1;
    }

    if (
      !rainbowHelmet &&
      !rainbowArmor &&
      !rainbowGloves &&
      !rainbowBoots &&
      !rainbowWeapon &&
      !rainbowAmulet
    ) {
      return;
    }

    const h = (elapsed * 0.28) % 1;
    _rainbowColor.setHSL(h, 0.95, 0.62);
    _rainbowAccent.setHSL((h + 0.33) % 1, 0.95, 0.68);

    if (rainbowHelmet) {
      helmetMat.color.copy(_rainbowColor).multiplyScalar(0.82);
      helmetMat.emissive.copy(_rainbowColor);
      helmetMat.emissiveIntensity = 0.45;
      haloMat.color.copy(_rainbowAccent);
    }
    if (rainbowArmor) {
      armorPlateMat.color.copy(_rainbowColor).multiplyScalar(0.75);
      armorPlateMat.emissive.copy(_rainbowColor);
      armorPlateMat.emissiveIntensity = 0.48;
      armorAccentMat.color.copy(_rainbowAccent);
      armorAccentMat.emissive.copy(_rainbowAccent);
      armorAccentMat.emissiveIntensity = 0.55;
      jacketTrimMat.emissive.copy(_rainbowColor);
      jacketTrimMat.emissiveIntensity = 0.42;
      haloMat.color.copy(_rainbowAccent);
    }
    if (rainbowGloves) {
      gloveMat.color.copy(_rainbowColor).multiplyScalar(0.82);
      gloveMat.emissive.copy(_rainbowColor);
      gloveMat.emissiveIntensity = 0.45;
      gloveTrimMat.color.copy(_rainbowAccent);
      gloveTrimMat.emissive.copy(_rainbowAccent);
      gloveTrimMat.emissiveIntensity = 0.5;
    }
    if (rainbowBoots) {
      bootPlateMat.color.copy(_rainbowColor).multiplyScalar(0.8);
      bootPlateMat.emissive.copy(_rainbowColor);
      bootPlateMat.emissiveIntensity = 0.42;
      bootAccentMat.color.copy(_rainbowAccent);
      bootAccentMat.emissive.copy(_rainbowAccent);
      bootAccentMat.emissiveIntensity = 0.45;
      shoeBlackMat.emissive.copy(_rainbowColor);
      shoeBlackMat.emissiveIntensity = 0.3;
    }
    if (rainbowWeapon) {
      bladeMat.color.copy(_rainbowColor).lerp(new THREE.Color(0xffffff), 0.25);
      bladeMat.emissive.copy(_rainbowColor);
      bladeMat.emissiveIntensity = 1.05;
      weaponGuardMat.color.copy(_rainbowAccent);
      weaponGuardMat.emissive.copy(_rainbowAccent);
      weaponGuardMat.emissiveIntensity = 0.6;
      weaponAuraMat.color.copy(_rainbowColor);
      weaponAuraMat.opacity = 0.46;
      steelMat.emissive.copy(_rainbowAccent);
    }
    if (rainbowAmulet) {
      amuletMat.color.copy(_rainbowColor);
      amuletMat.emissive.copy(_rainbowColor);
      amuletMat.emissiveIntensity = 1.45;
    }
  };

  return {
    root,
    bodyGroup,
    upperBody,
    headGroup,
    ponytailPivot,
    leftArm,
    leftElbow,
    rightArm,
    rightElbow,
    swordPivot,
    bladeMat,
    scarfMat,
    scarfTail1,
    scarfTail2,
    coatBackFlap,
    leftLeg,
    leftKnee,
    rightLeg,
    rightKnee,
    hairSpikes,
    contactShadow,
    applyBladeSkin,
    applyEquipmentVisuals,
    updateRainbowVisuals,
  };
}

export type EnemyKind = 'wisp' | 'tengu' | 'boss';

export interface EnemyVisual {
  root: THREE.Group;
  body: THREE.Group;
  weapon?: THREE.Group;
  leftArm?: THREE.Group;
  rightArm?: THREE.Group;
  leftLeg?: THREE.Group;
  rightLeg?: THREE.Group;
  accentRing?: THREE.Group;
  flashMat: THREE.MeshToonMaterial[];
  baseColors: number[];
  telegraphRing: THREE.Mesh;
  hpBarGroup: THREE.Group;
  hpBarFill: THREE.Mesh;
}

export interface CreaturePalette {
  backHex: number;
  backEmissive?: number;
  bellyHex: number;
  bellyEmissive?: number;
  limbHex: number;
  lureHex: number;
  lureEmissive: number;
  spineHex: number;
  spineEmissive?: number;
  vineHex: number;
  mouthHex: number;
  toothHex: number;
  eyeScleraHex: number;
  clawHex: number;
  spineStyle: 'leaf' | 'ember' | 'crystal' | 'mushroom' | 'thorn';
  lureCount: 1 | 2 | 3;
  scale: number;
  chubby: number;
  armLen: number;
}

const WISP_VARIANTS: CreaturePalette[] = [
  // 1. Classic Moss Frog (exact reference colors!)
  {
    backHex: 0x6ea23c,
    bellyHex: 0xc85e1e,
    limbHex: 0xb84a18,
    lureHex: 0x10f0b4,
    lureEmissive: 0x05b589,
    spineHex: 0xd9e038,
    vineHex: 0x8ea63e,
    mouthHex: 0x451a14,
    toothHex: 0xf4ecd0,
    eyeScleraHex: 0xd9e878,
    clawHex: 0xd9381e,
    spineStyle: 'leaf',
    lureCount: 1,
    scale: 1.0,
    chubby: 1.0,
    armLen: 1.0,
  },
  // 2. Ember Bogling (fiery orange & charred moss)
  {
    backHex: 0x5c2f24,
    backEmissive: 0x2a0a04,
    bellyHex: 0xea580c,
    bellyEmissive: 0x431407,
    limbHex: 0x9a3412,
    lureHex: 0xfbbf24,
    lureEmissive: 0xd97706,
    spineHex: 0xfb923c,
    spineEmissive: 0x9a3412,
    vineHex: 0x92400e,
    mouthHex: 0x3b0f0a,
    toothHex: 0xfff3d1,
    eyeScleraHex: 0xfef08a,
    clawHex: 0xf59e0b,
    spineStyle: 'ember',
    lureCount: 1,
    scale: 0.96,
    chubby: 0.94,
    armLen: 1.08,
  },
  // 3. Frost Dewling (teal-blue & pale mint)
  {
    backHex: 0x2c647e,
    bellyHex: 0x4db6ac,
    limbHex: 0x2e7d8c,
    lureHex: 0x38bdf8,
    lureEmissive: 0x0284c7,
    spineHex: 0xc4b5fd,
    spineEmissive: 0x4c1d95,
    vineHex: 0x5e9aa0,
    mouthHex: 0x162b3d,
    toothHex: 0xe6f6ff,
    eyeScleraHex: 0xbae6fd,
    clawHex: 0x818cf8,
    spineStyle: 'crystal',
    lureCount: 1,
    scale: 1.04,
    chubby: 1.05,
    armLen: 0.96,
  },
];

const TENGU_VARIANTS: CreaturePalette[] = [
  // 4. Shroom Bruiser (purple mossy toadstool brute)
  {
    backHex: 0x4d3c5e,
    bellyHex: 0xbd5b1c,
    limbHex: 0x8c3c24,
    lureHex: 0xe879f9,
    lureEmissive: 0xa21caf,
    spineHex: 0xf472b6,
    spineEmissive: 0x831843,
    vineHex: 0x6b7f3e,
    mouthHex: 0x2c1124,
    toothHex: 0xf7eed4,
    eyeScleraHex: 0xfde047,
    clawHex: 0xc026d3,
    spineStyle: 'mushroom',
    lureCount: 2,
    scale: 1.48,
    chubby: 1.18,
    armLen: 1.12,
  },
  // 5. Amber Bark Brute (golden-olive thorny swamp golem)
  {
    backHex: 0x6b5c28,
    bellyHex: 0xa8381d,
    limbHex: 0x7a3418,
    lureHex: 0x34d399,
    lureEmissive: 0x059669,
    spineHex: 0xfacc15,
    spineEmissive: 0x854d0e,
    vineHex: 0x7a8f2f,
    mouthHex: 0x38120e,
    toothHex: 0xf5ebd0,
    eyeScleraHex: 0xfef08a,
    clawHex: 0xd97706,
    spineStyle: 'thorn',
    lureCount: 2,
    scale: 1.54,
    chubby: 1.24,
    armLen: 1.06,
  },
];

const BOSS_VARIANT: CreaturePalette = {
  // 6. Pelkių Karalius — colossal elder moss frog king!
  backHex: 0x366634,
  backEmissive: 0x0f2410,
  bellyHex: 0xd6541c,
  bellyEmissive: 0x451204,
  limbHex: 0x9c3b16,
  lureHex: 0x18f5c0,
  lureEmissive: 0x059669,
  spineHex: 0xfacc15,
  spineEmissive: 0x92400e,
  vineHex: 0x7a9932,
  mouthHex: 0x2b0b09,
  toothHex: 0xfff7dc,
  eyeScleraHex: 0xfef08a,
  clawHex: 0xf97316,
  spineStyle: 'leaf',
  lureCount: 3,
  scale: 2.38,
  chubby: 1.26,
  armLen: 1.16,
};

let spawnVariantCounter = 0;

export function createEnemyModel(
  kind: EnemyKind,
  toon3: THREE.DataTexture,
  contactShadowTex: THREE.Texture,
  variantIndex?: number
): EnemyVisual {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const flashMat: THREE.MeshToonMaterial[] = [];
  const baseColors: number[] = [];

  const registerMat = (hex: number, emissive = 0x000000, emissiveIntensity = 0) => {
    const m = createToonMat(hex, toon3, { emissive, emissiveIntensity });
    flashMat.push(m);
    baseColors.push(hex);
    return m;
  };

  // Pick a varied creature palette every spawn
  const pal: CreaturePalette =
    kind === 'boss'
      ? BOSS_VARIANT
      : kind === 'tengu'
      ? TENGU_VARIANTS[(variantIndex ?? spawnVariantCounter++) % TENGU_VARIANTS.length]
      : WISP_VARIANTS[(variantIndex ?? spawnVariantCounter++) % WISP_VARIANTS.length];

  const S = pal.scale;

  const shadowScale = kind === 'boss' ? 4.8 : kind === 'tengu' ? 2.5 : 1.7;
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(shadowScale, shadowScale),
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.68,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.025;
  root.add(shadow);

  // Attack telegraph ring on ground
  const ringInner = kind === 'boss' ? 3.7 : kind === 'tengu' ? 2.15 : 1.3;
  const telegraphRing = new THREE.Mesh(
    new THREE.RingGeometry(ringInner * 0.78, ringInner, 32),
    new THREE.MeshBasicMaterial({
      color: pal.lureHex,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  telegraphRing.rotation.x = -Math.PI / 2;
  telegraphRing.position.y = 0.05;
  root.add(telegraphRing);

  // Diegetic 3D health bar above enemy
  const hpBarWidth = kind === 'boss' ? 2.9 : kind === 'tengu' ? 1.4 : 1.0;
  const hpBarY = kind === 'boss' ? 5.9 : kind === 'tengu' ? 3.25 : 2.35;
  const hpBarGroup = new THREE.Group();
  hpBarGroup.position.set(0, hpBarY, 0);
  hpBarGroup.visible = false;

  const hpBg = new THREE.Mesh(
    new THREE.PlaneGeometry(hpBarWidth + 0.08, 0.2),
    new THREE.MeshBasicMaterial({ color: 0x161224, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
  );
  hpBarGroup.add(hpBg);

  const fillGeo = new THREE.PlaneGeometry(hpBarWidth, 0.12);
  fillGeo.translate(hpBarWidth / 2, 0, 0);
  const hpBarFill = new THREE.Mesh(
    fillGeo,
    new THREE.MeshBasicMaterial({ color: kind === 'boss' ? 0xfbbf24 : 0xf43f5e, side: THREE.DoubleSide })
  );
  hpBarFill.position.set(-hpBarWidth / 2, 0, 0.01);
  hpBarGroup.add(hpBarFill);
  root.add(hpBarGroup);

  // Shared materials for this creature variant
  const backMat = registerMat(pal.backHex, pal.backEmissive ?? 0x000000, pal.backEmissive ? 0.28 : 0);
  const bellyMat = registerMat(pal.bellyHex, pal.bellyEmissive ?? 0x000000, pal.bellyEmissive ? 0.24 : 0);
  const limbMat = registerMat(pal.limbHex);
  const spineMat = registerMat(pal.spineHex, pal.spineEmissive ?? 0x000000, pal.spineEmissive ? 0.35 : 0.08);
  const vineMat = registerMat(pal.vineHex);
  const mouthMat = new THREE.MeshBasicMaterial({ color: pal.mouthHex });
  const toothMat = registerMat(pal.toothHex);
  const clawMat = registerMat(pal.clawHex);
  const lureMat = registerMat(pal.lureHex, pal.lureEmissive, 0.78);
  const eyeScleraMat = new THREE.MeshBasicMaterial({ color: pal.eyeScleraHex });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x181312 });

  // Creature sub-group scaled smoothly by variant size
  const rig = new THREE.Group();
  rig.scale.setScalar(S);
  body.add(rig);

  // 1. Hunched pear-shaped two-tone frog body (mossy back dome + warm orange veined belly)
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.56, 16, 14), bellyMat);
  belly.position.set(0, 0.92, -0.02);
  belly.scale.set(0.95 * pal.chubby, 1.04, 1.02);
  belly.castShadow = true;
  addInkOutline(belly, 1.04);
  rig.add(belly);

  const backCarapace = new THREE.Mesh(
    new THREE.SphereGeometry(0.58, 16, 14, 0, Math.PI * 2, 0, Math.PI * 0.62),
    backMat
  );
  backCarapace.position.set(0, 1.02, -0.08);
  backCarapace.rotation.x = -0.35;
  backCarapace.scale.set(0.98 * pal.chubby, 1.12, 1.18);
  backCarapace.castShadow = true;
  addInkOutline(backCarapace, 1.04);
  rig.add(backCarapace);

  // Small tapering rear tail
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.56, 7), backMat);
  tail.position.set(0, 0.68, -0.62);
  tail.rotation.x = -2.25;
  tail.castShadow = true;
  addInkOutline(tail, 1.045);
  rig.add(tail);

  // 2. Massive Frog Head with Underbite Jaw & Chunky Uneven Tusks!
  const upperHead = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 12), backMat);
  upperHead.position.set(0, 1.42, 0.24);
  upperHead.scale.set(1.06 * pal.chubby, 0.86, 1.02);
  upperHead.castShadow = true;
  addInkOutline(upperHead, 1.04);
  rig.add(upperHead);

  // Upper frog lip ridge
  const upperLip = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.08, 8, 14, Math.PI), backMat);
  upperLip.position.set(0, 1.29, 0.42);
  upperLip.rotation.x = Math.PI * 0.52;
  upperLip.rotation.z = Math.PI;
  upperLip.scale.set(1.12, 0.9, 0.8);
  rig.add(upperLip);

  // Dark open mouth cavern
  const mouthCavern = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.22, 0.36), mouthMat);
  mouthCavern.position.set(0, 1.2, 0.45);
  rig.add(mouthCavern);

  // Chunky jutting lower underbite jaw (signature goofy-menacing silhouette!)
  const lowerJaw = new THREE.Mesh(new THREE.SphereGeometry(0.39, 14, 10), backMat);
  lowerJaw.position.set(0, 1.12, 0.42);
  lowerJaw.scale.set(1.08 * pal.chubby, 0.44, 0.92);
  lowerJaw.rotation.x = -0.14;
  lowerJaw.castShadow = true;
  addInkOutline(lowerJaw, 1.045);
  rig.add(lowerJaw);

  // Warm chin underside
  const chin = new THREE.Mesh(new THREE.SphereGeometry(0.33, 12, 8), bellyMat);
  chin.position.set(0, 1.06, 0.38);
  chin.scale.set(1.02 * pal.chubby, 0.36, 0.84);
  rig.add(chin);

  // Uneven chunky ivory tusks/teeth sticking UP from lower jaw
  const toothSpecs: Array<[number, number, number, number, number]> = [
    [-0.26, 1.24, 0.65, 0.068, 0.2],
    [-0.14, 1.21, 0.72, 0.045, 0.12],
    [0.08, 1.215, 0.73, 0.048, 0.13],
    [0.24, 1.25, 0.66, 0.072, 0.22],
  ];
  toothSpecs.forEach(([tx, ty, tz, r, h]) => {
    const tusk = new THREE.Mesh(new THREE.ConeGeometry(r, h, 5), toothMat);
    tusk.position.set(tx * pal.chubby, ty, tz);
    tusk.rotation.z = tx < 0 ? 0.18 : -0.18;
    tusk.rotation.x = 0.2;
    addInkOutline(tusk, 1.05);
    rig.add(tusk);
  });

  // Wide-set bulging frog eyes perched on brow
  [-0.24, 0.24].forEach((ex) => {
    const socket = new THREE.Mesh(new THREE.SphereGeometry(0.145, 10, 8), backMat);
    socket.position.set(ex * pal.chubby, 1.56, 0.44);
    rig.add(socket);

    const eyeball = new THREE.Mesh(new THREE.SphereGeometry(0.108, 10, 8), eyeScleraMat);
    eyeball.position.set(ex * pal.chubby, 1.57, 0.51);
    rig.add(eyeball);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.046, 8, 6), pupilMat);
    pupil.position.set(ex * pal.chubby * 1.03, 1.57, 0.6);
    rig.add(pupil);
  });

  // 3. Glowing Curled Angler-Sprout Lure Antennae (1, 2, or 3-crown!)
  const makeCurledLure = (ox: number, oy: number, oz: number, rotZ: number, lenScale: number) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0.34 * lenScale, 0.04),
      new THREE.Vector3(0, 0.68 * lenScale, 0.18 * lenScale),
      new THREE.Vector3(0, 0.8 * lenScale, 0.42 * lenScale),
      new THREE.Vector3(0, 0.62 * lenScale, 0.52 * lenScale),
      new THREE.Vector3(0, 0.48 * lenScale, 0.38 * lenScale),
    ]);
    const tubeGeo = new THREE.TubeGeometry(curve, 16, 0.048 * lenScale, 7, false);
    const stalk = new THREE.Mesh(tubeGeo, lureMat);
    stalk.position.set(ox, oy, oz);
    stalk.rotation.z = rotZ;
    addInkOutline(stalk, 1.06);
    rig.add(stalk);

    const bulb = new THREE.Mesh(new THREE.OctahedronGeometry(0.095 * lenScale, 1), lureMat);
    bulb.position.set(ox - Math.sin(rotZ) * 0.48 * lenScale, oy + 0.48 * lenScale, oz + 0.38 * lenScale);
    rig.add(bulb);
  };

  if (pal.lureCount === 1) {
    makeCurledLure(0, 1.66, 0.2, 0, 1.0);
  } else if (pal.lureCount === 2) {
    makeCurledLure(-0.18, 1.66, 0.16, 0.28, 0.92);
    makeCurledLure(0.18, 1.66, 0.16, -0.28, 0.92);
  } else {
    makeCurledLure(0, 1.72, 0.24, 0, 1.15);
    makeCurledLure(-0.28, 1.66, 0.14, 0.38, 0.88);
    makeCurledLure(0.28, 1.66, 0.14, -0.38, 0.88);
  }

  // 4. Dorsal Fin Crest running along crown & down the hunched spine (variant shapes!)
  const makeSpineFin = (y: number, z: number, rx: number, sz: number) => {
    let mesh: THREE.Mesh;
    if (pal.spineStyle === 'mushroom') {
      const grp = new THREE.Group();
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.16 * sz, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.58), spineMat);
      grp.add(cap);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.045 * sz, 0.06 * sz, 0.16 * sz, 6), toothMat);
      stem.position.y = -0.06 * sz;
      grp.add(stem);
      grp.position.set(0, y, z);
      grp.rotation.x = rx;
      rig.add(grp);
      return;
    } else if (pal.spineStyle === 'crystal' || pal.spineStyle === 'thorn') {
      mesh = new THREE.Mesh(new THREE.ConeGeometry(0.1 * sz, 0.34 * sz, 5), spineMat);
    } else if (pal.spineStyle === 'ember') {
      mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.13 * sz, 0), spineMat);
      mesh.scale.set(0.45, 1.65, 1.1);
    } else {
      // Classic yellow-green rounded leaf crest!
      mesh = new THREE.Mesh(new THREE.SphereGeometry(0.15 * sz, 8, 6), spineMat);
      mesh.scale.set(0.32, 1.38, 0.88);
    }
    mesh.position.set(0, y, z);
    mesh.rotation.x = rx;
    addInkOutline(mesh, 1.06);
    rig.add(mesh);
  };

  const spinePositions: Array<[number, number, number, number]> = [
    [1.68, -0.04, -0.35, 1.05],
    [1.58, -0.26, -0.68, 1.0],
    [1.42, -0.44, -0.95, 0.94],
    [1.2, -0.56, -1.2, 0.88],
    [0.98, -0.62, -1.45, 0.82],
    [0.78, -0.66, -1.7, 0.72],
  ];
  spinePositions.forEach(([y, z, rx, sz]) => makeSpineFin(y, z, rx, sz));

  // Side crown head-leaves framing face (just like reference image!)
  [-1, 1].forEach((side) => {
    const earLeaf1 = new THREE.Mesh(new THREE.SphereGeometry(0.14, 7, 6), spineMat);
    earLeaf1.scale.set(0.28, 1.65, 0.72);
    earLeaf1.position.set(side * 0.34 * pal.chubby, 1.68, 0.14);
    earLeaf1.rotation.set(0.25, side * 0.3, side * -0.78);
    addInkOutline(earLeaf1, 1.06);
    rig.add(earLeaf1);

    const earLeaf2 = new THREE.Mesh(new THREE.SphereGeometry(0.11, 7, 6), spineMat);
    earLeaf2.scale.set(0.28, 1.45, 0.65);
    earLeaf2.position.set(side * 0.42 * pal.chubby, 1.56, -0.02);
    earLeaf2.rotation.set(-0.2, side * 0.4, side * -1.05);
    rig.add(earLeaf2);

    // Draped hanging moss/vine strands on shoulders
    const vine = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.012, 0.68, 5), vineMat);
    vine.position.set(side * 0.48 * pal.chubby, 0.92, 0.12);
    vine.rotation.z = side * 0.14;
    vine.rotation.x = 0.25;
    rig.add(vine);
  });

  // 5. Long skinny dangling frog arms with splayed claws
  const makeCreatureArm = (side: -1 | 1): THREE.Group => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.52 * pal.chubby, 1.06, 0.08);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.05, 0.42 * pal.armLen, 7), limbMat);
    upper.position.y = -0.2 * pal.armLen;
    upper.rotation.z = side * -0.08;
    upper.castShadow = true;
    addInkOutline(upper, 1.05);
    arm.add(upper);

    const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.42 * pal.armLen, 7), limbMat);
    fore.position.set(side * 0.03, -0.56 * pal.armLen, 0.06);
    fore.rotation.x = -0.22;
    fore.castShadow = true;
    addInkOutline(fore, 1.05);
    arm.add(fore);

    // 3 splayed claws
    [-0.045, 0, 0.045].forEach((cx, ci) => {
      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.13, 4), clawMat);
      claw.position.set(side * 0.03 + cx, -0.78 * pal.armLen, 0.11 + (ci === 1 ? 0.03 : 0));
      claw.rotation.x = Math.PI - 0.35;
      claw.rotation.z = cx * 3;
      arm.add(claw);
    });
    return arm;
  };
  const leftArm = makeCreatureArm(-1);
  const rightArm = makeCreatureArm(1);
  rig.add(leftArm, rightArm);

  // 6. Digitigrade bent frog legs with 3-toed splayed feet
  const makeCreatureLeg = (side: -1 | 1): THREE.Group => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.28 * pal.chubby, 0.62, -0.02);

    // Muscular upper frog thigh
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.085, 0.34, 8), limbMat);
    thigh.position.set(0, -0.14, 0.05);
    thigh.rotation.x = -0.45;
    thigh.castShadow = true;
    addInkOutline(thigh, 1.05);
    leg.add(thigh);

    // Lower bent shin angled back then forward
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.054, 0.32, 7), limbMat);
    shin.position.set(0, -0.4, -0.02);
    shin.rotation.x = 0.5;
    shin.castShadow = true;
    addInkOutline(shin, 1.05);
    leg.add(shin);

    // 3 splayed webbed frog toes
    [-0.08, 0, 0.08].forEach((tx, ti) => {
      const toe = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.24, 5), clawMat);
      toe.position.set(tx, -0.58, 0.14 + (ti === 1 ? 0.04 : 0));
      toe.rotation.x = Math.PI * 0.5;
      toe.rotation.z = -tx * 3.5;
      addInkOutline(toe, 1.05);
      leg.add(toe);
    });
    return leg;
  };
  const leftLeg = makeCreatureLeg(-1);
  const rightLeg = makeCreatureLeg(1);
  rig.add(leftLeg, rightLeg);

  // Subtle orbiting spore ring on Boss & Tengu bruisers
  let accentRing: THREE.Group | undefined;
  if (kind === 'boss' || kind === 'tengu') {
    accentRing = new THREE.Group();
    accentRing.position.set(0, 1.25, -0.12);
    const orbCount = kind === 'boss' ? 6 : 3;
    const rad = kind === 'boss' ? 1.08 : 0.92;
    for (let i = 0; i < orbCount; i++) {
      const a = (i / orbCount) * Math.PI * 2;
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(kind === 'boss' ? 0.1 : 0.07, 0), lureMat);
      orb.position.set(Math.cos(a) * rad, Math.sin(a) * 0.38, Math.sin(a) * 0.45);
      accentRing.add(orb);
    }
    rig.add(accentRing);
  }

  return {
    root,
    body,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    accentRing,
    flashMat,
    baseColors,
    telegraphRing,
    hpBarGroup,
    hpBarFill,
  };
}

export function createToriiGate(toon3: THREE.DataTexture, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const red = createToonMat(0xdc2626, toon3);
  const dark = createToonMat(0x231b2b, toon3);
  const gold = createToonMat(0xf5b942, toon3, { emissive: 0x78350f, emissiveIntensity: 0.2 });

  const pillarGeo = new THREE.CylinderGeometry(0.32, 0.38, 6.2, 8);
  [-2.6, 2.6].forEach((px) => {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.54, 0.65, 8), dark);
    base.position.set(px, 0.32, 0);
    g.add(base);

    const pillar = new THREE.Mesh(pillarGeo, red);
    pillar.position.set(px, 3.4, 0);
    pillar.castShadow = true;
    addInkOutline(pillar, 1.03);
    g.add(pillar);
  });

  // Lower crossbeam (Nuki)
  const nuki = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.42, 0.38), red);
  nuki.position.y = 5.1;
  nuki.castShadow = true;
  addInkOutline(nuki, 1.03);
  g.add(nuki);

  // Upper main beam (Kasagi)
  const kasagi = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.58, 0.72), red);
  kasagi.position.y = 6.35;
  kasagi.castShadow = true;
  addInkOutline(kasagi, 1.03);
  g.add(kasagi);

  const cap = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.28, 0.88), dark);
  cap.position.y = 6.72;
  g.add(cap);

  // Center plaque
  const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.15, 0.22), dark);
  plaque.position.set(0, 5.75, 0.08);
  g.add(plaque);
  const plaqueBorder = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.85, 0.25), gold);
  plaqueBorder.position.set(0, 5.75, 0.09);
  g.add(plaqueBorder);

  g.scale.setScalar(scale);
  return g;
}

export function createStoneLantern(toon3: THREE.DataTexture): THREE.Group {
  const g = new THREE.Group();
  const stone = createToonMat(0xb9b0a6, toon3);
  const darkStone = createToonMat(0x7c7472, toon3);
  const flame = new THREE.MeshBasicMaterial({ color: 0xffd166 });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.62, 0.38, 6), darkStone);
  base.position.y = 0.19;
  g.add(base);

  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 1.35, 6), stone);
  post.position.y = 1.05;
  post.castShadow = true;
  addInkOutline(post, 1.05);
  g.add(post);

  const shelf = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.34, 0.26, 6), darkStone);
  shelf.position.y = 1.82;
  g.add(shelf);

  const firebox = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.44, 6), flame);
  firebox.position.y = 2.15;
  g.add(firebox);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.76, 0.46, 6), stone);
  roof.position.y = 2.55;
  roof.castShadow = true;
  addInkOutline(roof, 1.05);
  g.add(roof);

  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 6), darkStone);
  finial.position.y = 2.86;
  g.add(finial);

  return g;
}

export function createSakuraTree(toon3: THREE.DataTexture, seed: number): THREE.Group {
  const g = new THREE.Group();
  const bark = createToonMat(0x4a3539, toon3);
  const blossomMain = createToonMat(seed % 2 === 0 ? 0xf9a8d4 : 0xfbcfe8, toon3, {
    emissive: 0x9d174d,
    emissiveIntensity: 0.12,
  });
  const blossomLight = createToonMat(0xffe4ec, toon3, {
    emissive: 0xf472b6,
    emissiveIntensity: 0.1,
  });

  // Curved trunk
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(Math.sin(seed) * 0.45, 2.0, Math.cos(seed) * 0.3),
    new THREE.Vector3(Math.sin(seed + 1.2) * 0.9, 4.1, Math.cos(seed + 1.2) * 0.5),
  ]);
  const trunk = new THREE.Mesh(new THREE.TubeGeometry(curve, 8, 0.42, 7, false), bark);
  trunk.castShadow = true;
  addInkOutline(trunk, 1.04);
  g.add(trunk);

  // Branch stub
  const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.28, 2.2, 6), bark);
  branch.position.set(-Math.sin(seed) * 0.5, 3.1, 0.3);
  branch.rotation.z = 0.65 * (seed % 2 === 0 ? 1 : -1);
  g.add(branch);

  // Layered cel-shaded blossom canopy puffs
  const puffs: Array<[number, number, number, number, boolean]> = [
    [0.1, 4.9, 0.0, 2.15, true],
    [-1.4, 4.3, 0.6, 1.55, false],
    [1.35, 4.55, -0.5, 1.6, false],
    [0.3, 5.8, -0.35, 1.45, true],
    [-0.7, 4.9, -1.0, 1.35, false],
  ];
  puffs.forEach(([x, y, z, r, bright]) => {
    const puff = new THREE.Mesh(
      new THREE.IcosahedronGeometry(r, 1),
      bright ? blossomLight : blossomMain
    );
    puff.position.set(x + Math.sin(seed) * 0.3, y, z);
    puff.scale.set(1.18, 0.78, 1.12);
    puff.castShadow = true;
    addInkOutline(puff, 1.035);
    g.add(puff);
  });

  return g;
}

export function createShardPickup(toon3: THREE.DataTexture): THREE.Group {
  const g = new THREE.Group();
  const mat = createToonMat(0xfde68a, toon3, {
    emissive: 0xf59e0b,
    emissiveIntensity: 0.85,
  });
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), mat);
  gem.scale.set(0.75, 1.35, 0.75);
  gem.position.y = 0.55;
  addInkOutline(gem, 1.12);
  g.add(gem);
  return g;
}

export function createLootPickup(
  type: 'weapon' | 'helmet' | 'armor' | 'gloves' | 'boots' | 'amulet' | 'elixir',
  rarityHex: number,
  toon3: THREE.DataTexture
): THREE.Group {
  const g = new THREE.Group();

  // Ground rarity ring
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.42, 0.62, 24),
    new THREE.MeshBasicMaterial({
      color: rarityHex,
      transparent: true,
      opacity: 0.82,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.06;
  g.add(ring);

  // Subtle vertical anime loot light pillar
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.24, 2.5, 10, 1, true),
    new THREE.MeshBasicMaterial({
      color: rarityHex,
      transparent: true,
      opacity: 0.26,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  beam.position.y = 1.25;
  g.add(beam);

  const itemGrp = new THREE.Group();
  itemGrp.position.y = 0.78;
  itemGrp.name = 'lootItem';
  g.add(itemGrp);

  const glowMat = createToonMat(rarityHex, toon3, {
    emissive: rarityHex,
    emissiveIntensity: 0.62,
  });
  const darkMat = createToonMat(0x211b2c, toon3);
  const goldMat = createToonMat(0xf5b942, toon3, {
    emissive: 0x7c4808,
    emissiveIntensity: 0.3,
  });

  if (type === 'weapon') {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.95, 0.045), glowMat);
    blade.position.y = 0.22;
    addInkOutline(blade, 1.12);
    itemGrp.add(blade);
    const guard = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.045, 8), goldMat);
    guard.position.y = -0.24;
    itemGrp.add(guard);
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.32, 6), darkMat);
    hilt.position.y = -0.4;
    addInkOutline(hilt, 1.12);
    itemGrp.add(hilt);
    itemGrp.rotation.z = -0.55;
  } else if (type === 'helmet') {
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.62), glowMat);
    addInkOutline(dome, 1.09);
    itemGrp.add(dome);
    const crest = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.032, 6, 12, Math.PI), goldMat);
    crest.position.set(0, 0.24, 0.16);
    crest.rotation.z = Math.PI;
    itemGrp.add(crest);
  } else if (type === 'armor') {
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.48, 8), glowMat);
    plate.scale.set(1.15, 1, 0.68);
    addInkOutline(plate, 1.09);
    itemGrp.add(plate);
    const pauldronL = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), darkMat);
    pauldronL.position.set(-0.32, 0.14, 0);
    pauldronL.scale.set(0.9, 1.15, 1.1);
    itemGrp.add(pauldronL);
    const pauldronR = pauldronL.clone();
    pauldronR.position.x = 0.32;
    itemGrp.add(pauldronR);
    const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), goldMat);
    crest.position.set(0, 0.06, 0.18);
    itemGrp.add(crest);
  } else if (type === 'gloves') {
    [-0.17, 0.17].forEach((gx) => {
      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.095, 0.34, 8), glowMat);
      cuff.position.set(gx, 0, 0);
      cuff.rotation.z = gx < 0 ? 0.2 : -0.2;
      addInkOutline(cuff, 1.1);
      itemGrp.add(cuff);
      const fist = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), darkMat);
      fist.position.set(gx * 0.9, -0.19, 0);
      itemGrp.add(fist);
    });
  } else if (type === 'boots') {
    [-0.16, 0.16].forEach((bx) => {
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.09, 0.34, 8), glowMat);
      shaft.position.set(bx, 0.05, -0.04);
      addInkOutline(shaft, 1.1);
      itemGrp.add(shaft);
      const sole = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.28), darkMat);
      sole.position.set(bx, -0.16, 0.06);
      itemGrp.add(sole);
    });
  } else if (type === 'amulet') {
    const chain = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.025, 6, 16), goldMat);
    chain.position.y = 0.1;
    itemGrp.add(chain);
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.19, 0), glowMat);
    gem.position.y = -0.14;
    gem.scale.set(0.85, 1.25, 0.65);
    addInkOutline(gem, 1.12);
    itemGrp.add(gem);
  } else {
    const liquidMat = createToonMat(0xf43f5e, toon3, {
      emissive: 0xe11d48,
      emissiveIntensity: 0.72,
    });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8), liquidMat);
    addInkOutline(body, 1.1);
    itemGrp.add(body);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.11, 0.22, 8), glowMat);
    neck.position.y = 0.26;
    itemGrp.add(neck);
    const cork = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.08, 0.09, 8), goldMat);
    cork.position.y = 0.38;
    itemGrp.add(cork);
  }

  return g;
}
