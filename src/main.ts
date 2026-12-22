import {
  Application,
  Color,
  CULLFACE_NONE,
  Entity,
  FILLMODE_FILL_WINDOW,
  FOG_LINEAR,
  Keyboard,
  Mouse,
  PIXELFORMAT_RGBA8,
  RESOLUTION_AUTO,
  StandardMaterial,
  Texture,
  TouchDevice,
  Vec3,
} from 'playcanvas';
import { GameManager, GameTelemetryPayload } from './game/GameManager';
import { lapAt, parsePracticeStart } from './game/Laps';
import { BLESSING_TUNING } from './game/BlessingTuning';
import { GameOverData, GameState } from './types';
import { BIOME_CONFIGS } from './world/RoadView';
import { ControlsTutorial } from './ui/ControlsTutorial';
import { HomeScreen } from './ui/HomeScreen';
import { RunFeedback } from './ui/RunFeedback';
import { SettingsPanel } from './ui/SettingsPanel';
import { isTouchDevice } from './game/Settings';
import { FirstMinuteHints } from './ui/FirstMinuteHints';
import { BazaarPanel } from './ui/BazaarPanel';
import { FriendRace } from './multiplayer/FriendRace';
import { ANIME_LOOK, initAnimeLook } from './fx/AnimeLook';
import { AnimeScreenFx } from './fx/AnimeScreenFx';
import './ui/mobile.css';

const searchParams = new URLSearchParams(location.search);
const debugHud = searchParams.get('debug') === '1';
const practiceStart = parsePracticeStart(searchParams.get('start'));
document.documentElement.classList.toggle('debug-hud', debugHud);

// Canvas
const canvas = document.getElementById('application-canvas') as HTMLCanvasElement;
if (!canvas) {
  throw new Error('Canvas #application-canvas not found');
}

// PlayCanvas Application
const app = new Application(canvas, {
  keyboard: new Keyboard(window),
  mouse: new Mouse(canvas),
  touch: 'ontouchstart' in window || navigator.maxTouchPoints > 0 ? new TouchDevice(canvas) : undefined,
});

// Performance pass: clamp max pixel ratio to 1.75 to protect high-DPI mobile screens from fillrate bottlenecks
const devicePixelRatio = window.devicePixelRatio || 1;
app.graphicsDevice.maxPixelRatio = Math.min(devicePixelRatio, 1.75);
app.setCanvasFillMode(FILLMODE_FILL_WINDOW);
app.setCanvasResolution(RESOLUTION_AUTO);

// Camera
const camera = new Entity('MainCamera');
camera.addComponent('camera', {
  clearColor: new Color(0.14, 0.12, 0.18), // Atmospheric twilight clear
  fov: 56,
  nearClip: 0.1,
  farClip: 160,
});
app.root.addChild(camera);

// Kathmandu Twilight Scene Fog (elevated start, matching warm horizon glow)
app.scene.fog.type = FOG_LINEAR;
app.scene.fog.color = new Color(0.22, 0.14, 0.16);
app.scene.fog.start = 50;
app.scene.fog.end = 145;

// E-03 Atmospheric Dusk Sky Dome (inverted sphere, vertical dusk gradient, unaffected by fog)
const skyDome = new Entity('SkyDome');
const skyMat = new StandardMaterial();
skyMat.name = 'SkyDomeMaterial';
skyMat.useLighting = false;
skyMat.useFog = false;
skyMat.depthWrite = false;
skyMat.cull = CULLFACE_NONE;

const skyCanvas = document.createElement('canvas');
skyCanvas.width = 16;
skyCanvas.height = 256;
const skyCtx = skyCanvas.getContext('2d')!;
const skyGrad = skyCtx.createLinearGradient(0, 0, 0, 256);
skyGrad.addColorStop(0.0, '#0c102a'); // deep indigo twilight zenith
skyGrad.addColorStop(0.32, '#2d2356'); // dusky indigo-violet sky
skyGrad.addColorStop(0.58, '#8a4c6b'); // hazy lavender-rose dusk mist
skyGrad.addColorStop(0.80, '#e08253'); // warm apricot sunset band
skyGrad.addColorStop(1.0, '#ffd47f'); // luminous golden horizon behind temples
skyCtx.fillStyle = skyGrad;
skyCtx.fillRect(0, 0, 16, 256);

const skyTex = new Texture(app.graphicsDevice, {
  width: 16,
  height: 256,
  format: PIXELFORMAT_RGBA8,
  mipmaps: false,
});
skyTex.setSource(skyCanvas);
// Unlit: the gradient drives emissive; diffuse black so scene lights never add to it.
skyMat.emissiveMap = skyTex;
skyMat.emissive = new Color(1, 1, 1);
skyMat.diffuse = new Color(0, 0, 0);
skyMat.update();

skyDome.addComponent('render', {
  type: 'sphere',
  material: skyMat,
  castShadows: false,
  receiveShadows: false,
});
skyDome.setLocalScale(290, 160, 290);
app.root.addChild(skyDome);

// Lighting (Warm Sunset Festival Lantern & Sunlight vs Cool Indigo Shade)
const sunLight = new Entity('SunLight');
sunLight.addComponent('light', {
  type: 'directional',
  color: new Color(1.0, 0.85, 0.58), // Warm golden festival amber
  castShadows: false,
  intensity: 1.62,
});
sunLight.setEulerAngles(45, 30, 0);
app.root.addChild(sunLight);

const ambientFill = new Entity('AmbientFill');
ambientFill.addComponent('light', {
  type: 'directional',
  color: new Color(0.46, 0.36, 0.62), // Cool twilight indigo skylight fill
  castShadows: false,
  intensity: 0.62,
});
ambientFill.setEulerAngles(-40, -140, 0);
app.root.addChild(ambientFill);

// Balanced front fill light: illuminates faces while letting side walls keep crisp cel shadows
const introFrontLight = new Entity('IntroFrontLight');
introFrontLight.addComponent('light', {
  type: 'directional',
  color: new Color(1.0, 0.84, 0.62), // Warm Newar oil lamp amber
  castShadows: false,
  intensity: 0.88,
});
introFrontLight.setEulerAngles(35, -150, 0);
app.root.addChild(introFrontLight);

