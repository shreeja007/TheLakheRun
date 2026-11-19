import { ANIME_LOOK } from './AnimeLook';
import { loadSettings } from '../game/Settings';

/**
 * T066 Anime Screen Effects (Speed lines + Impact frame).
 * Active only when ANIME_LOOK (?anime=1) is true.
 * When false, the class is inert and creates zero DOM elements.
 */
export class AnimeScreenFx {
  private canvas?: HTMLCanvasElement;
  private ctx?: CanvasRenderingContext2D;
  private impactEl?: HTMLDivElement;

  private speedLinesActive = false;
  private speedLinesStartTime = 0;
  private speedLinesDuration = 0;
  private speedLinesIntensity = 0.5;
  private speedLinesRafId: number | null = null;

  private impactActive = false;
  private impactStartTime = 0;
  private impactRafId: number | null = null;
  private lastFlashTime = -Infinity;
  private impactSafetyTimer: number | null = null;

  private supportsBackdropFilter = false;
  private boundResize: () => void;
  private boundVisibilityChange: () => void;

  constructor() {
    this.boundResize = () => this.resize();
    this.boundVisibilityChange = () => {
      if (typeof document !== 'undefined' && document.hidden) {
        this.stop();
      }
    };

    if (!ANIME_LOOK || typeof document === 'undefined') {
      return;
    }

    this.supportsBackdropFilter =
      typeof CSS !== 'undefined' &&
      typeof CSS.supports === 'function' &&
      (CSS.supports('backdrop-filter', 'invert(1)') || CSS.supports('-webkit-backdrop-filter', 'invert(1)'));

    // 1. Full-screen speed lines canvas overlay
    this.canvas = document.createElement('canvas');
    this.canvas.id = 'anime-speed-lines';
    this.canvas.style.position = 'fixed';
    this.canvas.style.top = '0';
    this.canvas.style.left = '0';
    this.canvas.style.width = '100%';
    this.canvas.style.height = '100%';
    this.canvas.style.pointerEvents = 'none';
    this.canvas.style.display = 'none';
    this.canvas.style.zIndex = '3';

    const ctx = this.canvas.getContext('2d');
    if (ctx) {
      this.ctx = ctx;
    }

    // 2. Full-screen impact frame overlay
    this.impactEl = document.createElement('div');
    this.impactEl.id = 'anime-impact-frame';
    this.impactEl.style.position = 'fixed';
    this.impactEl.style.top = '0';
    this.impactEl.style.left = '0';
    this.impactEl.style.width = '100%';
    this.impactEl.style.height = '100%';
    this.impactEl.style.pointerEvents = 'none';
    this.impactEl.style.display = 'none';
    this.impactEl.style.zIndex = '4';

    // Mount above application-canvas, below HUD/menus
    const appCanvas = document.getElementById('application-canvas');
    if (appCanvas && appCanvas.parentNode) {
      appCanvas.parentNode.insertBefore(this.canvas, appCanvas.nextSibling);
      appCanvas.parentNode.insertBefore(this.impactEl, appCanvas.nextSibling);
    } else {
      document.body.appendChild(this.canvas);
      document.body.appendChild(this.impactEl);
    }

    // Ensure HUD overlay container sits above screen effects
    const overlay = document.getElementById('overlay');
    if (overlay && !overlay.style.zIndex) {
      overlay.style.zIndex = '10';
    }

    this.resize();
    window.addEventListener('resize', this.boundResize);
    document.addEventListener('visibilitychange', this.boundVisibilityChange);
  }

  public isReducedMotion(): boolean {
    if (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return true;
    }
    try {
      const settings = loadSettings();
      return Boolean(settings.reduceShake);
    } catch {
      return false;
    }
  }

