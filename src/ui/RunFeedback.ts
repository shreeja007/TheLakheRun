import { GameManager, type GameTelemetryPayload } from '../game/GameManager';
import { BLESSING_TUNING } from '../game/BlessingTuning';
import type { BiomeType, GameState, SkillCalloutEvent } from '../types';

/** One short HUD message; scoring/audio/3D effects remain owned by the game. */
export class RunFeedback {
  private element = document.getElementById('run-feedback')!;
  private text = document.getElementById('run-feedback-text')!;
  private points = document.getElementById('run-feedback-points')!;
  private timer?: number;
  private priority = 0;
  private lastRoutineAt = -Infinity;
  private biome?: BiomeType;
  private lastEvent?: SkillCalloutEvent;
  private state?: GameState;
  private runId?: number;
  private dare = false;

  public update(payload: GameTelemetryPayload, dare = false): void {
    const { state, activeCallout } = payload;
    const freshRun = state === 'RUNNING' &&
      ((this.state !== 'RUNNING' && this.state !== 'PAUSED') || payload.runId !== this.runId);
    this.state = state;
    this.runId = payload.runId;

    if (freshRun) {
      this.clear();
      this.biome = undefined;
      this.lastEvent = undefined;
      this.lastRoutineAt = -Infinity;
    }
    if (state !== 'RUNNING') {
      this.clear();
      this.dare = false;
      this.lastEvent = activeCallout; // Consume interrupted events; never replay on Resume.
      if (state === 'READY') this.biome = undefined;
      return;
    }

    if (activeCallout?.lap && activeCallout !== this.lastEvent) {
      this.lastEvent = activeCallout;
      this.biome = payload.currentBiome;
      this.show(activeCallout.title, 6, 2000, 'pickup', activeCallout.points);
      return;
    }

    if (dare) {
      // Pinned for the entire dare, including biome/record events and pause/resume,
      // while safety warnings always take priority.
      this.dare = true;
      this.biome = payload.currentBiome;
      this.show('Clear the next hazard!', 4, 0, 'dare');
      if (activeCallout && activeCallout !== this.lastEvent) {
        this.lastEvent = activeCallout;
        this.showSafetyWarning(activeCallout);
      }
      return;
    }
    if (this.dare) {
      this.dare = false;
      if (this.element.dataset.kind === 'dare') this.clear();
    }

    const locationChanged = this.biome !== payload.currentBiome;
    if (locationChanged) {
      this.biome = payload.currentBiome;
      this.show(payload.biomeName, 2, 1100, 'location');
    }
    if (!activeCallout || activeCallout === this.lastEvent) return;
    this.lastEvent = activeCallout;

    if (this.showSafetyWarning(activeCallout)) return;

    if (activeCallout.type === 'MILESTONE_CLEARED') {
      // One announcement for the transition and its existing awarded bonus.
      this.show(payload.biomeName, 2, 1100, 'location', activeCallout.points);
    } else if (activeCallout.type === 'RECORD_BROKEN') {
      this.show('New personal best', 3, 1300, 'record');
    } else if (activeCallout.type === 'LAKHEY_DOMAIN_SURVIVED') {
      this.show(activeCallout.title, 4, 2000, 'pickup', activeCallout.points);
    } else if (activeCallout.type === 'RIVER_CLEARED' || activeCallout.type === 'SINGLE_BRIDGE_CLEARED') {
      this.show(activeCallout.title, 3, 1800, 'pickup', activeCallout.points);
    } else if (activeCallout.type === 'BLESSING_COLLECTED') {
      this.show(`Sel Roti · Blocks one crash for ${BLESSING_TUNING.pickupShieldSeconds}\u00a0s`, 3, 3200, 'pickup', activeCallout.points);
    } else if (activeCallout.type === 'SAMAY_BAJI_OFFERING') {
      this.show(`Samay Baji · Lakhey stops for ${GameManager.OFFERING_DISTRACTION_DURATION} s to eat, giving you a lead`, 3, 3200, 'pickup', activeCallout.points);
    } else if (activeCallout.type === 'PULU_KISI_EVADED' && activeCallout.puluWasCharge) {
      // Matador-dodging a barricade-smashing Pulu Kisi charge supersedes the charge warning immediately.
      this.show(activeCallout.title, 6, 1800, 'pickup', activeCallout.points);
    } else if (
      activeCallout.type === 'RATH_ROPE_VAULT' ||
      activeCallout.type === 'RATH_HAUL_SURGE' ||
      activeCallout.type === 'RATH_PROCESSION_SLIP'
    ) {
      this.show(activeCallout.title, 4, 1800, 'pickup', activeCallout.points);
    } else {
      const now = performance.now();
      if (now - this.lastRoutineAt < 650) return;
      // Combo events upgrade the multiplier; their nominal points are not awarded by ScoreManager.
      const awarded = activeCallout.type === 'COMBO_SURGE' ? 0 : activeCallout.points;
      if (this.show(activeCallout.title, 1, 850, 'skill', awarded)) this.lastRoutineAt = now;
    }
  }

  private showSafetyWarning(callout: SkillCalloutEvent): boolean {
    if (callout.type === 'LAKHEY_DOMAIN_ENTER') {
      this.show(callout.title, 6, 2400, 'domain');
      return true;
    }
    if (callout.type === 'RATH_APPROACH' || callout.type === 'RIVER_APPROACH' || callout.type === 'SINGLE_BRIDGE_ENTER') {
      this.show(callout.title, 6, 2200, 'warning');
      return true;
    }
    if (callout.type === 'EDGE_BUMP' || callout.type === 'FLAG_BRUSH' ||
        callout.type === 'POT_SMASHED' || callout.type === 'PULU_KISI_CHARGE' ||
        callout.type === 'RACE_HEART_LOST') {
      // A warning outranks dare, pickup, record, location, and routine skill callouts.
      this.show(callout.title, 6, 1300, 'warning');
      return true;
    }
    if (callout.type === 'BLESSING_SAVED') {
      this.show('🛡️ SHIELD SAVED!', 6, 1400, 'warning');
      return true;
    }
    return false;
  }

  private show(text: string, priority: number, duration: number, kind: string, points = 0): boolean {
    if (this.priority > priority) return false;
    if (this.timer !== undefined) clearTimeout(this.timer);
    this.priority = priority;
    this.text.textContent = text;
    this.points.textContent = points > 0 ? `+${points}` : '';
    this.element.dataset.kind = kind;
    this.element.hidden = false;
    this.timer = duration > 0 ? window.setTimeout(() => this.clear(), duration) : undefined;
    return true;
  }

  public clear(): void {
    if (this.timer !== undefined) clearTimeout(this.timer);
    this.timer = undefined;
    this.priority = 0;
    this.element.hidden = true;
    this.text.textContent = '';
    this.points.textContent = '';
  }
}
