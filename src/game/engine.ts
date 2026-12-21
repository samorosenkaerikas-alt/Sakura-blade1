import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GameAudio } from './audio';
import { buildAnimeShrineWorld, createTreasureChestMesh, WorldHandles } from './environment';
import { createSlashArcGeometry } from './materials';
import {
  formatItemStats,
  generateLootItem,
  getElixirTotalCount,
  getEquippedStats,
  getLootDropChance,
  RARITY_META,
} from './loot';
import {
  createEnemyModel,
  createHeroModel,
  createLootPickup,
  createShardPickup,
  EnemyKind,
  EnemyVisual,
  HeroRig,
} from './models';
import { createGameTextures, GameTextures } from './textures';
import {
  DamageNumber,
  GameMode,
  GamePhase,
  getBladeSkin,
  getCheckpointForWave,
  getFloorForWave,
  getRegionAt,
  HUB_RADIUS,
  HudSnapshot,
  InventoryItem,
  MAX_TOWER_WAVE,
  MinimapBlip,
  PickupToast,
  SaveData,
  WORLD_RADIUS,
  WORLD_REGIONS,
  WORLD_STATIONS,
  WorldRegionId,
  WorldStationDef,
} from './types';

interface EnemyEntity {
  id: number;
  kind: EnemyKind;
  visual: EnemyVisual;
  x: number;
  z: number;
  vx: number;
  vz: number;
  yaw: number;
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;
  attackRange: number;
  attackCooldown: number;
  windupTimer: number;
  windupDuration: number;
  state: 'chase' | 'windup' | 'attack' | 'recover';
  hitFlash: number;
  staggerTimer: number;
  recoilDirX: number;
  recoilDirZ: number;
  walkPhase: number;
  bobPhase: number;
  radius: number;
  homeX?: number;
  homeZ?: number;
  level?: number;
  biomeRegion?: WorldRegionId;
  bossTitle?: string;
}

interface TreasureChestEntity {
  id: number;
  mesh: THREE.Group;
  x: number;
  z: number;
  regionId: WorldRegionId;
  level: number;
  opened: boolean;
  respawnTimer: number;
  openAnim: number;
}

interface PendingRespawn {
  regionId: WorldRegionId;
  kind: EnemyKind;
  homeX: number;
  homeZ: number;
  level: number;
  isFinalBoss: boolean;
  bossTitle?: string;
  timer: number;
}

interface DyingEnemy {
  visual: EnemyVisual;
  kind: EnemyKind;
  x: number;
  z: number;
  vx: number;
  vz: number;
  yaw: number;
  age: number;
  duration: number;
  midBurstDone: boolean;
  tiltDir: number;
}

interface WaveProjectile {
  mesh: THREE.Mesh;
  x: number;
  z: number;
  dirX: number;
  dirZ: number;
  speed: number;
  age: number;
  maxAge: number;
  damage: number;
  halfWidth: number;
  hitIds: Set<number>;
}

interface ShardEntity {
  mesh: THREE.Group;
  x: number;
  z: number;
  y: number;
  vy: number;
  value: number;
  age: number;
}

interface LootDropEntity {
  mesh: THREE.Group;
  item: InventoryItem;
  x: number;
  z: number;
  vx: number;
  vz: number;
  y: number;
  vy: number;
  age: number;
}

interface SlashEffect {
  mesh: THREE.Mesh;
  age: number;
  duration: number;
  spinSpeed: number;
  expandSpeed: number;
}

interface Particle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  life: number;
}

interface Afterimage {
  mesh: THREE.Mesh;
  age: number;
  life: number;
}