// Dynamic Atmospheric Color State (Zero heap allocation lerping)
const currentFogColor = new Color(0.22, 0.14, 0.16);
const currentClearColor = new Color(0.14, 0.12, 0.18);
const currentSunColor = new Color(1.0, 0.88, 0.72);
const currentAmbientColor = new Color(0.44, 0.42, 0.60);

const targetFogColorScratch = new Color();
const targetClearColorScratch = new Color();
const targetSunColorScratch = new Color();
const targetAmbientColorScratch = new Color();

// Game Manager
const game = new GameManager(app, camera, canvas, practiceStart);
const tutorial = new ControlsTutorial(game);
const homeScreen = new HomeScreen();
const runFeedback = new RunFeedback();
const firstMinuteHints = new FirstMinuteHints();
const touchMenu = isTouchDevice() || matchMedia('(any-pointer: coarse)').matches;
document.body.classList.toggle('menu-touch', touchMenu);
document.getElementById('home-controls-hint')!.textContent = touchMenu
  ? 'Swipe to move, jump and slide' : 'Arrow keys or WASD · Space to jump';
const settingsPanel = new SettingsPanel((settings) => {
  game.applySettings(settings);
  document.body.classList.toggle('show-movement-buttons', settings.showOnScreenButtons);
  document.body.classList.toggle('reduce-shake', settings.reduceShake);
}, game.isVibrationSupported(), () => game.isPracticeRun());
const bazaarPanel = new BazaarPanel(game, (skinId) => {
  game.getPlayer().applyOutfitTheme(skinId);
});
const friendRace = new FriendRace(game, app, camera);
const animeFx = ANIME_LOOK ? new AnimeScreenFx() : null;
game.onPuluSmash((distToPlayer) => {
  if (distToPlayer < 45) animeFx?.burstSpeedLines(0.55, 0.45);
});
const pauseForInterruption = () => {
  if (friendRace.isActive()) { friendRace.interrupt(); return; }
  if (game.getState() === 'RUNNING') game.triggerAction('PAUSE', 'Browser interruption');
};
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pauseForInterruption();
});
canvas.addEventListener('webglcontextlost', (event) => {
  event.preventDefault();
  pauseForInterruption();
  console.warn('WebGL context lost; run paused while the browser restores rendering.');
});
canvas.addEventListener('webglcontextrestored', () => {
  app.resizeCanvas();
  console.info('WebGL context restored; resume when ready.');
});
game.setActionGuard((action) => friendRace.allowAction(action) && !homeScreen.isOpen() &&
  !settingsPanel.isOpen() && !bazaarPanel.isOpen() && (friendRace.isActive() || tutorial.allowAction(action)));

const pausePanel = document.getElementById('pause-panel');
const helpButton = document.getElementById('btn-help');
const homeScreenButton = document.getElementById('btn-home-screen');
const settingsButton = document.getElementById('btn-settings');
const renderMissionStrip = (el: HTMLElement | null) => {
  if (!el) return;
  el.replaceChildren();
  for (const m of game.getProgression().getActiveMissions()) {
    const row = document.createElement('span');
    row.className = 'mission';
    const label = document.createElement('span');
    label.textContent = m.def.label;
    const status = document.createElement('span');
    status.className = 'mission-status';
    if (m.completedThisRun) {
      row.classList.add('is-done');
      status.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>';
      status.append(`+${m.def.rewardCoins} coins`);
    } else {
      const progress = m.def.metric === 'distance_350' ? Math.floor(m.progress) : m.progress;
      status.textContent = `${progress} / ${m.def.target}`;
    }
    row.append(label, status);
    el.append(row);
  }
};
helpButton?.addEventListener('click', () => {
  helpButton.focus();
  tutorial.open();
});
homeScreenButton?.addEventListener('click', () => {
  homeScreenButton.focus();
  homeScreen.open();
});
document.getElementById('btn-resume')?.addEventListener('click', () => game.triggerAction('START', 'Resume button'));
document.getElementById('btn-play')?.addEventListener('click', () => game.triggerAction('START', 'Play button'));

// DOM Elements
const gameStateEl = document.getElementById('game-state');
const fpsEl = document.getElementById('fps-val');
const dcEl = document.getElementById('dc-val');
const triEl = document.getElementById('tri-val');
const laneEl = document.getElementById('lane-val');
const speedEl = document.getElementById('speed-val');
const guardianStatusEl = document.getElementById('guardian-status-val');
const proximityFillEl = document.getElementById('proximity-fill');
const guardianMeterValEl = document.getElementById('guardian-meter-val');
const hudScoreEl = document.getElementById('hud-score-val');
const hudPracticeEl = document.getElementById('hud-practice');
const hudBestEl = document.getElementById('hud-best-val');
const hudCoinsEl = document.getElementById('hud-coins-val');
const hudCoinBadgeEl = document.getElementById('hud-coin-badge');
const hudComboBadgeEl = document.getElementById('hud-combo-badge');
const hudShieldBadgeEl = document.getElementById('hud-shield-badge');
const hudShieldSecondsEl = document.getElementById('hud-shield-seconds');
document.getElementById('guide-shield-seconds')!.textContent = String(BLESSING_TUNING.pickupShieldSeconds);
document.getElementById('charm-shield-seconds')!.textContent = String(BLESSING_TUNING.starterShieldSeconds);
const diagCoinsEl = document.getElementById('diag-coins-val');
const diagBestCoinsEl = document.getElementById('diag-best-coins-val');
const diagBiomeEl = document.getElementById('diag-biome-val');
const lastInputLogEl = document.getElementById('last-input-log');
const readyBanner = document.getElementById('ready-banner');
const homeBest = readyBanner?.querySelector<HTMLElement>('.home-best');
const formatFinalDistance = (distance: number) => `${distance.toFixed(1)}m`;
const updateHomeBest = () => {
  const best = game.getScoreManager().getBest();
  if (!homeBest) return;
  homeBest.hidden = best <= 0;
  homeBest.querySelector('strong')!.textContent = formatFinalDistance(best);
};

