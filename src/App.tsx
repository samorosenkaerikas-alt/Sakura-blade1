/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { CombatHUD } from './components/CombatHUD';
import { InventoryModal } from './components/InventoryModal';
import { GameOverModal, PauseModal, VictoryModal, WaveClearModal } from './components/OverlayModals';
import { ShopModal } from './components/ShopModal';
import { TitleView } from './components/TitleView';
import { TouchControls } from './components/TouchControls';
import { UpgradeShrine } from './components/UpgradeShrine';
import { SakuraBladeEngine } from './game/engine';
import {
  addItemToInventory,
  consumeElixirFromInventory,
  EQUIP_SLOT_META,
  findBestEquipmentIds,
  generateShopStock,
  MAX_INVENTORY_SIZE,
  ShopListing,
} from './game/loot';
import {
  BLADE_SKINS,
  BladeId,
  EquipSlot,
  GamePhase,
  getUpgradeCost,
  HudSnapshot,
  loadSaveData,
  MusicTheme,
  SaveData,
  saveSaveData,
  UPGRADE_DEFS,
  UpgradeKey,
} from './game/types';

const INITIAL_HUD: HudSnapshot = {
  phase: 'title',
  mode: 'openWorld',
  hp: 100,
  maxHp: 100,
  spirit: 60,
  maxSpirit: 100,
  comboCount: 0,
  comboTimer: 0,
  wave: 1,
  floorNumber: 1,
  floorName: 'Sakuros Šventykla',
  regionId: 'hub',
  regionName: 'Sakuros Kaimelis',
  regionSubtitle: 'Saugi zona · Gyvybės šaltinis',
  nearbyStation: null,
  minimap: null,
  enemiesRemaining: 0,
  enemiesTotal: 0,
  shardsRun: 0,
  score: 0,
  killsRun: 0,
  dashCooldownRatio: 0,
  skill2CooldownRatio: 0,
  skill3CooldownRatio: 0,
  skill4CooldownRatio: 0,
  skill5CooldownRatio: 0,
  skill2Cost: 25,
  skill3Cost: 60,
  skill4Cost: 35,
  skill5Cost: 40,
  elixirCount: 0,
  recentPickup: null,
  bossName: null,
  bossHp: 0,
  bossMaxHp: 1,
  waveBanner: null,
  damageNumbers: [],
  webglError: null,
};

