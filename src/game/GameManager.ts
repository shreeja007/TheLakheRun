import { Application, Entity } from 'playcanvas';
import { GameState, GameOverData, GuardianState, InputAction, LaneIndex, PlayerTelemetry, PuluClashStyle, RathVariant, SkillCalloutEvent, SkillCalloutType, BiomeType, JumpStyle, SlideStyle, DodgeStyle, JUMP_STYLE_NAMES, SLIDE_STYLE_NAMES, DODGE_STYLE_NAMES } from '../types';
import { InputManager } from '../input/InputManager';
import { PlayerController } from '../runner/PlayerController';
import { RoadView } from '../world/RoadView';
import { ObstacleManager, ObstacleCollisionInfo } from '../world/ObstacleManager';
import type { SpecialCrossingCollision } from '../world/SpecialCrossingsManager';
import { CollectibleManager } from '../world/CollectibleManager';
import { BlessingManager } from '../world/BlessingManager';
import { BLESSING_TUNING } from './BlessingTuning';
import { ScoreManager } from './ScoreManager';
import { GuardianController } from '../runner/GuardianController';
import { PULU_SIDE_CATCH } from '../runner/PuluSideCatch';
import { SoundManager } from '../audio/SoundManager';
import { ParticleFxManager } from '../fx/ParticleFxManager';
import { runSpeedAt, rowSpacingAt, RACE_TOTAL_DISTANCE, FINAL_STRETCH_DISTANCE } from './Difficulty';
import { Haptics } from './Haptics';
import { GameSettings } from './Settings';
import { BestMarker } from '../world/BestMarker';
import { ProgressionManager } from './ProgressionManager';
import { LAP_BONUS_POINTS, lapAt } from './Laps';

const LANE_NAMES: Record<LaneIndex, string> = { [-1]: 'LEFT', 0: 'CENTER', 1: 'RIGHT' };
const SOLO_MILESTONES = [
  [2000, 60, '👑 2,000m GUARDIAN LEGEND!'],
  [1120, 35, '🏛️ 1,120m TORANA MASTER!'],
  [420, 15, '🏮 420m VALLEY LOOP · NIGHTFALL!'],
] as const;
const SAFETY_CALLOUT_TYPES = new Set<SkillCalloutType>([
  'LAKHEY_DOMAIN_ENTER',
  'RATH_APPROACH',
  'RIVER_APPROACH',
  'SINGLE_BRIDGE_ENTER',
  'EDGE_BUMP',
  'FLAG_BRUSH',
  'POT_SMASHED',
  'PULU_KISI_CHARGE',
  'BLESSING_SAVED',
  'RACE_HEART_LOST',
]);

export interface GameTelemetryPayload {
  runId: number;
  player: PlayerTelemetry;
  state: GameState;
  lastInput: string;
  activeObstacles: number;
  collisionCount: number;
  seed: number;
  spawnSpacing: number;
  currentScore: number;
  bestScore: number;
  isStorageSupported: boolean;
  guardianDistance: number;
  guardianState: GuardianState;
  currentSpeed: number;
  isAudioMuted: boolean;
  coinCombo: number;
  multiplier: number;
  multiplierProgress: number;
  bonusScore: number;
  totalScore: number;
  isShieldActive: boolean;
  shieldTimeLeft: number;
  shieldDuration: number;
  raceHearts?: number;
  isSpectating?: boolean;
  activeCallout?: SkillCalloutEvent;
  isNewRecordInRun?: boolean;
  currentBiome: BiomeType;
  biomeName: string;
  biomeTagline: string;
  biomeProgress: number;
  hasFlagHazard?: boolean;
}

export class GameManager {
  private runId = 0;
  private raceMode = false;
  private raceAccumulator = 0;
  private soloSeed = 42;
  private state: GameState = 'READY';
  private player: PlayerController;
  private road: RoadView;
  private obstacleManager: ObstacleManager;
  private collectibleManager: CollectibleManager;
  private blessingManager: BlessingManager;
  private shieldTimeLeft = 0;
  private shieldDuration: number = BLESSING_TUNING.pickupShieldSeconds;
  private shieldGraceTimer = 0;
  private offeringDistractionTimer = 0;
  private scoreManager: ScoreManager;
  private guardian: GuardianController;
  private input: InputManager;
  private sound: SoundManager;
  private fx: ParticleFxManager;
  private tukuFootstep = false;
  private readonly reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  private haptics = new Haptics();
  private bestMarker: BestMarker;
  private progression: ProgressionManager;
  private lastSoloMilestone = 0;
  private lastLap = 0;

  private activeSkillCallout?: SkillCalloutEvent;
  private pendingSafetyCallout?: SkillCalloutEvent;
  private isRecordBrokenInRun = false;
  private timeScale = 1.0;
  private hitstopTimer = 0;
  private lastMilestoneIndex = 0;

  private collisionCount = 0;
  private lastBiomeType: BiomeType = 'DURBAR_ALLEY';
  private lastResetSeed: number | undefined;
  private lastInputText = 'Initialized (Ready to Run)';
  private caughtSequenceTimer = 0;
  public static readonly CAUGHT_DURATION = 2.6;
  // T061: Pulu Kisi hit sequence (with multiple stylized clash outcomes) & Himalayan River sweep
  private flungByPulu = false;
  private caughtByRiver = false;
  private flungAtZ = 0;
  private flungSpeed = 10.5;
  private puluClashStyle: PuluClashStyle = 'FLY_SIDE';
  private forcedPuluClashStyle?: PuluClashStyle;
  private hasTriggeredChargeClash = false;
  /** Lakhey's Domain window inside each 420m cycle: high-stakes furious chase zone. */
  public static readonly DOMAIN_START_M = 355;
  public static readonly DOMAIN_END_M = 418;
  private inLakheyDomain = false;
  /** Longest Z step tested as one collision sample; larger frame steps are subdivided. */
  public static readonly MAX_COLLISION_STEP = 0.5;
  /** Follow distance Lakhey surges to when Tuku bumps into the road edge. */
  public static readonly EDGE_BUMP_SURGE_DISTANCE = 2.2;
  /** Tease risk/reward: seconds to clear the next eligible hazard cleanly. */
  public static readonly TEASE_CHALLENGE_WINDOW = 4.5;
  public static readonly OFFERING_DISTRACTION_DURATION = 2.8;
  /** Speed burst duration in seconds after a successful tease challenge. */
  public static readonly TEASE_BURST_DURATION = 2.6;
  /** Cooldown in seconds before the next tease can be initiated. */
  public static readonly TEASE_COOLDOWN = 3.5;
  /** Extra forward speed added during a speed burst (+3.5 m/s). */
  public static readonly TEASE_BOOST_SPEED = 3.5;
  /** Fixed race course length: 1,120 m (~75-85s normal play; exactly 8 Torana biome cycles). */
  public static readonly RACE_DISTANCE = RACE_TOTAL_DISTANCE;
  public static readonly FINAL_STRETCH_DISTANCE = FINAL_STRETCH_DISTANCE;
  public static readonly RACE_MAX_HEARTS = 3;
  public static readonly RACE_STUMBLE_DURATION = 1.5;

  private raceHearts = GameManager.RACE_MAX_HEARTS;
  private raceStumbleTimer = 0;
  private raceSpectating = false;
  private spectateDistance = 0;

  private teaseChallengeState: 'IDLE' | 'CHALLENGE_ACTIVE' | 'BURST_ACTIVE' | 'COOLDOWN' = 'IDLE';
  private teaseTimer = 0;
  private pendingTeaseTimer = 0;
  private rathSurgeTimer = 0;
  private isRaceFinishedState = false;
  private hasCrossedFinish = false;
  private finishCrossingTime = 0;
  /** Race time in seconds on the fixed 120 Hz clock, from the synchronized start. */
  private raceClock = 0;
  private finalStretchTriggered = false;
  /** Set by an edge bump; a second bump while Lakhey is still close ends the run. */
  private edgeBumpStrike = false;
  private pendingGameOverData?: GameOverData;
  private onStateChangeCb?: (state: GameState) => void;
  private onTelemetryCb?: (payload: GameTelemetryPayload) => void;
  private onGameOverCb?: (data: GameOverData) => void;
  private actionGuard?: (action: InputAction) => boolean;

  constructor(app: Application, camera: Entity, canvas: HTMLElement, private readonly practiceStart?: number) {
    this.road = new RoadView(app);
    this.obstacleManager = new ObstacleManager(app);
    this.collectibleManager = new CollectibleManager(app);
    this.blessingManager = new BlessingManager(app);
    this.scoreManager = new ScoreManager(() => this.isPracticeRun());
    this.guardian = new GuardianController(app);
    this.player = new PlayerController(app, camera);
    this.input = new InputManager(canvas);
    this.sound = new SoundManager();
    this.fx = new ParticleFxManager(app);
    this.bestMarker = new BestMarker(app, camera, document.getElementById('overlay'));
    this.progression = new ProgressionManager(() => this.isPracticeRun());
    this.player.applyOutfitTheme(this.progression.getEquippedSkin());

    // Hook athletic player footsteps, landings, jumps, slides, and dodge skids
    this.player.onFootstep(() => {
      if (this.state === 'RUNNING') {
        this.sound.playFootstep();
        this.tukuFootstep = true;
      }
    });
    this.player.onLanding((x: number, y: number, z: number) => {
      if (this.state === 'RUNNING') {
        this.sound.playLandingSound();
        this.fx.emitLandingDust(x, y, z);
        this.player.triggerCameraShake(0.015, 0.08);
      }
    });
    this.player.onJump((variant: JumpStyle) => {
      if (this.state === 'RUNNING') {
        this.sound.playJumpSound(variant);
      }
    });
    this.player.onSlide((x: number, y: number, z: number, variant: SlideStyle) => {
      if (this.state === 'RUNNING') {
        this.sound.playSlideSound(variant);
        this.fx.emitSlideFriction(x, y, z);
      }
    });
    this.player.onEdgeBump((dir) => this.handleEdgeBump(dir));
    this.player.onDodge((dir: number, variant: DodgeStyle) => {
      if (this.state === 'RUNNING') {
        this.sound.playDodgeSound(variant);
        this.fx.emitDodgeSkid(this.player.getX(), PlayerController.GROUND_Y, this.player.getZ(), dir);
      }
    });

    // Hook heavy guardian earth-shaking stomps
    this.guardian.onStomp((vol: number, gx: number, gz: number) => {
      if (this.state === 'RUNNING') {
        this.sound.playGuardianStomp(vol);
        this.fx.emitStompShockwave(gx, 0, gz, vol);
        this.fx.emitGuardianFootstep(gx, 0.04, gz);
        const dist = this.guardian.getFollowDistance();
        // Lakhey Ankle Bells (Ghungroo): Clatter when Lakhey is close (<= 3.5m)
        if (dist <= 3.5) {
          const bellVol = Math.max(0.2, (3.5 - dist) / 2.3);
          this.sound.playGhungrooClatter(bellVol);
        }
        if (dist < 3.4) {
          // Camera micro-tremor when guardian stomps in close proximity
          this.player.triggerCameraShake(0.045 * (3.4 - dist), 0.14);
          // Blazing embers from guardian mask aura
          this.fx.emitGuardianAura(gx, 1.2, gz, (3.5 - dist) / 1.5);
        }
      }
    });

    // Hook obstacle physical cues (dust trail behind rolling pots, roll/slide proximity sounds)
    this.obstacleManager.onMatkaRollDust((x, y, z) => {
      if (this.state === 'RUNNING') this.fx.emitMatkaRollDust(x, y, z);
    });
    this.obstacleManager.onMatkaAudioRumble((dist) => {
      if (this.state === 'RUNNING') this.sound.playMatkaRoll(dist);
    });
    this.obstacleManager.onGateAudioSlide((dist) => {
      if (this.state === 'RUNNING') this.sound.playGateSlide(dist);
    });
    this.obstacleManager.onWaterSplash((x, y, z) => {
      if (this.state === 'RUNNING') {
        this.fx.emitWaterSplash(x, y, z);
        this.sound.playWaterSplash();
      }
    });
    this.obstacleManager.onWindGale((x, y, z) => {
      if (this.state === 'RUNNING') {
        this.fx.emitWindGaleStreaks(x, y, z);
      }
    });
    this.obstacleManager.onPuluKisiBell((dist) => {
      if (this.state === 'RUNNING') this.sound.playPuluKisiBell(dist);
    });
    this.obstacleManager.onPuluKisiGallop((dist) => {
      if (this.state === 'RUNNING') this.sound.playPuluKisiGallop(dist);
    });
    // T061: a charging Pulu Kisi has locked onto Tuku's lane
    this.obstacleManager.onPuluKisiCharge(() => {
      if (this.state !== 'RUNNING') return;
      this.sound.playPuluKisiBell(0);
      this.player.triggerCameraShake(0.09, 0.30);
      this.setSkillCallout({
        type: 'PULU_KISI_CHARGE',
        title: 'Dodge! Pulu Kisi charges',
        subtitle: '',
        points: 0,
        multiplier: this.scoreManager.getMultiplier(),
        timestamp: performance.now(),
      });
    });
    this.obstacleManager.onPuluWindupStomp((x, z) => {
      if (this.state === 'RUNNING') {
        this.fx.emitPuluWindupStomp(x, z);
      }
    });
    this.obstacleManager.onPuluSmashObstacle((type, x, y, z, _smashedCount, distToPlayer) => {
      if (this.state !== 'RUNNING') return;
      this.fx.emitPuluSmashDebris(x, y, z, type);
      this.sound.playPuluSmash(type, distToPlayer);
      const proximity = Math.max(0.25, 1 - distToPlayer / 48);
      this.player.triggerCameraShake(0.11 * proximity, 0.22);
      if (distToPlayer < 26) {
        this.haptics.bump();
      }
      this.onPuluSmashCb?.(distToPlayer);
    });
    this.obstacleManager.onRunwayRathSpawn((fp, z) => {
      const guideStartZ = fp.mode === 'TWO_LANE_ESCAPE' ? z + 13.0 : z + 4.8;
      const guideCount = fp.mode === 'TWO_LANE_ESCAPE' ? 6 : 5;
      this.collectibleManager.spawnRathGuideTrail(fp.openLane, guideStartZ, guideCount);
      if (this.state === 'RUNNING') {
        const laneName = LANE_NAMES[fp.openLane];
        this.setSkillCallout({
          type: 'RATH_APPROACH',
          title: fp.mode === 'ONE_LANE_SURGE' ? '⚠️ RATH PROCESSION AHEAD' : `⚠️ RATH AHEAD · GO ${laneName}!`,
          subtitle: fp.mode === 'ONE_LANE_SURGE' ? 'Take the gold Surge strip!' : `Open lane ${laneName} — or jump the ropes, then dodge`,
          points: 0,
          multiplier: this.scoreManager.getMultiplier(),
          timestamp: performance.now(),
          rathVariant: fp.variant,
        });
      }
    });

    this.obstacleManager.onRiverApproach(() => {
      if (this.state === 'RUNNING') {
        this.sound.playWaterSplash();
        this.setSkillCallout({
          type: 'RIVER_APPROACH',
          title: '🌊 RUSHING RIVER SURGE!',
          subtitle: 'Time your JUMP cleanly across the turquoise channel!',
          points: 0,
          multiplier: this.scoreManager.getMultiplier(),
          timestamp: performance.now(),
        });
      }
    });

    this.obstacleManager.onBridgeApproach((lane) => {
      if (this.state === 'RUNNING') {
        const laneName = LANE_NAMES[lane];
        this.setSkillCallout({
          type: 'SINGLE_BRIDGE_ENTER',
          title: `🌉 SINGLE-LANE BRIDGE · GO ${laneName}!`,
          subtitle: 'Steer onto the suspension deck — Jump & Slide only!',
          points: 0,
          multiplier: this.scoreManager.getMultiplier(),
          timestamp: performance.now(),
        });
      }
    });

    this.obstacleManager.onSingleBridgeSpawn((bridgeLane, startZ) => {
      this.collectibleManager.spawnGroundTrail(bridgeLane, startZ + 11.5, 5);
    });

    // Hook distant chariot procession spectacle audio (Dhime drum & Bhusya bronze cymbals)
    this.road.onDistantProcessionAudio((dist) => {
      if (this.state === 'RUNNING') this.sound.playDistantProcessionAmbience(dist);
    });

    this.setupInputHandling();
  }