// Polish HUD Elements: Multiplier, Celebration Banner, Callout Toasts
const hudMultiplierPill = document.getElementById('hud-multiplier-pill');
const hudMultVal = document.getElementById('hud-mult-val');
const hudMultBar = document.getElementById('hud-mult-bar');
const skillFlashEl = document.getElementById('skill-flash');
const confettiContainer = document.getElementById('confetti-container');
const scoreBoardEl = document.querySelector('.score-board');
const overlayEl = document.getElementById('overlay');

// Keep decorative DOM effects off compact screens and reduced-motion layouts.
const compactEffects = matchMedia('(max-width: 640px), (max-height: 500px), (pointer: coarse)');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const decorationTimers = new Set<number>();
const scheduleDecoration = (callback: () => void, delay: number) => {
  const timer = window.setTimeout(() => { decorationTimers.delete(timer); callback(); }, delay);
  decorationTimers.add(timer);
};
const clearDecorations = () => {
  for (const timer of decorationTimers) clearTimeout(timer);
  decorationTimers.clear();
  confettiContainer?.replaceChildren();
  if (skillFlashEl) skillFlashEl.className = '';
  document.querySelectorAll('.fly-score-digit').forEach(el => el.remove());
  scoreBoardEl?.classList.remove('score-pulse');
};
const allowDecorations = () => !compactEffects.matches && !reducedMotion.matches;
for (const media of [compactEffects, reducedMotion]) {
  media.addEventListener('change', () => { if (!allowDecorations()) clearDecorations(); });
}

// 1. Adrenaline / Skill Screen Flash
const triggerSkillFlash = (type: string) => {
  if (!allowDecorations()) return;
  if (!skillFlashEl) return;
  skillFlashEl.className = '';
  void skillFlashEl.offsetWidth;
  if (type === 'CLEAN_VAULT' || type === 'CLEAN_SLIDE' || type === 'WIND_GUST_EVADED') {
    skillFlashEl.classList.add('flash-vault');
  } else if (type === 'CLOSE_CALL' || type === 'GATE_EVADED') {
    skillFlashEl.classList.add('flash-near-miss');
  } else if (type === 'RECORD_BROKEN' || type === 'GUARDIAN_OUTPACED' || type === 'MILESTONE_CLEARED' || type === 'TEASE_TAUNT' || type === 'PULU_KISI_EVADED') {
    skillFlashEl.classList.add('flash-record');
  }
  scheduleDecoration(() => {
    if (skillFlashEl) skillFlashEl.className = '';
  }, 140);
};

// 2. Flying Bonus Score Digit (+Points flying to HUD Distance Meter)
const spawnFlyingScore = (points: number) => {
  if (!overlayEl || points <= 0 || !allowDecorations()) return;
  const flyEl = document.createElement('div');
  flyEl.className = 'fly-score-digit';
  flyEl.textContent = `+${points}`;
  overlayEl.appendChild(flyEl);

  scheduleDecoration(() => {
    if (scoreBoardEl) {
      scoreBoardEl.classList.remove('score-pulse');
      void (scoreBoardEl as HTMLElement).offsetWidth;
      scoreBoardEl.classList.add('score-pulse');
      scheduleDecoration(() => scoreBoardEl?.classList.remove('score-pulse'), 180);
    }
  }, 480);

  scheduleDecoration(() => {
    flyEl.remove();
  }, 680);
};

// 3. Kathmandu Festival Marigold Petals (Sayapatri) & Gold Confetti Shower
const launchFestivalConfetti = () => {
  if (!confettiContainer || !allowDecorations()) return;
  confettiContainer.innerHTML = '';
  const totalPetals = 38;

  for (let i = 0; i < totalPetals; i++) {
    const isGold = Math.random() < 0.28;
    const isDeepSaffron = !isGold && Math.random() < 0.5;
    const petal = document.createElement('div');
    petal.className = isGold
      ? 'confetti-gold-foil'
      : isDeepSaffron
      ? 'confetti-petal deep-saffron'
      : 'confetti-petal';

    const leftPercent = Math.random() * 96 + 2;
    const animDelay = Math.random() * 0.75;
    const animDuration = 1.8 + Math.random() * 0.8;

    petal.style.left = `${leftPercent}%`;
    petal.style.animationDelay = `${animDelay}s`;
    petal.style.animationDuration = `${animDuration}s`;

    confettiContainer.appendChild(petal);
  }

  scheduleDecoration(() => {
    if (confettiContainer) confettiContainer.innerHTML = '';
  }, 2800);
};

// Audio Toggle Elements
const btnAudioToggle = document.getElementById('btn-audio-toggle');
const audioIcon = document.getElementById('audio-icon');

let displayedAudioMuted: boolean | undefined;
const updateAudioUi = (isMuted: boolean) => {
  if (isMuted === displayedAudioMuted) return;
  displayedAudioMuted = isMuted;
  if (audioIcon) audioIcon.textContent = isMuted ? '🔇' : '🔊';
  if (btnAudioToggle) {
    btnAudioToggle.setAttribute('aria-label', isMuted ? 'Unmute sound' : 'Mute sound');
    btnAudioToggle.setAttribute('aria-pressed', String(isMuted));
    if (isMuted) btnAudioToggle.classList.add('muted');
    else btnAudioToggle.classList.remove('muted');
  }
};

btnAudioToggle?.addEventListener('click', (e) => {
  e.stopPropagation();
  const isMuted = game.toggleAudio();
  updateAudioUi(isMuted);
});

const gameOverModal = document.getElementById('gameover-modal');
const modalLapRankEl = document.getElementById('modal-lap-rank');
const modalPracticeEl = document.getElementById('modal-practice');
const gameOverCauseEl = document.getElementById('gameover-cause');
const newRecordBadge = document.getElementById('new-record-badge');
const modalDistanceEl = document.getElementById('modal-distance-val');
const modalTotalScoreEl = document.getElementById('modal-total-score-val');
const modalBonusSubEl = document.getElementById('modal-bonus-sub');
const modalBestEl = document.getElementById('modal-best-val');
const modalBestScoreSubEl = document.getElementById('modal-best-score-sub');
const modalCoinsEl = document.getElementById('modal-coins-val');
const btnModalRetry = document.getElementById('btn-modal-retry');

