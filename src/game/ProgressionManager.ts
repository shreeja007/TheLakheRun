import { readStoredValue, writeStoredValue } from './Settings';

export type TukuSkinId = 'teal' | 'crimson' | 'indigo' | 'saffron';

export interface TukuSkinDef {
  id: TukuSkinId;
  name: string;
  tagline: string;
  cost: number;
  jacketHex: string;
  jacketRgb: [number, number, number];
  scarfRgb: [number, number, number];
  accentRgb: [number, number, number];
}

export const TUKU_SKINS: readonly TukuSkinDef[] = [
  {
    id: 'teal',
    name: 'Patan Teal',
    tagline: 'Original Newar alley runner weave',
    cost: 0,
    jacketHex: '#2F7875',
    jacketRgb: [0.184, 0.471, 0.459],
    scarfRgb: [0.549, 0.255, 0.294],
    accentRgb: [0.871, 0.663, 0.294],
  },
  {
    id: 'crimson',
    name: 'Rato Crimson',
    tagline: 'Chariot-vermilion jacket with gold trim',
    cost: 40,
    jacketHex: '#A62B2B',
    jacketRgb: [0.651, 0.169, 0.169],
    scarfRgb: [0.16, 0.22, 0.28],
    accentRgb: [0.96, 0.78, 0.24],
  },
  {
    id: 'indigo',
    name: 'Himalayan Indigo',
    tagline: 'Midnight sky dye with marigold scarf',
    cost: 80,
    jacketHex: '#253D6E',
    jacketRgb: [0.145, 0.239, 0.431],
    scarfRgb: [0.90, 0.56, 0.14],
    accentRgb: [0.55, 0.88, 0.96],
  },
  {
    id: 'saffron',
    name: 'Saffron Champion',
    tagline: 'Sunlit festival gold & deep plum silk',
    cost: 140,
    jacketHex: '#D9821E',
    jacketRgb: [0.851, 0.510, 0.118],
    scarfRgb: [0.38, 0.14, 0.30],
    accentRgb: [1.0, 0.93, 0.55],
  },
] as const;

export type MissionMetric = 'vaults' | 'slides' | 'coins' | 'tease_burst' | 'blessings' | 'distance_350';

export interface MissionDef {
  id: string;
  label: string;
  metric: MissionMetric;
  target: number;
  rewardCoins: number;
}

export const MISSION_CATALOG: readonly MissionDef[] = [
  { id: 'vault_3', label: 'Vault 3 hurdles', metric: 'vaults', target: 3, rewardCoins: 25 },
  { id: 'coins_20', label: 'Collect 20 Brass Coins in one run', metric: 'coins', target: 20, rewardCoins: 25 },
  { id: 'slide_3', label: 'Slide under 3 overhead hazards', metric: 'slides', target: 3, rewardCoins: 25 },
  { id: 'tease_1', label: 'Win 1 Tease Dare speed burst', metric: 'tease_burst', target: 1, rewardCoins: 35 },
  { id: 'blessing_2', label: 'Gather 2 Festival Blessings', metric: 'blessings', target: 2, rewardCoins: 30 },
  { id: 'run_350', label: 'Sprint 350m in a single run', metric: 'distance_350', target: 350, rewardCoins: 30 },
] as const;

export interface ActiveMissionState {
  def: MissionDef;
  progress: number;
  completedThisRun: boolean;
}

export const STARTER_CHARM_COST = 20;

const STORAGE_KEY = 'lakhey-run.progression.v1';

interface StoredProgression {
  walletCoins: number;
  unlockedSkins: TukuSkinId[];
  equippedSkin: TukuSkinId;
  starterShields: number;
  activeMissionIds: string[];
  completedMissionIds: string[];
  nextMissionCursor: number;
  bestRankMeters: number;
}

export class ProgressionManager {
  private state: StoredProgression;
  private missions: ActiveMissionState[] = [];
  private runCoinsBanked = 0;

  constructor() {
    this.state = this.load();
    this.syncMissionInstances();
  }