  private setupInputHandling(): void {
    this.input.onAction((action: InputAction, source: string) => {
      this.handleAction(action, source);
    });
  }

  public handleAction(action: InputAction, source: string): void {
    if (this.actionGuard && !this.actionGuard(action)) return;
    if (this.state === 'CAUGHT') {
      if (action === 'RESET') {
        this.retry();
        this.lastInputText = `[${source}] -> Instant Reset Started`;
        this.notifyTelemetry();
      }
      return;
    }
    if (this.state === 'GAME_OVER') {
      if (['START', 'RESET', 'RETRY', 'JUMP'].includes(action)) {
        this.retry();
        this.lastInputText = `[${source}] -> Instant Retry Started`;
        this.notifyTelemetry();
        return;
      }
      return;
    }

    if (this.state === 'READY') {
      if (['START', 'LEFT', 'RIGHT', 'JUMP', 'SLIDE'].includes(action)) {
        if (this.raceMode) {
      this.raceHearts = 0;
      this.raceStumbleTimer = 0;
    }
    this.inLakheyDomain = false;
        this.guardian.setDomainFury(false);
        if (typeof document !== 'undefined') delete document.body.dataset.lakheyDomain;
        this.sound.unlock();
        this.activateRunStartPerks();
        this.player.startIntroPan();
        this.positionPracticeRunner();
        this.sound.playIntroFlourish();
        this.sound.startMusic();
        this.setState('RUNNING');
        if (action === 'START') {
          this.lastInputText = `[${source}] -> Started Run`;
          this.notifyTelemetry();
          return;
        }
      }
    }

    let actionExecuted = false;

    switch (action) {
      case 'LEFT':
        if (this.state === 'RUNNING') {
          actionExecuted = this.player.moveLeft();
          const dodgeStyle = DODGE_STYLE_NAMES[this.player.getDodgeVariant()];
          this.lastInputText = `[${source}] -> Move Left ${actionExecuted ? `(${dodgeStyle}) OK` : '(Edge bump)'}`;
        }
        break;

      case 'RIGHT':
        if (this.state === 'RUNNING') {
          actionExecuted = this.player.moveRight();
          const dodgeStyle = DODGE_STYLE_NAMES[this.player.getDodgeVariant()];
          this.lastInputText = `[${source}] -> Move Right ${actionExecuted ? `(${dodgeStyle}) OK` : '(Edge bump)'}`;
        }
        break;

      case 'JUMP':
        if (this.state === 'RUNNING') {
          actionExecuted = this.player.jump();
          const jumpStyle = JUMP_STYLE_NAMES[this.player.getJumpVariant()];
          this.lastInputText = `[${source}] -> Jump (${jumpStyle}) ${actionExecuted ? 'Initiated' : '(Buffered near landing)'}`;
        }
        break;

      case 'SLIDE':
        if (this.state === 'RUNNING') {
          actionExecuted = this.player.slide();
          const slideStyle = SLIDE_STYLE_NAMES[this.player.getSlideVariant()];
          this.lastInputText = `[${source}] -> Slide (${slideStyle}) ${actionExecuted ? 'Initiated' : '(Already sliding)'}`;
        }
        break;

      case 'TEASE':
        if (this.state === 'RUNNING') {
          if (this.teaseChallengeState !== 'IDLE') {
            this.lastInputText = `[${source}] -> Tease ignored (${this.teaseChallengeState.toLowerCase()})`;
            break;
          }
          const teaseOutcome = this.tryStartTease(source);
          if (teaseOutcome === 'started') {
            actionExecuted = true;
          } else if (teaseOutcome === 'queued') {
            actionExecuted = true;
            this.pendingTeaseTimer = 0.75;
            this.lastInputText = `[${source}] -> Tease queued for landing!`;
          }
        }
        break;

      case 'START':
        if (this.state === 'PAUSED') {
          this.sound.startMusic();
          this.setState('RUNNING');
          this.lastInputText = `[${source}] -> Resumed`;
        }
        break;

      case 'PAUSE':
        if (this.state === 'RUNNING') {
          this.sound.stopMusic();
          this.setState('PAUSED');
          this.lastInputText = `[${source}] -> Game Paused`;
        } else if (this.state === 'PAUSED') {
          this.sound.startMusic();
          this.setState('RUNNING');
          this.lastInputText = `[${source}] -> Resumed`;
        }
        break;

      case 'RESET':
        this.sound.stopMusic();
        this.reset();
        this.lastInputText = `[${source}] -> Reset to Ready`;
        break;

      case 'RETRY':
        this.retry();
        this.lastInputText = `[${source}] -> Retry Run`;
        break;
    }

    this.notifyTelemetry();
  }

  public setDebugDistance(dist: number): void {
    this.player.setDistance(dist);
    this.road.update(-dist, 0.016);
    this.guardian.update(0.016, this.player.getX(), -dist, true);
    this.obstacleManager.update(0.016, -dist);
  }

  public triggerHitstop(duration = 0.065, scale = 0.35): void {
    // A skill celebration must not change race movement time or the shared course.
    if (this.raceMode) return;
    this.hitstopTimer = duration;
    this.timeScale = scale;
  }

  public update(dt: number): void {
    if (this.state === 'RUNNING') this.fx.tukuStepRipples.sampleFrame(dt);
    if (!this.raceMode) { this.step(dt); return; }
    if (this.state === 'READY' || this.state === 'PAUSED') return;
    // Race physics and spawn timing use the same 120 Hz clock on every display.
    this.raceAccumulator += Math.max(0, Math.min(dt, 0.1));
    while (this.raceAccumulator + 1e-9 >= 1 / 120) {
      this.raceAccumulator -= 1 / 120;
      this.step(1 / 120);
    }
  }

  private step(dt: number): void {
    // Pause preserves the whole simulation, including airborne/lane/intro timing.
    if (this.state === 'PAUSED') {
      this.notifyTelemetry();
      return;
    }
    const isRunning = this.state === 'RUNNING';
    const isCaught = this.state === 'CAUGHT';
    if (this.raceMode && isRunning) this.raceClock += dt;

    // 0. Micro-Dilation (Hit-stop / Chrono-Freeze on Near-Misses)
    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      if (this.hitstopTimer <= 0) {
        this.timeScale = 1.0;
      }
    }
    const effectiveDt = dt * this.timeScale;

    // Cinematic Caught Sequence Choreography (Lakhey scoops runner aloft & twirls before challenge again modal)
    if (isCaught) {
      this.bestMarker.update(0, 0, false);
      const sideCatch = this.flungByPulu && this.puluClashStyle === 'FLY_SIDE';
      const duration = sideCatch ? PULU_SIDE_CATCH.endAt : GameManager.CAUGHT_DURATION;
      const previousElapsed = duration - this.caughtSequenceTimer;
      this.caughtSequenceTimer -= effectiveDt;
      this.player.decayCollisionFlash(effectiveDt);
      const progress = 1.0 - Math.max(0, this.caughtSequenceTimer / duration);

      if (this.caughtByRiver) {
        this.player.updateSweptByRiver(progress);
        this.guardian.update(effectiveDt, this.guardian.getX(), this.flungAtZ, false);
        if (Math.random() < Math.min(1, 0.35 * effectiveDt * 60)) {
          this.fx.emitWaterSplash(this.player.getX(), 0.08, this.player.getZ());
        }
        this.obstacleManager.update(effectiveDt, this.flungAtZ, this.flungSpeed, this.player.getX());
      } else if (this.flungByPulu) {
        if (sideCatch) {
          const elapsed = Math.min(duration, duration - this.caughtSequenceTimer);
          this.player.updateFlyAway(elapsed);
          this.guardian.updatePuluSideCatch(elapsed, this.player.getZ());
          if (previousElapsed < PULU_SIDE_CATCH.landAt && elapsed >= PULU_SIDE_CATCH.landAt) {
            this.sound.playLandingSound();
          }
          if (previousElapsed < PULU_SIDE_CATCH.liftAt && elapsed >= PULU_SIDE_CATCH.liftAt) {
            this.sound.playGuardianRoarExertion();
            this.fx.emitCaughtCelebration(this.player.getX(), 1.2, this.player.getZ());
          }
        } else {
          const wasFlying = this.player.getCaughtProgress() < 0.55;
          this.player.updatePuluClash(effectiveDt, progress, this.guardian.getX());
          if (wasFlying && progress >= 0.52) this.sound.playLandingSound();
          this.guardian.updateCaught(effectiveDt, progress, this.player.getX(), this.player.getZ());
        }
        this.obstacleManager.update(effectiveDt, this.flungAtZ, this.flungSpeed, this.player.getX());
      } else {
        this.player.updateCaught(effectiveDt, progress, this.guardian.getX());
        this.guardian.updateCaught(effectiveDt, progress, this.player.getX(), this.player.getZ());
      }
      this.fx.update(effectiveDt);

      if (this.caughtSequenceTimer <= 0) {
        this.player.clearCollisionFlash();
        this.setState('GAME_OVER');
        if (this.onGameOverCb && this.pendingGameOverData) {
          this.onGameOverCb(this.pendingGameOverData);
        }
      }
      this.notifyTelemetry();
      return;
    }