// Buttons
const btnLeft = document.getElementById('btn-left');
const btnJump = document.getElementById('btn-jump');
const btnSlide = document.getElementById('btn-slide');
const btnRight = document.getElementById('btn-right');
const btnTease = document.getElementById('btn-tease');
const btnToggleRun = document.getElementById('btn-toggle-run');
const btnReset = document.getElementById('btn-reset');
const btnCycleSeed = document.getElementById('btn-cycle-seed');

// Wire Action Buttons
btnLeft?.addEventListener('click', (e) => {
  e.stopPropagation();
  game.triggerAction('LEFT', 'UI Button [Left]');
});

btnRight?.addEventListener('click', (e) => {
  e.stopPropagation();
  game.triggerAction('RIGHT', 'UI Button [Right]');
});

btnJump?.addEventListener('click', (e) => {
  e.stopPropagation();
  game.triggerAction('JUMP', 'UI Button [Jump]');
});

btnSlide?.addEventListener('click', (e) => {
  e.stopPropagation();
  game.triggerAction('SLIDE', 'UI Button [Slide]');
});

btnTease?.addEventListener('click', (e) => {
  e.stopPropagation();
  game.triggerAction('TEASE', 'UI Button [Tease]');
});

btnToggleRun?.addEventListener('click', (e) => {
  e.stopPropagation();
  if (game.getState() === 'RUNNING') {
    game.triggerAction('PAUSE', 'UI Button [Pause]');
  }
});

btnReset?.addEventListener('click', (e) => {
  e.stopPropagation();
  game.triggerAction('RESET', 'UI Button [Reset]');
});

btnModalRetry?.addEventListener('click', (e) => {
  e.stopPropagation();
  game.triggerAction('RETRY', 'Modal Button [Retry]');
});

// Seed presets
const SEED_PRESETS = [42, 101, 777, 999];
let seedIndex = 0;
btnCycleSeed?.addEventListener('click', (e) => {
  e.stopPropagation();
  seedIndex = (seedIndex + 1) % SEED_PRESETS.length;
  const newSeed = SEED_PRESETS[seedIndex];
  game.setSeed(newSeed);
  if (btnCycleSeed) btnCycleSeed.textContent = `🎲 Seed: ${newSeed}`;
});

// Telemetry Listener with DOM Write Throttling
const laneLabels: Record<number, string> = {
  [-1]: 'LEFT (-1)',
  [0]: 'CENTER (0)',
  [1]: 'RIGHT (+1)',
};

let prevLaneStr = '';
let prevSpeedStr = '';
let prevScoreStr = '';
let prevBestStr = '';
let prevCoinsStr = '';
let prevGuardianStr = '';
let prevMeterStr = '';
let prevDangerOpacity = -1;
let prevMult = 1;
let prevTeaseKey = '';
const teaseHintSpan = document.createElement('span');
teaseHintSpan.className = 'keyboard-hint';
teaseHintSpan.textContent = ' (T)';
let lastDecoratedCallout: GameTelemetryPayload['activeCallout'];
let decorationRunId: number | undefined;
let lastSpeedTier = 0;
const guardianBar = document.querySelector('.guardian-bar');
const dangerVignette = document.getElementById('danger-vignette');