  public burstSpeedLines(seconds: number, intensity = 0.5): void {
    if (!ANIME_LOOK || !this.canvas || !this.ctx || this.isReducedMotion()) {
      return;
    }

    const durationMs = Math.max(0, seconds * 1000);
    if (durationMs <= 0) return;

    const clampedIntensity = Math.max(0.1, Math.min(1.0, intensity));
    const now = performance.now();

    if (this.speedLinesActive) {
      const elapsed = now - this.speedLinesStartTime;
      const remaining = Math.max(0, this.speedLinesDuration - elapsed);
      this.speedLinesDuration = Math.max(remaining, durationMs);
      this.speedLinesStartTime = now;
      this.speedLinesIntensity = Math.max(this.speedLinesIntensity, clampedIntensity);
      return;
    }

    this.speedLinesActive = true;
    this.speedLinesStartTime = now;
    this.speedLinesDuration = durationMs;
    this.speedLinesIntensity = clampedIntensity;

    this.resize();
    this.canvas.style.display = 'block';

    if (this.speedLinesRafId !== null) {
      cancelAnimationFrame(this.speedLinesRafId);
    }
    this.speedLinesRafId = requestAnimationFrame(this.renderSpeedLines);
  }

  private renderSpeedLines = (): void => {
    if (!this.speedLinesActive || !this.canvas || !this.ctx) return;

    const now = performance.now();
    const elapsed = now - this.speedLinesStartTime;

    if (elapsed >= this.speedLinesDuration) {
      this.stopSpeedLines();
      return;
    }

    const progress = elapsed / this.speedLinesDuration;
    // Fade in over first 15%, fade out over remaining 85%
    const envelope = progress < 0.15 ? progress / 0.15 : Math.max(0, (1 - progress) / 0.85);

    const w = window.innerWidth;
    const h = window.innerHeight;
    this.ctx.clearRect(0, 0, w, h);

    const cx = w * 0.5;
    const cy = h * 0.5;
    const shortSide = Math.min(w, h);
    const clearRadius = shortSide * 0.35;
    const maxRadius = Math.hypot(cx, cy) + 30;

    const count = Math.round(40 + 20 * Math.min(1, Math.max(0, this.speedLinesIntensity)));
    const baseAlpha = 0.35 * Math.min(1, Math.max(0.2, this.speedLinesIntensity));

    for (let i = 0; i < count; i++) {
      const angleBase = (i / count) * Math.PI * 2;
      const angleJitter = (Math.random() - 0.5) * ((Math.PI * 2) / count) * 0.75;
      const theta = angleBase + angleJitter;

      const rIn = clearRadius * (1.0 + 0.3 * Math.random());
      const rOut = maxRadius * (0.92 + 0.12 * Math.random());
      const hw = 1.0 + 1.6 * this.speedLinesIntensity * (0.7 + 0.6 * Math.random());

      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      const x0 = cx + rIn * cosT;
      const y0 = cy + rIn * sinT;

      const ox = cx + rOut * cosT;
      const oy = cy + rOut * sinT;
      const nx = -sinT * hw;
      const ny = cosT * hw;

      const lineAlpha = Math.min(0.35, baseAlpha * envelope * (0.65 + 0.35 * Math.random()));
      this.ctx.fillStyle = `rgba(255, 252, 240, ${lineAlpha.toFixed(3)})`;

      this.ctx.beginPath();
      this.ctx.moveTo(x0, y0);
      this.ctx.lineTo(ox + nx, oy + ny);
      this.ctx.lineTo(ox - nx, oy - ny);
      this.ctx.closePath();
      this.ctx.fill();
    }

    this.speedLinesRafId = requestAnimationFrame(this.renderSpeedLines);
  };