  private load(): StoredProgression {
    const defaults: StoredProgression = {
      walletCoins: 0,
      unlockedSkins: ['teal'],
      equippedSkin: 'teal',
      starterShields: 0,
      activeMissionIds: ['vault_3', 'coins_20', 'slide_3'],
      completedMissionIds: [],
      nextMissionCursor: 3,
      bestRankMeters: 0,
    };
    const raw = readStoredValue(STORAGE_KEY);
    if (!raw) return defaults;
    try {
      const parsed = JSON.parse(raw) as Partial<StoredProgression>;
      const validIds = new Set<TukuSkinId>(TUKU_SKINS.map((s) => s.id));
      const unlocked = Array.isArray(parsed.unlockedSkins)
        ? parsed.unlockedSkins.filter((id): id is TukuSkinId => validIds.has(id as TukuSkinId))
        : ['teal' as TukuSkinId];
      if (!unlocked.includes('teal')) unlocked.unshift('teal');
      const equipped = parsed.equippedSkin && unlocked.includes(parsed.equippedSkin) ? parsed.equippedSkin : 'teal';
      const missionIds = new Set(MISSION_CATALOG.map((m) => m.id));
      const activeIds = Array.isArray(parsed.activeMissionIds)
        ? parsed.activeMissionIds.filter((id) => missionIds.has(id)).slice(0, 3)
        : defaults.activeMissionIds;
      while (activeIds.length < 3) {
        const next = MISSION_CATALOG.find((m) => !activeIds.includes(m.id));
        if (!next) break;
        activeIds.push(next.id);
      }
      const completedIds = Array.isArray(parsed.completedMissionIds)
        ? parsed.completedMissionIds.filter((id): id is string => typeof id === 'string' && activeIds.includes(id))
        : [];
      return {
        walletCoins: typeof parsed.walletCoins === 'number' && parsed.walletCoins >= 0 ? Math.floor(parsed.walletCoins) : 0,
        unlockedSkins: unlocked,
        equippedSkin: equipped,
        starterShields: typeof parsed.starterShields === 'number' && parsed.starterShields >= 0 ? Math.floor(parsed.starterShields) : 0,
        activeMissionIds: activeIds,
        completedMissionIds: completedIds,
        nextMissionCursor: typeof parsed.nextMissionCursor === 'number' ? parsed.nextMissionCursor % MISSION_CATALOG.length : 3,
        bestRankMeters: typeof parsed.bestRankMeters === 'number' && parsed.bestRankMeters >= 0 ? parsed.bestRankMeters : 0,
      };
    } catch {
      return defaults;
    }
  }

  private save(): void {
    writeStoredValue(STORAGE_KEY, JSON.stringify(this.state));
  }

  private syncMissionInstances(): void {
    this.missions = this.state.activeMissionIds
      .map((id) => MISSION_CATALOG.find((m) => m.id === id))
      .filter((def): def is MissionDef => Boolean(def))
      .map((def) => {
        const paid = this.state.completedMissionIds.includes(def.id);
        return { def, progress: paid ? def.target : 0, completedThisRun: paid };
      });
  }

  public startRun(): void {
    this.runCoinsBanked = 0;
    // Rotate out missions completed and paid in the previous run without reusing any ID active at rotation start
    const initialActiveIds = new Set(this.state.activeMissionIds);
    let rotated = false;
    for (let i = 0; i < this.state.activeMissionIds.length; i++) {
      const mState = this.missions[i];
      const id = this.state.activeMissionIds[i];
      if (mState?.completedThisRun || this.state.completedMissionIds.includes(id)) {
        rotated = true;
        for (let step = 0; step < MISSION_CATALOG.length; step++) {
          const idx = (this.state.nextMissionCursor + step) % MISSION_CATALOG.length;
          const candidate = MISSION_CATALOG[idx].id;
          if (!this.state.activeMissionIds.includes(candidate) && !initialActiveIds.has(candidate)) {
            this.state.activeMissionIds[i] = candidate;
            this.state.nextMissionCursor = (idx + 1) % MISSION_CATALOG.length;
            break;
          }
        }
      }
    }
    if (this.state.completedMissionIds.length > 0) {
      this.state.completedMissionIds = [];
      rotated = true;
    }
    this.syncMissionInstances();
    if (rotated) this.save();
  }