const _v3 = new THREE.Vector3();
const _proj = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class SakuraBladeEngine {
  private mountEl: HTMLElement;
  private onHudUpdate: (hud: HudSnapshot) => void;
  private onRunShardsCollected: (amount: number) => void;
  private onLootCollected: (item: InventoryItem) => void;
  private onConsumeElixir: (elixirId: string) => void;
  private onRunEnded: (wave: number, score: number, shards: number) => void;
  private onCheckpointReached: (checkpointWave: number) => void;
  private onVictory: (score: number, shards: number) => void;
  private onPhaseChange: (phase: GamePhase) => void;
  private currentFloorNumber = 1;
  private mode: GameMode = 'openWorld';
  private currentRegionId: WorldRegionId = 'hub';
  private nearbyStation: WorldStationDef | null = null;
  private hubHealAccum = 0;

  private audio = new GameAudio();
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private keyLight!: THREE.DirectionalLight;
  private textures!: GameTextures;
  private world!: WorldHandles;
  private hero!: HeroRig;
  private isSoftwareGl = false;

  private save: SaveData;
  private phase: GamePhase = 'title';
  private disposed = false;
  private frameId = 0;
  private clock = new THREE.Clock();
  private elapsed = 0;
  private hitStop = 0;
  private hudEmitAccum = 0;
  private webglError: string | null = null;

  // Player state
  private px = 0;
  private py = 0;
  private pvy = 0;
  private pz = 4;
  private pyaw = Math.PI;
  private isGrounded = true;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private landingSquash = 0;
  private hp = 100;
  private maxHp = 100;
  private spirit = 50;
  private maxSpirit = 100;
  private invulnTimer = 0;

  // Combat state
  private comboStep = 0;
  private comboCount = 0;
  private comboResetTimer = 0;
  private attackTimer = 0;
  private attackDuration = 0.28;
  private attackSwingDir = 1;
  private dashTimer = 0;
  private dashCooldown = 0;
  private skill2Cooldown = 0;
  private skill3Cooldown = 0;
  private skill4Cooldown = 0;
  private skill5Cooldown = 0;
  private readonly SKILL2_COST = 25;
  private readonly SKILL2_CD = 3.5;
  private readonly SKILL3_COST = 60;
  private readonly SKILL3_CD = 9.0;
  private readonly SKILL4_COST = 35;
  private readonly SKILL4_CD = 5.5;
  private readonly SKILL5_COST = 40;
  private readonly SKILL5_CD = 11.0;
  private skillAnimTimer = 0;
  private skillAnimDuration = 0.4;
  private skillAnimType: 'wave' | 'storm' | null = null;
  private dashDirX = 0;
  private dashDirZ = -1;
  private afterimageAccum = 0;

  // Camera
  private camYaw = 0;
  private camPitch = 0.42;
  private shakeIntensity = 0;
  private isDraggingCam = false;
  private lastDragX = 0;
  private lastDragY = 0;
  private baseFov = 54;

  // Wave & score
  private wave = 1;
  private enemiesTotal = 0;
  private spawnedThisWave = 0;
  private spawnTimer = 0;
  private shardsRun = 0;
  private score = 0;
  private killsRun = 0;
  private waveBanner: string | null = null;
  private waveBannerTimer = 0;
  private nextEntityId = 1;

  // Entities
  private enemies: EnemyEntity[] = [];
  private dyingEnemies: DyingEnemy[] = [];
  private chests: TreasureChestEntity[] = [];
  private pendingRespawns: PendingRespawn[] = [];
  private waveProjectiles: WaveProjectile[] = [];
  private shards: ShardEntity[] = [];
  private lootDrops: LootDropEntity[] = [];
  private recentPickup: PickupToast | null = null;
  private pickupToastTimer = 0;
  private previousPhaseBeforeInv: GamePhase = 'title';
  private slashEffects: SlashEffect[] = [];
  private particles: Particle[] = [];
  private afterimages: Afterimage[] = [];
  private damageNumbers: Array<DamageNumber & { age: number; worldX: number; worldY: number; worldZ: number }> = [];

  // Reusable geometries
  private slashArcGeo!: THREE.BufferGeometry;
  private novaRingGeo!: THREE.RingGeometry;
  private boltGeo!: THREE.CylinderGeometry;
  private boltCoreGeo!: THREE.CylinderGeometry;
  private particleGeo!: THREE.OctahedronGeometry;
  private afterimageGeo!: THREE.CapsuleGeometry;

  // Input
  private keys = new Set<string>();
  private touchMoveX = 0;
  private touchMoveY = 0;

  // Bound event listeners
  private handleResizeBound: () => void;
  private handleKeyDownBound: (e: KeyboardEvent) => void;
  private handleKeyUpBound: (e: KeyboardEvent) => void;
  private handleMouseDownBound: (e: MouseEvent) => void;
  private handleMouseMoveBound: (e: MouseEvent) => void;
  private handleMouseUpBound: () => void;
  private handleContextMenuBound: (e: MouseEvent) => void;
  private handleContextLostBound: (e: Event) => void;
  private handleContextRestoredBound: () => void;

  constructor(options: {
    mountEl: HTMLElement;
    save: SaveData;
    onHudUpdate: (hud: HudSnapshot) => void;
    onRunShardsCollected: (amount: number) => void;
    onLootCollected: (item: InventoryItem) => void;
    onConsumeElixir: (elixirId: string) => void;
    onRunEnded: (wave: number, score: number, shards: number) => void;
    onCheckpointReached: (checkpointWave: number) => void;
    onVictory: (score: number, shards: number) => void;
    onPhaseChange: (phase: GamePhase) => void;
  }) {
    this.mountEl = options.mountEl;
    this.save = options.save;
    this.onHudUpdate = options.onHudUpdate;
    this.onRunShardsCollected = options.onRunShardsCollected;
    this.onLootCollected = options.onLootCollected;
    this.onConsumeElixir = options.onConsumeElixir;
    this.onRunEnded = options.onRunEnded;
    this.onCheckpointReached = options.onCheckpointReached;
    this.onVictory = options.onVictory;
    this.onPhaseChange = options.onPhaseChange;

    this.audio.setSettings(this.save.musicEnabled, this.save.sfxEnabled, this.save.musicTheme);

    this.handleResizeBound = this.handleResize.bind(this);
    this.handleKeyDownBound = this.handleKeyDown.bind(this);
    this.handleKeyUpBound = this.handleKeyUp.bind(this);
    this.handleMouseDownBound = this.handleMouseDown.bind(this);
    this.handleMouseMoveBound = this.handleMouseMove.bind(this);
    this.handleMouseUpBound = this.handleMouseUp.bind(this);
    this.handleContextMenuBound = (e: MouseEvent) => e.preventDefault();
    this.handleContextLostBound = (e: Event) => {
      e.preventDefault();
      this.webglError = 'WebGL vaizdo kontekstas buvo nutrauktas. Paspauskite „Atnaujinti“.';
      this.emitHud();
    };
    this.handleContextRestoredBound = () => {
      this.webglError = null;
      this.emitHud();
    };

    this.initScene();
    this.bindEvents();
    this.emitHud();
    this.clock.start();
    this.tick();
  }

  private initScene(): void {
    this.isSoftwareGl = detectSoftwareWebGL();
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const w = this.mountEl.clientWidth || window.innerWidth;
    const h = this.mountEl.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h);
    this.mountEl.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#d99395');

    // Studio environment reflection via PMREM RoomEnvironment
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(this.baseFov, w / h, 0.2, 320);

    // Warm/cool 3-point sunset anime lighting rig
    const hemi = new THREE.HemisphereLight(0xffd2cc, 0x3b355c, 0.95);
    this.scene.add(hemi);

    this.keyLight = new THREE.DirectionalLight(0xffdfc2, 1.85);
    this.keyLight.position.set(16, 26, -18);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 90;
    this.keyLight.shadow.camera.left = -28;
    this.keyLight.shadow.camera.right = 28;
    this.keyLight.shadow.camera.top = 28;
    this.keyLight.shadow.camera.bottom = -28;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    const rimLight = new THREE.DirectionalLight(0x88b4ff, 0.72);
    rimLight.position.set(-18, 12, 22);
    this.scene.add(rimLight);

    // Procedural textures & environment
    this.textures = createGameTextures(this.renderer);
    this.world = buildAnimeShrineWorld(this.scene, this.textures);
    this.world.setOpenWorldVisible(true);

    // Hero model
    this.hero = createHeroModel(
      this.textures.toon3,
      this.textures.contactShadow,
      getBladeSkin(this.save.selectedBlade)
    );
    this.hero.root.position.set(this.px, 0, this.pz);
    this.applyHeroEquipmentVisuals(this.save);
    this.scene.add(this.hero.root);

    // Reusable FX geometries
    this.slashArcGeo = createSlashArcGeometry(1.15, 3.45, Math.PI * 0.95, 22);
    this.novaRingGeo = new THREE.RingGeometry(0.6, 1.45, 32);
    this.boltGeo = new THREE.CylinderGeometry(0.18, 0.65, 22, 6, 1, true);
    this.boltCoreGeo = new THREE.CylinderGeometry(0.08, 0.25, 22, 5, 1, true);
    this.particleGeo = new THREE.OctahedronGeometry(0.14, 0);
    this.afterimageGeo = new THREE.CapsuleGeometry(0.32, 0.95, 4, 6);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResizeBound);
    window.addEventListener('keydown', this.handleKeyDownBound);
    window.addEventListener('keyup', this.handleKeyUpBound);
    const dom = this.renderer.domElement;
    dom.addEventListener('mousedown', this.handleMouseDownBound);
    window.addEventListener('mousemove', this.handleMouseMoveBound);
    window.addEventListener('mouseup', this.handleMouseUpBound);
    dom.addEventListener('contextmenu', this.handleContextMenuBound);
    dom.addEventListener('webglcontextlost', this.handleContextLostBound);
    dom.addEventListener('webglcontextrestored', this.handleContextRestoredBound);
  }

  private handleResize(): void {
    if (this.disposed) return;
    const w = this.mountEl.clientWidth || window.innerWidth;
    const h = this.mountEl.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  private handleKeyDown(e: KeyboardEvent): void {
    const code = e.code;
    this.keys.add(code);
    if (code === 'Space' || code === 'ArrowUp' || code === 'ArrowDown' || code === 'ArrowLeft' || code === 'ArrowRight') {
      e.preventDefault();
    }
    if (this.phase === 'playing') {
      if (code === 'KeyJ' || code === 'Digit1') this.triggerAttack();
      if (code === 'KeyE' || code === 'Digit2') this.triggerSkill2();
      if (code === 'KeyQ' || code === 'KeyR' || code === 'Digit3') this.triggerSkill3();
      if (code === 'KeyZ' || code === 'Digit4') this.triggerSkill4();
      if (code === 'KeyX' || code === 'Digit5') this.triggerSkill5();
      if (code === 'KeyH') this.useElixir();
      if (code === 'KeyI' || code === 'Tab') {
        e.preventDefault();
        this.openInventory();
      }
      if (code === 'KeyB') {
        e.preventDefault();
        this.openShop();
      }
      if (code === 'KeyG') {
        e.preventDefault();
        this.interactNearbyStation();
      }
      if (code === 'ShiftLeft' || code === 'ShiftRight') this.triggerDash();
      if (code === 'Space') this.triggerJump();
      if (code === 'Escape' || code === 'KeyP') this.togglePause();
    } else if (this.phase === 'inventory' && (code === 'Escape' || code === 'KeyI' || code === 'Tab')) {
      e.preventDefault();
      this.closeInventory();
    } else if (this.phase === 'shop' && (code === 'Escape' || code === 'KeyB')) {
      e.preventDefault();
      this.closeShop();
    } else if (this.phase === 'paused' && (code === 'Escape' || code === 'KeyP')) {
      this.togglePause();
    }
  }

  private handleKeyUp(e: KeyboardEvent): void {
    this.keys.delete(e.code);
  }

  private handleMouseDown(e: MouseEvent): void {
    if (this.phase !== 'playing') return;
    this.audio.unlock();
    if (e.button === 0) {
      this.triggerAttack();
    } else if (e.button === 2 || e.button === 1) {
      this.isDraggingCam = true;
      this.lastDragX = e.clientX;
      this.lastDragY = e.clientY;
    }
  }

  private handleMouseMove(e: MouseEvent): void {
    if (this.phase !== 'playing') return;
    const draggingRightOrMid = (e.buttons & 2) !== 0 || (e.buttons & 4) !== 0;
    if (this.isDraggingCam || draggingRightOrMid) {
      const dx = e.clientX - this.lastDragX;
      const dy = e.clientY - this.lastDragY;
      this.camYaw -= dx * 0.0065;
      this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * 0.004, 0.2, 0.85);
    }
    this.lastDragX = e.clientX;
    this.lastDragY = e.clientY;
  }

  private handleMouseUp(): void {
    this.isDraggingCam = false;
  }

  // --- Public API for React UI ---

  private applyHeroEquipmentVisuals(save: SaveData): void {
    const eq = getEquippedStats(save);
    this.hero.applyEquipmentVisuals({
      weaponRarity: eq.weapon?.rarity ?? null,
      weaponHex: eq.weapon ? RARITY_META[eq.weapon.rarity].hex : undefined,
      helmetRarity: eq.helmet?.rarity ?? null,
      helmetHex: eq.helmet ? RARITY_META[eq.helmet.rarity].hex : undefined,
      armorRarity: eq.armor?.rarity ?? null,
      armorHex: eq.armor ? RARITY_META[eq.armor.rarity].hex : undefined,
      glovesRarity: eq.gloves?.rarity ?? null,
      glovesHex: eq.gloves ? RARITY_META[eq.gloves.rarity].hex : undefined,
      bootsRarity: eq.boots?.rarity ?? null,
      bootsHex: eq.boots ? RARITY_META[eq.boots.rarity].hex : undefined,
      amuletRarity: eq.amulet?.rarity ?? null,
      amuletHex: eq.amulet ? RARITY_META[eq.amulet.rarity].hex : undefined,
    });
  }

  public updateSaveData(nextSave: SaveData): void {
    this.save = nextSave;
    this.audio.setSettings(nextSave.musicEnabled, nextSave.sfxEnabled, nextSave.musicTheme);
    this.hero.applyBladeSkin(getBladeSkin(nextSave.selectedBlade));
    this.applyHeroEquipmentVisuals(nextSave);
    // Apply max HP upgrade + equipped gear bonuses dynamically
    const prevMax = this.maxHp;
    const eq = getEquippedStats(nextSave);
    this.maxHp = 100 + nextSave.upgrades.hpLvl * 25 + eq.hpBonus;
    if (this.maxHp > prevMax) {
      this.hp = Math.min(this.maxHp, this.hp + (this.maxHp - prevMax));
    } else if (this.hp > this.maxHp) {
      this.hp = this.maxHp;
    }
    this.emitHud();
  }

  public unlockAudio(): void {
    this.audio.unlock();
  }

  public startOpenWorld(): void {
    this.audio.unlock();
    this.clearDynamicEntities();
    this.clearOpenWorldEntities();
    this.mode = 'openWorld';
    this.world.setOpenWorldVisible(true);
    this.currentRegionId = 'hub';
    this.currentFloorNumber = 1;
    this.world.applyFloorTheme(1, 1);
    this.nearbyStation = null;
    this.hubHealAccum = 0;

    this.px = 0;
    this.py = 0;
    this.pvy = 0;
    this.isGrounded = true;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.landingSquash = 0;
    this.pz = 4;
    this.pyaw = Math.PI;
    this.camYaw = 0;

    const eq = getEquippedStats(this.save);
    this.maxHp = 100 + this.save.upgrades.hpLvl * 25 + eq.hpBonus;
    this.hp = this.maxHp;
    this.spirit = 60;
    this.comboStep = 0;
    this.comboCount = 0;
    this.comboResetTimer = 0;
    this.attackTimer = 0;
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.skill2Cooldown = 0;
    this.skill3Cooldown = 0;
    this.skill4Cooldown = 0;
    this.skill5Cooldown = 0;
    this.skillAnimTimer = 0;
    this.skillAnimType = null;
    this.invulnTimer = 0;
    this.shardsRun = 0;
    this.score = 0;
    this.killsRun = 0;
    this.damageNumbers = [];
    this.waveBanner = 'Sakuros Kaimelis · Atviras pasaulis';
    this.waveBannerTimer = 2.8;

    this.hero.root.position.set(this.px, 0, this.pz);
    this.hero.root.rotation.y = this.pyaw;

    this.spawnOpenWorldChests();
    this.spawnOpenWorldMonsters();
    this.audio.setMusicMode('calm');
    this.setPhase('playing');
  }

  public startNewGame(startWaveNum = 1): void {
    this.audio.unlock();
    this.clearDynamicEntities();
    this.clearOpenWorldEntities();
    this.mode = 'tower';
    this.world.setOpenWorldVisible(false);
    this.nearbyStation = null;

    const safeStart = Math.max(1, Math.min(MAX_TOWER_WAVE, Math.floor(startWaveNum)));
    this.px = 0;
    this.py = 0;
    this.pvy = 0;
    this.isGrounded = true;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.landingSquash = 0;
    this.pz = 4;
    this.pyaw = Math.PI;
    this.camYaw = 0;
    const eq = getEquippedStats(this.save);
    this.maxHp = 100 + this.save.upgrades.hpLvl * 25 + eq.hpBonus;
    this.hp = this.maxHp;
    this.spirit = 60;
    this.comboStep = 0;
    this.comboCount = 0;
    this.comboResetTimer = 0;
    this.attackTimer = 0;
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.skill2Cooldown = 0;
    this.skill3Cooldown = 0;
    this.skill4Cooldown = 0;
    this.skill5Cooldown = 0;
    this.skillAnimTimer = 0;
    this.skillAnimType = null;
    this.invulnTimer = 0;
    this.wave = safeStart;
    this.currentFloorNumber = 0; // force initial floor theme apply!
    this.shardsRun = 0;
    this.score = 0;
    this.killsRun = 0;
    this.damageNumbers = [];
    this.hero.root.position.set(this.px, 0, this.pz);
    this.hero.root.rotation.y = this.pyaw;

    this.setPhase('playing');
    this.startWave(safeStart);
  }

  public restartCurrentMode(): void {
    if (this.mode === 'openWorld') {
      this.startOpenWorld();
    } else {
      this.startNewGame(this.save.checkpointWave);
    }
  }

  public interactNearbyStation(): void {
    if (this.phase !== 'playing' || this.mode !== 'openWorld' || !this.nearbyStation) return;
    const id = this.nearbyStation.id;
    if (id === 'shop') {
      this.openShop();
    } else if (id === 'upgrades') {
      this.previousPhaseBeforeInv = 'playing';
      this.openUpgrades();
    } else if (id === 'tower') {
      this.startNewGame(this.save.checkpointWave);
    }
  }

  public startNextWave(): void {
    this.audio.unlock();
    // Slight heal between waves
    this.hp = Math.min(this.maxHp, this.hp + Math.round(this.maxHp * 0.22));
    this.wave += 1;
    this.setPhase('playing');
    this.startWave(this.wave);
  }

  public openUpgrades(): void {
    this.audio.unlock();
    this.audio.setMusicMode('calm');
    if (this.phase !== 'upgrades' && this.phase !== 'inventory' && this.phase !== 'shop') {
      this.previousPhaseBeforeInv = this.phase;
    }
    this.setPhase('upgrades');
  }

  public closeUpgrades(): void {
    if (this.mode === 'openWorld' && this.hp > 0 && this.previousPhaseBeforeInv === 'playing') {
      this.setPhase('playing');
      this.audio.setMusicMode(this.currentRegionId === 'hub' ? 'calm' : 'combat');
      return;
    }
    if (this.mode === 'tower' && this.wave > 0 && this.enemies.length === 0 && this.spawnedThisWave > 0 && this.hp > 0) {
      this.setPhase('waveClear');
    } else {
      this.setPhase('title');
    }
  }

  public openInventory(): void {
    if (this.phase === 'inventory') return;
    this.audio.unlock();
    if (this.phase !== 'shop') {
      this.previousPhaseBeforeInv = this.phase;
    }
    this.setPhase('inventory');
  }

  public closeInventory(): void {
    this.restorePreviousOverlayPhase();
  }

  public openShop(): void {
    if (this.phase === 'shop') return;
    this.audio.unlock();
    if (this.phase !== 'inventory') {
      this.previousPhaseBeforeInv = this.phase;
    }
    this.setPhase('shop');
  }

  public closeShop(): void {
    this.restorePreviousOverlayPhase();
  }

  private restorePreviousOverlayPhase(): void {
    if (this.previousPhaseBeforeInv === 'playing') {
      this.setPhase('playing');
      this.audio.setMusicMode(this.isBossAlive() ? 'boss' : 'combat');
    } else if (this.previousPhaseBeforeInv === 'waveClear') {
      this.setPhase('waveClear');
    } else if (this.previousPhaseBeforeInv === 'paused') {
      this.setPhase('paused');
    } else if (this.previousPhaseBeforeInv === 'upgrades') {
      this.setPhase('upgrades');
    } else {
      this.setPhase('title');
    }
  }

  public useElixir(specificId?: string): boolean {
    if (this.phase !== 'playing' && this.phase !== 'inventory' && this.phase !== 'waveClear') {
      return false;
    }
    const elixirs = this.save.inventory.filter((i) => i.type === 'elixir');
    if (elixirs.length === 0) return false;
    const chosen = specificId
      ? elixirs.find((e) => e.id === specificId)
      : [...elixirs].sort((a, b) => (a.healAmount ?? 0) - (b.healAmount ?? 0))[0];
    if (!chosen) return false;
    if (this.hp >= this.maxHp && this.phase === 'playing') return false;

    const heal = chosen.healAmount ?? 50;
    this.hp = Math.min(this.maxHp, this.hp + heal);
    this.onConsumeElixir(chosen.id);
    this.audio.unlock();
    this.audio.playElixirDrink();
    this.spawnBurst(this.px, this.py + 1.1, this.pz, '#34d399', 16);
    this.addDamageNumber(`+${heal} HP`, this.px, this.py + 2.4, this.pz, false, false);
    this.emitHud();
    return true;
  }

  public returnToTitle(): void {
    this.clearDynamicEntities();
    this.clearOpenWorldEntities();
    this.mode = 'openWorld';
    this.world.setOpenWorldVisible(true);
    this.world.applyFloorTheme(1, 1);
    this.nearbyStation = null;
    this.previousPhaseBeforeInv = 'title';
    this.px = 0;
    this.py = 0;
    this.pvy = 0;
    this.isGrounded = true;
    this.pz = 4;
    this.pyaw = Math.PI;
    this.hero.root.position.set(this.px, 0, this.pz);
    this.hero.bodyGroup.position.set(0, 0, 0);
    this.hero.contactShadow.scale.setScalar(1);
    this.hero.root.rotation.y = this.pyaw;
    this.audio.setMusicMode('calm');
    this.setPhase('title');
  }

  public togglePause(): void {
    if (this.phase === 'playing') {
      this.setPhase('paused');
      this.audio.setMusicMode('calm');
    } else if (this.phase === 'paused') {
      this.setPhase('playing');
      this.audio.setMusicMode(this.isBossAlive() ? 'boss' : 'combat');
    }
  }

  public setTouchMove(x: number, y: number): void {
    this.touchMoveX = THREE.MathUtils.clamp(x, -1, 1);
    this.touchMoveY = THREE.MathUtils.clamp(y, -1, 1);
  }

  public playUpgradeChime(): void {
    this.audio.unlock();
    this.audio.playUpgrade();
  }

  public rotateCameraBy(deltaYaw: number): void {
    this.camYaw -= deltaYaw;
  }

  private setPhase(p: GamePhase): void {
    this.phase = p;
    this.onPhaseChange(p);
    this.emitHud();
  }

  // --- Combat Stats from Upgrades ---

  private getBaseDamage(): number {
    const eq = getEquippedStats(this.save);
    return 24 + this.save.upgrades.damageLvl * 8 + eq.damageBonus;
  }

  private getCritChance(): number {
    const eq = getEquippedStats(this.save);
    return Math.min(0.9, 0.16 + this.save.upgrades.critLvl * 0.03 + eq.critBonus);
  }

  private getMagicPowerMult(): number {
    return 1 + this.save.upgrades.magicPowerLvl * 0.12;
  }

  private getMagicCooldownMult(): number {
    return Math.max(0.7, 1 - this.save.upgrades.magicPowerLvl * 0.03);
  }

  private getAttackSpeedMult(): number {
    const eq = getEquippedStats(this.save);
    return 1 + this.save.upgrades.speedLvl * 0.1 + eq.speedBonus * 0.01;
  }

  private getDashCooldownMax(): number {
    return Math.max(0.45, 1.1 - this.save.upgrades.dashLvl * 0.1);
  }

  private getSpiritDamage(): number {
    return Math.round((60 + this.save.upgrades.spiritLvl * 22) * this.getMagicPowerMult());
  }

  private getSpiritRadius(): number {
    return 5.4 + this.save.upgrades.spiritLvl * 0.55;
  }

  // --- Player Actions ---

  public triggerAttack(): void {
    if (this.phase !== 'playing' || this.attackTimer > 0.05 || this.dashTimer > 0.05) return;
    this.audio.unlock();

    const speedMult = this.getAttackSpeedMult();
    this.comboStep = (this.comboStep % 3) + 1;
    this.attackDuration = (this.comboStep === 3 ? 0.34 : 0.25) / speedMult;
    this.attackTimer = this.attackDuration;
    this.comboResetTimer = 0.9;
    this.attackSwingDir = this.comboStep % 2 === 1 ? 1 : -1;

    // Gentle forward lunge toward nearest enemy if close
    const target = this.findNearestEnemy(6.2);
    if (target) {
      const dx = target.x - this.px;
      const dz = target.z - this.pz;
      this.pyaw = Math.atan2(dx, dz);
    }
    const stepForward = this.comboStep === 3 ? 0.72 : 0.42;
    this.moveHeroClamped(Math.sin(this.pyaw) * stepForward, Math.cos(this.pyaw) * stepForward);

    this.audio.playSlash(this.comboStep);
    this.spawnSlashArc(
      this.comboStep === 3 ? 1.38 : 1.0,
      this.comboStep === 3 ? 0 : this.attackSwingDir * 0.38
    );

    // Hit detection in front cone
    const range = this.comboStep === 3 ? 4.4 : 3.7;
    const fx = Math.sin(this.pyaw);
    const fz = Math.cos(this.pyaw);
    const dmgMult = this.comboStep === 3 ? 1.45 : 1.0;

    let hitAny = false;
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      const dx = e.x - this.px;
      const dz = e.z - this.pz;
      const dist = Math.hypot(dx, dz);
      if (dist <= range + e.radius) {
        const dot = (dx * fx + dz * fz) / Math.max(0.001, dist);
        if (dot > -0.15 || dist < 1.6) {
          const isCrit = this.comboStep === 3 || Math.random() < this.getCritChance();
          const dmg = Math.round(this.getBaseDamage() * dmgMult * (isCrit ? 1.5 : 1));
          const staggerDur = this.comboStep === 3 ? 0.34 : 0.2;
          this.damageEnemy(
            e,
            dmg,
            isCrit,
            dx / Math.max(0.1, dist),
            dz / Math.max(0.1, dist),
            this.comboStep === 3 ? 6.2 : 3.8,
            staggerDur,
            this.comboStep === 3
          );
          hitAny = true;
        }
      }
    }

    if (hitAny) {
      this.spirit = Math.min(this.maxSpirit, this.spirit + (this.comboStep === 3 ? 12 : 7));
    }
  }

  public triggerDash(): void {
    if (this.phase !== 'playing' || this.dashCooldown > 0) return;
    this.audio.unlock();

    const moveVec = this.getMoveInputWorld();
    if (moveVec.len > 0.1) {
      this.dashDirX = moveVec.x;
      this.dashDirZ = moveVec.z;
      this.pyaw = Math.atan2(this.dashDirX, this.dashDirZ);
    } else {
      this.dashDirX = Math.sin(this.pyaw);
      this.dashDirZ = Math.cos(this.pyaw);
    }

    this.dashTimer = 0.26;
    this.invulnTimer = 0.38;
    this.dashCooldown = this.getDashCooldownMax();
    this.afterimageAccum = 0;

    // Forward leap arc ("šuolis pirmyn")
    if (this.isGrounded || this.coyoteTimer > 0) {
      this.pvy = Math.max(this.pvy, 7.2);
      this.isGrounded = false;
      this.coyoteTimer = 0;
      this.landingSquash = -0.14;
    }

    this.audio.playDash();
    this.audio.playJump();
    this.spawnBurst(this.px, this.py + 0.9, this.pz, getBladeSkin(this.save.selectedBlade).arcColor, 8);
  }

  public triggerJump(): void {
    if (this.phase !== 'playing') return;
    this.audio.unlock();
    this.jumpBufferTimer = 0.14;
    this.tryExecuteJump();
  }

  private tryExecuteJump(): void {
    if (this.jumpBufferTimer <= 0) return;
    if (this.isGrounded || this.coyoteTimer > 0) {
      this.pvy = 11.4;
      this.isGrounded = false;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      this.landingSquash = -0.18;
      this.audio.playJump();
      this.spawnBurst(this.px, 0.12, this.pz, '#ffe4ec', 7);
    }
  }

  public triggerSpirit(): void {
    this.triggerSkill3();
  }

  public triggerSkill2(): void {
    if (this.phase !== 'playing') return;
    if (this.skill2Cooldown > 0 || this.spirit < this.SKILL2_COST) return;
    this.audio.unlock();

    this.spirit -= this.SKILL2_COST;
    this.skill2Cooldown = this.SKILL2_CD * this.getMagicCooldownMult();
    this.skillAnimType = 'wave';
    this.skillAnimDuration = 0.36;
    this.skillAnimTimer = this.skillAnimDuration;
    this.attackTimer = 0.26;
    this.invulnTimer = Math.max(this.invulnTimer, 0.24);
    this.shakeIntensity = Math.max(this.shakeIntensity, 0.26);
    this.hitStop = 0.025;
    this.audio.playSlash(3);
    this.audio.playSpiritSlash();

    // Auto-face nearest enemy if in generous arc
    const target = this.findNearestEnemy(14);
    if (target) {
      this.pyaw = Math.atan2(target.x - this.px, target.z - this.pz);
    }
    const dirX = Math.sin(this.pyaw);
    const dirZ = Math.cos(this.pyaw);
    this.moveHeroClamped(dirX * 0.55, dirZ * 0.55);

    const skin = getBladeSkin(this.save.selectedBlade);
    const dmg = Math.round(
      (this.getBaseDamage() * 2.4 + this.save.upgrades.spiritLvl * 10) * this.getMagicPowerMult()
    );

    // Close-range sweeping crescent FX around hero
    this.spawnSlashArc(1.55, 0.08);
    this.spawnBurst(this.px + dirX * 1.4, this.py + 1.15, this.pz + dirZ * 1.4, skin.arcColor, 14);

    // Traveling piercing energy crescent wave
    const mat = new THREE.MeshBasicMaterial({
      color: skin.arcColor,
      transparent: true,
      opacity: 0.96,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const waveMesh = new THREE.Mesh(this.slashArcGeo, mat);
    waveMesh.position.set(this.px + dirX * 1.4, this.py + 1.1, this.pz + dirZ * 1.4);
    waveMesh.rotation.y = -this.pyaw + Math.PI / 2;
    waveMesh.scale.set(1.35, 1.45, 1.35);
    this.scene.add(waveMesh);

    this.waveProjectiles.push({
      mesh: waveMesh,
      x: this.px + dirX * 0.9,
      z: this.pz + dirZ * 0.9,
      dirX,
      dirZ,
      speed: 25,
      age: 0,
      maxAge: 0.58,
      damage: dmg,
      halfWidth: 3.1,
      hitIds: new Set<number>(),
    });
  }

  public triggerSkill3(): void {
    if (this.phase !== 'playing') return;
    if (this.skill3Cooldown > 0 || this.spirit < this.SKILL3_COST) return;
    this.audio.unlock();

    this.spirit -= this.SKILL3_COST;
    this.skill3Cooldown = this.SKILL3_CD * this.getMagicCooldownMult();
    this.skillAnimType = 'storm';
    this.skillAnimDuration = 0.62;
    this.skillAnimTimer = this.skillAnimDuration;
    this.invulnTimer = Math.max(this.invulnTimer, 0.95);
    this.shakeIntensity = 0.56;
    this.hitStop = 0.068;

    // Dramatic upward anime leap into Sakura Storm
    this.pvy = Math.max(this.pvy, 7.6);
    this.isGrounded = false;
    this.audio.playSpiritSlash();

    const skin = getBladeSkin(this.save.selectedBlade);
    const fullRadius = this.mode === 'openWorld' ? 21 : this.world.arenaRadius + 3.5;

    // Triple expanding arena-wide shockwave rings
    [0.5, 1.1, 1.8].forEach((height, idx) => {
      const mat = new THREE.MeshBasicMaterial({
        color: idx === 1 ? '#fde047' : skin.arcColor,
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const ring = new THREE.Mesh(this.novaRingGeo, mat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(this.px, height, this.pz);
      this.scene.add(ring);
      this.slashEffects.push({
        mesh: ring,
        age: 0,
        duration: 0.62 + idx * 0.14,
        spinSpeed: idx % 2 === 0 ? 11 : -11,
        expandSpeed: fullRadius * (1.85 + idx * 0.25),
      });
    });

    // Multi-layered spinning vortex slash arcs
    this.spawnSlashArc(2.3, 0.22);
    this.spawnSlashArc(2.6, -0.32);
    this.spawnSlashArc(2.9, 0.0);
    this.spawnBurst(this.px, this.py + 1.4, this.pz, skin.emissive, 34);

    // Hit EVERY living enemy in the entire arena!
    const dmgBase = Math.round(this.getSpiritDamage() * 1.38);
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      const dx = e.x - this.px;
      const dz = e.z - this.pz;
      const dist = Math.hypot(dx, dz);
      if (dist <= fullRadius + e.radius) {
        const kx = dist > 0.05 ? dx / dist : Math.random() - 0.5;
        const kz = dist > 0.05 ? dz / dist : Math.random() - 0.5;

        // Individual sakura burst pillar on every enemy struck
        this.spawnBurst(e.x, e.kind === 'boss' ? 2.4 : 1.3, e.z, skin.arcColor, e.kind === 'boss' ? 18 : 10);
        const pillarMat = new THREE.MeshBasicMaterial({
          color: skin.emissive,
          transparent: true,
          opacity: 0.78,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        const pillar = new THREE.Mesh(this.novaRingGeo, pillarMat);
        pillar.rotation.x = -Math.PI / 2;
        pillar.position.set(e.x, 0.35, e.z);
        this.scene.add(pillar);
        this.slashEffects.push({
          mesh: pillar,
          age: 0,
          duration: 0.45,
          spinSpeed: 9,
          expandSpeed: 5.5,
        });

        this.damageEnemy(e, dmgBase, true, kx, kz, 12.5, 0.85, true);
      }
    }
  }

  public triggerSkill4(): void {
    if (this.phase !== 'playing') return;
    if (this.skill4Cooldown > 0 || this.spirit < this.SKILL4_COST) return;
    this.audio.unlock();

    this.spirit -= this.SKILL4_COST;
    this.skill4Cooldown = this.SKILL4_CD * this.getMagicCooldownMult();
    this.skillAnimType = 'wave';
    this.skillAnimDuration = 0.3;
    this.skillAnimTimer = 0.3;
    this.shakeIntensity = Math.max(this.shakeIntensity, 0.38);
    this.hitStop = 0.04;
    this.audio.playSpiritSlash();
    this.audio.playHit(true);

    const dmg = Math.round((85 + this.save.upgrades.spiritLvl * 26) * this.getMagicPowerMult());

    // Pick up to 4 closest enemies within 19 units
    const candidates = [...this.enemies]
      .map((e) => ({ e, d: Math.hypot(e.x - this.px, e.z - this.pz) }))
      .filter((x) => x.d <= 19)
      .sort((a, b) => a.d - b.d)
      .slice(0, 4);

    if (candidates.length === 0) {
      // Strike dramatically in front of hero if no enemy nearby
      const tx = this.px + Math.sin(this.pyaw) * 6;
      const tz = this.pz + Math.cos(this.pyaw) * 6;
      this.spawnLightningBolt(tx, tz);
      return;
    }

    for (const { e } of candidates) {
      this.spawnLightningBolt(e.x, e.z);
      const dx = e.x - this.px;
      const dz = e.z - this.pz;
      const dist = Math.hypot(dx, dz) || 1;
      this.damageEnemy(e, dmg, true, dx / dist, dz / dist, 7.2, 0.9, true);
    }
  }

  private spawnLightningBolt(x: number, z: number): void {
    const boltMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
    });
    const coreMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 1,
      depthWrite: false,
    });
    const bolt = new THREE.Mesh(this.boltGeo, boltMat);
    bolt.position.set(x, 11, z);
    this.scene.add(bolt);
    this.slashEffects.push({
      mesh: bolt,
      age: 0,
      duration: 0.34,
      spinSpeed: 12,
      expandSpeed: 0.8,
    });

    const core = new THREE.Mesh(this.boltCoreGeo, coreMat);
    core.position.set(x, 11, z);
    this.scene.add(core);
    this.slashEffects.push({
      mesh: core,
      age: 0,
      duration: 0.24,
      spinSpeed: -10,
      expandSpeed: 0.4,
    });

    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.95,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(this.novaRingGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, 0.28, z);
    this.scene.add(ring);
    this.slashEffects.push({
      mesh: ring,
      age: 0,
      duration: 0.42,
      spinSpeed: 8,
      expandSpeed: 8.5,
    });

    this.spawnBurst(x, 1.3, z, '#38bdf8', 14);
    this.spawnBurst(x, 1.1, z, '#fde047', 10);
  }

  public triggerSkill5(): void {
    if (this.phase !== 'playing') return;
    if (this.skill5Cooldown > 0 || this.spirit < this.SKILL5_COST) return;
    this.audio.unlock();

    this.spirit -= this.SKILL5_COST;
    this.skill5Cooldown = this.SKILL5_CD * this.getMagicCooldownMult();
    this.invulnTimer = Math.max(this.invulnTimer, 1.15);
    this.audio.playElixirDrink();
    this.audio.playUpgrade();

    const healPct = Math.min(0.65, 0.3 + this.save.upgrades.magicPowerLvl * 0.03);
    const heal = Math.round(this.maxHp * healPct);
    this.hp = Math.min(this.maxHp, this.hp + heal);
    this.addDamageNumber(`+${heal} HP`, this.px, this.py + 2.5, this.pz, false, false);

    // Expanding emerald-pink sakura healing rings + wind pushback
    [0x34d399, 0xf472b6].forEach((hex, idx) => {
      const mat = new THREE.MeshBasicMaterial({
        color: hex,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const ring = new THREE.Mesh(this.novaRingGeo, mat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(this.px, 0.35 + idx * 0.45, this.pz);
      this.scene.add(ring);
      this.slashEffects.push({
        mesh: ring,
        age: 0,
        duration: 0.65,
        spinSpeed: idx === 0 ? 5 : -5,
        expandSpeed: 10.5 + idx * 2,
      });
    });
    this.spawnBurst(this.px, this.py + 1.1, this.pz, '#34d399', 20);
    this.spawnBurst(this.px, this.py + 1.2, this.pz, '#f9a8d4', 14);

    // Gentle defensive knockback on close monsters
    for (const e of this.enemies) {
      const dx = e.x - this.px;
      const dz = e.z - this.pz;
      const dist = Math.hypot(dx, dz);
      if (dist < 7.5 && dist > 0.05) {
        const push = e.kind === 'boss' ? 4.5 : 10.5;
        e.vx += (dx / dist) * push;
        e.vz += (dz / dist) * push;
        e.staggerTimer = Math.max(e.staggerTimer, 0.35);
      }
    }
  }

  private damageEnemy(
    e: EnemyEntity,
    dmg: number,
    isCrit: boolean,
    knockX: number,
    knockZ: number,
    knockForce = 4.2,
    staggerDuration = 0.22,
    interruptWindup = false
  ): void {
    e.hp -= dmg;
    e.hitFlash = 0.14;
    const kn = e.kind === 'boss' ? knockForce * 0.28 : e.kind === 'tengu' ? knockForce * 0.72 : knockForce;
    e.vx += knockX * kn;
    e.vz += knockZ * kn;
    e.recoilDirX = knockX;
    e.recoilDirZ = knockZ;
    e.staggerTimer = Math.max(
      e.staggerTimer,
      e.kind === 'boss' ? staggerDuration * 0.42 : staggerDuration
    );

    // Interrupt enemy attack windup on heavy hits or non-boss stagger
    if (e.state === 'windup' && (interruptWindup || (e.kind !== 'boss' && isCrit))) {
      e.state = 'chase';
      e.windupTimer = 0;
      e.attackCooldown = Math.max(e.attackCooldown, 0.75);
      (e.visual.telegraphRing.material as THREE.MeshBasicMaterial).opacity = 0;
    }

    // Update diegetic 3D HP bar above enemy
    e.visual.hpBarGroup.visible = e.hp > 0;
    const ratio = Math.max(0.001, e.hp / Math.max(1, e.maxHp));
    e.visual.hpBarFill.scale.x = ratio;

    this.comboCount += 1;
    this.comboResetTimer = 2.8;
    this.score += dmg + (isCrit ? 15 : 0);

    this.audio.playHit(isCrit);
    if (isCrit) {
      this.hitStop = Math.max(this.hitStop, 0.036);
      this.shakeIntensity = Math.max(this.shakeIntensity, 0.24);
    } else {
      this.shakeIntensity = Math.max(this.shakeIntensity, 0.11);
    }

    const skin = getBladeSkin(this.save.selectedBlade);
    this.spawnBurst(e.x, e.kind === 'boss' ? 2.2 : 1.1, e.z, isCrit ? '#fbbf24' : skin.arcColor, isCrit ? 11 : 6);
    this.addDamageNumber(String(dmg), e.x, e.kind === 'boss' ? 4.3 : 2.35, e.z, isCrit, false);

    if (e.hp <= 0) {
      this.killEnemy(e, knockX, knockZ);
    }
  }

  private killEnemy(e: EnemyEntity, knockX = 0, knockZ = 0): void {
    const idx = this.enemies.indexOf(e);
    if (idx < 0) return;
    this.enemies.splice(idx, 1);

    // Restore base colors after death flash & hide UI overlays
    for (let m = 0; m < e.visual.flashMat.length; m++) {
      e.visual.flashMat[m].color.setHex(e.visual.baseColors[m]);
    }
    e.visual.hpBarGroup.visible = false;
    (e.visual.telegraphRing.material as THREE.MeshBasicMaterial).opacity = 0;

    // Move enemy into animated collapse / dissolve list instead of disappearing immediately!
    const launchSpeed = e.kind === 'boss' ? 3.2 : e.kind === 'tengu' ? 5.8 : 7.2;
    this.dyingEnemies.push({
      visual: e.visual,
      kind: e.kind,
      x: e.x,
      z: e.z,
      vx: knockX * launchSpeed + e.vx * 0.4,
      vz: knockZ * launchSpeed + e.vz * 0.4,
      yaw: e.yaw,
      age: 0,
      duration: e.kind === 'boss' ? 1.25 : 0.68,
      midBurstDone: false,
      tiltDir: Math.random() < 0.5 ? -1 : 1,
    });

    this.killsRun += 1;
    if (this.save.upgrades.vampLvl > 0 && this.hp > 0 && this.hp < this.maxHp) {
      const vampHeal = this.save.upgrades.vampLvl * 4;
      this.hp = Math.min(this.maxHp, this.hp + vampHeal);
      this.addDamageNumber(`+${vampHeal}`, this.px, this.py + 2.2, this.pz, false, false);
    }
    const bonus = e.kind === 'boss' ? 350 : e.kind === 'tengu' ? 120 : 60;
    this.score += bonus;

    // Spawn spirit shards
    const count = e.kind === 'boss' ? 8 : e.kind === 'tengu' ? 3 : 1;
    const valuePer = e.kind === 'boss' ? 8 : e.kind === 'tengu' ? 4 : 3;
    for (let i = 0; i < count; i++) {
      const mesh = createShardPickup(this.textures.toon3);
      const a = (i / count) * Math.PI * 2 + Math.random();
      const sp = count > 1 ? 0.8 + Math.random() * 1.4 : 0;
      mesh.position.set(e.x + Math.cos(a) * sp, 0.3, e.z + Math.sin(a) * sp);
      this.scene.add(mesh);
      this.shards.push({
        mesh,
        x: mesh.position.x,
        z: mesh.position.z,
        y: 0.4,
        vy: 3.6 + Math.random() * 1.8,
        value: valuePer,
        age: 0,
      });
    }

    // Drop equipment/elixirs based on Luck stat + equipped amulet luck bonus!
    // Bosses ALWAYS drop Legendary or Rainbow rarity items!
    const eq = getEquippedStats(this.save);
    const luck = this.save.upgrades.luckLvl + eq.luckBonus;
    const lootLevel = this.mode === 'openWorld' ? (e.level ?? 1) : this.wave;
    const isFinalBossDrop =
      (this.mode === 'tower' && this.wave >= MAX_TOWER_WAVE) ||
      (this.mode === 'openWorld' && e.biomeRegion === 'volcano' && e.kind === 'boss');
    const dropChance = getLootDropChance(luck, e.kind);
    const dropCount =
      e.kind === 'boss'
        ? isFinalBossDrop
          ? 3
          : 2
        : Math.random() < dropChance
        ? 1
        : 0;
    for (let i = 0; i < dropCount; i++) {
      const equipPool: Array<'weapon' | 'helmet' | 'armor' | 'gloves' | 'boots' | 'amulet'> = [
        'weapon',
        'helmet',
        'armor',
        'gloves',
        'boots',
        'amulet',
      ];
      const forcedType =
        e.kind === 'boss'
          ? i === 0
            ? equipPool[Math.floor(Math.random() * equipPool.length)]
            : i === 1 && Math.random() < 0.25
            ? 'elixir'
            : equipPool[Math.floor(Math.random() * equipPool.length)]
          : undefined;
      const forcedMinRarity = e.kind === 'boss' && isFinalBossDrop && i === 0 ? 'rainbow' : undefined;
      const item = generateLootItem(lootLevel, luck, e.kind, forcedType, forcedMinRarity);
      const meta = RARITY_META[item.rarity];
      const mesh = createLootPickup(item.type, meta.hex, this.textures.toon3);
      const ang = Math.random() * Math.PI * 2;
      mesh.position.set(e.x, 0.6, e.z);
      this.scene.add(mesh);
      this.lootDrops.push({
        mesh,
        item,
        x: e.x,
        z: e.z,
        vx: Math.cos(ang) * (2.2 + Math.random() * 1.8),
        vz: Math.sin(ang) * (2.2 + Math.random() * 1.8),
        y: 0.55,
        vy: 5.4 + Math.random() * 1.6,
        age: 0,
      });
    }

    this.spawnBurst(e.x, e.kind === 'boss' ? 2.1 : 1.15, e.z, '#f43f5e', e.kind === 'boss' ? 26 : 12);

    if (e.kind === 'boss') {
      this.shakeIntensity = 0.52;
      this.audio.setMusicMode(this.mode === 'openWorld' && this.currentRegionId === 'hub' ? 'calm' : 'combat');
      if (this.mode === 'openWorld' && e.biomeRegion === 'volcano') {
        this.waveBanner = 'Bokšto Valdovas nugalėtas! (+100 šukių)';
        this.waveBannerTimer = 3.8;
        this.shardsRun += 100;
        this.onRunShardsCollected(100);
        this.audio.playWaveClear();
      } else if (this.mode === 'openWorld' && e.bossTitle) {
        this.waveBanner = `${e.bossTitle} nugalėtas!`;
        this.waveBannerTimer = 3.0;
        this.audio.playWaveClear();
      }
    }

    // In Open World, schedule monster respawn instead of ending waves
    if (this.mode === 'openWorld') {
      if (e.biomeRegion && e.homeX !== undefined && e.homeZ !== undefined) {
        this.pendingRespawns.push({
          regionId: e.biomeRegion,
          kind: e.kind,
          homeX: e.homeX,
          homeZ: e.homeZ,
          level: e.level ?? 1,
          isFinalBoss: e.biomeRegion === 'volcano' && e.kind === 'boss',
          bossTitle: e.bossTitle,
          timer: e.kind === 'boss' ? 60 : 22,
        });
      }
      return;
    }

    // Check wave completion / Tower Victory at wave 50!
    if (this.spawnedThisWave >= this.enemiesTotal && this.enemies.length === 0) {
      if (this.wave >= MAX_TOWER_WAVE) {
        this.waveBanner = 'Bokšto Valdovas nugalėtas!';
        this.waveBannerTimer = 3.5;
        this.audio.playWaveClear();
        this.audio.setMusicMode('calm');
        this.onVictory(this.score, this.shardsRun);
        this.setPhase('victory');
        return;
      }
      this.waveBanner = `Banga ${this.wave} įveikta!`;
      this.waveBannerTimer = 2.0;
      this.audio.playWaveClear();
      this.audio.setMusicMode('calm');
      this.setPhase('waveClear');
    }
  }

  private startWave(waveNum: number): void {
    const floor = getFloorForWave(waveNum);
    const cp = getCheckpointForWave(waveNum);
    const floorChanged = floor.floor !== this.currentFloorNumber;
    this.currentFloorNumber = floor.floor;
    if (floorChanged) {
      this.world.applyFloorTheme(floor.floor);
      this.spawnBurst(this.px, 1.4, this.pz, floor.horizonSky, 26);
    }

    // Save checkpoint every 10 waves (10, 20, 30, 40, 50)
    const isCheckpointWave = cp > this.save.checkpointWave;
    if (isCheckpointWave) {
      this.onCheckpointReached(cp);
    }

    const isFinalBossWave = waveNum === MAX_TOWER_WAVE;
    const isBossWave = isFinalBossWave || waveNum % 10 === 0 || waveNum % 5 === 0;
    this.enemiesTotal = isFinalBossWave ? 1 + 4 : isBossWave ? 4 + Math.min(18, waveNum) : 4 + Math.min(26, Math.round(waveNum * 1.4));
    this.spawnedThisWave = 0;
    this.spawnTimer = 0.6;

    if (isFinalBossWave) {
      this.waveBanner = '50 banga · Pagrindinis Bosas: Bokšto Valdovas!';
      this.waveBannerTimer = 4.0;
    } else if (floorChanged && waveNum >= 10) {
      this.waveBanner = `${floor.floor} aukštas: ${floor.name} · Patikros taškas!`;
      this.waveBannerTimer = 3.6;
    } else if (isBossWave) {
      this.waveBanner = `Boso banga ${waveNum} (${floor.name})`;
      this.waveBannerTimer = 2.6;
    } else {
      this.waveBanner = `Banga ${waveNum} · ${floor.floor} aukštas`;
      this.waveBannerTimer = 2.2;
    }

    this.audio.setMusicMode(isBossWave ? 'boss' : 'combat');

    if (isBossWave) {
      this.spawnEnemy('boss', isFinalBossWave);
      this.spawnedThisWave += 1;
      this.audio.playBossSpawn();
    }
  }

  private spawnEnemy(kind: EnemyKind, isFinalBoss = false): void {
    const angle = Math.random() * Math.PI * 2;
    const dist = this.world.arenaRadius - 2.6;
    const x = Math.cos(angle) * dist;
    const z = Math.sin(angle) * dist;

    const visual = createEnemyModel(kind, this.textures.toon3, this.textures.contactShadow);
    if (isFinalBoss) {
      visual.root.scale.setScalar(1.36);
      visual.hpBarGroup.position.y *= 1.05;
    }
    visual.root.position.set(x, 0, z);
    this.scene.add(visual.root);

    const scale = 1 + (this.wave - 1) * 0.14;
    const maxHp = isFinalBoss
      ? Math.round(980 * scale)
      : kind === 'boss'
      ? Math.round(320 * scale)
      : kind === 'tengu'
      ? Math.round(92 * scale)
      : Math.round(46 * scale);
    const speed = isFinalBoss ? 3.55 : kind === 'boss' ? 3.2 : kind === 'tengu' ? 3.6 : 4.5;
    const damage = isFinalBoss
      ? Math.round(36 + this.wave * 1.1)
      : kind === 'boss'
      ? Math.round(20 + this.wave * 1.1)
      : kind === 'tengu'
      ? Math.round(13 + this.wave * 0.8)
      : Math.round(8 + this.wave * 0.6);

    this.enemies.push({
      id: this.nextEntityId++,
      kind,
      visual,
      x,
      z,
      vx: 0,
      vz: 0,
      yaw: Math.atan2(-x, -z),
      hp: maxHp,
      maxHp,
      speed,
      damage,
      attackRange: kind === 'boss' ? 4.0 : kind === 'tengu' ? 2.5 : 1.75,
      attackCooldown: 0.7 + Math.random() * 0.7,
      windupTimer: 0,
      windupDuration: kind === 'boss' ? 0.95 : kind === 'tengu' ? 0.7 : 0.45,
      state: 'chase',
      hitFlash: 0,
      staggerTimer: 0,
      recoilDirX: 0,
      recoilDirZ: 0,
      walkPhase: Math.random() * Math.PI * 2,
      bobPhase: Math.random() * Math.PI * 2,
      radius: kind === 'boss' ? 1.55 : kind === 'tengu' ? 0.85 : 0.65,
    });
  }

  private spawnWorldEnemy(
    kind: EnemyKind,
    x: number,
    z: number,
    level: number,
    biomeRegion: WorldRegionId,
    isFinalBoss = false,
    bossTitle?: string
  ): void {
    const visual = createEnemyModel(kind, this.textures.toon3, this.textures.contactShadow);
    if (isFinalBoss) {
      visual.root.scale.setScalar(1.36);
      visual.hpBarGroup.position.y *= 1.05;
    }
    visual.root.position.set(x, 0, z);
    this.scene.add(visual.root);

    const scale = 1 + (level - 1) * 0.14;
    const maxHp = isFinalBoss
      ? Math.round(980 * scale)
      : kind === 'boss'
      ? Math.round(320 * scale)
      : kind === 'tengu'
      ? Math.round(92 * scale)
      : Math.round(46 * scale);
    const speed = isFinalBoss ? 3.55 : kind === 'boss' ? 3.2 : kind === 'tengu' ? 3.6 : 4.5;
    const damage = isFinalBoss
      ? Math.round(36 + level * 1.1)
      : kind === 'boss'
      ? Math.round(20 + level * 1.1)
      : kind === 'tengu'
      ? Math.round(13 + level * 0.8)
      : Math.round(8 + level * 0.6);

    this.enemies.push({
      id: this.nextEntityId++,
      kind,
      visual,
      x,
      z,
      vx: 0,
      vz: 0,
      yaw: Math.random() * Math.PI * 2,
      hp: maxHp,
      maxHp,
      speed,
      damage,
      attackRange: kind === 'boss' ? 4.0 : kind === 'tengu' ? 2.5 : 1.75,
      attackCooldown: 0.7 + Math.random() * 0.7,
      windupTimer: 0,
      windupDuration: kind === 'boss' ? 0.95 : kind === 'tengu' ? 0.7 : 0.45,
      state: 'chase',
      hitFlash: 0,
      staggerTimer: 0,
      recoilDirX: 0,
      recoilDirZ: 0,
      walkPhase: Math.random() * Math.PI * 2,
      bobPhase: Math.random() * Math.PI * 2,
      radius: kind === 'boss' ? 1.55 : kind === 'tengu' ? 0.85 : 0.65,
      homeX: x,
      homeZ: z,
      level,
      biomeRegion,
      bossTitle,
    });
  }

  private spawnOpenWorldChests(): void {
    const spots: Array<{ x: number; z: number; regionId: WorldRegionId; level: number }> = [
      // Bamboo (N)
      { x: -16, z: -42, regionId: 'bamboo', level: 6 },
      { x: 18, z: -48, regionId: 'bamboo', level: 8 },
      { x: -24, z: -74, regionId: 'bamboo', level: 11 },
      // Golden (E)
      { x: 42, z: -18, regionId: 'golden', level: 15 },
      { x: 74, z: 22, regionId: 'golden', level: 21 },
      // Ice (W)
      { x: -42, z: 18, regionId: 'ice', level: 26 },
      { x: -75, z: -20, regionId: 'ice', level: 32 },
      // Volcano (S)
      { x: -18, z: 42, regionId: 'volcano', level: 38 },
      { x: 20, z: 48, regionId: 'volcano', level: 42 },
      { x: 22, z: 75, regionId: 'volcano', level: 48 },
    ];
    for (const spot of spots) {
      const mesh = createTreasureChestMesh(this.textures.toon3);
      mesh.position.set(spot.x, 0, spot.z);
      mesh.rotation.y = Math.atan2(-spot.x, -spot.z);
      this.scene.add(mesh);
      this.chests.push({
        id: this.nextEntityId++,
        mesh,
        x: spot.x,
        z: spot.z,
        regionId: spot.regionId,
        level: spot.level,
        opened: false,
        respawnTimer: 0,
        openAnim: 0,
      });
    }
  }

  private spawnOpenWorldMonsters(): void {
    const biomes: Array<{
      id: WorldRegionId;
      packs: Array<{ x: number; z: number; kind: EnemyKind; level: number }>;
      boss: { x: number; z: number; level: number; isFinal?: boolean };
    }> = [
      {
        id: 'bamboo',
        packs: [
          { x: -10, z: -34, kind: 'wisp', level: 3 },
          { x: 10, z: -36, kind: 'wisp', level: 4 },
          { x: -18, z: -50, kind: 'tengu', level: 7 },
          { x: 16, z: -54, kind: 'wisp', level: 8 },
        ],
        boss: { x: 0, z: -58, level: 10 },
      },
      {
        id: 'golden',
        packs: [
          { x: 35, z: -10, kind: 'wisp', level: 13 },
          { x: 37, z: 12, kind: 'tengu', level: 15 },
          { x: 52, z: -20, kind: 'tengu', level: 18 },
          { x: 56, z: 22, kind: 'wisp', level: 20 },
        ],
        boss: { x: 58, z: 0, level: 20 },
      },
      {
        id: 'ice',
        packs: [
          { x: -35, z: 10, kind: 'tengu', level: 25 },
          { x: -38, z: -12, kind: 'wisp', level: 26 },
          { x: -52, z: 20, kind: 'tengu', level: 29 },
          { x: -55, z: -22, kind: 'tengu', level: 32 },
        ],
        boss: { x: -58, z: 0, level: 30 },
      },
      {
        id: 'volcano',
        packs: [
          { x: -12, z: 36, kind: 'tengu', level: 37 },
          { x: 12, z: 36, kind: 'tengu', level: 38 },
          { x: -20, z: 54, kind: 'tengu', level: 42 },
          { x: 20, z: 54, kind: 'tengu', level: 44 },
        ],
        boss: { x: 0, z: 58, level: 46, isFinal: true },
      },
    ];

    for (const biome of biomes) {
      const def = WORLD_REGIONS[biome.id];
      for (const p of biome.packs) {
        this.spawnWorldEnemy(p.kind, p.x, p.z, p.level, biome.id);
      }
      this.spawnWorldEnemy(
        'boss',
        biome.boss.x,
        biome.boss.z,
        biome.boss.level,
        biome.id,
        Boolean(biome.boss.isFinal),
        def.bossName
      );
    }
  }

  private spawnSlashArc(scale: number, tiltZ: number): void {
    const skin = getBladeSkin(this.save.selectedBlade);
    const mat = new THREE.MeshBasicMaterial({
      color: skin.arcColor,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(this.slashArcGeo, mat);
    mesh.position.set(this.px, this.py + 1.2, this.pz);
    mesh.rotation.y = -this.pyaw + Math.PI / 2;
    mesh.rotation.z = tiltZ;
    mesh.scale.setScalar(scale * 0.72);
    this.scene.add(mesh);

    this.slashEffects.push({
      mesh,
      age: 0,
      duration: 0.22,
      spinSpeed: this.attackSwingDir * 5.6,
      expandSpeed: scale * 2.4,
    });
  }

  private spawnBurst(x: number, y: number, z: number, color: string, count: number): void {
    const mat = new THREE.MeshBasicMaterial({ color });
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(this.particleGeo, mat);
      mesh.position.set(x, y, z);
      const a = Math.random() * Math.PI * 2;
      const spd = 2.5 + Math.random() * 5.5;
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        vx: Math.cos(a) * spd,
        vy: 2.0 + Math.random() * 4.5,
        vz: Math.sin(a) * spd,
        age: 0,
        life: 0.28 + Math.random() * 0.25,
      });
    }
  }

  private spawnAfterimage(): void {
    const skin = getBladeSkin(this.save.selectedBlade);
    const mat = new THREE.MeshBasicMaterial({
      color: skin.emissive,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(this.afterimageGeo, mat);
    mesh.position.set(this.px, this.py + 1.0, this.pz);
    mesh.rotation.y = this.pyaw;
    this.scene.add(mesh);
    this.afterimages.push({ mesh, age: 0, life: 0.28 });
  }

  private addDamageNumber(
    value: string,
    wx: number,
    wy: number,
    wz: number,
    isCrit: boolean,
    isPlayer: boolean
  ): void {
    this.damageNumbers.push({
      id: this.nextEntityId++,
      value,
      x: 50,
      y: 50,
      worldX: wx + (Math.random() - 0.5) * 0.6,
      worldY: wy,
      worldZ: wz,
      isCrit,
      isPlayer,
      age: 0,
    });
    if (this.damageNumbers.length > 16) {
      this.damageNumbers.shift();
    }
  }

  private findNearestEnemy(maxDist: number): EnemyEntity | null {
    let best: EnemyEntity | null = null;
    let bestD = maxDist;
    for (const e of this.enemies) {
      const d = Math.hypot(e.x - this.px, e.z - this.pz);
      if (d < bestD) {
        bestD = d;
        best = e;
      }
    }
    return best;
  }

  private getMoveInputWorld(): { x: number; z: number; len: number } {
    let ix = this.touchMoveX;
    let iy = this.touchMoveY;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) iy -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) iy += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) ix -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) ix += 1;

    const len = Math.hypot(ix, iy);
    if (len < 0.01) return { x: 0, z: 0, len: 0 };
    const nx = ix / Math.max(1, len);
    const ny = iy / Math.max(1, len);

    const sin = Math.sin(this.camYaw);
    const cos = Math.cos(this.camYaw);
    // Camera-relative movement on XZ plane
    const wx = nx * cos + ny * sin;
    const wz = -nx * sin + ny * cos;
    return { x: wx, z: wz, len: Math.min(1, len) };
  }

  private moveHeroClamped(dx: number, dz: number): void {
    this.px += dx;
    this.pz += dz;
    const dist = Math.hypot(this.px, this.pz);
    const maxR =
      this.mode === 'openWorld' ? this.world.worldRadius - 2.0 : this.world.arenaRadius - 1.25;
    if (dist > maxR) {
      const s = maxR / dist;
      this.px *= s;
      this.pz *= s;
    }
  }

  private isBossAlive(): boolean {
    if (this.mode === 'openWorld') {
      return this.enemies.some(
        (e) => e.kind === 'boss' && Math.hypot(e.x - this.px, e.z - this.pz) < 28
      );
    }
    return this.enemies.some((e) => e.kind === 'boss');
  }

  private clearOpenWorldEntities(): void {
    this.chests.forEach((c) => this.scene.remove(c.mesh));
    this.chests = [];
    this.pendingRespawns = [];
  }

  private clearDynamicEntities(): void {
    this.enemies.forEach((e) => this.scene.remove(e.visual.root));
    this.enemies = [];
    this.dyingEnemies.forEach((d) => this.scene.remove(d.visual.root));
    this.dyingEnemies = [];
    this.waveProjectiles.forEach((w) => {
      this.scene.remove(w.mesh);
      (w.mesh.material as THREE.Material).dispose();
    });
    this.waveProjectiles = [];
    this.shards.forEach((s) => this.scene.remove(s.mesh));
    this.shards = [];
    this.lootDrops.forEach((l) => this.scene.remove(l.mesh));
    this.lootDrops = [];
    this.slashEffects.forEach((fx) => {
      this.scene.remove(fx.mesh);
      (fx.mesh.material as THREE.Material).dispose();
    });
    this.slashEffects = [];
    this.particles.forEach((p) => this.scene.remove(p.mesh));
    this.particles = [];
    this.afterimages.forEach((a) => {
      this.scene.remove(a.mesh);
      (a.mesh.material as THREE.Material).dispose();
    });
    this.afterimages = [];
  }

  // --- Main Loop ---

  private scheduleNextFrame(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(() => this.tick(), 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = requestAnimationFrame(() => this.tick());
    }
  }

  private tick(): void {
    if (this.disposed) return;
    const rawDt = Math.min(0.05, this.clock.getDelta() || 0.016);
    this.elapsed += rawDt;

    // Update falling sakura petals wrapped around the hero
    this.world.update(this.elapsed, rawDt, this.px, this.pz);

    if (this.phase === 'playing') {
      if (this.hitStop > 0) {
        this.hitStop -= rawDt;
      } else {
        this.updateCombat(rawDt);
      }
    } else {
      this.updateIdleHero(rawDt);
    }

    // Animate rainbow rarity gear & floating halos smoothly
    this.hero.updateRainbowVisuals(this.elapsed);

    this.updateEffects(rawDt);
    this.updateCamera(rawDt);

    this.renderer.render(this.scene, this.camera);

    this.hudEmitAccum += rawDt;
    if (this.hudEmitAccum >= 0.06 || this.phase !== 'playing') {
      this.hudEmitAccum = 0;
      this.emitHud();
    }

    this.scheduleNextFrame();
  }

  private updateIdleHero(dt: number): void {
    const t = this.elapsed;
    const h = this.hero;
    h.bodyGroup.position.y = Math.sin(t * 2.2) * 0.03;
    h.bodyGroup.scale.set(1, 1, 1);
    h.bodyGroup.rotation.set(0, 0, 0);
    h.upperBody.rotation.set(0.04 + Math.sin(t * 2.2) * 0.025, 0.22, 0);
    h.headGroup.rotation.set(-0.04, -0.2, 0);
    h.ponytailPivot.rotation.set(0.15 + Math.sin(t * 2.8) * 0.08, 0, Math.cos(t * 2.1) * 0.05);
    h.scarfTail1.rotation.x = 0.22 + Math.sin(t * 3.1) * 0.14;
    h.scarfTail2.rotation.x = 0.34 + Math.cos(t * 2.8) * 0.16;
    h.coatBackFlap.rotation.x = 0.18 + Math.sin(t * 2.6) * 0.06;

    h.leftLeg.rotation.x = THREE.MathUtils.damp(h.leftLeg.rotation.x, -0.1, 8, dt);
    h.leftKnee.rotation.x = THREE.MathUtils.damp(h.leftKnee.rotation.x, 0.12, 8, dt);
    h.rightLeg.rotation.x = THREE.MathUtils.damp(h.rightLeg.rotation.x, 0.12, 8, dt);
    h.rightKnee.rotation.x = THREE.MathUtils.damp(h.rightKnee.rotation.x, 0.14, 8, dt);

    h.leftArm.rotation.set(0.18, 0.2, -0.26);
    h.leftElbow.rotation.set(-0.45, 0, 0);
    h.rightArm.rotation.set(-0.18, 0.28, 0.28);
    h.rightElbow.rotation.set(-0.52, 0, 0);
    h.swordPivot.rotation.set(0.12, 0, -0.18);
    h.contactShadow.scale.setScalar(1);
    (h.contactShadow.material as THREE.MeshBasicMaterial).opacity = 0.72;
  }

  private updateCombat(dt: number): void {
    if (this.waveBannerTimer > 0) {
      this.waveBannerTimer -= dt;
      if (this.waveBannerTimer <= 0) this.waveBanner = null;
    }
    if (this.pickupToastTimer > 0) {
      this.pickupToastTimer -= dt;
      if (this.pickupToastTimer <= 0) this.recentPickup = null;
    }

    // Cooldowns & passive spirit trickle
    this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    this.skill2Cooldown = Math.max(0, this.skill2Cooldown - dt);
    this.skill3Cooldown = Math.max(0, this.skill3Cooldown - dt);
    this.skill4Cooldown = Math.max(0, this.skill4Cooldown - dt);
    this.skill5Cooldown = Math.max(0, this.skill5Cooldown - dt);
    if (this.skillAnimTimer > 0) {
      this.skillAnimTimer = Math.max(0, this.skillAnimTimer - dt);
      if (this.skillAnimTimer <= 0) this.skillAnimType = null;
    }
    this.attackTimer = Math.max(0, this.attackTimer - dt);
    const manaRegen = 2.4 + this.save.upgrades.manaRegenLvl * 0.9;
    this.spirit = Math.min(this.maxSpirit, this.spirit + manaRegen * dt);

    if (this.comboResetTimer > 0) {
      this.comboResetTimer -= dt;
      if (this.comboResetTimer <= 0) {
        this.comboStep = 0;
        this.comboCount = 0;
      }
    }

    if (this.mode === 'openWorld') {
      // Detect biome region and smoothly blend sky/fog/petals
      const nextReg = getRegionAt(this.px, this.pz);
      const regDef = WORLD_REGIONS[nextReg];
      if (nextReg !== this.currentRegionId) {
        this.currentRegionId = nextReg;
        this.waveBanner = `${regDef.name} · ${regDef.subtitle}`;
        this.waveBannerTimer = 2.6;
        this.audio.setMusicMode(
          nextReg === 'hub' ? 'calm' : this.isBossAlive() ? 'boss' : 'combat'
        );
      }
      this.world.applyFloorTheme(regDef.floor, Math.min(1, dt * 1.4));

      // Gentle healing fountain in central safe hub
      const distFromOrigin = Math.hypot(this.px, this.pz);
      if (distFromOrigin < 12.0 && this.hp < this.maxHp) {
        this.hubHealAccum += 14 * dt;
        if (this.hubHealAccum >= 1) {
          const gain = Math.floor(this.hubHealAccum);
          this.hubHealAccum -= gain;
          this.hp = Math.min(this.maxHp, this.hp + gain);
        }
      } else {
        this.hubHealAccum = 0;
      }

      // Detect nearby interactive village station
      let foundStation: WorldStationDef | null = null;
      for (const st of WORLD_STATIONS) {
        if (Math.hypot(this.px - st.x, this.pz - st.z) <= st.radius) {
          foundStation = st;
          break;
        }
      }
      this.nearbyStation = foundStation;

      // Update Treasure Chests (proximity open + respawn)
      for (const ch of this.chests) {
        const lid = ch.mesh.getObjectByName('chestLid');
        const ring = ch.mesh.getObjectByName('chestRing');
        if (ch.opened) {
          ch.openAnim = Math.min(1, ch.openAnim + dt * 4.5);
          if (lid) lid.rotation.x = -Math.PI / 2 - ch.openAnim * 1.45;
          if (ring) ring.visible = false;
          ch.respawnTimer -= dt;
          if (ch.respawnTimer <= 0) {
            ch.opened = false;
            ch.openAnim = 0;
            if (lid) lid.rotation.x = -Math.PI / 2;
            if (ring) ring.visible = true;
            this.spawnBurst(ch.x, 0.8, ch.z, '#fde047', 10);
          }
        } else {
          if (ring) ring.rotation.z += dt * 1.4;
          const distToChest = Math.hypot(this.px - ch.x, this.pz - ch.z);
          if (distToChest < 2.7) {
            ch.opened = true;
            ch.respawnTimer = 55;
            this.audio.playWaveClear();
            this.spawnBurst(ch.x, 1.0, ch.z, '#fde047', 22);

            // Pop shards out
            for (let s = 0; s < 5; s++) {
              const mesh = createShardPickup(this.textures.toon3);
              const ang = (s / 5) * Math.PI * 2 + Math.random();
              mesh.position.set(ch.x + Math.cos(ang) * 0.9, 0.6, ch.z + Math.sin(ang) * 0.9);
              this.scene.add(mesh);
              this.shards.push({
                mesh,
                x: mesh.position.x,
                z: mesh.position.z,
                y: 0.7,
                vy: 4.5 + Math.random() * 1.8,
                value: 6,
                age: 0,
              });
            }

            // Guaranteed high-tier equipment loot!
            const eq = getEquippedStats(this.save);
            const luck = this.save.upgrades.luckLvl + eq.luckBonus;
            const equipPool: Array<'weapon' | 'helmet' | 'armor' | 'gloves' | 'boots' | 'amulet'> = [
              'weapon',
              'helmet',
              'armor',
              'gloves',
              'boots',
              'amulet',
            ];
            const forcedType = equipPool[Math.floor(Math.random() * equipPool.length)];
            const item = generateLootItem(ch.level, luck + 4, 'tengu', forcedType, 'rare');
            const meta = RARITY_META[item.rarity];
            const lMesh = createLootPickup(item.type, meta.hex, this.textures.toon3);
            const ang = Math.random() * Math.PI * 2;
            lMesh.position.set(ch.x, 0.9, ch.z);
            this.scene.add(lMesh);
            this.lootDrops.push({
              mesh: lMesh,
              item,
              x: ch.x,
              z: ch.z,
              vx: Math.cos(ang) * 2.1,
              vz: Math.sin(ang) * 2.1,
              y: 0.95,
              vy: 6.0,
              age: 0,
            });
            this.waveBanner = 'Skrynia atidaryta!';
            this.waveBannerTimer = 1.8;
          }
        }
      }

      // Tick pending monster respawns
      for (let i = this.pendingRespawns.length - 1; i >= 0; i--) {
        const pr = this.pendingRespawns[i];
        pr.timer -= dt;
        if (pr.timer <= 0) {
          this.pendingRespawns.splice(i, 1);
          this.spawnWorldEnemy(
            pr.kind,
            pr.homeX,
            pr.homeZ,
            pr.level,
            pr.regionId,
            pr.isFinalBoss,
            pr.bossTitle
          );
        }
      }
    } else {
      // Tower mode enemy spawning
      if (this.spawnedThisWave < this.enemiesTotal) {
        this.spawnTimer -= dt;
        if (this.spawnTimer <= 0 && this.enemies.length < 10) {
          const isTengu = this.wave >= 2 && Math.random() < Math.min(0.45, 0.18 + this.wave * 0.04);
          this.spawnEnemy(isTengu ? 'tengu' : 'wisp');
          this.spawnedThisWave += 1;
          this.spawnTimer = Math.max(0.55, 1.45 - this.wave * 0.08);
        }
      }
    }

    // Hero movement / dash
    const move = this.getMoveInputWorld();
    let isMoving = false;
    if (this.dashTimer > 0) {
      this.dashTimer -= dt;
      const dashSpeed = 22 + this.save.upgrades.dashLvl * 1.5;
      this.moveHeroClamped(this.dashDirX * dashSpeed * dt, this.dashDirZ * dashSpeed * dt);
      this.afterimageAccum += dt;
      if (this.afterimageAccum >= 0.045) {
        this.afterimageAccum = 0;
        this.spawnAfterimage();
      }
      isMoving = true;
    } else if (move.len > 0.05 && this.attackTimer < 0.16) {
      const eqMove = getEquippedStats(this.save);
      const moveSpeed = 7.8 * (1 + eqMove.speedBonus * 0.008);
      this.moveHeroClamped(move.x * moveSpeed * move.len * dt, move.z * moveSpeed * move.len * dt);
      const targetYaw = Math.atan2(move.x, move.z);
      let diff = targetYaw - this.pyaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.pyaw += diff * Math.min(1, 14 * dt);
      isMoving = true;
    }

    // Jump & gravity physics (Space to jump!)
    this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    if (this.isGrounded) {
      this.coyoteTimer = 0.11;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }
    this.tryExecuteJump();

    const wasGrounded = this.isGrounded;
    if (!this.isGrounded || this.pvy > 0) {
      this.pvy -= 28.5 * dt;
      this.py += this.pvy * dt;
      if (this.py <= 0) {
        this.py = 0;
        this.pvy = 0;
        this.isGrounded = true;
        if (!wasGrounded) {
          this.landingSquash = 0.22;
          this.audio.playLand();
          this.spawnBurst(this.px, 0.1, this.pz, '#e2d9d0', 6);
        }
      }
    }

    // Recover landing/jump squash smoothly
    this.landingSquash = THREE.MathUtils.damp(this.landingSquash, 0, 12, dt);

    // Hero world transform & grounded contact shadow
    const h = this.hero;
    h.root.position.set(this.px, 0, this.pz);
    h.root.rotation.y = this.pyaw;

    const shadowFactor = Math.max(0.42, 1 - this.py * 0.16);
    h.contactShadow.scale.setScalar(shadowFactor);
    (h.contactShadow.material as THREE.MeshBasicMaterial).opacity = 0.72 * shadowFactor;

    const t = this.elapsed;
    const isDashing = this.dashTimer > 0;
    const isAirborne = !this.isGrounded;
    const squashY = 1 - this.landingSquash;
    const squashXZ = 1 + this.landingSquash * 0.55;
    h.bodyGroup.scale.set(squashXZ, squashY, squashXZ);

    // Crisp articulated legs + upper body pose
    if (isDashing) {
      h.bodyGroup.position.y = this.py + 0.08;
      h.upperBody.rotation.x = THREE.MathUtils.damp(h.upperBody.rotation.x, 0.48, 16, dt);
      h.headGroup.rotation.x = THREE.MathUtils.damp(h.headGroup.rotation.x, -0.35, 16, dt);
      h.leftLeg.rotation.x = THREE.MathUtils.damp(h.leftLeg.rotation.x, -0.58, 16, dt);
      h.leftKnee.rotation.x = THREE.MathUtils.damp(h.leftKnee.rotation.x, 0.85, 16, dt);
      h.rightLeg.rotation.x = THREE.MathUtils.damp(h.rightLeg.rotation.x, 0.65, 16, dt);
      h.rightKnee.rotation.x = THREE.MathUtils.damp(h.rightKnee.rotation.x, 0.35, 16, dt);
      h.coatBackFlap.rotation.x = THREE.MathUtils.damp(h.coatBackFlap.rotation.x, 1.05, 14, dt);
    } else if (isAirborne) {
      const rising = this.pvy > 0;
      h.bodyGroup.position.y = this.py;
      h.upperBody.rotation.x = THREE.MathUtils.damp(h.upperBody.rotation.x, rising ? 0.14 : 0.24, 10, dt);
      h.headGroup.rotation.x = THREE.MathUtils.damp(h.headGroup.rotation.x, rising ? -0.14 : 0.08, 10, dt);
      // Dynamic anime jump tuck!
      h.leftLeg.rotation.x = THREE.MathUtils.damp(h.leftLeg.rotation.x, rising ? -0.82 : -0.38, 11, dt);
      h.leftKnee.rotation.x = THREE.MathUtils.damp(h.leftKnee.rotation.x, rising ? 1.18 : 0.62, 11, dt);
      h.rightLeg.rotation.x = THREE.MathUtils.damp(h.rightLeg.rotation.x, rising ? 0.32 : 0.22, 11, dt);
      h.rightKnee.rotation.x = THREE.MathUtils.damp(h.rightKnee.rotation.x, rising ? 0.55 : 0.28, 11, dt);
      h.coatBackFlap.rotation.x = THREE.MathUtils.damp(h.coatBackFlap.rotation.x, rising ? 0.65 : 1.02, 10, dt);
    } else if (isMoving) {
      const runFreq = 13.5;
      const cycle = t * runFreq;
      const stride = Math.sin(cycle);
      h.bodyGroup.position.y = Math.abs(Math.cos(cycle)) * 0.14;
      h.upperBody.rotation.x = THREE.MathUtils.damp(h.upperBody.rotation.x, 0.24, 12, dt);
      h.headGroup.rotation.x = THREE.MathUtils.damp(h.headGroup.rotation.x, -0.18, 12, dt);
      h.leftLeg.rotation.x = stride * 0.85;
      h.leftKnee.rotation.x = Math.max(0.08, -Math.cos(cycle) * 0.95 + 0.32);
      h.rightLeg.rotation.x = -stride * 0.85;
      h.rightKnee.rotation.x = Math.max(0.08, Math.cos(cycle) * 0.95 + 0.32);
      h.coatBackFlap.rotation.x = 0.58 + Math.sin(cycle * 2) * 0.12;
    } else {
      h.bodyGroup.position.y = Math.sin(t * 2.5) * 0.03;
      h.upperBody.rotation.x = THREE.MathUtils.damp(h.upperBody.rotation.x, 0.04, 10, dt);
      h.headGroup.rotation.x = THREE.MathUtils.damp(h.headGroup.rotation.x, -0.04, 10, dt);
      h.leftLeg.rotation.x = THREE.MathUtils.damp(h.leftLeg.rotation.x, -0.1, 10, dt);
      h.leftKnee.rotation.x = THREE.MathUtils.damp(h.leftKnee.rotation.x, 0.12, 10, dt);
      h.rightLeg.rotation.x = THREE.MathUtils.damp(h.rightLeg.rotation.x, 0.12, 10, dt);
      h.rightKnee.rotation.x = THREE.MathUtils.damp(h.rightKnee.rotation.x, 0.14, 10, dt);
      h.coatBackFlap.rotation.x = THREE.MathUtils.damp(h.coatBackFlap.rotation.x, 0.18, 8, dt);
    }

    // Arms & 3 distinct Katana Slash + Skill animations
    if (this.skillAnimTimer > 0 && this.skillAnimType === 'storm') {
      const prog = 1 - this.skillAnimTimer / this.skillAnimDuration;
      h.bodyGroup.rotation.y = prog * Math.PI * 4;
      h.upperBody.rotation.x = 0.25;
      h.rightArm.rotation.set(-1.1, 0.2, 0.95);
      h.rightElbow.rotation.set(-0.2, 0, 0);
      h.leftArm.rotation.set(-1.1, -0.2, -0.95);
      h.leftElbow.rotation.set(-0.2, 0, 0);
      h.swordPivot.rotation.set(-0.6, 0, 0.25);
    } else if (this.skillAnimTimer > 0 && this.skillAnimType === 'wave') {
      const prog = 1 - this.skillAnimTimer / this.skillAnimDuration;
      const eased = 1 - Math.pow(1 - prog, 3);
      const swing = THREE.MathUtils.lerp(1.9, -1.9, eased);
      h.upperBody.rotation.y = THREE.MathUtils.lerp(0.85, -0.85, eased);
      h.upperBody.rotation.x = 0.3;
      h.rightArm.rotation.set(-1.25, swing * 0.55, 0.48);
      h.rightElbow.rotation.set(-0.12, 0, 0);
      h.swordPivot.rotation.set(-0.65, swing * 0.5, 0.12);
      h.leftArm.rotation.set(0.42, -0.25, -0.58);
      h.leftElbow.rotation.set(-0.55, 0, 0);
    } else if (this.attackTimer > 0) {
      const prog = 1 - this.attackTimer / this.attackDuration;
      const eased = 1 - Math.pow(1 - prog, 3);
      if (this.comboStep === 1) {
        // Horizontal wide right-to-left cleave
        const swing = THREE.MathUtils.lerp(1.45, -1.65, eased);
        h.upperBody.rotation.y = THREE.MathUtils.lerp(0.55, -0.68, eased);
        h.rightArm.rotation.set(-1.15, swing * 0.55, 0.45);
        h.rightElbow.rotation.set(-0.28, 0, 0);
        h.swordPivot.rotation.set(-0.55, swing * 0.45, 0.15);
        h.leftArm.rotation.set(0.35, -0.25, -0.45);
        h.leftElbow.rotation.set(-0.6, 0, 0);
      } else if (this.comboStep === 2) {
        // Rising diagonal left-to-right slash
        const swing = THREE.MathUtils.lerp(-1.55, 1.5, eased);
        h.upperBody.rotation.y = THREE.MathUtils.lerp(-0.62, 0.65, eased);
        h.rightArm.rotation.set(THREE.MathUtils.lerp(-0.35, -1.85, eased), swing * 0.45, -0.35);
        h.rightElbow.rotation.set(-0.2, 0, 0);
        h.swordPivot.rotation.set(-0.4, swing * 0.35, -0.35);
        h.leftArm.rotation.set(-0.35, 0.2, -0.55);
        h.leftElbow.rotation.set(-0.75, 0, 0);
      } else {
        // Spinning overhead finisher!
        h.bodyGroup.rotation.y = eased * Math.PI * 2;
        h.upperBody.rotation.y = 0.25;
        h.rightArm.rotation.set(THREE.MathUtils.lerp(-2.45, -0.65, eased), 0.25, 0.2);
        h.rightElbow.rotation.set(-0.15, 0, 0);
        h.swordPivot.rotation.set(-0.35, 0, 0);
        h.leftArm.rotation.set(0.4, -0.2, -0.75);
        h.leftElbow.rotation.set(-0.5, 0, 0);
      }
    } else {
      h.bodyGroup.rotation.y = THREE.MathUtils.damp(h.bodyGroup.rotation.y, 0, 12, dt);
      h.upperBody.rotation.y = THREE.MathUtils.damp(h.upperBody.rotation.y, isMoving ? 0 : 0.22, 10, dt);

      if (isAirborne) {
        h.leftArm.rotation.set(-0.65, 0, -0.68);
        h.leftElbow.rotation.set(-0.55, 0, 0);
        h.rightArm.rotation.set(-0.35, 0.25, 0.58);
        h.rightElbow.rotation.set(-0.55, 0, 0);
        h.swordPivot.rotation.set(0.18, 0, -0.2);
      } else if (isMoving || isDashing) {
        const swing = isDashing ? -0.45 : Math.sin(t * 13.5) * 0.65;
        h.leftArm.rotation.x = THREE.MathUtils.damp(h.leftArm.rotation.x, -swing, 12, dt);
        h.leftArm.rotation.z = THREE.MathUtils.damp(h.leftArm.rotation.z, -0.32, 12, dt);
        h.leftElbow.rotation.x = THREE.MathUtils.damp(h.leftElbow.rotation.x, -0.85, 12, dt);
        h.rightArm.rotation.x = THREE.MathUtils.damp(h.rightArm.rotation.x, 0.42 + swing * 0.3, 12, dt);
        h.rightArm.rotation.y = THREE.MathUtils.damp(h.rightArm.rotation.y, 0.25, 12, dt);
        h.rightArm.rotation.z = THREE.MathUtils.damp(h.rightArm.rotation.z, 0.38, 12, dt);
        h.rightElbow.rotation.x = THREE.MathUtils.damp(h.rightElbow.rotation.x, -0.42, 12, dt);
        h.swordPivot.rotation.set(0.55, 0, -0.22);
      } else {
        h.leftArm.rotation.set(
          THREE.MathUtils.damp(h.leftArm.rotation.x, 0.18, 10, dt),
          THREE.MathUtils.damp(h.leftArm.rotation.y, 0.2, 10, dt),
          THREE.MathUtils.damp(h.leftArm.rotation.z, -0.26, 10, dt)
        );
        h.leftElbow.rotation.x = THREE.MathUtils.damp(h.leftElbow.rotation.x, -0.45, 10, dt);
        h.rightArm.rotation.set(
          THREE.MathUtils.damp(h.rightArm.rotation.x, -0.18, 10, dt),
          THREE.MathUtils.damp(h.rightArm.rotation.y, 0.28, 10, dt),
          THREE.MathUtils.damp(h.rightArm.rotation.z, 0.28, 10, dt)
        );
        h.rightElbow.rotation.x = THREE.MathUtils.damp(h.rightElbow.rotation.x, -0.52, 10, dt);
        h.swordPivot.rotation.set(0.12, 0, -0.18);
      }
    }

    // Dynamic scarf & ponytail wind reaction
    const trail = isDashing ? 1.25 : isAirborne ? 0.72 + Math.max(-0.3, -this.pvy * 0.05) : isMoving ? 0.85 : 0.22;
    h.scarfTail1.rotation.x = THREE.MathUtils.damp(h.scarfTail1.rotation.x, trail + Math.sin(t * 14) * (isMoving ? 0.16 : 0.08), 10, dt);
    h.scarfTail2.rotation.x = THREE.MathUtils.damp(h.scarfTail2.rotation.x, trail + 0.1 + Math.cos(t * 13) * (isMoving ? 0.18 : 0.09), 10, dt);
    h.ponytailPivot.rotation.x = THREE.MathUtils.damp(h.ponytailPivot.rotation.x, (isMoving || isDashing ? 0.52 : 0.15) + Math.sin(t * 12) * 0.08 + (isAirborne ? -this.pvy * 0.04 : 0), 10, dt);

    // Enemies update
    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      const dx = this.px - e.x;
      const dz = this.pz - e.z;
      const dist = Math.hypot(dx, dz) || 0.001;
      const nx = dx / dist;
      const nz = dz / dist;

      // Hit flash feedback
      if (e.hitFlash > 0) {
        e.hitFlash -= dt;
        for (let m = 0; m < e.visual.flashMat.length; m++) {
          e.visual.flashMat[m].color.setHex(e.hitFlash > 0 ? 0xffffff : e.visual.baseColors[m]);
        }
      }

      // Apply knockback damping
      e.x += e.vx * dt;
      e.z += e.vz * dt;
      e.vx *= Math.exp(-8 * dt);
      e.vz *= Math.exp(-8 * dt);

      e.attackCooldown = Math.max(0, e.attackCooldown - dt);
      const ringMat = e.visual.telegraphRing.material as THREE.MeshBasicMaterial;
      let isMovingEnemy = false;

      if (e.staggerTimer > 0) {
        e.staggerTimer = Math.max(0, e.staggerTimer - dt);
        ringMat.opacity = THREE.MathUtils.damp(ringMat.opacity, 0, 12, dt);
        // Dramatic recoil tilt backward when hit
        e.visual.body.rotation.x = THREE.MathUtils.damp(e.visual.body.rotation.x, -0.36, 18, dt);
        e.visual.body.rotation.z = THREE.MathUtils.damp(e.visual.body.rotation.z, Math.sin(t * 28 + e.bobPhase) * 0.14, 16, dt);
        if (e.visual.leftArm) e.visual.leftArm.rotation.x = THREE.MathUtils.damp(e.visual.leftArm.rotation.x, -0.8, 12, dt);
        if (e.visual.rightArm) e.visual.rightArm.rotation.x = THREE.MathUtils.damp(e.visual.rightArm.rotation.x, -0.7, 12, dt);
      } else {
        e.visual.body.rotation.x = THREE.MathUtils.damp(e.visual.body.rotation.x, 0, 10, dt);
        e.visual.body.rotation.z = THREE.MathUtils.damp(e.visual.body.rotation.z, 0, 10, dt);

        if (e.state === 'chase') {
          ringMat.opacity = THREE.MathUtils.damp(ringMat.opacity, 0, 10, dt);
          if (this.mode === 'openWorld' && e.homeX !== undefined && e.homeZ !== undefined) {
            const heroInHub = Math.hypot(this.px, this.pz) <= HUB_RADIUS - 1.0;
            const aggroDist = e.kind === 'boss' ? 22 : 17.5;
            const distFromHome = Math.hypot(this.px - e.homeX, this.pz - e.homeZ);
            if (!heroInHub && dist <= aggroDist && distFromHome <= aggroDist * 1.45) {
              if (dist > e.attackRange * 0.82) {
                e.x += nx * e.speed * dt;
                e.z += nz * e.speed * dt;
                isMovingEnemy = true;
              }
              e.yaw = Math.atan2(dx, dz);
              if (dist <= e.attackRange && e.attackCooldown <= 0) {
                e.state = 'windup';
                e.windupTimer = e.windupDuration;
              }
            } else {
              // Return gently to patrol home spot
              const hx = e.homeX - e.x;
              const hz = e.homeZ - e.z;
              const hd = Math.hypot(hx, hz);
              if (hd > 1.2) {
                e.x += (hx / hd) * e.speed * 0.72 * dt;
                e.z += (hz / hd) * e.speed * 0.72 * dt;
                e.yaw = Math.atan2(hx, hz);
                isMovingEnemy = true;
              }
            }
          } else {
            if (dist > e.attackRange * 0.82) {
              e.x += nx * e.speed * dt;
              e.z += nz * e.speed * dt;
              isMovingEnemy = true;
            }
            e.yaw = Math.atan2(dx, dz);
            if (dist <= e.attackRange && e.attackCooldown <= 0) {
              e.state = 'windup';
              e.windupTimer = e.windupDuration;
            }
          }
          if (e.visual.weapon) {
            e.visual.weapon.rotation.x = THREE.MathUtils.damp(e.visual.weapon.rotation.x, 0, 8, dt);
          }
        } else if (e.state === 'windup') {
          e.windupTimer -= dt;
          const p = 1 - Math.max(0, e.windupTimer / e.windupDuration);
          ringMat.opacity = 0.28 + p * 0.62;
          e.visual.telegraphRing.scale.setScalar(0.65 + p * 0.45);
          if (e.visual.rightArm) {
            e.visual.rightArm.rotation.x = -1.65 * p;
          }
          if (e.visual.leftArm) {
            e.visual.leftArm.rotation.x = -0.65 * p;
          }
          if (e.visual.weapon) {
            e.visual.weapon.rotation.x = -0.55 * p;
          }
          e.visual.body.rotation.x = -0.18 * p;
          if (e.windupTimer <= 0) {
            // Strike!
            const hitDist = e.kind === 'boss' ? 3.9 : e.kind === 'tengu' ? 2.4 : 1.7;
            if (dist <= hitDist + 0.65 && this.invulnTimer <= 0) {
              this.hurtPlayer(e.damage);
            }
            if (e.visual.rightArm) e.visual.rightArm.rotation.x = 0.95;
            if (e.visual.weapon) e.visual.weapon.rotation.x = 0.62;
            e.visual.body.rotation.x = 0.22;
            e.state = 'recover';
            e.windupTimer = 0.38;
            e.attackCooldown = e.kind === 'boss' ? 1.5 : 1.35;
            ringMat.opacity = 0;
          }
        } else if (e.state === 'recover') {
          e.windupTimer -= dt;
          if (e.visual.rightArm) {
            e.visual.rightArm.rotation.x = THREE.MathUtils.damp(e.visual.rightArm.rotation.x, 0, 8, dt);
          }
          if (e.visual.leftArm) {
            e.visual.leftArm.rotation.x = THREE.MathUtils.damp(e.visual.leftArm.rotation.x, 0, 8, dt);
          }
          if (e.visual.weapon) {
            e.visual.weapon.rotation.x = THREE.MathUtils.damp(e.visual.weapon.rotation.x, 0, 8, dt);
          }
          if (e.windupTimer <= 0) e.state = 'chase';
        }
      }

      // Articulated enemy legs, arms & floating rings
      if (isMovingEnemy) {
        e.walkPhase += dt * (e.kind === 'boss' ? 6.5 : 9.2);
      }
      const stride = isMovingEnemy ? Math.sin(e.walkPhase) : 0;
      if (e.visual.leftLeg && e.visual.rightLeg) {
        e.visual.leftLeg.rotation.x = THREE.MathUtils.damp(e.visual.leftLeg.rotation.x, stride * 0.55, 10, dt);
        e.visual.rightLeg.rotation.x = THREE.MathUtils.damp(e.visual.rightLeg.rotation.x, -stride * 0.55, 10, dt);
      }
      if (e.state === 'chase' && e.staggerTimer <= 0) {
        if (e.visual.leftArm) {
          e.visual.leftArm.rotation.x = THREE.MathUtils.damp(e.visual.leftArm.rotation.x, -stride * 0.42 + (e.kind === 'wisp' ? Math.sin(t * 4 + e.bobPhase) * 0.25 : 0), 9, dt);
        }
        if (e.visual.rightArm) {
          e.visual.rightArm.rotation.x = THREE.MathUtils.damp(e.visual.rightArm.rotation.x, stride * 0.32 + (e.kind === 'wisp' ? Math.cos(t * 4 + e.bobPhase) * 0.25 : 0), 9, dt);
        }
      }
      if (e.visual.accentRing) {
        e.visual.accentRing.rotation.z += dt * (e.kind === 'boss' ? 1.15 : 2.1);
      }

      // Soft separation from other enemies
      for (let j = i + 1; j < this.enemies.length; j++) {
        const o = this.enemies[j];
        const sdx = e.x - o.x;
        const sdz = e.z - o.z;
        const sd = Math.hypot(sdx, sdz);
        const minD = e.radius + o.radius;
        if (sd > 0.001 && sd < minD) {
          const push = (minD - sd) * 0.5;
          const pnx = sdx / sd;
          const pnz = sdz / sd;
          e.x += pnx * push;
          e.z += pnz * push;
          o.x -= pnx * push;
          o.z -= pnz * push;
        }
      }

      // Clamp to arena or open world (and keep enemies outside safe hub!)
      const ed = Math.hypot(e.x, e.z);
      const maxR =
        this.mode === 'openWorld' ? this.world.worldRadius - 2.4 : this.world.arenaRadius - 1.3;
      if (ed > maxR) {
        e.x *= maxR / ed;
        e.z *= maxR / ed;
      } else if (this.mode === 'openWorld' && ed < HUB_RADIUS + 0.5 && ed > 0.001) {
        e.x *= (HUB_RADIUS + 0.5) / ed;
        e.z *= (HUB_RADIUS + 0.5) / ed;
      }

      e.visual.root.position.set(e.x, 0, e.z);
      e.visual.root.rotation.y = e.yaw;
      e.visual.body.position.y =
        e.kind === 'wisp'
          ? Math.sin(t * 4.5 + e.bobPhase) * 0.22
          : isMovingEnemy
          ? Math.abs(Math.sin(e.walkPhase)) * 0.1
          : 0;

      // Always face camera with 3D HP bar
      if (e.visual.hpBarGroup.visible) {
        e.visual.hpBarGroup.lookAt(this.camera.position);
      }
    }

    // Skill 2 piercing crescent wave projectiles
    for (let i = this.waveProjectiles.length - 1; i >= 0; i--) {
      const wp = this.waveProjectiles[i];
      wp.age += dt;
      wp.x += wp.dirX * wp.speed * dt;
      wp.z += wp.dirZ * wp.speed * dt;
      wp.mesh.position.set(wp.x, 1.15, wp.z);
      wp.mesh.scale.addScalar(dt * 1.45);
      const mat = wp.mesh.material as THREE.MeshBasicMaterial;
      const p = wp.age / wp.maxAge;
      mat.opacity = Math.max(0, (1 - p) * 0.96);

      for (let j = this.enemies.length - 1; j >= 0; j--) {
        const e = this.enemies[j];
        if (wp.hitIds.has(e.id)) continue;
        const d = Math.hypot(e.x - wp.x, e.z - wp.z);
        if (d <= wp.halfWidth + e.radius) {
          wp.hitIds.add(e.id);
          this.damageEnemy(e, wp.damage, true, wp.dirX, wp.dirZ, 9.0, 0.55, true);
        }
      }

      const arenaDist = Math.hypot(wp.x, wp.z);
      const wpMaxR =
        this.mode === 'openWorld' ? this.world.worldRadius + 4.0 : this.world.arenaRadius + 2.5;
      if (wp.age >= wp.maxAge || arenaDist > wpMaxR) {
        this.scene.remove(wp.mesh);
        mat.dispose();
        this.waveProjectiles.splice(i, 1);
      }
    }

    // Spirit shard pickups
    for (let i = this.shards.length - 1; i >= 0; i--) {
      const s = this.shards[i];
      s.age += dt;
      s.vy -= 9.5 * dt;
      s.y += s.vy * dt;
      if (s.y < 0.25) {
        s.y = 0.25;
        s.vy = 0;
      }
      const dx = this.px - s.x;
      const dz = this.pz - s.z;
      const dist = Math.hypot(dx, dz);
      // Magnetic pull toward hero
      if (dist < 6.5) {
        const pull = (6.5 - dist) * 2.4;
        s.x += (dx / Math.max(0.05, dist)) * pull * dt;
        s.z += (dz / Math.max(0.05, dist)) * pull * dt;
      }
      s.mesh.position.set(s.x, s.y + Math.sin(t * 5 + s.age * 4) * 0.14, s.z);
      s.mesh.rotation.y += 2.6 * dt;

      if (dist < 1.25) {
        this.scene.remove(s.mesh);
        this.shards.splice(i, 1);
        this.shardsRun += s.value;
        this.onRunShardsCollected(s.value);
        this.audio.playShardPickup();
      }
    }

    // Loot item drops (weapons, armor, elixirs)
    for (let i = this.lootDrops.length - 1; i >= 0; i--) {
      const ld = this.lootDrops[i];
      ld.age += dt;
      ld.vy -= 14 * dt;
      ld.y += ld.vy * dt;
      ld.x += ld.vx * dt;
      ld.z += ld.vz * dt;
      ld.vx *= Math.exp(-5 * dt);
      ld.vz *= Math.exp(-5 * dt);
      if (ld.y < 0.0) {
        ld.y = 0;
        ld.vy = Math.abs(ld.vy) > 1.8 ? Math.abs(ld.vy) * 0.35 : 0;
      }
      const maxR =
        this.mode === 'openWorld' ? this.world.worldRadius - 2.2 : this.world.arenaRadius - 1.5;
      const ldDist = Math.hypot(ld.x, ld.z);
      if (ldDist > maxR) {
        ld.x *= maxR / ldDist;
        ld.z *= maxR / ldDist;
      }

      const dx = this.px - ld.x;
      const dz = this.pz - ld.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 4.5 && ld.age > 0.35) {
        const pull = (4.5 - dist) * 2.5;
        ld.x += (dx / Math.max(0.05, dist)) * pull * dt;
        ld.z += (dz / Math.max(0.05, dist)) * pull * dt;
      }

      ld.mesh.position.set(ld.x, ld.y, ld.z);
      const inner = ld.mesh.getObjectByName('lootItem');
      if (inner) {
        inner.position.y = 0.78 + Math.sin(t * 4.2 + ld.age * 3) * 0.14;
        inner.rotation.y += 2.2 * dt;
      }

      if (dist < 1.38 && ld.age > 0.25) {
        this.scene.remove(ld.mesh);
        this.lootDrops.splice(i, 1);
        this.onLootCollected(ld.item);
        this.audio.playLootPickup(ld.item.rarity);
        const meta = RARITY_META[ld.item.rarity];
        if (ld.item.rarity === 'rainbow') {
          this.spawnBurst(ld.x, 1.0, ld.z, '#ff4d6d', 8);
          this.spawnBurst(ld.x, 1.1, ld.z, '#fde047', 8);
          this.spawnBurst(ld.x, 1.0, ld.z, '#38bdf8', 8);
          this.spawnBurst(ld.x, 1.1, ld.z, '#c084fc', 8);
        } else {
          this.spawnBurst(ld.x, 0.9, ld.z, meta.color, ld.item.rarity === 'legendary' ? 22 : 12);
        }

        const statText = formatItemStats(ld.item);
        this.recentPickup = {
          id: this.nextEntityId++,
          name: ld.item.name,
          rarity: ld.item.rarity,
          type: ld.item.type,
          statText,
        };
        this.pickupToastTimer = 3.2;
      }
    }
  }

  private hurtPlayer(dmg: number): void {
    const eq = getEquippedStats(this.save);
    const reducedDmg = Math.max(1, Math.round(dmg * (1 - eq.armorDef)));
    this.hp = Math.max(0, this.hp - reducedDmg);
    this.invulnTimer = 0.65;
    this.shakeIntensity = 0.35;
    this.comboCount = 0;
    this.audio.playPlayerHurt();
    this.addDamageNumber(`-${reducedDmg}`, this.px, 2.35, this.pz, false, true);
    this.spawnBurst(this.px, 1.1, this.pz, '#f43f5e', 10);

    if (this.hp <= 0) {
      this.audio.playGameOver();
      this.audio.setMusicMode('calm');
      this.onRunEnded(this.wave, this.score, this.shardsRun);
      this.setPhase('gameOver');
    }
  }

  private updateEffects(dt: number): void {
    // Animate dying enemies collapsing / dissolving before removal
    for (let i = this.dyingEnemies.length - 1; i >= 0; i--) {
      const d = this.dyingEnemies[i];
      d.age += dt;
      const p = Math.min(1, d.age / d.duration);

      d.x += d.vx * dt;
      d.z += d.vz * dt;
      d.vx *= Math.exp(-5.5 * dt);
      d.vz *= Math.exp(-5.5 * dt);
      d.visual.root.position.set(d.x, 0, d.z);

      if (d.kind === 'wisp') {
        // Ethereal spiral dissolve
        d.visual.body.rotation.y += dt * 11 * d.tiltDir;
        d.visual.body.rotation.x = -p * 0.6;
        d.visual.body.position.y = Math.sin(p * Math.PI) * 0.55 - p * 0.2;
        const shrink = Math.max(0.01, 1 - Math.pow(p, 1.5));
        d.visual.body.scale.setScalar(shrink);
      } else {
        // Grounded samurai/boss dramatic backward collapse
        const fallP = Math.min(1, p / 0.52);
        const easedFall = 1 - Math.pow(1 - fallP, 2.5);
        d.visual.body.rotation.x = -easedFall * (Math.PI * 0.48);
        d.visual.body.rotation.z = easedFall * 0.14 * d.tiltDir;
        d.visual.body.position.y = -easedFall * (d.kind === 'boss' ? 0.35 : 0.15);

        if (d.visual.accentRing) {
          d.visual.accentRing.rotation.z += dt * 6;
        }

        if (d.kind === 'boss' && !d.midBurstDone && p > 0.45) {
          d.midBurstDone = true;
          this.shakeIntensity = Math.max(this.shakeIntensity, 0.36);
          this.spawnBurst(d.x, 1.8, d.z, '#fbbf24', 24);
          this.spawnBurst(d.x, 1.0, d.z, '#f43f5e', 18);
        }

        if (p > 0.6) {
          const sinkP = (p - 0.6) / 0.4;
          d.visual.root.position.y = -sinkP * 1.4;
          const sc = Math.max(0.01, 1 - sinkP * 0.85);
          d.visual.root.scale.setScalar(sc);
        }
      }

      if (d.age >= d.duration) {
        this.spawnBurst(d.x, 0.6, d.z, d.kind === 'boss' ? '#fbbf24' : '#f472b6', d.kind === 'boss' ? 20 : 8);
        this.scene.remove(d.visual.root);
        this.dyingEnemies.splice(i, 1);
      }
    }

    for (let i = this.slashEffects.length - 1; i >= 0; i--) {
      const fx = this.slashEffects[i];
      fx.age += dt;
      if (fx.age >= fx.duration) {
        this.scene.remove(fx.mesh);
        (fx.mesh.material as THREE.Material).dispose();
        this.slashEffects.splice(i, 1);
      } else {
        const p = fx.age / fx.duration;
        fx.mesh.scale.addScalar(fx.expandSpeed * dt);
        fx.mesh.rotation.y += fx.spinSpeed * dt;
        (fx.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.9;
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.age += dt;
      if (pt.age >= pt.life) {
        this.scene.remove(pt.mesh);
        this.particles.splice(i, 1);
      } else {
        pt.vy -= 12 * dt;
        pt.mesh.position.x += pt.vx * dt;
        pt.mesh.position.y += pt.vy * dt;
        pt.mesh.position.z += pt.vz * dt;
        pt.mesh.rotation.x += 5 * dt;
        pt.mesh.scale.setScalar(1 - pt.age / pt.life);
      }
    }

    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      const a = this.afterimages[i];
      a.age += dt;
      if (a.age >= a.life) {
        this.scene.remove(a.mesh);
        (a.mesh.material as THREE.Material).dispose();
        this.afterimages.splice(i, 1);
      } else {
        (a.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - a.age / a.life) * 0.42;
      }
    }

    // Update projected damage numbers
    for (let i = this.damageNumbers.length - 1; i >= 0; i--) {
      const d = this.damageNumbers[i];
      d.age += dt;
      if (d.age > 0.68) {
        this.damageNumbers.splice(i, 1);
      } else {
        _proj.set(d.worldX, d.worldY + d.age * 1.4, d.worldZ).project(this.camera);
        d.x = (_proj.x * 0.5 + 0.5) * 100;
        d.y = (-_proj.y * 0.5 + 0.5) * 100;
      }
    }
  }

  private updateCamera(dt: number): void {
    const targetFov = this.dashTimer > 0 ? this.baseFov + 9 : this.baseFov;
    if (Math.abs(this.camera.fov - targetFov) > 0.1) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 10, dt);
      this.camera.updateProjectionMatrix();
    }

    if (this.phase === 'title' || this.phase === 'upgrades') {
      const angle = this.elapsed * 0.16;
      const dist = this.phase === 'upgrades' ? 7.8 : 9.6;
      const tx = this.px + Math.sin(angle) * dist;
      const tz = this.pz + Math.cos(angle) * dist;
      const ty = this.phase === 'upgrades' ? 3.2 : 3.6;
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, tx, 4, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, ty, 4, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, tz, 4, dt);
      this.camera.lookAt(this.px, 1.55, this.pz - 1.5);
      return;
    }

    const camDist = 11.2;
    const desiredX = this.px + Math.sin(this.camYaw) * Math.cos(this.camPitch) * camDist;
    const desiredY = Math.sin(this.camPitch) * camDist + 2.1 + this.py * 0.48;
    const desiredZ = this.pz + Math.cos(this.camYaw) * Math.cos(this.camPitch) * camDist;

    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, desiredX, 7.5, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, desiredY, 7.5, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, desiredZ, 7.5, dt);

    // Micro camera shake
    let sx = 0;
    let sy = 0;
    if (this.shakeIntensity > 0.01) {
      sx = (Math.random() - 0.5) * this.shakeIntensity;
      sy = (Math.random() - 0.5) * this.shakeIntensity;
      this.shakeIntensity *= Math.exp(-12 * dt);
    }

    _v3.set(this.px + sx, 1.45 + this.py * 0.55 + sy, this.pz);
    this.camera.lookAt(_v3);

    // Keep shadow frustum centered around the hero across the Open World
    if (this.keyLight) {
      this.keyLight.position.set(this.px + 16, 26, this.pz - 18);
      this.keyLight.target.position.set(this.px, 0, this.pz);
    }
  }

  private emitHud(): void {
    const boss =
      this.mode === 'openWorld'
        ? this.enemies.find(
            (e) => e.kind === 'boss' && Math.hypot(e.x - this.px, e.z - this.pz) < 28
          )
        : this.enemies.find((e) => e.kind === 'boss');
    const floorDef = getFloorForWave(this.wave);
    const regionDef = WORLD_REGIONS[this.currentRegionId];

    let minimap: HudSnapshot['minimap'] = null;
    if (this.mode === 'openWorld') {
      const blips: MinimapBlip[] = [];
      for (const e of this.enemies) {
        blips.push({ x: e.x / WORLD_RADIUS, z: e.z / WORLD_RADIUS, kind: e.kind === 'boss' ? 'boss' : 'enemy' });
      }
      for (const ch of this.chests) {
        if (!ch.opened) {
          blips.push({ x: ch.x / WORLD_RADIUS, z: ch.z / WORLD_RADIUS, kind: 'chest' });
        }
      }
      minimap = {
        playerX: this.px / WORLD_RADIUS,
        playerZ: this.pz / WORLD_RADIUS,
        playerYaw: this.pyaw,
        regionId: this.currentRegionId,
        blips,
      };
    }

    this.onHudUpdate({
      phase: this.phase,
      mode: this.mode,
      hp: Math.ceil(this.hp),
      maxHp: this.maxHp,
      spirit: Math.floor(this.spirit),
      maxSpirit: this.maxSpirit,
      comboCount: this.comboCount,
      comboTimer: this.comboResetTimer,
      wave: this.wave,
      floorNumber: floorDef.floor,
      floorName: floorDef.name,
      regionId: this.currentRegionId,
      regionName: regionDef.name,
      regionSubtitle: regionDef.subtitle,
      nearbyStation: this.nearbyStation,
      minimap,
      enemiesRemaining:
        this.mode === 'openWorld'
          ? this.enemies.length
          : this.enemies.length + (this.enemiesTotal - this.spawnedThisWave),
      enemiesTotal: this.mode === 'openWorld' ? this.enemies.length : this.enemiesTotal,
      shardsRun: this.shardsRun,
      score: this.score,
      killsRun: this.killsRun,
      dashCooldownRatio: Math.min(1, this.dashCooldown / this.getDashCooldownMax()),
      skill2CooldownRatio: Math.min(1, this.skill2Cooldown / (this.SKILL2_CD * this.getMagicCooldownMult())),
      skill3CooldownRatio: Math.min(1, this.skill3Cooldown / (this.SKILL3_CD * this.getMagicCooldownMult())),
      skill4CooldownRatio: Math.min(1, this.skill4Cooldown / (this.SKILL4_CD * this.getMagicCooldownMult())),
      skill5CooldownRatio: Math.min(1, this.skill5Cooldown / (this.SKILL5_CD * this.getMagicCooldownMult())),
      skill2Cost: this.SKILL2_COST,
      skill3Cost: this.SKILL3_COST,
      skill4Cost: this.SKILL4_COST,
      skill5Cost: this.SKILL5_COST,
      elixirCount: getElixirTotalCount(this.save.inventory),
      recentPickup: this.recentPickup,
      bossName: boss
        ? this.mode === 'openWorld'
          ? boss.bossTitle ?? 'Pelkių Karalius'
          : this.wave >= MAX_TOWER_WAVE
          ? 'Bokšto Valdovas (Galutinis Bosas)'
          : 'Pelkių Karalius'
        : null,
      bossHp: boss ? Math.max(0, Math.ceil(boss.hp)) : 0,
      bossMaxHp: boss ? boss.maxHp : 1,
      waveBanner: this.waveBanner,
      damageNumbers: this.damageNumbers.map(({ id, value, x, y, isCrit, isPlayer }) => ({
        id,
        value,
        x,
        y,
        isCrit,
        isPlayer,
      })),
      webglError: this.webglError,
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);

    window.removeEventListener('resize', this.handleResizeBound);
    window.removeEventListener('keydown', this.handleKeyDownBound);
    window.removeEventListener('keyup', this.handleKeyUpBound);
    const dom = this.renderer.domElement;
    dom.removeEventListener('mousedown', this.handleMouseDownBound);
    window.removeEventListener('mousemove', this.handleMouseMoveBound);
    window.removeEventListener('mouseup', this.handleMouseUpBound);
    dom.removeEventListener('contextmenu', this.handleContextMenuBound);
    dom.removeEventListener('webglcontextlost', this.handleContextLostBound);
    dom.removeEventListener('webglcontextrestored', this.handleContextRestoredBound);

    this.clearDynamicEntities();
    this.slashArcGeo.dispose();
    this.novaRingGeo.dispose();
    this.boltGeo.dispose();
    this.boltCoreGeo.dispose();
    this.particleGeo.dispose();
    this.afterimageGeo.dispose();
    this.world.dispose();
    this.textures.dispose();
    this.audio.dispose();
    this.renderer.dispose();
    if (dom.parentNode === this.mountEl) {
      this.mountEl.removeChild(dom);
    }
  }
}
