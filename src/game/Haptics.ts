/**
 * Short vibration cues (T039). Uses the Vibration API, which Android browsers support; iPhone/iPad
 * browsers do not, so there the game keeps its existing sound and camera feedback only.
 *
 * T058 (owner decision): vibrate only on big moments, and gently (no pulse longer than 60 ms), so
 * players get used to it and never mistake it for a phone fault. Landings, Lakhey's footsteps,
 * close calls and the tease dare no longer vibrate.
 */
export class Haptics {
  public readonly supported = typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
  public enabled = true;

  /** Warning: first edge bump or a flag brush brings Lakhey closer. One soft tap. */
  public bump(): void { this.pulse(30); }
  /** Lakhey catches Tuku: a soft double pulse. */
  public catch(): void { this.pulse([40, 60, 60]); }
  /** Food power-up collected (Sel Roti or Samay Baji): one light tap. */
  public blessingPickup(): void { this.pulse(25); }
  /** The Sel Roti shield takes a hit: two light taps. */
  public shieldBreak(): void { this.pulse([30, 40, 30]); }

  private pulse(pattern: number | number[]): void {
    if (!this.enabled || !this.supported || document.hidden) return;
    try {
      navigator.vibrate(pattern);
    } catch {
      // Some browsers throw without a user gesture; vibration is optional feedback.
    }
  }
}