game.onTelemetry((payload: GameTelemetryPayload) => {
  const { player, state, lastInput, currentScore, bestScore, guardianDistance, guardianState } = payload;

  if (debugHud && gameStateEl) {
    gameStateEl.textContent = state;
    gameStateEl.style.color =
      state === 'RUNNING' ? '#4ade80' : state === 'CAUGHT' ? '#f59e0b' : state === 'PAUSED' ? '#fbbf24' : state === 'GAME_OVER' ? '#f87171' : '#38bdf8';
  }

  if (debugHud && laneEl) {
    const isTransitioning = player.lane !== player.targetLane;
    const laneStr = `${laneLabels[player.targetLane]}${isTransitioning ? ' (moving)' : ''}`;
    if (laneStr !== prevLaneStr) {
      laneEl.textContent = laneStr;
      prevLaneStr = laneStr;
    }
  }

  if (debugHud && speedEl) {
    const speedStr = `${payload.currentSpeed.toFixed(1)} m/s`;
    if (speedStr !== prevSpeedStr) {
      speedEl.textContent = speedStr;
      speedEl.style.color = payload.currentSpeed > 13 ? '#fbbf24' : '#38bdf8';
      prevSpeedStr = speedStr;
    }
  }

  updateAudioUi(payload.isAudioMuted);

  // Dynamic Tease Button Feedback (Risk/Reward Challenge, Speed Burst, Cooldown)
  if (btnTease) {
    const teaseInfo = game.getTeaseChallengeState();
    const key = teaseInfo.state === 'IDLE' ? 'IDLE' : `${teaseInfo.state}:${teaseInfo.timer.toFixed(1)}`;
    if (key !== prevTeaseKey) {
      prevTeaseKey = key;
      if (teaseInfo.state === 'CHALLENGE_ACTIVE') {
        btnTease.textContent = `⚡ DARE! ${teaseInfo.timer.toFixed(1)}s`;
        btnTease.classList.add('tease-challenge');
        btnTease.classList.remove('tease-boost', 'tease-cooldown');
      } else if (teaseInfo.state === 'BURST_ACTIVE') {
        btnTease.textContent = `🚀 BOOST! ${teaseInfo.timer.toFixed(1)}s`;
        btnTease.classList.add('tease-boost');
        btnTease.classList.remove('tease-challenge', 'tease-cooldown');
      } else if (teaseInfo.state === 'COOLDOWN') {
        btnTease.textContent = `⏳ ${teaseInfo.timer.toFixed(1)}s`;
        btnTease.classList.add('tease-cooldown');
        btnTease.classList.remove('tease-challenge', 'tease-boost');
      } else {
        btnTease.replaceChildren('😜 Tease · Dare', teaseHintSpan);
        btnTease.classList.remove('tease-challenge', 'tease-boost', 'tease-cooldown');
      }
    }
  }

  // Live Score Display
  if (hudScoreEl) {
    const scoreStr = state === 'CAUGHT' || state === 'GAME_OVER'
      ? formatFinalDistance(currentScore)
      : `${Math.floor(currentScore)}m`;
    if (scoreStr !== prevScoreStr) {
      hudScoreEl.textContent = scoreStr;
      prevScoreStr = scoreStr;
    }
  }

  if (hudBestEl) {
    const bestStr = `${Math.floor(bestScore)}m`;
    if (bestStr !== prevBestStr) {
      hudBestEl.textContent = bestStr;
      prevBestStr = bestStr;
    }
  }

  // Live Coin Counter with Juice (Punch Animation & Combo Streaks)
  if (hudCoinsEl) {
    const coinsStr = `${player.coins}`;
    if (coinsStr !== prevCoinsStr) {
      hudCoinsEl.textContent = coinsStr;
      prevCoinsStr = coinsStr;

      // Trigger spring punch animation on the coin badge
      if (hudCoinBadgeEl) {
        hudCoinBadgeEl.classList.remove('coin-pop');
        void hudCoinBadgeEl.offsetWidth;
        hudCoinBadgeEl.classList.add('coin-pop');
        setTimeout(() => hudCoinBadgeEl?.classList.remove('coin-pop'), 150);
      }
    }
  }

  // Musical Combo Badge (e.g. x2, x3, x4)
  if (hudComboBadgeEl) {
    if (payload.coinCombo >= 2) {
      hudComboBadgeEl.textContent = `x${payload.coinCombo}`;
      hudComboBadgeEl.classList.add('active');
    } else {
      hudComboBadgeEl.classList.remove('active');
    }
  }

  // Sel Roti countdown, beside Sound during active play.
  if (hudShieldBadgeEl && hudShieldSecondsEl) {
    const showShield = state === 'RUNNING' && payload.isShieldActive;
    hudShieldBadgeEl.classList.toggle('hidden', !showShield);
    hudShieldBadgeEl.classList.toggle('is-expiring',
      showShield && payload.shieldTimeLeft <= BLESSING_TUNING.shieldWarningSeconds + 1e-9);
    if (showShield) {
      const seconds = Math.max(1, Math.ceil(payload.shieldTimeLeft - 1e-9));
      const label = `${seconds} s`;
      if (hudShieldSecondsEl.textContent !== label) hudShieldSecondsEl.textContent = label;
      hudShieldBadgeEl.style.setProperty('--shield-offset', String(1 - payload.shieldTimeLeft / payload.shieldDuration));
      hudShieldBadgeEl.style.setProperty('--shield-step-offset', String(1 - seconds / payload.shieldDuration));
    }
  }

  // Combo Streak Multiplier Pill & Depleting Meter (only visible while actively running)
  if (hudMultiplierPill) {
    if (payload.state === 'RUNNING' && payload.multiplier > 1) {
      hudMultiplierPill.classList.remove('hidden');
      if (hudMultVal && payload.multiplier !== prevMult) {
        hudMultVal.textContent = `${payload.multiplier}x${payload.multiplier >= 8 ? ' MAX' : ''}`;
        // Pulse pop animation on multiplier upgrade
        if (payload.multiplier > prevMult) {
          hudMultiplierPill.classList.remove('multiplier-pop');
          void hudMultiplierPill.offsetWidth;
          hudMultiplierPill.classList.add('multiplier-pop');
          setTimeout(() => hudMultiplierPill?.classList.remove('multiplier-pop'), 200);
        }
      }
      if (hudMultBar) {
        const percent = Math.round(payload.multiplierProgress * 100);
        hudMultBar.style.width = `${percent}%`;
      }
      // Update Tier classes for escalating visual intensity
      hudMultiplierPill.classList.remove('tier-1', 'tier-2', 'tier-3', 'tier-4');
      if (payload.multiplier >= 8) {
        hudMultiplierPill.classList.add('tier-4');
      } else if (payload.multiplier >= 6) {
        hudMultiplierPill.classList.add('tier-3');
      } else if (payload.multiplier >= 4) {
        hudMultiplierPill.classList.add('tier-2');
      } else {
        hudMultiplierPill.classList.add('tier-1');
      }
    } else {
      hudMultiplierPill.classList.add('hidden');
    }
    prevMult = payload.multiplier;
  }

  const dare = game.getTeaseChallengeState().state === 'CHALLENGE_ACTIVE';
  runFeedback.update(payload, dare);
  firstMinuteHints.update(payload, dare, game.isPracticeRun());
  if (payload.runId !== decorationRunId) {
    clearDecorations();
    lastSpeedTier = Math.floor(payload.currentSpeed / 2);
  }
  decorationRunId = payload.runId;

  if (animeFx && state === 'RUNNING') {
    const currentSpeedTier = Math.floor(payload.currentSpeed / 2);
    if (currentSpeedTier > lastSpeedTier) {
      lastSpeedTier = currentSpeedTier;
      animeFx.burstSpeedLines(0.8, 0.75);
    } else if (currentSpeedTier < lastSpeedTier) {
      lastSpeedTier = currentSpeedTier;
    }
  }

  if (payload.activeCallout !== lastDecoratedCallout) {
    lastDecoratedCallout = payload.activeCallout;
    if (state === 'RUNNING' && payload.activeCallout) {
      const callout = payload.activeCallout;
      triggerSkillFlash(callout.type);
      if (callout.type === 'RECORD_BROKEN' || callout.type === 'MILESTONE_CLEARED') launchFestivalConfetti();
      if (callout.type !== 'RECORD_BROKEN' && callout.type !== 'COMBO_SURGE') spawnFlyingScore(callout.points);

      if (animeFx) {
        if (callout.type === 'PULU_KISI_CHARGE') {
          animeFx.burstSpeedLines(0.7, 0.85);
        } else if (callout.type === 'PULU_KISI_EVADED' && callout.puluWasCharge) {
          animeFx.burstSpeedLines(0.9, 0.85);
        } else if (
          callout.type === 'CLOSE_CALL' ||
          callout.type === 'GATE_EVADED' ||
          callout.type === 'RAZOR_VAULT' ||
          callout.type === 'CLEAN_VAULT' ||
          callout.type === 'CLEAN_SLIDE' ||
          callout.type === 'WIND_GUST_EVADED' ||
          callout.type === 'PULU_KISI_EVADED'
        ) {
          animeFx.burstSpeedLines(0.4, 0.35);
        }
      }
    }
  }

  if (debugHud && diagCoinsEl) {
    diagCoinsEl.textContent = `${player.coins}`;
  }
  if (debugHud && diagBestCoinsEl) {
    diagBestCoinsEl.textContent = `${game.getScoreManager().getBestCoins()}`;
  }
  if (debugHud && diagBiomeEl) {
    diagBiomeEl.textContent = `${payload.biomeName} (${Math.round(payload.biomeProgress * 100)}%)`;
  }

  // Guardian Proximity Telemetry & Meter
  if (debugHud && guardianStatusEl) {
    const stateText =
      state === 'CAUGHT'
        ? 'Caught Aloft!'
        : guardianState === 'CAUGHT'
        ? 'Caught Up'
        : guardianState === 'CLOSING'
        ? 'Closing In'
        : `Pursuing (${guardianDistance.toFixed(1)}m)`;
    if (stateText !== prevGuardianStr) {
      guardianStatusEl.textContent = stateText;
      guardianStatusEl.style.color =
        state === 'CAUGHT' || guardianState === 'CAUGHT' ? '#f87171' : guardianState === 'CLOSING' ? '#fbbf24' : '#38bdf8';
      prevGuardianStr = stateText;
    }
  }

  if (guardianMeterValEl) {
    const meterStr = `${guardianDistance.toFixed(1)}m`;
    if (meterStr !== prevMeterStr) {
      guardianMeterValEl.textContent = meterStr;
      prevMeterStr = meterStr;
    }
  }

  if (proximityFillEl) {
    // Normal follow is 4.2m (20% filled), catch is 1.2m (100% filled)
    const proximityRatio = Math.max(0, Math.min(1, (4.5 - guardianDistance) / (4.5 - 1.2)));
    const percent = Math.round(20 + proximityRatio * 80);
    proximityFillEl.style.width = `${percent}%`;

    if (guardianDistance <= 1.5) {
      proximityFillEl.style.backgroundColor = '#ef4444'; // Red (Close/Caught)
    } else if (guardianDistance <= 3.0) {
      proximityFillEl.style.backgroundColor = '#f59e0b'; // Amber (Approaching)
    } else {
      proximityFillEl.style.backgroundColor = '#10b981'; // Green (Safe)
    }

    // Toggle danger pulsing animation on guardian presence bar
    if (guardianBar) {
      if (guardianDistance <= 2.8 && state === 'RUNNING') {
        guardianBar.classList.add('danger-pulse');
      } else {
        guardianBar.classList.remove('danger-pulse');
      }
    }
  }

  // Dynamic Danger Vignette Pulse when Guardian closes in
  if (dangerVignette) {
    if (guardianDistance <= 3.2 && state === 'RUNNING') {
      const intensity = Math.min(1, (3.2 - guardianDistance) / (3.2 - 1.2));
      const opacity = intensity * 0.8;
      if (Math.abs(opacity - prevDangerOpacity) > 0.02) {
        dangerVignette.style.opacity = `${opacity}`;
        prevDangerOpacity = opacity;
      }
    } else if (prevDangerOpacity !== 0) {
      dangerVignette.style.opacity = '0';
      prevDangerOpacity = 0;
    }
  }

  if (debugHud && lastInputLogEl) {
    lastInputLogEl.textContent = `Last: ${lastInput}`;
    if (lastInput.includes('CHALLENGE') || lastInput.includes('COLLISION') || lastInput.includes('CATCH')) {
      lastInputLogEl.style.color = '#f87171';
    } else {
      lastInputLogEl.style.color = '#facc15';
    }
  }
});