  public getWalletCoins(): number {
    return this.state.walletCoins;
  }

  public getUnlockedSkins(): readonly TukuSkinId[] {
    return this.state.unlockedSkins;
  }

  public getEquippedSkin(): TukuSkinId {
    return this.state.equippedSkin;
  }

  public getStarterShieldCount(): number {
    return this.state.starterShields;
  }

  public getActiveMissions(): readonly ActiveMissionState[] {
    return this.missions;
  }

  public getSoloRankTitle(distanceMeters = this.state.bestRankMeters): string {
    if (distanceMeters >= 2000) return 'Guardian Legend (2,000m+)';
    if (distanceMeters >= 1120) return 'Festival Torana Master (1,120m+)';
    if (distanceMeters >= 420) return 'Valley Loop Runner (420m+)';
    return 'Alley Challenger';
  }

  public getBestRankMeters(): number {
    return this.state.bestRankMeters;
  }

  public awardCoins(amount: number): void {
    if (amount <= 0) return;
    this.state.walletCoins += Math.floor(amount);
    this.save();
  }

  /** Syncs run-end coins and milestone rank safely (avoids double-crediting banked coins). */
  public finalizeRun(totalCoinsCollectedInRun: number, finalDistance: number): { earnedNewCoins: number } {
    const delta = Math.max(0, totalCoinsCollectedInRun - this.runCoinsBanked);
    this.runCoinsBanked = totalCoinsCollectedInRun;
    let changed = false;
    if (delta > 0) {
      this.state.walletCoins += delta;
      changed = true;
    }
    if (finalDistance > this.state.bestRankMeters) {
      this.state.bestRankMeters = Math.round(finalDistance * 10) / 10;
      changed = true;
    }
    if (changed) this.save();
    return { earnedNewCoins: delta };
  }

  public recordMetric(metric: MissionMetric, amount = 1, absoluteMode = false): MissionDef[] {
    const completed: MissionDef[] = [];
    for (const m of this.missions) {
      if (m.completedThisRun || m.def.metric !== metric) continue;
      m.progress = absoluteMode
        ? Math.min(m.def.target, Math.max(m.progress, amount))
        : Math.min(m.def.target, m.progress + amount);
      if (m.progress >= m.def.target) {
        m.completedThisRun = true;
        if (!this.state.completedMissionIds.includes(m.def.id)) {
          this.state.completedMissionIds.push(m.def.id);
          this.state.walletCoins += m.def.rewardCoins;
        }
        completed.push(m.def);
      }
    }
    if (completed.length > 0) this.save();
    return completed;
  }

  public selectOrBuySkin(skinId: TukuSkinId): { ok: boolean; reason?: string } {
    const def = TUKU_SKINS.find((s) => s.id === skinId);
    if (!def) return { ok: false, reason: 'Unknown skin' };
    if (this.state.unlockedSkins.includes(skinId)) {
      this.state.equippedSkin = skinId;
      this.save();
      return { ok: true };
    }
    if (this.state.walletCoins < def.cost) {
      return { ok: false, reason: `Need ${def.cost - this.state.walletCoins} more coins` };
    }
    this.state.walletCoins -= def.cost;
    this.state.unlockedSkins.push(skinId);
    this.state.equippedSkin = skinId;
    this.save();
    return { ok: true };
  }

  public buyStarterShield(): { ok: boolean; reason?: string } {
    if (this.state.starterShields >= 3) {
      return { ok: false, reason: 'Max 3 charms carried' };
    }
    if (this.state.walletCoins < STARTER_CHARM_COST) {
      return { ok: false, reason: `Need ${STARTER_CHARM_COST - this.state.walletCoins} more coins` };
    }
    this.state.walletCoins -= STARTER_CHARM_COST;
    this.state.starterShields += 1;
    this.save();
    return { ok: true };
  }

  public consumeStarterShield(): boolean {
    if (this.state.starterShields <= 0) return false;
    this.state.starterShields -= 1;
    this.save();
    return true;
  }
}
