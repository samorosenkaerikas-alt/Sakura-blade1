import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { getEquippedStats, RARITY_META } from '../game/loot';
import { createHeroModel, HeroRig } from '../game/models';
import { createGameTextures, GameTextures } from '../game/textures';
import { getBladeSkin, SaveData } from '../game/types';

interface HeroPreview3DProps {
  save: SaveData;
  className?: string;
}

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

function applySaveToHero(hero: HeroRig, save: SaveData): void {
  const eq = getEquippedStats(save);
  hero.applyBladeSkin(getBladeSkin(save.selectedBlade));
  hero.applyEquipmentVisuals({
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

export function HeroPreview3D({ save, className = 'w-full h-56' }: HeroPreview3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const heroRef = useRef<HeroRig | null>(null);
  const saveRef = useRef<SaveData>(save);
  saveRef.current = save;
  const [fallback, setFallback] = useState(false);

  // Sync equipment visually whenever save changes
  useEffect(() => {
    if (heroRef.current) {
      applySaveToHero(heroRef.current, save);
    }
  }, [
    save.selectedBlade,
    save.equippedWeaponId,
    save.equippedHelmetId,
    save.equippedArmorId,
    save.equippedGlovesId,
    save.equippedBootsId,
    save.equippedAmuletId,
    save.inventory,
  ]);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setFallback(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));

    const w = el.clientWidth || 280;
    const h = el.clientHeight || 224;
    renderer.setSize(w, h);
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(34, w / h, 0.1, 40);
    camera.position.set(0, 1.38, 4.35);
    camera.lookAt(0, 1.12, 0);

    const hemi = new THREE.HemisphereLight(0xffe6f0, 0x363156, 1.1);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff1dc, 1.9);
    keyLight.position.set(3.2, 5.2, 4.0);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x88b4ff, 0.95);
    rimLight.position.set(-3.4, 2.8, -3.2);
    scene.add(rimLight);

    const textures: GameTextures = createGameTextures(renderer);
    const hero = createHeroModel(
      textures.toon3,
      textures.contactShadow,
      getBladeSkin(saveRef.current.selectedBlade)
    );
    applySaveToHero(hero, saveRef.current);
    scene.add(hero.root);
    heroRef.current = hero;

    // Subtle stone pedestal beneath hero
    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 1.08, 0.14, 24),
      new THREE.MeshStandardMaterial({
        color: 0x352e4f,
        roughness: 0.65,
        metalness: 0.25,
      })
    );
    pedestal.position.y = -0.07;
    scene.add(pedestal);

    const rimRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.96, 0.02, 8, 32),
      new THREE.MeshBasicMaterial({ color: 0xf472b6, transparent: true, opacity: 0.5 })
    );
    rimRing.rotation.x = Math.PI / 2;
    rimRing.position.y = 0.01;
    scene.add(rimRing);

    // Drag to rotate 360 degrees
    let yaw = 0.35;
    let dragging = false;
    let lastX = 0;

    const onPointerDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      renderer.domElement.setPointerCapture(e.pointerId);
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      yaw += dx * 0.012;
    };
    const onPointerUp = () => {
      dragging = false;
    };

    const dom = renderer.domElement;
    dom.style.cursor = 'grab';
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      const nw = el.clientWidth || 280;
      const nh = el.clientHeight || 224;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(el);

    let disposed = false;
    let frameId = 0;
    const clock = new THREE.Clock();
    let elapsed = 0;

    const scheduleNext = () => {
      if (disposed) return;
      if (isSoftwareGl) {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 8);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(tick, 90);
          }
        };
        frameId = window.setTimeout(poll, 8);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(0.05, clock.getDelta() || 0.016);
      elapsed += dt;

      if (!dragging) {
        yaw += dt * 0.42;
      }

      hero.root.rotation.y = yaw;
      hero.bodyGroup.position.y = Math.sin(elapsed * 2.2) * 0.025;
      hero.upperBody.rotation.set(0.03 + Math.sin(elapsed * 2.2) * 0.02, 0.14, 0);
      hero.headGroup.rotation.set(-0.02, -0.1, 0);
      hero.leftArm.rotation.set(0.14, 0.15, -0.22);
      hero.leftElbow.rotation.set(-0.42, 0, 0);
      hero.rightArm.rotation.set(-0.22, 0.25, 0.26);
      hero.rightElbow.rotation.set(-0.55, 0, 0);
      hero.swordPivot.rotation.set(0.16, 0, -0.2);
      hero.updateRainbowVisuals(elapsed);

      renderer.render(scene, camera);
      scheduleNext();
    };

    tick();

    return () => {
      disposed = true;
      heroRef.current = null;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      ro.disconnect();
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      textures.dispose();
      renderer.dispose();
      if (dom.parentNode === el) {
        el.removeChild(dom);
      }
    };
  }, []);

  if (fallback) {
    return (
      <img
        src="/assets/aistudio/asdasdasda_8b69ef00.webp"
        alt="Pagrindinio veikėjo išvaizda"
        className={`${className} object-contain object-top pt-2`}
      />
    );
  }

  return <div ref={mountRef} className={className} />;
}
