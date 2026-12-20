import type { GameManager } from '../game/GameManager';
import { isTouchDevice } from '../game/Settings';
import type { InputAction } from '../types';
import { TEASE_RULE } from './FirstMinuteHints';

const STORAGE_KEY = 'lakhey-run.controls.v1';
const PRACTICE_FEEDBACK = 'The game waits until you press Play.';
const STEPS = [
  {
    action: 'LEFT',
    icon: 'M21 12H3m7-7-7 7 7 7',
    title: 'Move left',
    touchHint: 'Swipe left to change lanes.',
    keyHint: 'Press Left arrow or A to change lanes.',
    lane: 0,
  },
  {
    action: 'RIGHT',
    icon: 'M3 12h18m-7-7 7 7-7 7',
    title: 'Move right',
    touchHint: 'Swipe right to change lanes.',
    keyHint: 'Press Right arrow or D to change lanes.',
    lane: 2,
  },
  {
    action: 'JUMP',
    icon: 'M12 21V3m-7 7 7-7 7 7',
    title: 'Jump',
    touchHint: 'Swipe up to jump over low obstacles.',
    keyHint: 'Press Up arrow, W, or Space to jump over low obstacles.',
    lane: 1,
  },
  {
    action: 'SLIDE',
    icon: 'M12 3v18m-7-7 7 7 7-7',
    title: 'Slide',
    touchHint: 'Swipe down to slide under low beams and flags.',
    keyHint: 'Press Down arrow or S to slide under low beams and flags.',
    lane: 1,
  },
] as const;

/** A safe, pre-run rehearsal. It never moves the player or changes collision timing. */
export class ControlsTutorial {
  private dialog = document.getElementById('controls-tutorial') as HTMLDialogElement;
  private pad = document.getElementById('tutorial-pad')!;
  private guide = this.dialog.querySelector<HTMLElement>('.tutorial-street')!;
  private dots = this.dialog.querySelector('.steps')!;
  private step = 0;
  private seen = false;
  private startAfter = false;
  private returnFocus?: HTMLElement;
  private get stepCount(): number { return STEPS.length + (this.startAfter ? 0 : 2); }
  private get isLastStep(): boolean { return this.step === this.stepCount - 1; }

  constructor(private game: GameManager) {
    try { this.seen = localStorage.getItem(STORAGE_KEY) === 'seen'; } catch { /* Session-only fallback. */ }
    document.getElementById('tutorial-next')!.addEventListener('click', () => this.advance());
    document.getElementById('tutorial-skip')!.addEventListener('click', () => {
      if (this.isLastStep) {
        this.step--;
        this.render();
      } else this.finish();
    });
    this.dialog.addEventListener('cancel', (event) => { event.preventDefault(); this.finish(); });

    let pointer: { id: number; x: number; y: number } | undefined;
    this.pad.addEventListener('pointerdown', (event) => {
      if (!event.isPrimary || event.button !== 0) return;
      pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
      this.pad.setPointerCapture(event.pointerId);
    });
    this.pad.addEventListener('pointermove', (event) => {
      if (!pointer || pointer.id !== event.pointerId) return;
      const dx = event.clientX - pointer.x;
      const dy = event.clientY - pointer.y;
      if (Math.max(Math.abs(dx), Math.abs(dy)) <= 30) return;
      pointer = undefined; // One step per gesture, including long swipes.
      const action = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'LEFT' : 'RIGHT') : (dy < 0 ? 'JUMP' : 'SLIDE');
      this.practice(action);
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      this.pad.addEventListener(type, () => { pointer = undefined; });
    }
  }

  public isOpen(): boolean { return this.dialog.open; }

  public allowAction(action: InputAction): boolean {
    if (this.isOpen()) {
      this.practice(action);
      return false;
    }
    if (!this.seen && !this.game.isPracticeRun() && this.game.getState() === 'READY' &&
        ['START', 'LEFT', 'RIGHT', 'JUMP', 'SLIDE', 'RETRY'].includes(action)) {
      this.open(true);
      return false;
    }
    return true;
  }

  public open(startAfter = false): void {
    if (this.isOpen()) return;
    this.returnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : undefined;
    this.startAfter = startAfter;
    this.step = 0;
    this.render();
    this.dialog.showModal();
    document.getElementById('tutorial-next')!.focus();
  }

  private practice(action: InputAction): void {
    const current = STEPS[this.step];
    if (!current) return;
    if (action === current.action) this.advance();
    else if (['LEFT', 'RIGHT', 'JUMP', 'SLIDE'].includes(action)) {
      document.getElementById('tutorial-feedback')!.textContent = `Try again. ${isTouchDevice() ? current.touchHint : current.keyHint}`;
    }
  }

  private advance(): void {
    if (this.isLastStep) this.finish();
    else { this.step++; this.render(); }
  }

  private render(): void {
    const touch = isTouchDevice();
    const tease = this.step === STEPS.length;
    const current = STEPS[this.step];
    const street = !current && !tease;
    this.pad.hidden = street;
    this.pad.dataset.practice = tease ? 'tease' : 'move';
    this.pad.setAttribute('aria-label', tease ? 'Tease Lakhey' : touch ? 'Swipe practice area' : 'Controls practice area');
    this.guide.hidden = !street;
    document.getElementById('tutorial-progress')!.textContent = `How to play · ${this.step + 1} of ${this.stepCount}`;
    this.dots.replaceChildren(...Array.from({ length: this.stepCount }, (_, index) => {
      const dot = document.createElement('li');
      if (index === this.step) dot.setAttribute('aria-current', 'step');
      return dot;
    }));
    document.getElementById('tutorial-title')!.textContent = current?.title ?? (tease ? 'Tease Lakhey (risky)' : 'On the street');
    document.getElementById('tutorial-hint')!.textContent = current
      ? (touch ? current.touchHint : current.keyHint)
      : tease ? TEASE_RULE : 'What helps you, and what to avoid.';
    this.pad.querySelectorAll('.tutorial-lanes > span').forEach((lane, index) => {
      lane.classList.toggle('is-target', current?.lane === index);
    });
    this.pad.querySelector('#tutorial-symbol path')!.setAttribute('d', current?.icon ??
      'M4 19v-3H2V4h20v12H9l-5 3Zm4-9h.01m8 0h.01m-7 2a4 4 0 0 0 6 0');
    const padLabel = document.getElementById('tutorial-pad-label')!;
    padLabel.hidden = tease;
    padLabel.textContent = touch ? 'Swipe here to try it' : 'Press the key, or drag in the box';
    const keyboard = document.getElementById('tutorial-keyboard')!;
    keyboard.hidden = !tease;
    keyboard.textContent = touch ? 'Tap Tease during a run.' : 'Press T or E, or click Tease during a run.';
    const feedback = document.getElementById('tutorial-feedback')!;
    feedback.hidden = !current;
    feedback.textContent = PRACTICE_FEEDBACK;
    document.getElementById('tutorial-skip')!.textContent = this.isLastStep ? 'Back' : 'Skip';
    document.getElementById('tutorial-next')!.textContent = this.isLastStep ? 'Done' : 'Next';
  }

  private finish(): void {
    if (!this.game.isPracticeRun()) {
      this.seen = true;
      try { localStorage.setItem(STORAGE_KEY, 'seen'); } catch { /* Do not block play. */ }
    }
    this.dialog.close();
    if (this.startAfter) {
      this.game.triggerAction('START', 'Controls tutorial completed or skipped');
      document.getElementById('application-canvas')!.focus();
    } else if (this.returnFocus?.isConnected) this.returnFocus.focus();
  }
}