const obstacleResults = {
  LOW_BARRIER: ['You hit a wooden barricade.', 'Jump over it or change lanes.'],
  ROLLING_MATKA: ['You hit a rolling pot.', 'Jump over pots or move aside.'],
  SLIDING_GATE: ['You ran into a sliding gate.', 'The sign shows the open lane. Go there early.'],
  OVERHEAD_BEAM: ['You hit a low beam.', 'Slide under beams.'],
  GHAT_STEPS: ['You tripped on the river steps.', 'Jump over the steps or change lanes.'],
  BRIDGE_ROPE: ['You hit a bridge rope.', 'Slide under the rope.'],
  PRAYER_FLAG_GALE: ['The prayer flags caught you.', 'Slide under the flags.'],
  TALL_BLOCK: ['You hit some crates.', 'Change lanes.'],
  EDGE_BUMP: ['You bumped the road edge with Lakhey close.', 'Stay off the edges when Lakhey is near.'],
};

const rathNames = { KUMARI: 'Kumari Rath', BHAIRAB: 'Bhairab Rath', GANESH: 'Ganesh Rath' };

function getGameOverCopy(data: GameOverData): { title: string; cause: string; tip: string } {
  switch (data.obstacleType) {
    case 'PULU_KISI_CROSSING':
      return {
        title: 'Pulu Kisi bumped you!',
        cause: data.puluClashStyle === 'FLY_SIDE'
          ? 'Pulu Kisi bumped you across the street.'
          : 'Pulu Kisi bumped you into Lakhey.',
        tip: 'When Pulu Kisi charges, change lanes.',
      };
    case 'RIVER_GAP':
      return {
        title: 'Swept away by the river!',
        cause: 'You fell into the river.',
        tip: 'Jump across, or use the bridge lane.',
      };
    case 'RATH_PROCESSION': {
      const rathName = data.rathVariant ? rathNames[data.rathVariant] : 'chariot';
      const hitRopes = data.rathSubCause === 'HAUL_ROPE';
      return {
        title: 'Stopped by the chariot!',
        cause: hitRopes ? 'You stopped at the chariot ropes.' : `You ran into the ${rathName}.`,
        tip: hitRopes
          ? 'Take the coin lane, or jump the ropes and move aside.'
          : 'Watch for the open side and go there early.',
      };
    }
    default: {
      const [cause, tip] = data.obstacleType
        ? obstacleResults[data.obstacleType]
        : ['Lakhey caught up with you.', 'Clear obstacles to stay ahead.'];
      return { title: 'Lakhey caught you!', cause, tip };
    }
  }
}