function detectCapacitorNative(): boolean {
  if (typeof window === 'undefined') return false;
  const cap = (window as unknown as {
    Capacitor?: { isNativePlatform?: () => boolean; getPlatform?: () => string };
  }).Capacitor;
  if (typeof cap?.isNativePlatform === 'function' && cap.isNativePlatform()) {
    return true;
  }
  return cap?.getPlatform?.() === 'android' || cap?.getPlatform?.() === 'ios';
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<SakuraBladeEngine | null>(null);

  const [save, setSave] = useState<SaveData>(() => loadSaveData());
  const saveRef = useRef<SaveData>(save);
  saveRef.current = save;

  const [phase, setPhase] = useState<GamePhase>('title');
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [openedFromWaveClear, setOpenedFromWaveClear] = useState(false);
  const [shopStock, setShopStock] = useState<ShopListing[]>(() =>
    generateShopStock(Math.max(1, save.bestWave || 1), save.upgrades.luckLvl)
  );
  const SHOP_REFRESH_COST = 10;

  const [touchEnabled, setTouchEnabled] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      detectCapacitorNative() ||
      window.matchMedia('(pointer: coarse)').matches ||
      window.innerWidth < 1024
    );
  });

  const [isFullscreen, setIsFullscreen] = useState<boolean>(() => {
    if (typeof document === 'undefined') return false;
    return Boolean(document.fullscreenElement);
  });

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      const el = document.documentElement;
      if (el.requestFullscreen) {
        void el.requestFullscreen().catch(() => {});
      }
    } else if (document.exitFullscreen) {
      void document.exitFullscreen().catch(() => {});
    }
  }, []);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'KeyF' && !e.repeat) {
        toggleFullscreen();
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      window.removeEventListener('keydown', onKey);
    };
  }, [toggleFullscreen]);

  // Atrakiname garsą pirmu bet kokiu paspaudimu WebView / naršyklėje
  useEffect(() => {
    const unlock = () => {
      engineRef.current?.unlockAudio();
      if (detectCapacitorNative()) {
        setTouchEnabled(true);
      }
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('touchstart', unlock, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('touchstart', unlock);
    };
  }, []);

  const commitSave = useCallback((updater: (prev: SaveData) => SaveData) => {
    setSave((prev) => {
      const next = updater(prev);
      saveSaveData(next);
      engineRef.current?.updateSaveData(next);
      return next;
    });
  }, []);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const engine = new SakuraBladeEngine({
      mountEl: el,
      save: saveRef.current,
      onHudUpdate: (snapshot) => setHud(snapshot),
      onPhaseChange: (nextPhase) => setPhase(nextPhase),
      onRunShardsCollected: (amount) => {
        commitSave((prev) => ({
          ...prev,
          totalShards: prev.totalShards + amount,
        }));
      },
      onLootCollected: (item) => {
        commitSave((prev) => {
          const { nextInventory, added } = addItemToInventory(prev.inventory, item, MAX_INVENTORY_SIZE);
          if (!added) {
            return {
              ...prev,
              totalShards: prev.totalShards + item.sellValue,
            };
          }
          return {
            ...prev,
            inventory: nextInventory,
          };
        });
      },
      onConsumeElixir: (elixirId) => {
        commitSave((prev) => ({
          ...prev,
          inventory: consumeElixirFromInventory(prev.inventory, elixirId),
        }));
      },
      onRunEnded: (wave, score) => {
        commitSave((prev) => ({
          ...prev,
          bestWave: Math.max(prev.bestWave, wave),
          bestScore: Math.max(prev.bestScore, score),
        }));
      },
      onCheckpointReached: (cp) => {
        commitSave((prev) => ({
          ...prev,
          checkpointWave: Math.max(prev.checkpointWave, cp),
        }));
      },
      onVictory: (score) => {
        commitSave((prev) => ({
          ...prev,
          towerCleared: true,
          checkpointWave: 50,
          totalShards: prev.totalShards + 250,
          bestWave: 50,
          bestScore: Math.max(prev.bestScore, score),
        }));
      },
    });
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [commitSave]);

  const handleToggleMusic = () => {
    engineRef.current?.unlockAudio();
    commitSave((prev) => ({ ...prev, musicEnabled: !prev.musicEnabled }));
  };

  const handleCycleMusicTheme = () => {
    engineRef.current?.unlockAudio();
    const order: MusicTheme[] = ['cheerful', 'heroic', 'calm'];
    commitSave((prev) => {
      const next = order[(order.indexOf(prev.musicTheme) + 1) % order.length];
      return { ...prev, musicEnabled: true, musicTheme: next };
    });
  };

  const handleToggleSfx = () => {
    engineRef.current?.unlockAudio();
    commitSave((prev) => ({ ...prev, sfxEnabled: !prev.sfxEnabled }));
  };

  const handleBuyUpgrade = (key: UpgradeKey) => {
    const def = UPGRADE_DEFS.find((d) => d.key === key);
    if (!def) return;
    const current = save.upgrades[key];
    if (current >= def.maxLevel) return;
    const cost = getUpgradeCost(def, current);
    if (save.totalShards < cost) return;

    engineRef.current?.playUpgradeChime();
    commitSave((prev) => ({
      ...prev,
      totalShards: prev.totalShards - cost,
      upgrades: {
        ...prev.upgrades,
        [key]: prev.upgrades[key] + 1,
      },
    }));
  };

  const handleSelectBlade = (id: BladeId) => {
    const skin = BLADE_SKINS.find((b) => b.id === id);
    if (!skin) return;
    if (save.unlockedBlades.includes(id)) {
      engineRef.current?.playUpgradeChime();
      commitSave((prev) => ({ ...prev, selectedBlade: id }));
      return;
    }
    if (save.totalShards < skin.cost) return;
    engineRef.current?.playUpgradeChime();
    commitSave((prev) => ({
      ...prev,
      totalShards: prev.totalShards - skin.cost,
      unlockedBlades: [...prev.unlockedBlades, id],
      selectedBlade: id,
    }));
  };

  const handleOpenUpgrades = (fromWaveClear: boolean) => {
    setOpenedFromWaveClear(fromWaveClear);
    engineRef.current?.openUpgrades();
  };

  const handleEquipSlot = (slot: EquipSlot, id: string | null) => {
    engineRef.current?.playUpgradeChime();
    const key = EQUIP_SLOT_META[slot].saveKey;
    commitSave((prev) => ({ ...prev, [key]: id }));
  };

  const handleEquipBest = () => {
    engineRef.current?.playUpgradeChime();
    commitSave((prev) => {
      const best = findBestEquipmentIds(prev.inventory);
      return {
        ...prev,
        equippedWeaponId: best.weapon,
        equippedHelmetId: best.helmet,
        equippedArmorId: best.armor,
        equippedGlovesId: best.gloves,
        equippedBootsId: best.boots,
        equippedAmuletId: best.amulet,
      };
    });
  };

  const handleBuyShopItem = (listing: ShopListing) => {
    if (save.totalShards < listing.price) return;
    const { nextInventory, added } = addItemToInventory(save.inventory, listing.item, MAX_INVENTORY_SIZE);
    if (!added) return;
    engineRef.current?.playUpgradeChime();
    if (listing.item.type !== 'elixir') {
      setShopStock((prev) => prev.filter((s) => s.id !== listing.id));
    }
    commitSave((prev) => {
      const res = addItemToInventory(prev.inventory, listing.item, MAX_INVENTORY_SIZE);
      if (!res.added) return prev;
      return {
        ...prev,
        totalShards: prev.totalShards - listing.price,
        inventory: res.nextInventory,
      };
    });
    void nextInventory;
  };

  const handleRefreshShop = () => {
    if (save.totalShards < SHOP_REFRESH_COST) return;
    engineRef.current?.playUpgradeChime();
    const waveRef = Math.max(1, hud.wave, save.bestWave);
    setShopStock(generateShopStock(waveRef, save.upgrades.luckLvl));
    commitSave((prev) => ({
      ...prev,
      totalShards: prev.totalShards - SHOP_REFRESH_COST,
    }));
  };

  const handleSellItem = (id: string) => {
    engineRef.current?.playUpgradeChime();
    commitSave((prev) => {
      const target = prev.inventory.find((i) => i.id === id);
      if (!target) return prev;
      const nextInventory =
        target.type === 'elixir'
          ? consumeElixirFromInventory(prev.inventory, id)
          : prev.inventory.filter((i) => i.id !== id);
      return {
        ...prev,
        totalShards: prev.totalShards + target.sellValue,
        inventory: nextInventory,
        equippedWeaponId: prev.equippedWeaponId === id ? null : prev.equippedWeaponId,
        equippedHelmetId: prev.equippedHelmetId === id ? null : prev.equippedHelmetId,
        equippedArmorId: prev.equippedArmorId === id ? null : prev.equippedArmorId,
        equippedGlovesId: prev.equippedGlovesId === id ? null : prev.equippedGlovesId,
        equippedBootsId: prev.equippedBootsId === id ? null : prev.equippedBootsId,
        equippedAmuletId: prev.equippedAmuletId === id ? null : prev.equippedAmuletId,
      };
    });
  };

  const handleSellCommon = () => {
    engineRef.current?.playUpgradeChime();
    commitSave((prev) => {
      const equippedIds = new Set<string>(
        [
          prev.equippedWeaponId,
          prev.equippedHelmetId,
          prev.equippedArmorId,
          prev.equippedGlovesId,
          prev.equippedBootsId,
          prev.equippedAmuletId,
        ].filter((x): x is string => Boolean(x))
      );
      let gained = 0;
      const kept = prev.inventory.filter((it) => {
        if (it.rarity === 'common' && it.type !== 'elixir' && !equippedIds.has(it.id)) {
          gained += it.sellValue;
          return false;
        }
        return true;
      });
      return {
        ...prev,
        totalShards: prev.totalShards + gained,
        inventory: kept,
      };
    });
  };

  return (
    <div className="relative w-full h-[100dvh] overflow-hidden bg-[#1b1a2e]">

