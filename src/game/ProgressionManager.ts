import { readStoredValue, writeStoredValue } from './Settings';
import { lapAt } from './Laps';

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
  { id: 'vault_3', label: 'Jump over 3 hurdles', metric: 'vaults', target: 3, rewardCoins: 25 },
  { id: 'coins_20', label: 'Collect 20 coins in one run', metric: 'coins', target: 20, rewardCoins: 25 },
  { id: 'slide_3', label: 'Slide under 3 low bars', metric: 'slides', target: 3, rewardCoins: 25 },
  { id: 'tease_1', label: 'Win 1 tease speed boost', metric: 'tease_burst', target: 1, rewardCoins: 35 },
  { id: 'blessing_2', label: 'Collect 2 blessings', metric: 'blessings', target: 2, rewardCoins: 30 },
  { id: 'run_350', label: 'Run 350 m in one run', metric: 'distance_350', target: 350, rewardCoins: 30 },
] as const;

export interface ActiveMissionState {
  def: MissionDef;
  progress: number;
  completedThisRun: boolean;
}

export const STARTER_CHARM_COST = 20;

const SOLO_RANKS = [
  { meters: 2000, name: 'Guardian Legend' },
  { meters: 1120, name: 'Festival Torana Master' },
  { meters: 420, name: 'Valley Loop Runner' },
  { meters: 0, name: 'Alley Challenger' },
];
const rankDistance = new Intl.NumberFormat('en-US');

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
  private readonly isPractice: () => boolean;

  constructor(isPractice: () => boolean = () => false) {
    this.isPractice = isPractice;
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
    if (this.isPractice()) return;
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
    const rank = SOLO_RANKS[this.getSoloRankIndex(distanceMeters)];
    const lap = lapAt(distanceMeters);
    if (lap > 0) return `${rank.name} · Lap ${lap}`;
    return rank.meters > 0 ? `${rank.name} (${rankDistance.format(rank.meters)}m+)` : rank.name;
  }

  public getBazaarRankText(): string {
    if (lapAt(this.state.bestRankMeters) > 0) return `Rank: ${this.getSoloRankTitle()}`;
    const index = this.getSoloRankIndex(this.state.bestRankMeters);
    const rank = SOLO_RANKS[index];
    const next = SOLO_RANKS[index - 1];
    return `Rank: ${rank.name}${next ? ` · next rank at ${rankDistance.format(next.meters)} m` : ''}`;
  }

  private getSoloRankIndex(distanceMeters: number): number {
    const index = SOLO_RANKS.findIndex(rank => distanceMeters >= rank.meters);
    return index < 0 ? SOLO_RANKS.length - 1 : index;
  }

  public getBestRankMeters(): number {
    return this.state.bestRankMeters;
  }

  public awardCoins(amount: number): void {
    if (this.isPractice() || amount <= 0) return;
    this.state.walletCoins += Math.floor(amount);
    this.save();
  }

  /** Syncs run-end coins and milestone rank safely (avoids double-crediting banked coins). */
  public finalizeRun(totalCoinsCollectedInRun: number, finalDistance: number): { earnedNewCoins: number } {
    if (this.isPractice()) return { earnedNewCoins: 0 };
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
    if (this.isPractice()) return [];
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
    if (this.isPractice()) return { ok: false, reason: 'Unavailable during practice.' };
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
    if (this.isPractice()) return { ok: false, reason: 'Unavailable during practice.' };
    if (this.state.starterShields >= 3) {
      return { ok: false, reason: 'You can carry 3 at most.' };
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
    if (this.isPractice() || this.state.starterShields <= 0) return false;
    this.state.starterShields -= 1;
    this.save();
    return true;
  }
}
