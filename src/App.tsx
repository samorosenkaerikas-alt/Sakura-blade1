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
    return window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 768;
  });

  const [isFullscreen, setIsFullscreen] = useState<boolean>(() => {
    if (typeof document === 'undefined') return false;
    return Boolean(document.fullscreenElement);
  });

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      const el = document.documentElement;
      if (el.requestFullscreen) {
        void el.requestFullscreen().catch(() => {
          // Ignore iframe/browser permission rejection cleanly
        });
      }
    } else if (document.exitFullscreen) {
      void document.exitFullscreen().catch(() => {
        // Ignore exit error
      });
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
    <div className="relative w-full h-full overflow-hidden bg-[#1b1a2e]">
      {/* Isolated Three.js WebGL canvas mount */}
      <div ref={mountRef} className="fixed inset-0 w-full h-full z-0" />

      {/* Graceful WebGL fallback error notice */}
      {hud.webglError && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-[#161426]/95 text-center">
          <div className="max-w-md rounded-2xl border border-white/15 bg-[#221e33] p-6 space-y-4">
            <h2 className="font-display text-2xl font-bold text-white">3D vaizdas sustojo</h2>
            <p className="text-sm text-[#cbd5e1]">{hud.webglError}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-xl bg-[#e11d48] text-white font-semibold cursor-pointer"
            >
              Atnaujinti puslapį
            </button>
          </div>
        </div>
      )}

      {phase === 'title' && (
        <TitleView
          save={save}
          isFullscreen={isFullscreen}
          onStartOpenWorld={() => engineRef.current?.startOpenWorld()}
          onStart={(w) => engineRef.current?.startNewGame(w ?? save.checkpointWave)}
          onOpenUpgrades={() => handleOpenUpgrades(false)}
          onOpenInventory={() => engineRef.current?.openInventory()}
          onOpenShop={() => engineRef.current?.openShop()}
          onToggleMusic={handleToggleMusic}
          onCycleMusicTheme={handleCycleMusicTheme}
          onToggleSfx={handleToggleSfx}
          onToggleFullscreen={toggleFullscreen}
        />
      )}

      {phase === 'playing' && (
        <>
          <CombatHUD
            hud={hud}
            save={save}
            showTouchToggle={true}
            touchEnabled={touchEnabled}
            isFullscreen={isFullscreen}
            onPause={() => engineRef.current?.togglePause()}
            onOpenInventory={() => engineRef.current?.openInventory()}
            onOpenShop={() => engineRef.current?.openShop()}
            onUseElixir={() => engineRef.current?.useElixir()}
            onToggleMusic={handleToggleMusic}
            onCycleMusicTheme={handleCycleMusicTheme}
            onToggleSfx={handleToggleSfx}
            onToggleTouch={() => setTouchEnabled((v) => !v)}
            onToggleFullscreen={toggleFullscreen}
            onSkill1={() => engineRef.current?.triggerAttack()}
            onSkill2={() => engineRef.current?.triggerSkill2()}
            onSkill3={() => engineRef.current?.triggerSkill3()}
            onSkill4={() => engineRef.current?.triggerSkill4()}
            onSkill5={() => engineRef.current?.triggerSkill5()}
            onInteractStation={() => engineRef.current?.interactNearbyStation()}
            onExitTower={() => engineRef.current?.startOpenWorld()}
          />
          {touchEnabled && (
            <TouchControls
              skill2Ready={hud.skill2CooldownRatio <= 0.01 && hud.spirit >= hud.skill2Cost}
              skill2CooldownRatio={hud.skill2CooldownRatio}
              skill3Ready={hud.skill3CooldownRatio <= 0.01 && hud.spirit >= hud.skill3Cost}
              skill3CooldownRatio={hud.skill3CooldownRatio}
              skill4Ready={hud.skill4CooldownRatio <= 0.01 && hud.spirit >= hud.skill4Cost}
              skill4CooldownRatio={hud.skill4CooldownRatio}
              skill5Ready={hud.skill5CooldownRatio <= 0.01 && hud.spirit >= hud.skill5Cost}
              skill5CooldownRatio={hud.skill5CooldownRatio}
              dashCooldownRatio={hud.dashCooldownRatio}
              elixirCount={hud.elixirCount}
              onMove={(x, y) => engineRef.current?.setTouchMove(x, y)}
              onAttack={() => engineRef.current?.triggerAttack()}
              onSkill2={() => engineRef.current?.triggerSkill2()}
              onSkill3={() => engineRef.current?.triggerSkill3()}
              onSkill4={() => engineRef.current?.triggerSkill4()}
              onSkill5={() => engineRef.current?.triggerSkill5()}
              onUseElixir={() => engineRef.current?.useElixir()}
              onDash={() => engineRef.current?.triggerDash()}
              onJump={() => engineRef.current?.triggerJump()}
            />
          )}
        </>
      )}

      {phase === 'waveClear' && (
        <WaveClearModal
          hud={hud}
          save={save}
          onOpenUpgrades={() => handleOpenUpgrades(true)}
          onOpenInventory={() => engineRef.current?.openInventory()}
          onOpenShop={() => engineRef.current?.openShop()}
          onExitTower={() => engineRef.current?.startOpenWorld()}
          onNextWave={() => engineRef.current?.startNextWave()}
        />
      )}

      {phase === 'upgrades' && (
        <UpgradeShrine
          save={save}
          isBetweenWaves={openedFromWaveClear}
          onBuyUpgrade={handleBuyUpgrade}
          onSelectBlade={handleSelectBlade}
          onClose={() => engineRef.current?.closeUpgrades()}
          onContinueWave={() => engineRef.current?.startNextWave()}
        />
      )}

      {phase === 'inventory' && (
        <InventoryModal
          save={save}
          currentHp={hud.hp}
          maxHp={hud.maxHp}
          onEquipSlot={handleEquipSlot}
          onEquipBest={handleEquipBest}
          onUseElixir={(id) => engineRef.current?.useElixir(id)}
          onSellItem={handleSellItem}
          onSellCommon={handleSellCommon}
          onOpenShop={() => engineRef.current?.openShop()}
          onOpenUpgrades={() => handleOpenUpgrades(openedFromWaveClear)}
          onClose={() => engineRef.current?.closeInventory()}
        />
      )}

      {phase === 'shop' && (
        <ShopModal
          save={save}
          listings={shopStock}
          refreshCost={SHOP_REFRESH_COST}
          onBuy={handleBuyShopItem}
          onRefresh={handleRefreshShop}
          onSellItem={handleSellItem}
          onSellCommon={handleSellCommon}
          onOpenInventory={() => engineRef.current?.openInventory()}
          onClose={() => engineRef.current?.closeShop()}
        />
      )}

      {phase === 'paused' && (
        <PauseModal
          isTower={hud.mode === 'tower'}
          onResume={() => engineRef.current?.togglePause()}
          onOpenInventory={() => engineRef.current?.openInventory()}
          onOpenShop={() => engineRef.current?.openShop()}
          onExitTower={() => engineRef.current?.startOpenWorld()}
          onRestart={() => engineRef.current?.restartCurrentMode()}
          onTitle={() => engineRef.current?.returnToTitle()}
        />
      )}

      {phase === 'gameOver' && (
        <GameOverModal
          hud={hud}
          save={save}
          onRestartCheckpoint={() => engineRef.current?.restartCurrentMode()}
          onRestartFresh={() => engineRef.current?.startNewGame(1)}
          onExitTower={() => engineRef.current?.startOpenWorld()}
          onOpenUpgrades={() => handleOpenUpgrades(false)}
          onTitle={() => engineRef.current?.returnToTitle()}
        />
      )}

      {phase === 'victory' && (
        <VictoryModal
          hud={hud}
          save={save}
          onReplayFinal={() => engineRef.current?.startNewGame(50)}
          onRestartFresh={() => engineRef.current?.startNewGame(1)}
          onExitTower={() => engineRef.current?.startOpenWorld()}
          onTitle={() => engineRef.current?.returnToTitle()}
        />
      )}
    </div>
  );
}