// Game Over Event — Triggered when the catch animation concludes
game.onGameOver((data: GameOverData) => {
  const scoreOnlyRecord = data.isNewTotalScoreRecord && !data.isNewRecord;
  const showLapRank = !friendRace.isActive() && lapAt(data.finalDistance) > 0;
  if (modalLapRankEl) {
    modalLapRankEl.textContent = showLapRank ? game.getProgression().getSoloRankTitle(data.finalDistance) : '';
    modalLapRankEl.classList.toggle('hidden', !showLapRank);
  }
  modalPracticeEl?.classList.toggle('hidden', !game.isPracticeRun());
  if (modalDistanceEl) modalDistanceEl.textContent = formatFinalDistance(data.finalDistance);
  if (modalTotalScoreEl) modalTotalScoreEl.textContent = String(data.totalScore);
  if (modalCoinsEl) modalCoinsEl.textContent = `+${data.coins}`;
  if (modalBestEl) modalBestEl.textContent = formatFinalDistance(data.bestDistance);

  if (modalBonusSubEl) {
    modalBonusSubEl.textContent = `+${data.bonusScore} skill`;
    modalBonusSubEl.classList.toggle('hidden', data.bonusScore <= 0);
  }
  if (modalBestScoreSubEl) {
    modalBestScoreSubEl.textContent = `Best score: ${data.bestTotalScore}`;
    modalBestScoreSubEl.classList.toggle('hidden', !scoreOnlyRecord);
  }

  if (newRecordBadge) {
    newRecordBadge.querySelector('span')!.textContent = scoreOnlyRecord ? 'New best score!' : 'New best!';
    newRecordBadge.classList.toggle('hidden', !data.isNewRecord && !scoreOnlyRecord);
  }

  const { title, cause, tip } = getGameOverCopy(data);
  gameOverModal?.querySelector('.gameover-title')?.replaceChildren(title);
  gameOverCauseEl?.querySelector('p')?.replaceChildren(cause);
  gameOverCauseEl?.querySelector('.gameover-tip span')?.replaceChildren(tip);
  renderMissionStrip(document.getElementById('modal-missions-row'));
  bazaarPanel.render();
  gameOverModal?.classList.remove('hidden');
  btnModalRetry?.focus({ preventScroll: true });
});

game.onStateChange((state: GameState) => {
  document.body.dataset.gameState = state;
  hudPracticeEl?.classList.toggle('hidden', state !== 'RUNNING' || !game.isPracticeRun());
  pausePanel?.classList.toggle('hidden', state !== 'PAUSED');
  if (state === 'PAUSED') renderMissionStrip(document.getElementById('pause-missions-row'));
  settingsButton?.classList.toggle('hidden', state === 'RUNNING' || state === 'CAUGHT');
  btnAudioToggle?.classList.toggle('audio-btn', state === 'RUNNING');
  btnAudioToggle?.classList.toggle('btn-icon', state !== 'RUNNING');
  document.querySelector('.dpad-bar')?.classList.toggle('hidden', state === 'GAME_OVER' || state === 'CAUGHT');
  btnTease?.classList.toggle('hidden', state === 'GAME_OVER' || state === 'CAUGHT');
  btnToggleRun?.classList.toggle('hidden', state === 'PAUSED' || state === 'GAME_OVER');
  readyBanner?.classList.toggle('hidden', state !== 'READY');
  if (state === 'READY') updateHomeBest();

  if (gameOverModal && state !== 'GAME_OVER') {
    gameOverModal.classList.add('hidden');
  }

  if (state === 'CAUGHT') {
    animeFx?.stopSpeedLines();
    animeFx?.triggerImpact();
  } else if (state !== 'RUNNING') {
    animeFx?.stop();
  }

  if (state !== 'RUNNING') {
    runFeedback.clear();
    hudMultiplierPill?.classList.add('hidden');
    clearDecorations();
  }

  if (btnToggleRun) {
    btnToggleRun.textContent = state === 'CAUGHT' ? 'Finishing…' : '⏸ Pause';
    (btnToggleRun as HTMLButtonElement).disabled = state === 'CAUGHT';
    if (state === 'RUNNING') canvas.focus();
  }
});

document.body.dataset.gameState = game.getState();
updateHomeBest();
updateAudioUi(game.isAudioMuted());

window.addEventListener('resize', () => {
  app.resizeCanvas();
});

// Main Update Loop
let frameCount = 0;
let lastFpsTime = performance.now();

