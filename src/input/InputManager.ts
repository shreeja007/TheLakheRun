import { InputAction } from '../types';

export class InputManager {
  private listeners: Array<(action: InputAction, source: string) => void> = [];
  private pointerStartX = 0;
  private pointerStartY = 0;
  private pointerStartTime = 0;
  private isPointerDown = false;
  private swipeConsumed = false;
  private lastSwipeAction: InputAction | null = null;
  private activeKeys = new Set<string>();

  private readonly SWIPE_THRESHOLD = 30; // pixels

  constructor(targetElement: HTMLElement) {
    this.setupKeyboard();
    this.setupTouchGestures(targetElement);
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

      // Ignore auto-repeat for movement keys: holding a key must not repeat jumps, chain lane
      // changes into an edge bump, or re-slide with a one-frame standing gap.
      if (e.repeat && ['Space', 'ArrowUp', 'KeyW', 'ArrowLeft', 'KeyA', 'ArrowRight', 'KeyD', 'ArrowDown', 'KeyS'].includes(e.code)) {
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
    });

    window.addEventListener('keyup', (e: KeyboardEvent) => {
      this.activeKeys.delete(e.code);
    });
  }

  private setupTouchGestures(target: HTMLElement): void {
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
    });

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
    });

    const finishPointer = (e: PointerEvent) => {
      if (!e.isPrimary || !this.isPointerDown) return;
      const dx = e.clientX - this.pointerStartX;
      const dy = e.clientY - this.pointerStartY;
      const elapsed = performance.now() - this.pointerStartTime;

      // If it wasn't a swipe and was a quick tap (< 350ms, < 15px drift)
      if (!this.swipeConsumed && Math.abs(dx) < 15 && Math.abs(dy) < 15 && elapsed < 350) {
        this.triggerAction('START', 'Canvas Tap');
      }

      this.isPointerDown = false;
      this.swipeConsumed = false;
      this.lastSwipeAction = null;
    };

    target.addEventListener('pointerup', finishPointer);
    const cancelPointer = () => {
      this.isPointerDown = false;
      this.swipeConsumed = false;
      this.lastSwipeAction = null;
    };
    target.addEventListener('pointercancel', cancelPointer);
    target.addEventListener('lostpointercapture', cancelPointer);
    window.addEventListener('blur', cancelPointer);
  }

  public dispose(): void {
    this.listeners = [];
    this.activeKeys.clear();
  }
}
