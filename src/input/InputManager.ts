import { InputAction } from '../types';

export class InputManager {
  private listeners: Array<(action: InputAction, source: string) => void> = [];
  private abortController = new AbortController();
  private pointerStartX = 0;
  private pointerStartY = 0;
  private pointerStartTime = 0;
  private isPointerDown = false;
  private swipeConsumed = false;
  private lastSwipeAction: InputAction | null = null;
  private activeKeys = new Set<string>();

  private tapHalfSteer = false;
  private canTapSteer: () => boolean = () => false;

  private readonly SWIPE_THRESHOLD = 30; // pixels

  constructor(targetElement: HTMLElement) {
    this.setupKeyboard();
    this.setupTouchGestures(targetElement);
  }

  public setTapHalfSteer(enabled: boolean, canSteer: () => boolean): void {
    this.tapHalfSteer = enabled;
    this.canTapSteer = canSteer;
  }

  public onAction(callback: (action: InputAction, source: string) => void): void {
    this.listeners.push(callback);
  }

  public triggerAction(action: InputAction, source: string): void {
    for (const listener of this.listeners) {
      listener(action, source);
    }
  }

  private setupKeyboard(): void {
    const { signal } = this.abortController;
    window.addEventListener('keydown', (e: KeyboardEvent) => {
      // Keep text entry isolated and native Space/Enter activation on buttons/links.
      // Other game shortcuts must still work after clicking a gameplay control.
      const target = e.target instanceof HTMLElement ? e.target : null;
      if (e.defaultPrevented || target?.closest('input, textarea, select, [contenteditable="true"]') ||
          (target?.closest('button, a') && ['Space', 'Enter'].includes(e.code))) return;
      // Prevent browser scroll for game controls
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
      }

      // Ignore auto-repeat for all keys: holding a key must not repeat jumps, chain lane
      // changes into an edge bump, or re-slide with a one-frame standing gap.
      if (e.repeat) { // QA-02: also stops held P/Escape from toggling pause at key-repeat rate
        return;
      }

      // Track active keys
      this.activeKeys.add(e.code);

      switch (e.code) {
        case 'ArrowLeft':
        case 'KeyA':
          this.triggerAction('LEFT', `Keyboard [${e.code}]`);
          break;
        case 'ArrowRight':
        case 'KeyD':
          this.triggerAction('RIGHT', `Keyboard [${e.code}]`);
          break;
        case 'Space':
        case 'ArrowUp':
        case 'KeyW':
          this.triggerAction('JUMP', `Keyboard [${e.code}]`);
          break;
        case 'ArrowDown':
        case 'KeyS':
          this.triggerAction('SLIDE', `Keyboard [${e.code}]`);
          break;
        case 'KeyT':
        case 'KeyE':
          this.triggerAction('TEASE', `Keyboard [${e.code}]`);
          break;
        case 'KeyR':
          this.triggerAction('RESET', 'Keyboard [R]');
          break;
        case 'KeyP':
        case 'Escape':
          this.triggerAction('PAUSE', 'Keyboard [P]');
          break;
        case 'Enter':
          this.triggerAction('START', 'Keyboard [Enter]');
          break;
      }
    }, { signal });

    window.addEventListener('keyup', (e: KeyboardEvent) => {
      this.activeKeys.delete(e.code);
    }, { signal });
  }

  private setupTouchGestures(target: HTMLElement): void {
    const { signal } = this.abortController;
    target.addEventListener('pointerdown', (e: PointerEvent) => {
      // Only track primary touch/left mouse button
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      if (!e.isPrimary) return;

      this.pointerStartX = e.clientX;
      this.pointerStartY = e.clientY;
      this.pointerStartTime = performance.now();
      this.isPointerDown = true;
      this.swipeConsumed = false;
      this.lastSwipeAction = null;
      target.setPointerCapture(e.pointerId);
    }, { signal });

    target.addEventListener('pointermove', (e: PointerEvent) => {
      if (!e.isPrimary || !this.isPointerDown) return;

      const dx = e.clientX - this.pointerStartX;
      const dy = e.clientY - this.pointerStartY;
      const absX = Math.abs(dx);
      const absY = Math.abs(dy);

      let action: InputAction | null = null;
      let source = '';
      if (absX > absY) {
        if (dx < -this.SWIPE_THRESHOLD) { action = 'LEFT'; source = `Swipe Left (${Math.round(absX)}px)`; }
        else if (dx > this.SWIPE_THRESHOLD) { action = 'RIGHT'; source = `Swipe Right (${Math.round(absX)}px)`; }
      } else {
        if (dy < -this.SWIPE_THRESHOLD) { action = 'JUMP'; source = `Swipe Up / Jump (${Math.round(absY)}px)`; }
        else if (dy > this.SWIPE_THRESHOLD) { action = 'SLIDE'; source = `Swipe Down / Slide (${Math.round(absY)}px)`; }
      }
      if (!action) return;

      // Follow continued drags without repeating their action. Re-anchoring also
      // lets a turn start at the latest position rather than behind a long tail.
      this.pointerStartX = e.clientX;
      this.pointerStartY = e.clientY;
      if (action === this.lastSwipeAction) return;
      this.swipeConsumed = true;
      this.lastSwipeAction = action;
      this.triggerAction(action, source);
    }, { signal });

    const finishPointer = (e: PointerEvent) => {
      if (!e.isPrimary || !this.isPointerDown) return;
      const dx = e.clientX - this.pointerStartX;
      const dy = e.clientY - this.pointerStartY;
      const elapsed = performance.now() - this.pointerStartTime;

      // If it wasn't a swipe and was a quick tap (< 350ms, < 15px drift)
      if (!this.swipeConsumed && Math.abs(dx) < 15 && Math.abs(dy) < 15 && elapsed < 350) {
        if (this.tapHalfSteer && this.canTapSteer()) {
          const rect = target.getBoundingClientRect();
          const ratio = rect.width > 0 ? (e.clientX - rect.left) / rect.width : 0.5;
          if (ratio < 0.42) this.triggerAction('LEFT', 'Tap Left Half');
          else if (ratio > 0.58) this.triggerAction('RIGHT', 'Tap Right Half');
          else this.triggerAction('JUMP', 'Tap Center Jump');
        } else {
          this.triggerAction('START', 'Canvas Tap');
        }
      }

      this.isPointerDown = false;
      this.swipeConsumed = false;
      this.lastSwipeAction = null;
    };

    target.addEventListener('pointerup', finishPointer, { signal });
    const cancelPointer = () => {
      this.isPointerDown = false;
      this.swipeConsumed = false;
      this.lastSwipeAction = null;
    };
    target.addEventListener('pointercancel', cancelPointer, { signal });
    target.addEventListener('lostpointercapture', cancelPointer, { signal });
    window.addEventListener('blur', cancelPointer, { signal });
  }

  public dispose(): void {
    this.abortController.abort();
    this.listeners = [];
    this.activeKeys.clear();
  }
}
