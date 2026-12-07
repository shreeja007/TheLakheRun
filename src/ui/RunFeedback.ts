import { GameManager, type GameTelemetryPayload } from '../game/GameManager';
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

    if (dare) {
      // Pinned for the entire dare, including biome/record events and pause/resume.
      this.dare = true;
      this.biome = payload.currentBiome;
      this.lastEvent = activeCallout;
      this.show('Clear the next hazard!', 5, 0, 'dare');
      return;
    }
    if (this.dare) { this.clear(); this.dare = false; }

    const locationChanged = this.biome !== payload.currentBiome;
    if (locationChanged) {
      this.biome = payload.currentBiome;
      this.show(payload.biomeName, 2, 1100, 'location');
    }
    if (!activeCallout || activeCallout === this.lastEvent) return;
    this.lastEvent = activeCallout;

    if (activeCallout.type === 'MILESTONE_CLEARED') {
      // One announcement for the transition and its existing awarded bonus.
      this.show(payload.biomeName, 2, 1100, 'location', activeCallout.points);
    } else if (activeCallout.type === 'RECORD_BROKEN') {
      this.show('New personal best', 3, 1300, 'record');
    } else if (activeCallout.type === 'LAKHEY_DOMAIN_ENTER') {
      this.show(activeCallout.title, 4, 2400, 'domain');
    } else if (activeCallout.type === 'LAKHEY_DOMAIN_SURVIVED') {
      this.show(activeCallout.title, 4, 2000, 'pickup', activeCallout.points);
    } else if (activeCallout.type === 'RATH_APPROACH' || activeCallout.type === 'RIVER_APPROACH' || activeCallout.type === 'SINGLE_BRIDGE_ENTER') {
      this.show(activeCallout.title, 4, 2200, 'warning');
    } else if (activeCallout.type === 'RIVER_CLEARED' || activeCallout.type === 'SINGLE_BRIDGE_CLEARED') {
      this.show(activeCallout.title, 3, 1800, 'pickup', activeCallout.points);
    } else if (activeCallout.type === 'EDGE_BUMP' || activeCallout.type === 'FLAG_BRUSH' ||
      activeCallout.type === 'PULU_KISI_CHARGE') {
      // A warning outranks pickup, record, location, and routine skill callouts.
      this.show(activeCallout.title, 4, 1300, 'warning');
    } else if (activeCallout.type === 'BLESSING_SAVED') {
      this.show('🛡️ SHIELD SAVED!', 4, 1400, 'warning');
    } else if (activeCallout.type === 'BLESSING_COLLECTED') {
      this.show('Sel Roti shield · Blocks one crash', 3, 3200, 'pickup', activeCallout.points);
    } else if (activeCallout.type === 'SAMAY_BAJI_OFFERING') {
      this.show(`Samay Baji · Lakhey stops for ${GameManager.OFFERING_DISTRACTION_DURATION} s to eat, giving you a lead`, 3, 3200, 'pickup', activeCallout.points);
    } else if (activeCallout.type === 'PULU_KISI_EVADED' && activeCallout.puluWasCharge) {
      // Matador-dodging a barricade-smashing Pulu Kisi charge supersedes the charge warning immediately.
      this.show(activeCallout.title, 4, 1800, 'pickup', activeCallout.points);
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