    if (!isRunning) this.road.attachStreetArt();
    if (this.raceSpectating) {
      this.fx.update(effectiveDt);
      this.notifyTelemetry();
      return;
    }

    // Player & road progression
    const guardianDist = this.guardian.getFollowDistance();
    const previousPlayerZ = this.player.getZ();
    this.tukuFootstep = false;
    this.player.update(effectiveDt, isRunning, guardianDist);
    this.road.update(this.player.getZ(), effectiveDt);
    this.bestMarker.update(this.scoreManager.getBest(), this.player.getTelemetry().distance,
      this.state === 'READY' || this.state === 'RUNNING');

    // Guardian tracking & stride
    this.guardian.update(effectiveDt, this.player.getTelemetry().x, this.player.getZ(), isRunning);

    // Particle FX simulation (dust puffs, shockwave rings, friction sparks, ambient motes)
    this.fx.update(effectiveDt);

    if (isRunning) {
      const currentDist = this.player.getTelemetry().distance;

      // Atmospheric ambient biome particles (butter-lamp embers, river mist, mountain incense)
      if (Math.random() < Math.min(1, 0.28 * effectiveDt * 60)) {
        const b = this.road.getCurrentBiome(currentDist);
        this.fx.emitAmbientBiomeMote(this.player.getX(), this.player.getY(), this.player.getZ(), b.type);
      }

      if (this.pendingTeaseTimer > 0) {
        this.pendingTeaseTimer -= effectiveDt;
        if (this.teaseChallengeState === 'IDLE' && this.tryStartTease('Buffered') === 'started') {
          this.pendingTeaseTimer = 0;
        }
      }

      // Dynamic tease challenge state and timers
      if (this.teaseChallengeState === 'CHALLENGE_ACTIVE') {
        this.teaseTimer -= effectiveDt;
        if (this.teaseTimer <= 0) {
          this.teaseChallengeState = 'COOLDOWN';
          this.teaseTimer = GameManager.TEASE_COOLDOWN;
          this.setSkillCallout({
            type: 'TEASE_TAUNT',
            title: 'TEASE EXPIRED!',
            subtitle: 'No hazard cleared · Lakhey stays close',
            points: 0,
            multiplier: this.scoreManager.getMultiplier(),
            timestamp: performance.now(),
          });
        }
      } else if (this.teaseChallengeState === 'BURST_ACTIVE') {
        this.teaseTimer -= effectiveDt;
        if (Math.random() < Math.min(1, 0.35 * effectiveDt * 60)) {
          this.fx.emitVaultSpeedStreaks(this.player.getX(), this.player.getY(), this.player.getZ());
        }
        if (this.teaseTimer <= 0) {
          this.teaseChallengeState = 'COOLDOWN';
          this.teaseTimer = GameManager.TEASE_COOLDOWN;
        }
      } else if (this.teaseChallengeState === 'COOLDOWN') {
        this.teaseTimer -= effectiveDt;
        if (this.teaseTimer <= 0) {
          this.teaseChallengeState = 'IDLE';
          this.teaseTimer = 0;
        }
      }

      // Update blessing timers on the same clock as the run.
      if (this.isPrasadShieldActive()) {
        this.shieldTimeLeft -= effectiveDt;
        if (this.shieldTimeLeft <= 1e-9) this.clearPrasadShield();
        else this.player.updateShieldAura(BLESSING_TUNING.shieldWarningSeconds - this.shieldTimeLeft);
      }
      if (this.shieldGraceTimer > 0) {
        this.shieldGraceTimer -= effectiveDt;
      }
      if (this.raceStumbleTimer > 0) {
        this.raceStumbleTimer = Math.max(0, this.raceStumbleTimer - effectiveDt);
      }

      if (this.offeringDistractionTimer > 0) {
        this.offeringDistractionTimer -= effectiveDt;
        this.guardian.pushBack(0.35 * effectiveDt, 5.8);
        if (Math.random() < Math.min(1, 0.25 * effectiveDt * 60)) {
          this.fx.emitOfferingTrail(this.player.getX(), 0.3, this.player.getZ() + 0.6);
        }
      }

      // Check Biome Shift Soundscape Flourish & Cycle Atmosphere (Daylight -> Festival Night)
      const curBiomeInfo = this.road.getCurrentBiome(currentDist);
      const biomeIdx = curBiomeInfo.type === 'DURBAR_ALLEY' ? 0 : curBiomeInfo.type === 'RIVER_CAUSEWAY' ? 1 : 2;
      const cycleIdx = Math.floor(currentDist / RoadView.TOTAL_CYCLE_LENGTH);
      const inDomainNow = GameManager.isLakheyDomainDistance(currentDist);
      const lap = this.raceMode ? 0 : lapAt(currentDist);
      this.road.setAtmosphereCycle(cycleIdx, inDomainNow ? 0 : lap);
      if (curBiomeInfo.type !== this.lastBiomeType) {
        this.lastBiomeType = curBiomeInfo.type;
        this.sound.playBiomeEntryFlourish(curBiomeInfo.type);
      }

      // 1–2. Difficulty curve: speed with strategic tease speed burst & Domain frenzy
      const baseSpeed = runSpeedAt(currentDist);
      const isBoosted = this.teaseChallengeState === 'BURST_ACTIVE';
      if (this.rathSurgeTimer > 0) {
        this.rathSurgeTimer = Math.max(0, this.rathSurgeTimer - effectiveDt);
      }
      this.sound.setMusicContext(biomeIdx, isBoosted || this.rathSurgeTimer > 0 || inDomainNow);
      const rathSurgeBoost = this.rathSurgeTimer > 0 && !isBoosted ? 2.6 : 0;
      const domainBoost = inDomainNow && !isBoosted ? 0.9 : 0;
      const stumbleFactor = this.raceStumbleTimer > 0
        ? 0.56 + 0.44 * (1 - this.raceStumbleTimer / GameManager.RACE_STUMBLE_DURATION)
        : 1.0;
      const dynamicSpeed = (baseSpeed + (isBoosted ? GameManager.TEASE_BOOST_SPEED : 0) + rathSurgeBoost + domainBoost) * stumbleFactor;
      this.player.setSpeed(dynamicSpeed);
      this.obstacleManager.spawnSpacing = rowSpacingAt(currentDist, dynamicSpeed);
      if (!this.raceMode) {
        this.progression.recordMetric('distance_350', currentDist, true);
      }

      // 3. Dynamic chase tension: drone rumble & tempo escalation
      const gDist = this.guardian.getFollowDistance();
      this.sound.updateProximityTension(gDist);

      this.obstacleManager.update(effectiveDt, this.player.getZ(), dynamicSpeed, this.player.getX());

      // Single-Lane Jholunge Bridge lane lock (keeps runner strictly on the plank deck so only Jump/Slide apply)
      const bridgeStatus = this.obstacleManager.getBridgeStatus(this.player.getZ());
      this.player.setAllowedLaneLock(bridgeStatus.onBridge ? bridgeStatus.bridgeLane : null);

      // Update combo multiplier timer decay
      this.scoreManager.update(effectiveDt);

      // High Multiplier (4x+) Runner Speed Aura (Golden trail behind Tuku)
      if (this.scoreManager.getMultiplier() >= 4 && Math.random() < Math.min(1, 0.28 * effectiveDt * 60)) {
        this.fx.emitCoinMagneticTrail(this.player.getX(), 0.1, this.player.getZ() + 0.3);
      }

      // Check skill actions (Clean Vault, Clean Slide, Close Call, Gate Evaded)
      const skill = this.obstacleManager.checkSkills(
        this.player.getX(),
        this.player.getY(),
        this.player.getZ(),
        this.player.getTelemetry().isJumping,
        this.player.isPlayerSliding()
      );

      if (skill) {
        let title = '';
        let subtitle = '';
        let pts = 0;
        if (skill.type === 'CLEAN_VAULT') {
          title = 'CLEAN VAULT!';
          subtitle = skill.obstacleType === 'GHAT_STEPS' ? '+50 River Step Vault' : '+50 Skill Bonus';
          pts = 50;
          this.sound.playCleanVaultCallout();
          if (skill.obstacleType === 'GHAT_STEPS') {
            this.sound.playWaterSplash();
            this.fx.emitWaterSplash(this.player.getX(), 0.05, this.player.getZ());
          }
          this.triggerHitstop(0.065, 0.4);
          this.player.triggerCameraShake(0.028, 0.1);
          this.fx.emitVaultSpeedStreaks(this.player.getX(), this.player.getY(), this.player.getZ());
          this.guardian.pushBack(0.75); // Outpaces Lakhey
          if (this.guardian.getFollowDistance() >= 4.4) this.sound.playGuardianOutpaced();
        } else if (skill.type === 'RAZOR_VAULT') {
          title = '⚡ RAZOR VAULT!';
          subtitle = '+60 Razor-Thin Clearance';
          pts = 60;
          this.sound.playNearMissCallout();
          this.sound.playCleanVaultCallout();
          this.triggerHitstop(0.080, 0.35);
          this.player.triggerCameraShake(0.038, 0.14);
          this.fx.emitVaultSpeedStreaks(this.player.getX(), this.player.getY(), this.player.getZ());
          this.fx.emitNearMissFriction(this.player.getX(), this.player.getY(), this.player.getZ(), 0);
          this.player.triggerCheer();
          this.guardian.pushBack(1.0); // Perfect split-second hurdle timing earns substantial lead!
          if (this.guardian.getFollowDistance() >= 4.4) this.sound.playGuardianOutpaced();
        } else if (skill.type === 'CLEAN_SLIDE') {
          title = 'CLEAN SLIDE!';
          subtitle = skill.obstacleType === 'BRIDGE_ROPE' ? '+55 Suspension Cable' : '+55 Low Clearance';
          pts = 55;
          if (skill.obstacleType === 'BRIDGE_ROPE') {
            this.sound.playBridgeRopeSound();
          } else {
            this.sound.playCleanVaultCallout();
          }
          this.triggerHitstop(0.065, 0.38);
          this.player.triggerCameraShake(0.032, 0.12);
          this.fx.emitSlideFriction(this.player.getX(), 0.05, this.player.getZ());
          this.guardian.pushBack(0.85); // Ducking beam/cable gains substantial lead
          if (this.guardian.getFollowDistance() >= 4.4) this.sound.playGuardianOutpaced();
        } else if (skill.type === 'WIND_GUST_EVADED') {
          title = 'WIND SLIP!';
          subtitle = '+60 Lung-ta Gale Evaded';
          pts = 60;
          this.sound.playWindGaleSound();
          this.sound.playCleanVaultCallout();
          this.triggerHitstop(0.070, 0.35);
          this.player.triggerCameraShake(0.035, 0.14);
          this.fx.emitWindGaleStreaks(this.player.getX(), 1.1, this.player.getZ());
          this.guardian.pushBack(0.9);
          if (this.guardian.getFollowDistance() >= 4.4) this.sound.playGuardianOutpaced();
        } else if (skill.type === 'CLOSE_CALL') {
          title = 'CLOSE CALL!';
          subtitle = '+35 Near Miss';
          pts = 35;
          this.sound.playNearMissCallout();
          this.triggerHitstop(0.075, 0.32);
          this.player.triggerCameraShake(0.048, 0.14);
          this.fx.emitNearMissFriction(this.player.getX(), this.player.getY(), this.player.getZ(), skill.lateralDir);
          // Hair-raising close brush makes Lakhey surge closer with a fierce roar!
          this.player.triggerCheer();
          this.guardian.surgeCloser(2.5);
          this.sound.playGuardianRoarExertion();
        } else if (skill.type === 'GATE_EVADED') {
          title = 'GATE EVADED!';
          subtitle = '+60 Precision Slip';
          pts = 60;
          this.sound.playCleanVaultCallout();
          this.triggerHitstop(0.065, 0.35);
          this.player.triggerCameraShake(0.038, 0.12);
          this.fx.emitNearMissFriction(this.player.getX(), this.player.getY(), this.player.getZ(), skill.lateralDir);
          this.guardian.pushBack(0.8);
          if (this.guardian.getFollowDistance() >= 4.4) this.sound.playGuardianOutpaced();
        } else if (skill.type === 'PULU_KISI_EVADED') {
          if (skill.puluWasCharge) {
            const smashed = skill.puluSmashedCount || 0;
            const bonusCoins = Math.min(5, 3 + smashed);
            pts = 300 + smashed * 75;
            this.scoreManager.addCoin(bonusCoins);
            this.progression.recordMetric('coins', bonusCoins);
            this.sound.playPuluChargeDodged();
            this.triggerHitstop(0.11, 0.26);
            this.player.triggerCameraShake(0.068, 0.22);
            this.fx.emitNearMissFriction(this.player.getX(), this.player.getY(), this.player.getZ(), skill.lateralDir);
            this.fx.emitVaultSpeedStreaks(this.player.getX(), this.player.getY(), this.player.getZ());
            this.fx.emitCoinSparkle(this.player.getX(), this.player.getY() + 0.9, this.player.getZ());
            this.player.triggerCheer();
            this.guardian.pushBack(1.85);
            if (this.guardian.getFollowDistance() >= 4.4) this.sound.playGuardianOutpaced();
            title = smashed > 0
              ? `🐘 PULU DODGED! +${bonusCoins}🪙`
              : `🐘 CHARGE DODGED! +${bonusCoins}🪙`;
            subtitle = smashed > 0
              ? `Dodged past ${smashed} cleared barrier${smashed > 1 ? 's' : ''} · +${bonusCoins} Coins`
              : `Quick sidestep · +${bonusCoins} Coins`;
          } else {
            title = '🐘 PULU KISI EVADED!';
            subtitle = '+180 Crossroad Dash';
            pts = 180;
            this.sound.playCleanVaultCallout();
            this.sound.playPuluKisiBell(0);
            this.triggerHitstop(0.08, 0.35);
            this.player.triggerCameraShake(0.042, 0.15);
            this.fx.emitNearMissFriction(this.player.getX(), this.player.getY(), this.player.getZ(), skill.lateralDir);
            this.player.triggerCheer();
            this.guardian.pushBack(1.1); // Dashing past Pulu Kisi outpaces Lakhey
            if (this.guardian.getFollowDistance() >= 4.4) this.sound.playGuardianOutpaced();
          }
        } else if (skill.type === 'RIVER_CLEARED') {
          title = '🌊 RIVER SURGE LEAP!';
          subtitle = '+75 Clean Water Clearance';
          pts = 75;
          this.sound.playWaterSplash();
          this.sound.playCleanVaultCallout();
          this.triggerHitstop(0.06, 0.45);
          this.player.triggerCameraShake(0.032, 0.12);
          this.fx.emitWaterSplash(this.player.getX(), 0.05, this.player.getZ());
          this.guardian.pushBack(0.75);
        } else if (skill.type === 'SINGLE_BRIDGE_CLEARED') {
          title = '🌉 BRIDGE CROSSED!';
          subtitle = '+120 Single-Lane Mastery';
          pts = 120;
          this.sound.playNearMissCallout();
          this.player.triggerCheer();
          this.guardian.pushBack(0.95);
        } else if (
          skill.type === 'RATH_ROPE_VAULT' ||
          skill.type === 'RATH_HAUL_SURGE' ||
          skill.type === 'RATH_PROCESSION_SLIP'
        ) {
          const rathName =
            skill.rathVariant === 'KUMARI'
              ? 'Kumari'
              : skill.rathVariant === 'BHAIRAB'
              ? 'Bhairab'
              : 'Ganesh';
          const bonusCoins = skill.bonusCoins || 2;
          this.scoreManager.addCoin(bonusCoins);
          this.progression.recordMetric('coins', bonusCoins);
          this.player.triggerCheer();
          this.fx.emitCoinSparkle(this.player.getX(), this.player.getY() + 0.9, this.player.getZ());

          if (skill.type === 'RATH_ROPE_VAULT') {
            pts = 220;
            this.sound.playRathRopeVault();
            this.fx.emitRathProcessionPetals(this.player.getX(), this.player.getY(), this.player.getZ(), false);
            this.fx.emitVaultSpeedStreaks(this.player.getX(), this.player.getY(), this.player.getZ());
            this.triggerHitstop(0.075, 0.36);
            this.player.triggerCameraShake(0.045, 0.16);
            this.guardian.pushBack(1.3);
            title = `🪢 RATH ROPE VAULT! +${bonusCoins}🪙`;
            subtitle = `Cleared ${rathName} Rath front haul ropes — dodge clear!`;
          } else if (skill.type === 'RATH_HAUL_SURGE') {
            pts = 300;
            this.sound.playRathProcessionFanfare(true);
            this.fx.emitRathProcessionPetals(this.player.getX(), this.player.getY(), this.player.getZ(), true);
            this.fx.emitVaultSpeedStreaks(this.player.getX(), this.player.getY(), this.player.getZ());
            this.triggerHitstop(0.09, 0.30);
            this.player.triggerCameraShake(0.055, 0.18);
            this.rathSurgeTimer = 1.9;
            this.guardian.pushBack(2.0);
            title = `⚡ HAUL-ROPE SURGE! +${bonusCoins}🪙`;
            subtitle = `${rathName} Rath slipstream boost!`;
          } else {
            const monumental = bonusCoins >= 4;
            pts = monumental ? 350 : 220;
            this.sound.playRathProcessionFanfare(monumental);
            this.fx.emitRathProcessionPetals(this.player.getX(), this.player.getY(), this.player.getZ(), monumental);
            if (monumental) {
              this.fx.emitVaultSpeedStreaks(this.player.getX(), this.player.getY(), this.player.getZ());
            }
            this.triggerHitstop(0.085, 0.32);
            this.player.triggerCameraShake(monumental ? 0.058 : 0.04, 0.18);
            this.guardian.pushBack(monumental ? 2.4 : 1.7);
            title = `⛩️ ${rathName.toUpperCase()} RATH SLIP! +${bonusCoins}🪙`;
            subtitle = monumental ? `Swept past towering ${rathName} Rath` : `Glided past ${rathName} procession`;
          }
          if (this.guardian.getFollowDistance() >= 4.4) this.sound.playGuardianOutpaced();
        }

        if (skill.type === 'CLEAN_VAULT' || skill.type === 'RAZOR_VAULT') {
          this.progression.recordMetric('vaults', 1);
        } else if (skill.type === 'CLEAN_SLIDE' || skill.type === 'WIND_GUST_EVADED') {
          this.progression.recordMetric('slides', 1);
        }

        const bonusAwarded = this.scoreManager.addSkillBonus(pts);
        const currentMult = this.scoreManager.getMultiplier();
        this.sound.playMultiplierUp(currentMult);

        if (this.teaseChallengeState === 'CHALLENGE_ACTIVE') {
          this.progression.recordMetric('tease_burst', 1);
          this.teaseChallengeState = 'BURST_ACTIVE';
          this.teaseTimer = GameManager.TEASE_BURST_DURATION;
          this.guardian.pushBack(1.4);
          this.sound.playCleanVaultCallout();
          this.fx.emitVaultSpeedStreaks(this.player.getX(), this.player.getY(), this.player.getZ());
          title = '⚡ SPEED BURST!';
          const coinTag = skill.type === 'PULU_KISI_EVADED' && skill.puluWasCharge
            ? ` · +${Math.min(5, 3 + (skill.puluSmashedCount || 0))} 🪙`
            : skill.bonusCoins
            ? ` · +${skill.bonusCoins} 🪙`
            : '';
          subtitle = `+3.5 m/s · Outsmarted Lakhey! (${currentMult}x)${coinTag}`;
        }

        const rathBonusCoins =
          skill.type === 'RATH_ROPE_VAULT' || skill.type === 'RATH_HAUL_SURGE' || skill.type === 'RATH_PROCESSION_SLIP'
            ? skill.bonusCoins
            : undefined;
        this.setSkillCallout({
          type: skill.type,
          title,
          subtitle: `${subtitle} (${currentMult}x)`,
          points: bonusAwarded,
          multiplier: currentMult,
          timestamp: performance.now(),
          lateralDir: skill.lateralDir,
          puluWasCharge: skill.puluWasCharge,
          rathVariant: skill.rathVariant,
          bonusCoins: skill.type === 'PULU_KISI_EVADED' && skill.puluWasCharge
            ? Math.min(5, 3 + (skill.puluSmashedCount || 0))
            : rathBonusCoins,
        });
      }

      // Check Race Final Stretch and Finish Line
      if (this.raceMode) {
        if (currentDist >= GameManager.FINAL_STRETCH_DISTANCE && !this.finalStretchTriggered) {
          this.finalStretchTriggered = true;
          this.sound.playGhantiBellChime();
          this.setSkillCallout({
            type: 'MILESTONE_CLEARED',
            title: '🏁 FINAL STRETCH!',
            subtitle: '120m to the Festival Finish Line!',
            points: 100,
            multiplier: this.scoreManager.getMultiplier(),
            timestamp: performance.now(),
          });
        }
        if (currentDist >= GameManager.RACE_DISTANCE && !this.hasCrossedFinish) {
          this.hasCrossedFinish = true;
          this.isRaceFinishedState = true;
          this.fx.tukuStepRipples.clear();
          this.finishCrossingTime = Math.round(this.raceClock * 1000); // ms since the race started
          this.fx.emitCaughtCelebration(this.player.getX(), 1.5, this.player.getZ());
          this.sound.playHighScoreCelebration();
          this.sound.playGhantiBellChime();
          this.setSkillCallout({
            type: 'RECORD_BROKEN',
            title: '🏆 FINISH LINE CROSSED!',
            subtitle: `Completed the course! ${(currentDist).toFixed(1)}m!`,
            points: 500,
            multiplier: this.scoreManager.getMultiplier(),
            timestamp: performance.now(),
          });
        }
      }

      // Check in-run personal best record milestone
      const recordCheck = this.scoreManager.checkInRunRecord(currentDist);
      if (recordCheck.firstTimeThisRun) {
        this.sound.playHighScoreCelebration();
        this.player.triggerCameraShake(0.052, 0.22);
        this.isRecordBrokenInRun = true;
        this.setSkillCallout({
          type: 'RECORD_BROKEN',
          title: '🏆 NEW PERSONAL BEST!',
          subtitle: `${currentDist.toFixed(1)}m Reached!`,
          points: 100,
          multiplier: this.scoreManager.getMultiplier(),
          timestamp: performance.now(),
        });
      }

      // Phase 4: Torana Gateway Arch Milestone Celebrations (140m, 280m, 420m, etc.)
      const milestoneIndex = Math.floor(currentDist / RoadView.BIOME_LENGTH);
      let lapCallout: SkillCalloutEvent | undefined;
      if (milestoneIndex > this.lastMilestoneIndex && milestoneIndex >= 1) {
        this.lastMilestoneIndex = milestoneIndex;
        const milestoneMeters = milestoneIndex * RoadView.BIOME_LENGTH;
        const newBiome = this.road.getCurrentBiome(currentDist);

        // 1. Ceremonial Ghanti Temple Bell Chime & Festive Fanfare
        this.sound.playGhantiBellChime();

        // 2. Torana Milestone Particle Eruption (3D Marigold Petal Shower & Golden Sparkles)
        const milestoneZ = -milestoneMeters;
        this.fx.emitToranaMilestoneCelebration(this.player.getX(), 5.2, milestoneZ);

        // 3. Trigger In-Game Bell Pendulum Swing on Torana Gateway Arch
        this.road.triggerToranaBellSwing(milestoneMeters);

        // 4. Kinetic Adrenaline & Camera Surge
        this.triggerHitstop(0.08, 0.35);
        this.player.triggerCameraShake(0.045, 0.18);

        // 5. Award Milestone Bonus (+150 pts) & Multiplier Upgrade
        const bonusAwarded = this.scoreManager.addSkillBonus(150);
        const currentMult = this.scoreManager.getMultiplier();

        // 6. Celebratory Torana Milestone Callout Event
        if (lap > this.lastLap) {
          this.lastLap = lap;
          const points = this.scoreManager.addSkillBonus(LAP_BONUS_POINTS);
          lapCallout = {
            type: 'MILESTONE_CLEARED',
            title: `LAP ${lap}`,
            subtitle: this.progression.getSoloRankTitle(currentDist),
            points,
            multiplier: this.scoreManager.getMultiplier(),
            timestamp: performance.now(),
            lap,
          };
        } else if (!this.finalStretchTriggered) {
          this.setSkillCallout({
            type: 'MILESTONE_CLEARED',
            title: `⛩️ ${milestoneMeters}m TORANA CLEARED!`,
            subtitle: `${newBiome.name} Unlocked! (+${bonusAwarded})`,
            points: bonusAwarded,
            multiplier: currentMult,
            timestamp: performance.now(),
          });
        }

        // 7. Friendly Guardian Surge Pushback; Lakhey does his three hops at the gateway (T060)
        this.guardian.pushBack(0.65);
        this.guardian.triggerTripleHop();
      }

      // Solo Stage Milestones & Ranks (420m Valley Loop, 1120m Torana Master, 2000m Guardian Legend)
      if (!this.raceMode) {
        for (const [meters, bonusCoins, title] of SOLO_MILESTONES) {
          if (currentDist >= meters && this.lastSoloMilestone < meters) {
            this.lastSoloMilestone = meters;
            this.progression.awardCoins(bonusCoins);
            this.sound.playGhantiBellChime();
            this.fx.emitToranaMilestoneCelebration(this.player.getX(), 4.5, this.player.getZ() - 4);
            this.setSkillCallout({
              type: 'MILESTONE_CLEARED',
              title: `${title} (+${bonusCoins} 🪙)`,
              subtitle: this.progression.getSoloRankTitle(meters),
              points: bonusCoins * 5,
              multiplier: this.scoreManager.getMultiplier(),
              timestamp: performance.now(),
            });
            break;
          }
        }
      }

      // Lakhey's Domain: furious instant-catch festival frenzy (355m..418m per cycle)
      if (inDomainNow && !this.inLakheyDomain) {
        this.inLakheyDomain = true;
        this.guardian.setDomainFury(true);
        this.guardian.surgeCloser(1.4);
        this.sound.playGuardianRoarExertion();
        this.player.triggerCameraShake(0.08, 0.28);
        if (typeof document !== 'undefined') document.body.dataset.lakheyDomain = 'active';
        this.setSkillCallout({
          type: 'LAKHEY_DOMAIN_ENTER',
          title: "🔥 LAKHEY'S DOMAIN!",
          subtitle: 'One mistake = instant catch! Hold your line to 418m',
          points: 0,
          multiplier: this.scoreManager.getMultiplier(),
          timestamp: performance.now(),
        });
      } else if (!inDomainNow && this.inLakheyDomain) {
        if (this.raceMode) {
      this.raceHearts = 0;
      this.raceStumbleTimer = 0;
    }
    this.inLakheyDomain = false;
        this.guardian.setDomainFury(false);
        if (typeof document !== 'undefined') delete document.body.dataset.lakheyDomain;
        if (currentDist >= GameManager.DOMAIN_END_M) {
          const domainBonus = this.scoreManager.addSkillBonus(400);
          this.scoreManager.addCoin(3);
          this.guardian.pushBack(2.6, 5.4);
          this.sound.playGuardianOutpaced();
          this.sound.playNearMissCallout();
          this.setSkillCallout({
            type: 'LAKHEY_DOMAIN_SURVIVED',
            title: '👑 DOMAIN SURVIVED!',
            subtitle: `+${domainBonus} Fury Outrun · +3 Gold Coins`,
            points: domainBonus,
            multiplier: this.scoreManager.getMultiplier(),
            timestamp: performance.now(),
          });
        }
      }
      if (this.inLakheyDomain && Math.random() < Math.min(1, 0.35 * effectiveDt * 60)) {
        this.fx.emitAmbientBiomeMote(this.guardian.getX(), 1.25, this.guardian.getZ(), 'DURBAR_ALLEY');
      }

      // Update brass coins, magnetic attraction, and collection
      const coinResult = this.collectibleManager.update(
        effectiveDt,
        this.player.getX(),
        this.player.getY(),
        this.player.getZ(),
        this.obstacleManager.getActiveObstacles(),
        this.obstacleManager.getRunwayRathFootprint(),
        this.obstacleManager.getActiveBridgeFootprint()
      );

      if (coinResult.collectedCount > 0) {
        this.progression.recordMetric('coins', coinResult.collectedCount);
        for (let c = 0; c < coinResult.collectedCount; c++) {
          this.scoreManager.addCoin();
          this.sound.playCoinPickup(coinResult.comboCount);
        }
        for (const pos of coinResult.collectedPositions) {
          this.fx.emitCoinSparkle(pos.x, pos.y, pos.z);
        }

        // Rapid coin streaks also boost multiplier!
        if (coinResult.comboCount >= 3 && coinResult.comboCount % 3 === 0) {
          const { multiplier, upgraded } = this.scoreManager.boostMultiplier();
          if (upgraded) {
            this.sound.playMultiplierUp(multiplier);
            this.setSkillCallout({
              type: 'COMBO_SURGE',
              title: `${multiplier}x COMBO SURGE!`,
              subtitle: 'Rapid Coin Streak',
              points: 25 * multiplier,
              multiplier,
              timestamp: performance.now(),
            });
          }
        }
      }

      // Magnetic vacuum trail feedback
      if (coinResult.pulledCoins.length > 0) {
        for (const pos of coinResult.pulledCoins) {
          if (Math.random() < Math.min(1, 0.45 * effectiveDt * 60)) {
            this.fx.emitCoinMagneticTrail(pos.x, pos.y, pos.z);
          }
        }
      }

      // Update food power-ups (Sel Roti shield & Samay Baji snack)
      const blessingResult = this.blessingManager.update(
        effectiveDt,
        this.player.getX(),
        this.player.getY(),
        this.player.getZ(),
        this.obstacleManager.getActiveObstacles(),
        this.obstacleManager.getRunwayRathFootprint(),
        this.obstacleManager.getActiveBridgeFootprint(),
        this.obstacleManager.getActiveRiverZ()
      );

      if (blessingResult.collectedShield) {
        this.progression.recordMetric('blessings', 1);
        const hadShield = this.isPrasadShieldActive();
        this.activatePrasadShield();
        this.sound.playBlessingPickup();
        this.haptics.blessingPickup();
        if (blessingResult.collectedPosition) {
          this.fx.emitToranaMilestoneCelebration(
            blessingResult.collectedPosition.x,
            blessingResult.collectedPosition.y,
            blessingResult.collectedPosition.z
          );
        }
        if (hadShield) {
          for (let c = 0; c < 5; c++) this.scoreManager.addCoin();
          const bonusAwarded = this.scoreManager.addSkillBonus(100);
          this.setSkillCallout({
            type: 'BLESSING_COLLECTED',
            title: '🛡️ EXTRA SEL ROTI (+5 Coins!)',
            subtitle: `Shield overflow bonus (+${bonusAwarded})`,
            points: bonusAwarded,
            multiplier: this.scoreManager.getMultiplier(),
            timestamp: performance.now(),
          });
        } else {
          const bonusAwarded = this.scoreManager.addSkillBonus(75);
          this.setSkillCallout({
            type: 'BLESSING_COLLECTED',
            title: '🛡️ SEL ROTI SHIELD!',
            subtitle: `Blocks one crash for ${BLESSING_TUNING.pickupShieldSeconds}\u00a0s (+${bonusAwarded})`,
            points: bonusAwarded,
            multiplier: this.scoreManager.getMultiplier(),
            timestamp: performance.now(),
          });
        }
      }

      if (blessingResult.collectedOffering) {
        this.progression.recordMetric('blessings', 1);
        this.sound.playOfferingAppeased();
        this.haptics.blessingPickup();
        this.offeringDistractionTimer = GameManager.OFFERING_DISTRACTION_DURATION;
        this.guardian.pushBack(3.2, 5.8);
        if (blessingResult.collectedPosition) {
          this.fx.emitOfferingTrail(
            blessingResult.collectedPosition.x,
            blessingResult.collectedPosition.y,
            blessingResult.collectedPosition.z
          );
        }
        const bonusAwarded = this.scoreManager.addSkillBonus(120);
        this.setSkillCallout({
          type: 'SAMAY_BAJI_OFFERING',
          title: '🍲 SAMAY BAJI SNACK!',
          subtitle: `Lakhey stops for a bite! (+3.2m lead, +${bonusAwarded})`,
          points: bonusAwarded,
          multiplier: this.scoreManager.getMultiplier(),
          timestamp: performance.now(),
        });
      }

      // 3D AABB Collision query (subdivided when a slow frame moves Tuku further than an obstacle is deep)
      let hit = this.checkSweptCollisions(previousPlayerZ, currentDist);
      // Recheck after each soft contact so it cannot mask a solid obstacle in the same frame.
      while (
        hit?.obstacleType === 'PRAYER_FLAG_GALE' ||
        (hit?.obstacleType === 'ROLLING_MATKA' && !this.inLakheyDomain &&
          this.shieldGraceTimer <= 0 && !this.isPrasadShieldActive())
      ) {
        if (this.inLakheyDomain && this.shieldGraceTimer <= 0) {
          if (this.isPrasadShieldActive()) {
            this.sound.playWindGaleSound();
            this.useShield();
            break;
          }
          if (this.raceMode && this.raceHearts > 1) {
            this.collisionCount++;
            this.sound.playWindGaleSound();
            this.consumeRaceHeart('PRAYER_FLAG_GALE', hit.obstacle);
            break;
          }
          this.collisionCount++;
          this.player.flashCollision();
          this.sound.playWindGaleSound();
          this.haptics.catch();
          this.catchRunner(currentDist, 'PRAYER_FLAG_GALE', hit.lane);
          return;
        }
        this.collisionCount++;
        this.guardian.surgeCloser(GameManager.EDGE_BUMP_SURGE_DISTANCE);
        const smashedPot = hit.obstacleType === 'ROLLING_MATKA';
        if (smashedPot) {
          this.obstacleManager.clearShieldHit(hit.obstacle, hit.obstacleType);
          this.playPotShatterFeedback();
          this.player.triggerLookBack();
          this.player.triggerCameraShake(0.12, 0.22);
        } else {
          this.sound.playWindGaleSound();
        }
        this.haptics.bump();
        this.setSkillCallout({
          type: smashedPot ? 'POT_SMASHED' : 'FLAG_BRUSH',
          title: smashedPot ? "🏺 Pot smashed — Lakhey's closer" : "Flags brushed — Lakhey's closer",
          subtitle: smashedPot ? 'Jump or dodge rolling pots to keep Lakhey back'
            : 'Keep running; duck under loose flags to keep Lakhey back',
          points: 0,
          multiplier: this.scoreManager.getMultiplier(),
          timestamp: performance.now(),
        });
        hit = this.checkSweptCollisions(previousPlayerZ, currentDist);
      }

      if (hit) {
        if (this.shieldGraceTimer > 0) {
          // Protected contacts must not leave a solid-looking object in Tuku's path.
          this.obstacleManager.clearShieldHit(hit.obstacle, hit.obstacleType, hit.specialCollision);
          if (hit.obstacleType === 'RIVER_GAP' && hit.specialCollision?.fromBridgeEdge) {
            const st = this.obstacleManager.getBridgeStatus(this.player.getZ());
            if (st.active) {
              this.player.snapToLane(st.bridgeLane);
              this.player.setAllowedLaneLock(st.bridgeLane);
            }
          }
        } else if (this.isPrasadShieldActive()) {
          // Shield feedback must preserve the run/action pose and normal movement clock.
          this.obstacleManager.clearShieldHit(hit.obstacle, hit.obstacleType, hit.specialCollision);

          if (hit.obstacleType === 'ROLLING_MATKA') {
            this.playPotShatterFeedback();
          } else if (hit.obstacleType === 'GHAT_STEPS' || hit.obstacleType === 'RIVER_GAP') {
            this.fx.emitWaterSplash(this.player.getX(), 0.1, this.player.getZ());
            this.sound.playWaterSplash();
            if (hit.specialCollision?.fromBridgeEdge) {
              const st = this.obstacleManager.getBridgeStatus(this.player.getZ());
              if (st.active) {
                this.player.snapToLane(st.bridgeLane);
                this.player.setAllowedLaneLock(st.bridgeLane);
              }
            }
          } else if (hit.obstacleType === 'BRIDGE_ROPE') {
            this.sound.playBridgeRopeSound();
          } else if (hit.obstacleType === 'RATH_PROCESSION') {
            this.fx.emitRathProcessionPetals(this.player.getX(), this.player.getY() + 0.5, this.player.getZ(), false);
            this.sound.playGhantiBellChime();
          }
          this.useShield();
        } else if (this.raceMode && this.raceHearts > 1) {
          this.collisionCount++;
          this.consumeRaceHeart(hit.obstacleType, hit.obstacle, hit.specialCollision);
        } else {
          this.collisionCount++;
          this.player.flashCollision();

          if (hit.obstacleType === 'ROLLING_MATKA') {
            this.playPotShatterFeedback();
          } else if (hit.obstacleType === 'GHAT_STEPS' || hit.obstacleType === 'RIVER_GAP') {
            this.fx.emitWaterSplash(this.player.getX(), 0.1, this.player.getZ());
            this.sound.playWaterSplash();
          } else if (hit.obstacleType === 'BRIDGE_ROPE') {
            this.sound.playBridgeRopeSound();
          } else if (hit.obstacleType === 'RATH_PROCESSION') {
            this.fx.emitRathProcessionPetals(this.player.getX(), this.player.getY() + 0.5, this.player.getZ(), false);
            this.sound.playGhantiBellChime();
          }
          this.catchRunner(currentDist, hit.obstacleType, hit.lane, {
            rathVariant: hit.rathVariant,
            rathSubCause: hit.rathSubCause,
            puluMode: hit.obstacle?.puluMode,
          });
        }
      }
      if (lapCallout && this.state === 'RUNNING') this.activeSkillCallout = lapCallout;

      // Resolve the local footstep after crossing and collision checks for this frame.
      if (this.tukuFootstep && this.state === 'RUNNING' && !this.hasCrossedFinish) {
        const z = this.player.getZ();
        const dodgeHop = this.player.isDodge() && this.player.getDodgeVariant() === 1;
        const onRoad = !this.reducedMotion.matches && !dodgeHop && hit?.obstacleType !== 'RIVER_GAP' &&
          !this.obstacleManager.isRiverOrBridgeSurface(z);
        const place = inDomainNow ? 'LAKHEY_DOMAIN' : curBiomeInfo.type;
        this.fx.tukuStepRipples.onFootstep(this.player.getX(), z, onRoad ? place : null);
      }
    }

