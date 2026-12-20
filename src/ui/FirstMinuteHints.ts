import { GameManager } from '../game/GameManager';
import { readStoredValue, writeStoredValue } from '../game/Settings';
import type { GameTelemetryPayload } from '../game/GameManager';

const TEASE_SEEN_KEY = 'lakhey-run.tease-hint.v1';
export const TEASE_RULE = `Lakhey comes closer. Clear the next obstacle within ${GameManager.TEASE_CHALLENGE_WINDOW} seconds for a speed boost.`;
const MULTIPLIER_RULE = '2x skill bonuses · Clear hazards, collect food or chain coins before the meter runs out';
export const FLAG_RULE = 'Flags bring Lakhey closer instead of ending your run · Slide to clear';

/** Guidance only; no input interception or gameplay timing changes. */
export class FirstMinuteHints {
  private element = document.getElementById('first-minute-hint')!;
  private teaseSeen = readStoredValue(TEASE_SEEN_KEY) === 'seen';
  private multiplierSeen = false;
  private multiplierPending = false;
  private flagSeen = false;
  private teaseUntil = 0;
  private multiplierUntil = 0;
  private flagUntil = 0;
  private runId?: number;

  public update(payload: GameTelemetryPayload, dare: boolean, practice = false): void {
    const now = performance.now();
    if (this.runId !== payload.runId) {
      this.runId = payload.runId;
      this.teaseUntil = this.multiplierUntil = this.flagUntil = 0;
    }
    this.element.hidden = true;
    if (payload.state !== 'RUNNING' || practice) return;
    if (payload.multiplier > 1 && !this.multiplierSeen) this.multiplierPending = true;
    if (dare && !this.teaseSeen) {
      this.teaseSeen = true;
      writeStoredValue(TEASE_SEEN_KEY, 'seen');
      this.teaseUntil = now + 7000;
    }
    if (payload.hasFlagHazard && !this.flagSeen) {
      this.flagSeen = true;
      this.flagUntil = now + 7000;
    }
    let message = '';
    if (now < this.teaseUntil) message = TEASE_RULE;
    else if (now < this.flagUntil) message = FLAG_RULE;
    else if (this.multiplierPending && !dare) {
      this.multiplierSeen = true;
      this.multiplierPending = false;
      this.multiplierUntil = now + 7000;
    }
    if (!message && now < this.multiplierUntil) message = MULTIPLIER_RULE;
    if (message) {
      if (this.element.textContent !== message) this.element.textContent = message;
      this.element.hidden = false;
    }
  }
}