  public triggerImpact(): void {
    if (!ANIME_LOOK || !this.impactEl) return;

    const now = performance.now();
    // Never flash more than 3 times per second
    if (now - this.lastFlashTime < 334) return;
    this.lastFlashTime = now;

    this.stopImpact();

    this.impactActive = true;
    this.impactStartTime = now;
    this.impactEl.style.display = 'block';
    // Safety net: frames can be slow or paused (low-end phones, background tabs); never leave the flash on screen.
    if (this.impactSafetyTimer !== null) clearTimeout(this.impactSafetyTimer);
    this.impactSafetyTimer = window.setTimeout(() => this.stopImpact(), 150);

    if (this.impactRafId !== null) {
      cancelAnimationFrame(this.impactRafId);
    }
    this.impactRafId = requestAnimationFrame(this.renderImpact);
  }

  private renderImpact = (): void => {
    if (!this.impactActive || !this.impactEl) return;

    const now = performance.now();
    const elapsed = now - this.impactStartTime;

    if (this.isReducedMotion()) {
      // Single soft 60 ms fade (no strobe)
      if (elapsed >= 60) {
        this.stopImpact();
        return;
      }
      const t = elapsed / 60;
      const alpha = (1 - t) * 0.3;
      this.impactEl.style.backgroundColor = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
      this.impactEl.style.backdropFilter = '';
      this.impactEl.style.setProperty('-webkit-backdrop-filter', '');
      this.impactRafId = requestAnimationFrame(this.renderImpact);
      return;
    }

    // Full impact frame: ~90 ms total
    if (elapsed >= 90) {
      this.stopImpact();
      return;
    }

    if (elapsed < 45) {
      // Frame 1: white flash
      this.impactEl.style.backgroundColor = 'rgba(255, 255, 255, 0.95)';
      this.impactEl.style.backdropFilter = '';
      this.impactEl.style.setProperty('-webkit-backdrop-filter', '');
    } else {
      // Frame 2: inverted ink look
      if (this.supportsBackdropFilter) {
        this.impactEl.style.backgroundColor = 'rgba(0, 0, 0, 0.05)';
        this.impactEl.style.backdropFilter = 'invert(1) grayscale(1) contrast(2.5)';
        this.impactEl.style.setProperty('-webkit-backdrop-filter', 'invert(1) grayscale(1) contrast(2.5)');
      } else {
        this.impactEl.style.backgroundColor = 'rgba(10, 10, 16, 0.85)';
        this.impactEl.style.backdropFilter = '';
        this.impactEl.style.setProperty('-webkit-backdrop-filter', '');
      }
    }

    this.impactRafId = requestAnimationFrame(this.renderImpact);
  };

  public stopSpeedLines(): void {
    if (this.speedLinesRafId !== null) {
      cancelAnimationFrame(this.speedLinesRafId);
      this.speedLinesRafId = null;
    }
    this.speedLinesActive = false;
    if (this.canvas && this.ctx) {
      this.ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      this.canvas.style.display = 'none';
    }
  }

  public stopImpact(): void {
    if (this.impactSafetyTimer !== null) {
      clearTimeout(this.impactSafetyTimer);
      this.impactSafetyTimer = null;
    }
    if (this.impactRafId !== null) {
      cancelAnimationFrame(this.impactRafId);
      this.impactRafId = null;
    }
    this.impactActive = false;
    if (this.impactEl) {
      this.impactEl.style.display = 'none';
      this.impactEl.style.backgroundColor = '';
      this.impactEl.style.backdropFilter = '';
      this.impactEl.style.setProperty('-webkit-backdrop-filter', '');
    }
  }

  public stop(): void {
    this.stopSpeedLines();
    this.stopImpact();
  }

  public destroy(): void {
    this.stop();
    window.removeEventListener('resize', this.boundResize);
    document.removeEventListener('visibilitychange', this.boundVisibilityChange);
    if (this.canvas && this.canvas.parentNode) {
      this.canvas.parentNode.removeChild(this.canvas);
    }
    if (this.impactEl && this.impactEl.parentNode) {
      this.impactEl.parentNode.removeChild(this.impactEl);
    }
  }

  private resize(): void {
    if (!this.canvas || !this.ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.canvas.width = Math.floor(w * dpr);
    this.canvas.height = Math.floor(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
}