    this.notifyTelemetry();
  }

  private playPotShatterFeedback(): void {
    this.fx.emitPotShatter(this.player.getX(), this.player.getY(), this.player.getZ());
    this.sound.playPotSmash();
  }

  private checkSweptCollisions(previousZ: number, distance: number): ObstacleCollisionInfo | null {
    const bounds = this.player.getBounds();
    const step = previousZ - this.player.getZ(); // forward motion is toward -Z
    const samples = Math.min(4, Math.floor(step / GameManager.MAX_COLLISION_STEP));
    if (samples > 0) {
      const { minZ, maxZ } = bounds;
      // Test the skipped positions oldest-first, using this frame's X/Y and obstacle positions.
      for (let i = samples; i >= 1; i--) {
        const back = (step * i) / (samples + 1);
        bounds.minZ = minZ + back;
        bounds.maxZ = maxZ + back;
        const hit = this.obstacleManager.checkCollisions(bounds, distance);
        if (hit) {
          bounds.minZ = minZ;
          bounds.maxZ = maxZ;
          return hit;
        }
      }
      bounds.minZ = minZ;
      bounds.maxZ = maxZ;
    }
    return this.obstacleManager.checkCollisions(bounds, distance);
  }

  /** Friend Race hits 1 and 2 stumble with a brief slowdown instead of ending the race. */
  private consumeRaceHeart(
    cause: GameOverData['obstacleType'],
    obstacle?: ObstacleCollisionInfo['obstacle'],
    specialCollision?: SpecialCrossingCollision,
  ): void {
    this.raceHearts = Math.max(1, this.raceHearts - 1);
    this.shieldGraceTimer = 1.6;
    this.raceStumbleTimer = GameManager.RACE_STUMBLE_DURATION;
    this.edgeBumpStrike = false;
    if (this.teaseChallengeState === 'CHALLENGE_ACTIVE' || this.teaseChallengeState === 'BURST_ACTIVE') {
      this.teaseChallengeState = 'COOLDOWN';
      this.teaseTimer = GameManager.TEASE_COOLDOWN;
    }
    if (cause && cause !== 'EDGE_BUMP') {
      this.obstacleManager.clearShieldHit(obstacle, cause, specialCollision);
    }
    if (cause === 'ROLLING_MATKA') {
      this.playPotShatterFeedback();
    } else if (cause === 'GHAT_STEPS' || cause === 'RIVER_GAP') {
      this.fx.emitWaterSplash(this.player.getX(), 0.1, this.player.getZ());
      this.sound.playWaterSplash();
      if (specialCollision?.fromBridgeEdge) {
        const st = this.obstacleManager.getBridgeStatus(this.player.getZ());
        if (st.active) {
          this.player.snapToLane(st.bridgeLane);
          this.player.setAllowedLaneLock(st.bridgeLane);
        }
      }
    } else if (cause === 'BRIDGE_ROPE') {
      this.sound.playBridgeRopeSound();
    } else if (cause === 'RATH_PROCESSION') {
      this.fx.emitRathProcessionPetals(this.player.getX(), this.player.getY() + 0.5, this.player.getZ(), false);
      this.sound.playGhantiBellChime();
    } else if (cause === 'PULU_KISI_CROSSING') {
      this.sound.playPuluKisiBell(0);
    }
    this.sound.playLandingSound();
    this.haptics.bump();
    this.player.flashCollision();
    this.player.triggerLookBack();
    this.guardian.pushBack(1.8, 4.8);
    this.setSkillCallout({
      type: 'RACE_HEART_LOST',
      title: this.raceHearts === 1 ? '💔 STUMBLE! 1 HEART LEFT' : `💔 STUMBLE! ${this.raceHearts} HEARTS LEFT`,
      subtitle: 'Brief slowdown · 3rd hit knocks you out',
      points: 0,
      multiplier: this.scoreManager.getMultiplier(),
      timestamp: performance.now(),
    });
  }

  /** The Sel Roti shield takes a hit that would have ended the run (obstacle or repeated edge bump). */
  private useShield(): void {
    this.clearPrasadShield();
    this.shieldGraceTimer = 1.2; // 1.2s invulnerability grace window
    this.collisionCount++;
    // T056: no flashCollision() or hitstop here — they froze Tuku in the stumble pose and
    // broke the movement clock. Shield feedback keeps the run/action pose.
    this.sound.playShieldBreak();
    this.haptics.shieldBreak();
    this.fx.emitShieldShatter(this.player.getX(), this.player.getY() + 0.5, this.player.getZ());
    this.player.triggerCameraShake(0.05, 0.2);
    this.guardian.pushBack(1.4, 4.8);
    this.setSkillCallout({
      type: 'BLESSING_SAVED',
      title: '🛡️ SHIELD USED UP!',
      subtitle: 'Your Sel Roti shield took the hit',
      points: 0,
      multiplier: this.scoreManager.getMultiplier(),
      timestamp: performance.now(),
    });
  }

  /**
   * Friendly, nonviolent end of a run, shared by obstacle hits and the repeated edge bump.
   * A Pulu Kisi hit (D-019) flings Tuku clear in a cartoon arc instead of Lakhey's scoop.
   */
  private selectPuluClashStyle(puluMode?: 'CROSS' | 'CHARGE'): PuluClashStyle {
    const styles: PuluClashStyle[] = ['FLY_SIDE', 'STAND_STUN_CATCH', 'LAUNCH_UP_CATCH', 'BARREL_ROLL_CATCH'];
    if (this.forcedPuluClashStyle) {
      const chosen = this.forcedPuluClashStyle;
      this.forcedPuluClashStyle = undefined;
      return chosen;
    }
    let storedIdx: number | null = null;
    try {
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem('lakhey-run.puluClashIdx') : null;
      if (raw !== null) {
        const parsed = parseInt(raw, 10);
        if (Number.isFinite(parsed) && parsed >= 0) storedIdx = parsed % styles.length;
      }
    } catch {
      storedIdx = null;
    }
    // Keep incognito default first Pulu CHARGE hit as FLY_SIDE for baseline parity; CROSS starts with STAND_STUN_CATCH
    let idx: number;
    if (puluMode === 'CHARGE' && !this.hasTriggeredChargeClash && storedIdx === null) {
      idx = 0;
    } else if (storedIdx !== null) {
      idx = storedIdx;
    } else if (puluMode === 'CROSS') {
      idx = 1;
    } else {
      idx = 0;
    }
    if (puluMode === 'CHARGE') this.hasTriggeredChargeClash = true;
    try {
      if (!this.isPracticeRun() && typeof localStorage !== 'undefined') {
        localStorage.setItem('lakhey-run.puluClashIdx', String((idx + 1) % styles.length));
      }
    } catch {
      // Ignore private-mode storage restrictions
    }
    return styles[idx];
  }

  private catchRunner(
    currentDist: number,
    cause: GameOverData['obstacleType'],
    lane?: LaneIndex,
    meta?: { rathVariant?: RathVariant; rathSubCause?: 'BODY' | 'HAUL_ROPE'; puluMode?: 'CROSS' | 'CHARGE' }
  ): void {
    if (this.raceMode) {
      this.raceHearts = 0;
      this.raceStumbleTimer = 0;
    }
    this.inLakheyDomain = false;
    this.player.setAllowedLaneLock(null);
    if (typeof document !== 'undefined') delete document.body.dataset.lakheyDomain;
    this.caughtByRiver = cause === 'RIVER_GAP';
    this.flungByPulu = cause === 'PULU_KISI_CROSSING';
    if (this.caughtByRiver) {
      const x = this.player.getX();
      // The river always flows to screen right (+X), like its foam in SpecialCrossingsManager, so the current
      // carries Tuku downstream from every lane.
      const dir: -1 | 1 = 1;
      this.flungAtZ = this.player.getZ();
      this.flungSpeed = this.player.getSpeed();
      this.player.triggerRiverSweep(dir);
      this.sound.playWaterSplash();
      this.fx.emitWaterSplash(x, 0.2, this.flungAtZ);
    } else if (this.flungByPulu) {
      const x = this.player.getX();
      const dir: -1 | 1 = Math.abs(x) > 0.5
        ? (x > 0 ? -1 : 1)
        : (this.player.getTelemetry().targetLane < 0 ? -1 : 1);
      this.flungAtZ = this.player.getZ();
      this.flungSpeed = this.player.getSpeed();
      this.puluClashStyle = this.selectPuluClashStyle(meta?.puluMode);
      this.player.triggerFlyAway(dir, this.puluClashStyle);
      this.sound.playPuluKisiBell(0);
      if (this.puluClashStyle === 'FLY_SIDE') {
        this.guardian.startPuluSideCatch(dir * PULU_SIDE_CATCH.landingX, this.flungAtZ + PULU_SIDE_CATCH.knockbackZ);
        this.sound.playLandingSound();
      } else {
        this.guardian.triggerCatch();
        this.sound.playGuardianRoarExertion();
        this.fx.emitCaughtCelebration(this.player.getX(), 1.2, this.player.getZ());
      }
    } else {
      this.guardian.triggerCatch();
      this.player.triggerCaughtSequence();
      this.sound.playGuardianRoarExertion();
      this.fx.emitCaughtCelebration(this.player.getX(), 1.2, this.player.getZ());
    }
    this.haptics.catch();
    this.sound.playCatchFlourish();
    this.sound.stopMusic();

    // Record high score, total score, and high coins
    const {
      isNewRecord,
      best,
      bestCoins,
      totalScore,
      isNewTotalScoreRecord,
      bestTotalScore,
      bonusScore,
    } = this.scoreManager.registerScore(currentDist);
    const coinsCollected = this.scoreManager.getCoins();
    if (!this.raceMode) {
      this.progression.finalizeRun(coinsCollected, currentDist);
    }
    this.lastInputText = `👹 GUARDIAN CATCH: Lakhey scoops up the runner at ${currentDist.toFixed(1)}m!`;

    this.pendingGameOverData = {
      finalDistance: currentDist,
      bestDistance: best,
      isNewRecord,
      totalScore,
      bestTotalScore,
      isNewTotalScoreRecord,
      bonusScore,
      coins: coinsCollected,
      bestCoins: bestCoins,
      obstacleType: cause,
      rathVariant: meta?.rathVariant,
      rathSubCause: meta?.rathSubCause,
      puluClashStyle: this.flungByPulu ? this.puluClashStyle : undefined,
      lane,
      guardianDistance: this.guardian.getFollowDistance(),
    };

    // Transition directly to cinematic CAUGHT sequence (Lakhey scoops & hoists Tuku before challenge modal)
    this.teaseChallengeState = 'IDLE';
    this.teaseTimer = 0;
    this.caughtSequenceTimer = this.flungByPulu && this.puluClashStyle === 'FLY_SIDE'
      ? PULU_SIDE_CATCH.endAt
      : GameManager.CAUGHT_DURATION;
    this.setState('CAUGHT');
    this.notifyTelemetry();
  }

  /**
   * Swiping toward a side Tuku cannot go: a visible bump and Lakhey surges closer.
   * Bumping again before Lakhey has drifted back to his normal distance ends the run.
   */
  private tryStartTease(source: string): 'started' | 'queued' | 'blocked' {
    if (this.state !== 'RUNNING' || this.teaseChallengeState !== 'IDLE') return 'blocked';
    const teaseResult = this.player.triggerTease();
    if (teaseResult.started) {
      this.teaseChallengeState = 'CHALLENGE_ACTIVE';
      this.teaseTimer = GameManager.TEASE_CHALLENGE_WINDOW;
      this.sound.playTeaseTaunt();
      this.guardian.surgeCloser(2.0);
      this.guardian.triggerTripleHop();
      this.sound.playGuardianRoarExertion();

      const titles = [
        '😜 "CATCH ME IF YOU CAN!"',
        '🙌 FESTIVAL DARE!',
        '😎 "TOO FAST FOR YOU!"',
      ];
      const title = titles[teaseResult.variant] || '😜 TEASE DARE!';
      this.setSkillCallout({
        type: 'TEASE_TAUNT',
        title,
        subtitle: 'Clear next hazard for speed burst! (4.5s)',
        points: 0,
        multiplier: this.scoreManager.getMultiplier(),
        timestamp: performance.now(),
      });
      this.lastInputText = `[${source}] -> Mid-Run Tease (Taunt #${teaseResult.variant + 1}) OK`;
      return 'started';
    }
    if (teaseResult.reason === 'in_air' || teaseResult.reason === 'sliding') {
      return 'queued';
    }
    this.lastInputText = `[${source}] -> Tease ignored (${teaseResult.reason})`;
    return 'blocked';
  }

  private handleEdgeBump(dir: -1 | 1): void {
    if (this.state !== 'RUNNING') return;
    const telemetry = this.player.getTelemetry();

    // Within the shield's grace window a repeat bump only warns; inside Lakhey's Domain any unshielded bump catches immediately.
    const lethalEdgeBump = (this.inLakheyDomain || (this.edgeBumpStrike && !this.guardian.hasRecoveredFollowDistance())) && this.shieldGraceTimer <= 0;
    if (lethalEdgeBump) {
      this.edgeBumpStrike = false;
      if (this.isPrasadShieldActive()) {
        // T058 (owner decision): the Sel Roti shield also blocks the catching edge bump.
        this.sound.playLandingSound();
        this.useShield();
        return;
      }
      if (this.raceMode && this.raceHearts > 1) {
        this.collisionCount++;
        this.consumeRaceHeart('EDGE_BUMP');
        return;
      }
      this.collisionCount++;
      this.player.flashCollision();
      this.sound.playLandingSound();
      this.catchRunner(telemetry.distance, 'EDGE_BUMP', telemetry.targetLane);
      return;
    }

    this.edgeBumpStrike = true;
    this.player.triggerLookBack(); // "Is he right behind me?"
    this.haptics.bump();
    this.guardian.surgeCloser(GameManager.EDGE_BUMP_SURGE_DISTANCE);
    this.sound.playLandingSound();
    this.sound.playGuardianRoarExertion();
    this.player.triggerCameraShake(0.12, 0.22);
    this.fx.emitDodgeSkid(telemetry.x + dir * 0.6, PlayerController.GROUND_Y, telemetry.z, dir);
    this.setSkillCallout({
      type: 'EDGE_BUMP',
      title: "Blocked! Lakhey's closing in",
      subtitle: 'Bump again before he drops back and he catches you',
      points: 0,
      multiplier: this.scoreManager.getMultiplier(),
      timestamp: performance.now(),
      lateralDir: dir,
    });
  }

  public isEdgeBumpStrikeActive(): boolean {
    return this.edgeBumpStrike && !this.guardian.hasRecoveredFollowDistance();
  }

  public retry(): void {
    this.runId++;
    this.fx.reset();
    this.player.reset();
    this.player.startIntroPan();
    this.road.reset();
    this.obstacleManager.reset();
    // QA-05: reuse the seed of the last reset so a seeded run retries with the same coins and food
    this.collectibleManager.reset(this.lastResetSeed !== undefined ? this.lastResetSeed + 46 : undefined);
    this.blessingManager.reset(this.lastResetSeed !== undefined ? this.lastResetSeed + 82 : undefined);
    this.lastBiomeType = 'DURBAR_ALLEY'; // QA-04: no false Durbar entry chime on the first retry frame
    this.clearPrasadShield();
    this.shieldGraceTimer = 0;
    this.offeringDistractionTimer = 0;
    this.scoreManager.resetRun();
    this.activeSkillCallout = undefined;
    this.pendingSafetyCallout = undefined;
    this.isRecordBrokenInRun = false;
    this.hitstopTimer = 0;
    this.lastMilestoneIndex = 0;
    this.timeScale = 1.0;
    this.caughtSequenceTimer = 0;
    this.flungByPulu = false;
    this.caughtByRiver = false;
    this.inLakheyDomain = false;
    if (typeof document !== 'undefined') delete document.body.dataset.lakheyDomain;
    this.pendingGameOverData = undefined;
    this.guardian.setDomainFury(false);
    this.guardian.reset(0);
    this.collisionCount = 0;
    this.edgeBumpStrike = false;
    this.teaseChallengeState = 'IDLE';
    this.teaseTimer = 0;
    this.pendingTeaseTimer = 0;
    this.rathSurgeTimer = 0;
    this.raceHearts = GameManager.RACE_MAX_HEARTS;
    this.raceStumbleTimer = 0;
    this.raceSpectating = false;
    this.spectateDistance = 0;
    if (typeof document !== 'undefined') delete document.body.dataset.raceSpectating;
    this.isRaceFinishedState = false;
    this.hasCrossedFinish = false;
    this.finishCrossingTime = 0;
    this.finalStretchTriggered = false;
    this.sound.unlock();
    this.activateRunStartPerks();
    this.positionPracticeRunner();
    this.sound.playIntroFlourish();
    this.sound.startMusic();
    this.setState('RUNNING');
    this.lastInputText = 'Run restarted! Guardian is giving chase!';
    this.notifyTelemetry();
  }

  public reset(seed?: number): void {
    this.lastResetSeed = seed;
    this.runId++;
    this.sound.stopMusic();
    this.road.setAtmosphereCycle(0);
    this.sound.setMusicContext(0, false);
    this.lastSoloMilestone = 0;
    this.lastLap = 0;
    this.fx.reset();
    this.player.reset();
    this.road.reset();
    this.obstacleManager.reset(seed);
    this.collectibleManager.reset(seed !== undefined ? seed + 46 : undefined);
    this.blessingManager.reset(seed !== undefined ? seed + 82 : undefined);
    this.clearPrasadShield();
    this.shieldGraceTimer = 0;
    this.offeringDistractionTimer = 0;
    this.scoreManager.resetRun();
    this.activeSkillCallout = undefined;
    this.pendingSafetyCallout = undefined;
    this.isRecordBrokenInRun = false;
    this.hitstopTimer = 0;
    this.lastMilestoneIndex = 0;
    this.timeScale = 1.0;
    this.caughtSequenceTimer = 0;
    this.flungByPulu = false;
    this.caughtByRiver = false;
    this.inLakheyDomain = false;
    if (typeof document !== 'undefined') delete document.body.dataset.lakheyDomain;
    this.pendingGameOverData = undefined;
    this.guardian.setDomainFury(false);
    this.guardian.reset(0);
    this.collisionCount = 0;
    this.edgeBumpStrike = false;
    this.teaseChallengeState = 'IDLE';
    this.teaseTimer = 0;
    this.pendingTeaseTimer = 0;
    this.rathSurgeTimer = 0;
    this.raceHearts = GameManager.RACE_MAX_HEARTS;
    this.raceStumbleTimer = 0;
    this.raceSpectating = false;
    this.spectateDistance = 0;
    if (typeof document !== 'undefined') delete document.body.dataset.raceSpectating;
    this.isRaceFinishedState = false;
    this.hasCrossedFinish = false;
    this.finishCrossingTime = 0;
    this.finalStretchTriggered = false;
    this.lastBiomeType = 'DURBAR_ALLEY';
    this.setState('READY');
    this.lastInputText = 'Reset complete. Tap to run.';
    this.notifyTelemetry();
  }

  /** Prepare without letting lobby/countdown time advance hazards. Solo rules stay intact. */
  public prepareRace(seed: number): void {
    if (!this.raceMode) this.soloSeed = this.obstacleManager.getSeed();
    this.raceMode = true;
    this.player.setRaceView(true);
    this.raceAccumulator = 0;
    this.obstacleManager.setRaceCourse(true);
    this.road.raceMode = true;
    this.reset(seed);
    // Friend Race stays READY throughout the countdown. Hold late rath art through the start.
    this.obstacleManager.getRunwayRathManager().setModelAttachmentDeferred(true);
  }

  public unlockRaceAudio(): void { this.sound.unlock(); }

  public startPreparedRace(): void {
    if (!this.raceMode || this.state !== 'READY') return;
    this.raceAccumulator = 0;
    this.raceClock = 0;
    this.player.startIntroPan();
    this.sound.playIntroFlourish();
    this.sound.startMusic();
    this.setState('RUNNING');
  }

  public freezeRace(): void {
    if (!this.raceMode) return;
    this.sound.stopMusic();
    this.teaseChallengeState = 'IDLE';
    this.teaseTimer = 0;
    this.raceStumbleTimer = 0;
    this.raceSpectating = false;
    if (typeof document !== 'undefined') delete document.body.dataset.raceSpectating;
    this.setState('PAUSED');
  }

  public leaveRace(): void {
    if (!this.raceMode) return;
    this.raceMode = false;
    this.player.setRaceView(false);
    this.raceAccumulator = 0;
    this.raceSpectating = false;
    this.spectateDistance = 0;
    if (typeof document !== 'undefined') delete document.body.dataset.raceSpectating;
    this.obstacleManager.setRaceCourse(false);
    this.road.raceMode = false;
    this.reset(this.soloSeed);
  }

  public getRaceHearts(): number {
    return this.raceHearts;
  }

  public isSpectating(): boolean {
    return this.raceSpectating;
  }

  public getSpectateDistance(): number {
    return this.spectateDistance;
  }

  public startSpectating(): void {
    if (!this.raceMode || this.raceSpectating || this.state !== 'GAME_OVER') return;
    this.raceSpectating = true;
    this.spectateDistance = this.pendingGameOverData?.finalDistance ?? this.player.getTelemetry().distance;
    this.player.hideForSpectate();
    this.guardian.hideForSpectate();
    this.obstacleManager.reset();
    this.collectibleManager.reset();
    this.blessingManager.reset();
    this.bestMarker.update(0, 0, false);
    if (typeof document !== 'undefined') document.body.dataset.raceSpectating = 'true';
  }

  public updateSpectating(targetX: number, targetY: number, distance: number, dt: number): void {
    if (!this.raceSpectating) return;
    this.spectateDistance = distance;
    this.road.update(-distance, dt);
    this.player.setSpectateCamera(targetX, targetY, -distance, dt);
  }

  public setSeed(newSeed: number): void {
    this.obstacleManager.setSeed(newSeed);
    this.reset(newSeed);
    this.lastInputText = `PRNG Seed updated to: ${newSeed}`;
    this.notifyTelemetry();
  }

  public setSpawnSpacing(spacing: number): void {
    this.obstacleManager.spawnSpacing = spacing;
    this.notifyTelemetry();
  }

  public setState(newState: GameState): void {
    const changed = this.state !== newState;
    this.state = newState;
    if (changed && newState !== 'RUNNING') this.fx.tukuStepRipples.clear();
    if (changed && newState !== 'RUNNING') this.player.updateShieldAura(-1);
    this.obstacleManager.getRunwayRathManager().setModelAttachmentDeferred(newState === 'RUNNING');
    if (changed) this.onStateChangeCb?.(newState);
  }

  public getState(): GameState {
    return this.state;
  }

  public isPracticeRun(): boolean {
    return this.practiceStart !== undefined && !this.raceMode;
  }

  public getTeaseChallengeState(): { state: 'IDLE' | 'CHALLENGE_ACTIVE' | 'BURST_ACTIVE' | 'COOLDOWN'; timer: number } {
    return { state: this.teaseChallengeState, timer: Math.max(0, this.teaseTimer) };
  }

  public isTeaseBoostActive(): boolean {
    return this.teaseChallengeState === 'BURST_ACTIVE';
  }

  public isRaceFinished(): boolean {
    return this.isRaceFinishedState;
  }

  public hasCrossedFinishLine(): boolean {
    return this.hasCrossedFinish;
  }

  public isFinalStretch(): boolean {
    return this.finalStretchTriggered;
  }

  public getFinishCrossingTime(): number {
    return this.finishCrossingTime;
  }

  /** The catch animation moves Tuku; race results must use distance at contact. */
  public getRunDistance(): number {
    if (this.raceMode && this.hasCrossedFinish) return GameManager.RACE_DISTANCE;
    return this.pendingGameOverData?.finalDistance ?? this.player.getTelemetry().distance;
  }

  private setSkillCallout(callout: SkillCalloutEvent): void {
    const isSafetyCallout = SAFETY_CALLOUT_TYPES.has(callout.type);
    const pendingType = this.pendingSafetyCallout?.type;
    if (pendingType) {
      if (!isSafetyCallout) return;
      if ((pendingType === 'BLESSING_SAVED' || pendingType === 'LAKHEY_DOMAIN_ENTER') &&
          (callout.type === 'EDGE_BUMP' || callout.type === 'FLAG_BRUSH' || callout.type === 'POT_SMASHED')) return;
      if (pendingType === 'POT_SMASHED' && callout.type === 'FLAG_BRUSH') return;
    }

    this.activeSkillCallout = callout;
    if (isSafetyCallout) this.pendingSafetyCallout = callout;
  }

  public getActiveSkillCallout(): SkillCalloutEvent | undefined {
    return this.activeSkillCallout;
  }

  public getScoreManager(): ScoreManager {
    return this.scoreManager;
  }

  public getGuardian(): GuardianController {
    return this.guardian;
  }

  public getFx(): ParticleFxManager {
    return this.fx;
  }

  public getPlayer(): PlayerController {
    return this.player;
  }

  public getObstacleManager(): ObstacleManager {
    return this.obstacleManager;
  }

  public getSound(): SoundManager {
    return this.sound;
  }

  private activateRunStartPerks(): void {
    this.progression.startRun();
    this.lastSoloMilestone = 0;
    this.lastLap = 0;
    this.road.setAtmosphereCycle(0);
    this.sound.setMusicContext(0, false);
    this.player.applyOutfitTheme(this.progression.getEquippedSkin());
    if (!this.raceMode && this.progression.consumeStarterShield()) {
      this.activatePrasadShield(BLESSING_TUNING.starterShieldSeconds);
    }
  }

  private positionPracticeRunner(): void {
    const distance = this.practiceStart;
    if (this.raceMode || distance === undefined || distance === 0) return;
    const z = -distance;
    this.player.teleportZ(z);
    this.guardian.reset(z);
    this.road.reset(distance);
    this.road.update(z, 0);
    this.obstacleManager.reset(undefined, distance);
    this.collectibleManager.reset(this.lastResetSeed !== undefined ? this.lastResetSeed + 46 : undefined, distance);
    this.blessingManager.reset(this.lastResetSeed !== undefined ? this.lastResetSeed + 82 : undefined, distance);

    const inDomain = GameManager.isLakheyDomainDistance(distance);
    this.lastBiomeType = this.road.getCurrentBiome(distance).type;
    this.lastMilestoneIndex = Math.floor(distance / RoadView.BIOME_LENGTH);
    this.lastSoloMilestone = SOLO_MILESTONES.find(([meters]) => distance >= meters)?.[0] ?? 0;
    this.lastLap = lapAt(distance);
    this.road.setAtmosphereCycle(Math.floor(distance / RoadView.TOTAL_CYCLE_LENGTH), inDomain ? 0 : this.lastLap);
    this.player.setSpeed(runSpeedAt(distance));
  }

  public getProgression(): ProgressionManager {
    return this.progression;
  }

  public getCollectibleManager(): CollectibleManager {
    return this.collectibleManager;
  }

  public toggleAudio(): boolean {
    return this.sound.toggleMute();
  }

  public isAudioMuted(): boolean {
    return this.sound.isMuted();
  }

  /** T039: apply player settings (volumes, camera shake, vibration, tap controls). */
  public applySettings(settings: GameSettings): void {
    this.sound.setVolumes(settings.musicVolume, settings.effectsVolume);
    this.player.setShakeScale(settings.reduceShake ? 0 : 1);
    this.haptics.enabled = settings.vibration;
    this.input.setTapHalfSteer(settings.tapHalfSteer, () => this.state === 'RUNNING');
  }

  public isVibrationSupported(): boolean {
    return this.haptics.supported;
  }

  public unlockAudio(): void {
    this.sound.unlock();
  }

  public onGameOver(cb: (data: GameOverData) => void): void {
    this.onGameOverCb = cb;
  }

  public onTelemetry(cb: (payload: GameTelemetryPayload) => void): void {
    this.onTelemetryCb = cb;
  }

  public onStateChange(cb: (state: GameState) => void): void {
    this.onStateChangeCb = cb;
  }

  private onPuluSmashCb?: (distToPlayer: number) => void;
  public onPuluSmash(cb: (distToPlayer: number) => void): void {
    this.onPuluSmashCb = cb;
  }

  private cachedPayload?: GameTelemetryPayload;

  private notifyTelemetry(): void {
    if (this.onTelemetryCb) {
      const playerTel = this.player.getTelemetry();
      playerTel.coins = this.scoreManager.getCoins();
      const mult = this.scoreManager.getMultiplier();
      const multProg = this.scoreManager.getMultiplierProgress();
      const bonusScore = this.scoreManager.getBonusScore();
      const runDistance = this.getRunDistance();
      const totalScore = this.scoreManager.getTotalScore(runDistance);
      const biomeInfo = this.road.getCurrentBiome(playerTel.distance);
      let hasFlagHazard = false;
      for (const o of this.obstacleManager.getActiveObstacles()) { if (o.type === 'PRAYER_FLAG_GALE') { hasFlagHazard = true; break; } }

      if (!this.cachedPayload) {
        this.cachedPayload = {
          runId: this.runId,
          player: playerTel,
          state: this.state,
          lastInput: this.lastInputText,
          activeObstacles: this.obstacleManager.getActiveCount(),
          collisionCount: this.collisionCount,
          seed: this.obstacleManager.getSeed(),
          spawnSpacing: this.obstacleManager.spawnSpacing,
          currentScore: runDistance,
          bestScore: this.scoreManager.getBest(),
          isStorageSupported: this.scoreManager.isStorageSupported(),
          guardianDistance: this.guardian.getFollowDistance(),
          guardianState: this.guardian.getGuardianState(),
          currentSpeed: this.player.getSpeed(),
          isAudioMuted: this.sound.isMuted(),
          coinCombo: this.collectibleManager.getComboCount(),
          multiplier: mult,
          multiplierProgress: multProg,
          bonusScore,
          totalScore,
          isShieldActive: this.isPrasadShieldActive(),
          shieldTimeLeft: this.shieldTimeLeft,
          shieldDuration: this.shieldDuration,
          raceHearts: this.raceMode ? this.raceHearts : undefined,
          isSpectating: this.raceSpectating,
          activeCallout: this.activeSkillCallout,
          isNewRecordInRun: this.isRecordBrokenInRun,
          currentBiome: biomeInfo.type,
          biomeName: biomeInfo.name,
          biomeTagline: biomeInfo.tagline,
          biomeProgress: biomeInfo.progress,
          hasFlagHazard,
        };
      } else {
        const p = this.cachedPayload;
        p.runId = this.runId;
        p.player = playerTel;
        p.state = this.state;
        p.lastInput = this.lastInputText;
        p.activeObstacles = this.obstacleManager.getActiveCount();
        p.collisionCount = this.collisionCount;
        p.seed = this.obstacleManager.getSeed();
        p.spawnSpacing = this.obstacleManager.spawnSpacing;
        p.currentScore = runDistance;
        p.bestScore = this.scoreManager.getBest();
        p.isStorageSupported = this.scoreManager.isStorageSupported();
        p.guardianDistance = this.guardian.getFollowDistance();
        p.guardianState = this.guardian.getGuardianState();
        p.currentSpeed = this.player.getSpeed();
        p.isAudioMuted = this.sound.isMuted();
        p.coinCombo = this.collectibleManager.getComboCount();
        p.multiplier = mult;
        p.multiplierProgress = multProg;
        p.bonusScore = bonusScore;
        p.totalScore = totalScore;
        p.isShieldActive = this.isPrasadShieldActive();
        p.shieldTimeLeft = this.shieldTimeLeft;
        p.shieldDuration = this.shieldDuration;
        p.raceHearts = this.raceMode ? this.raceHearts : undefined;
        p.isSpectating = this.raceSpectating;
        p.activeCallout = this.activeSkillCallout;
        p.isNewRecordInRun = this.isRecordBrokenInRun;
        p.currentBiome = biomeInfo.type;
        p.biomeName = biomeInfo.name;
        p.biomeTagline = biomeInfo.tagline;
        p.biomeProgress = biomeInfo.progress;
        p.hasFlagHazard = hasFlagHazard;
      }
      const deliveredCallout = this.cachedPayload.activeCallout;
      this.onTelemetryCb(this.cachedPayload);
      if (this.pendingSafetyCallout === deliveredCallout) this.pendingSafetyCallout = undefined;
      else if (deliveredCallout?.lap && this.pendingSafetyCallout) {
        // A warning from the lap frame still gets the next HUD update.
        this.activeSkillCallout = this.pendingSafetyCallout;
      }
    }
  }

  public getCurrentBiome() {
    const dist = this.raceSpectating ? this.spectateDistance : this.player.getTelemetry().distance;
    return this.road.getCurrentBiome(dist);
  }

  public triggerAction(action: InputAction, source: string): void {
    this.handleAction(action, source);
  }

  /** UI may consume controls while a modal or first-run guidance is open. */
  public setActionGuard(guard: (action: InputAction) => boolean): void {
    this.actionGuard = guard;
  }

  public getBlessingManager(): BlessingManager {
    return this.blessingManager;
  }

  public isPrasadShieldActive(): boolean {
    return this.shieldTimeLeft > 0;
  }

  public activatePrasadShield(duration: number = BLESSING_TUNING.pickupShieldSeconds): void {
    if (this.shieldTimeLeft >= duration) return; // a longer start shield keeps its remaining time
    this.shieldDuration = duration;
    this.shieldTimeLeft = duration;
    this.player.setShieldActive(true);
  }

  private clearPrasadShield(): void {
    this.shieldTimeLeft = 0;
    this.player.setShieldActive(false);
  }

  public getShieldGraceTimer(): number {
    return this.shieldGraceTimer;
  }

  public getOfferingDistractionTimer(): number {
    return this.offeringDistractionTimer;
  }

  public static isLakheyDomainDistance(dist: number): boolean {
    const cycleDist = dist % RoadView.TOTAL_CYCLE_LENGTH;
    return cycleDist >= GameManager.DOMAIN_START_M && cycleDist < GameManager.DOMAIN_END_M;
  }

  public isLakheyDomainActive(): boolean {
    return this.inLakheyDomain;
  }

  public setNextPuluClashStyle(style: PuluClashStyle | undefined): void {
    this.forcedPuluClashStyle = style;
  }

  public getLastPuluClashStyle(): PuluClashStyle {
    return this.puluClashStyle;
  }
}