app.on('update', (dt: number) => {
  const clampedDt = Math.min(dt, 0.1);
  game.update(clampedDt);
  friendRace.updateGhost(clampedDt);

  // Smooth Atmospheric Biome & Cycle Interpolation (0 = Golden Dusk, 1 = Indra Jatra Night, 2+ = Lamp Procession)
  const currentBiome = game.getCurrentBiome();
  const targetConfig = BIOME_CONFIGS[currentBiome.type];
  const activeDist = game.isSpectating() ? game.getSpectateDistance() : game.getRunDistance();
  const cycle = Math.floor(activeDist / 420);
  const nightScale = cycle >= 2 ? 0.56 : cycle === 1 ? 0.68 : 1.0;
  const domainActive = game.isLakheyDomainActive();
  const lerpFactor = Math.min(1.0, clampedDt * (domainActive ? 4.0 : 2.2));

  if (domainActive) {
    // Lakhey's Domain Sacred Gupha Cavern: deep crimson-indigo cave haze with glowing butter-lamp key warmth
    targetFogColorScratch.set(0.24, 0.05, 0.09);
    targetClearColorScratch.set(0.08, 0.03, 0.06);
    targetSunColorScratch.set(1.0, 0.52, 0.30);
    targetAmbientColorScratch.set(0.46, 0.16, 0.24);
  } else {
    targetFogColorScratch.set(targetConfig.fogColor.r * nightScale, targetConfig.fogColor.g * nightScale, targetConfig.fogColor.b * (cycle >= 1 ? 0.92 : 1.0));
    targetClearColorScratch.set(targetConfig.clearColor.r * nightScale, targetConfig.clearColor.g * nightScale, targetConfig.clearColor.b * (cycle >= 1 ? 0.95 : 1.0));
    targetSunColorScratch.set(targetConfig.sunColor.r * (cycle >= 1 ? 0.78 : 1.0), targetConfig.sunColor.g * (cycle >= 1 ? 0.80 : 1.0), targetConfig.sunColor.b);
    targetAmbientColorScratch.set(targetConfig.ambientColor.r * (cycle >= 1 ? 0.82 : 1.0), targetConfig.ambientColor.g * (cycle >= 1 ? 0.86 : 1.0), targetConfig.ambientColor.b * (cycle >= 1 ? 1.05 : 1.0));
  }

  currentFogColor.lerp(currentFogColor, targetFogColorScratch, lerpFactor);
  currentClearColor.lerp(currentClearColor, targetClearColorScratch, lerpFactor);
  currentSunColor.lerp(currentSunColor, targetSunColorScratch, lerpFactor);
  currentAmbientColor.lerp(currentAmbientColor, targetAmbientColorScratch, lerpFactor);

  if (app.scene.fog.color) app.scene.fog.color.copy(currentFogColor);
  if (camera.camera) camera.camera.clearColor.copy(currentClearColor);
  if (sunLight.light) {
    sunLight.light.color.copy(currentSunColor);
    const targetIntensity = (domainActive ? targetConfig.sunIntensity * 1.18 : targetConfig.sunIntensity) * (cycle >= 2 ? 0.78 : cycle === 1 ? 0.85 : 1.0);
    sunLight.light.intensity += (targetIntensity - sunLight.light.intensity) * lerpFactor;
  }
  if (ambientFill.light) {
    ambientFill.light.color.copy(currentAmbientColor);
  }
  app.scene.fog.start += ((domainActive ? 18 : targetConfig.fogStart) - app.scene.fog.start) * lerpFactor;
  app.scene.fog.end += ((domainActive ? 74 : targetConfig.fogEnd) - app.scene.fog.end) * lerpFactor;

  // Sky dome follows camera in X/Z and tints per biome
  const camPos = camera.getPosition();
  skyDome.setPosition(camPos.x, 0, camPos.z);
  if (skyMat.emissive) {
    const r = domainActive ? 0.38 : 0.72 + currentSunColor.r * 0.28;
    const gC = domainActive ? 0.14 : 0.72 + currentSunColor.g * 0.28;
    const b = domainActive ? 0.22 : 0.72 + currentSunColor.b * 0.28;
    const e = skyMat.emissive;
    // R2-05: only re-upload when the biome tint actually moved (it is static most of the run).
    if (Math.abs(e.r - r) + Math.abs(e.g - gC) + Math.abs(e.b - b) > 0.001) {
      e.set(r, gC, b);
      skyMat.update();
    }
  }

  frameCount++;
  const now = performance.now();
  const elapsed = now - lastFpsTime;

  if (debugHud && elapsed >= 500) {
    const fps = Math.round((frameCount * 1000) / elapsed);
    if (fpsEl) fpsEl.textContent = `${fps}`;
    if (dcEl) {
      const dc = app.stats.drawCalls ? app.stats.drawCalls.total : 0;
      dcEl.textContent = `${dc}`;
    }
    if (triEl) {
      const fwd = app.stats.drawCalls ? app.stats.drawCalls.forward : 0;
      triEl.textContent = `${fwd}`;
    }
    frameCount = 0;
    lastFpsTime = now;
  }
});

// T038 warm-up: the first time an object is drawn, the browser compiles its shader and uploads its
// textures, which stalled the first run's intro swoop and first rows for ~0.1 s at a time. For two
// frames after start-up and after each asset finishes loading (all on the home screen in practice),
// draw without frustum culling, and include every pooled obstacle and particle parked 500 m below the
// road for that render only. Off-screen geometry is clipped, so nothing visible changes.
let warmUpFrames = 0;
app.on('race:prepare', () => { warmUpFrames = 2; });
// T063 follow-up: start-up loads ~30 assets. Restarting the warm-up on every 'load' gave the home
// screen a pair of ~680-draw-call frames (a visible hitch on phones) per arriving asset. Now a load
// only flags that a warm-up is wanted; it runs once nothing is still loading, or at the latest
// WARM_UP_MAX_WAIT_S after the previous warm-up if loading drags on (slow networks, early Play).
const WARM_UP_MAX_WAIT_S = 2.5;
let warmUpWanted = true;
let sinceWarmUp = 0;
app.on('update', (dt: number) => {
  sinceWarmUp += dt;
  if (!warmUpWanted) return;
  const stillLoading = app.assets.list().some((asset) => asset.loading);
  if (stillLoading && sinceWarmUp < WARM_UP_MAX_WAIT_S) return;
  warmUpWanted = false;
  sinceWarmUp = 0;
  warmUpFrames = 2;
});
const warmUpPools = ['ObstaclesRoot', 'ParticleFxRoot', 'BestMarkerRoot', 'BlessingsRoot']
  .map((name) => app.root.findByName(name) as Entity | null)
  .filter((root): root is Entity => root !== null);
const warmedEntities: { entity: Entity; position: Vec3 }[] = [];
app.assets.on('load', () => { warmUpWanted = true; });
app.on('prerender', () => {
  if (camera.camera) camera.camera.frustumCulling = warmUpFrames <= 0;
  if (warmUpFrames <= 0) return;
  warmUpFrames--;
  for (const pool of warmUpPools) {
    for (const child of pool.children as Entity[]) {
      if (child.enabled) continue;
      warmedEntities.push({ entity: child, position: child.getLocalPosition().clone() });
      child.setLocalPosition(0, -500, 0);
      child.enabled = true;
    }
  }
});
app.on('postrender', () => {
  for (const { entity, position } of warmedEntities) {
    entity.enabled = false;
    entity.setLocalPosition(position);
  }
  warmedEntities.length = 0;
});

// Start engine (patch materials before Frame 0 so shaders compile once)
if (ANIME_LOOK) {
  initAnimeLook(app);
}
app.start();
window.dispatchEvent(new Event('lakhey-ready'));

// Expose engine handles for profiling and diagnostics
(window as any).__pcApp = app;
(window as any).__game = game;
if (animeFx) (window as any).__animeFx = animeFx; // T066 debug handle (anime mode only)
(window as any).__friendRace = friendRace;

console.log('Lakhey Run initialized.');
