import {
  Application,
  Color,
  createTorus,
  Entity,
  MeshInstance,
  Quat,
  StandardMaterial,
  Vec3,
} from 'playcanvas';
import {
  LaneIndex,
  PlayerTelemetry,
  BoundingBox3D,
  JumpStyle,
  SlideStyle,
  DodgeStyle,
  PuluClashStyle,
  JUMP_STYLE_NAMES,
  SLIDE_STYLE_NAMES,
  DODGE_STYLE_NAMES,
} from '../types';
import { RoadView } from '../world/RoadView';
import { EARLY_TOP_SPEED, MAX_RUN_SPEED } from '../game/Difficulty';
import { batchArticulatedModel } from '../game/Batching';
import { RIVAL_JOINTS } from '../multiplayer/RivalPose';
import { createSoftGroundShadow } from './GroundShadow';
import { assetUrl } from '../utils/assetUrl';
import { ANIME_LOOK, applyToon, applyAnimeLookToEntity } from '../fx/AnimeLook';
import { TUKU_SKINS, type TukuSkinId } from '../game/ProgressionManager';

export { JUMP_STYLE_NAMES, SLIDE_STYLE_NAMES, DODGE_STYLE_NAMES };

export class PlayerController {
  public static readonly GROUND_Y = 0.5; // Base center Y for 1.0m tall runner
  public static readonly JUMP_HEIGHT = 1.6;
  public static readonly JUMP_DURATION = 0.65; // Seconds
  public static readonly BASE_RUN_SPEED = 10.5; // Units/second base forward speed
  public static readonly LANE_SWITCH_SPEED = 18.0; // Units/second lateral transition
  public static readonly INTRO_PAN_DURATION = 1.45; // Cinematic teaser swoop duration in seconds
  public static readonly SLIDE_DURATION = 0.65; // Crouch slide window in seconds
  public static readonly SLAM_DURATION = 0.12; // Visual drop when sliding out of a jump
  public static readonly DIVE_ROLL_PIVOT = 0.55; // Dive roll turns around the tucked body centre, not the hip
  public static readonly EDGE_BUMP_DURATION = 0.3; // Visual knock-back when swiping into the road edge

  private static wrapDegrees(angle: number): number {
    return ((angle + 180) % 360 + 360) % 360 - 180;
  }

  private entity: Entity;
  private shadowEntity: Entity;
  private cameraEntity: Entity;
  private bodyMat: StandardMaterial;

  // 3D Procedural Rig Joint Nodes
  private modelRoot?: Entity;
  private racePoseNodes?: (Entity | null)[];
  private raceView = false;
  private spectateCamX = 0;
  private leftLegNode?: Entity;
  private rightLegNode?: Entity;
  private leftArmNode?: Entity;
  private rightArmNode?: Entity;
  private satchelNode?: Entity;
  private headNode?: Entity;
  private torsoNode?: Entity;

  // Athletic Sub-Joints (Elbows, Knees, Scarf Flutter)
  private leftElbowNode?: Entity;
  private rightElbowNode?: Entity;
  private leftKneeNode?: Entity;
  private rightKneeNode?: Entity;
  private scarfTailNode?: Entity;

  // Kinetic Impact & Landing Squash
  private landingCompressionTimer = 0;

  // Jump-to-slide slam, dive-roll pivot, slide camera easing and edge bump
  private slamTimer = 0;
  private slamHeight = 0;
  private slamPitch = 0;
  private slamYaw = 0;
  private lastJumpSpinYaw = 0;
  private slideCamOffset = 0;
  private chaseProximity = 0;
  private edgeBumpTimer = 0;
  private edgeBumpDir: -1 | 1 = 1;

  // T059 personality: over-the-shoulder look back at Lakhey, cheeky fist pump after a near miss
  public static readonly LOOK_BACK_DURATION = 0.75;
  public static readonly CHEER_DURATION = 0.55;
  private lookBackTimer = 0;
  private lookBackSide: -1 | 1 = 1;
  private lookBackCooldown = 0;
  private cheerTimer = 0;
  private onEdgeBumpCb?: (dir: -1 | 1) => void;
  private readonly pivotQuat = new Quat();
  private readonly pivotVec = new Vec3();
  private readonly lookTarget = new Vec3();

  // Cinematic Intro & Standoff State
  private isReadyStandoff = true;
  private isIntroPanning = false;
  private introPanTime = 0;
  private hasStartedIntro = false;
  private introCameraDuration = PlayerController.INTRO_PAN_DURATION;
  private idleTime = 0;
  private readonly idleMotion = matchMedia('(prefers-reduced-motion: reduce)');
  private readonly standoffCameraPosition = new Vec3();
  private readonly standoffLookTarget = new Vec3();
  private teaseYaw = 160.0;

  // Mid-Run Playful Tease / Taunt State
  private isTeasing = false;
  private teaseTime = 0;
  private teaseVariant = 0; // 0: Beckon Wave, 1: Double Hand Wave, 2: Thumb-to-Chest
  private readonly TEASE_ENTRY_TIME = 0.22; // 220ms smoothstep 180° spin
  private readonly TEASE_HOLD_TIME = 1.10;  // 1100ms backpedal taunt
  private readonly TEASE_EXIT_TIME = 0.22;  // 220ms smoothstep 180° spin back to forward sprint
  private readonly TEASE_TOTAL_TIME = 0.22 + 1.10 + 0.22; // 1.54s

  private currentLane: LaneIndex = 0;
  private targetLane: LaneIndex = 0;
  private allowedLaneLock: LaneIndex | null = null;
  private currentX = 0.45;
  private currentY = PlayerController.GROUND_Y;
  private currentZ = 0;
  private currentSpeed = PlayerController.BASE_RUN_SPEED;

  // Natural Lateral Kinetics & Skater Banking
  private lateralVelocity = 0;
  private currentBankAngle = 0;

  // Multi-Style Movement State (3 random styles each)
  // Jump: 0 = Hurdle Vault, 1 = Front Flip Somersault, 2 = Backward Teasing Leap
  private jumpVariant: JumpStyle = 0;
  // Slide: 0 = Temple Run Glide, 1 = Parkour Dive Roll, 2 = Rockstar Knee Slide
  private slideVariant: SlideStyle = 0;
  // Dodge: 0 = Skater Carve Swipe, 1 = Lateral Barrel Hop, 2 = 360° Spin Quick-Step
  private dodgeVariant: DodgeStyle = 0;
  private dodgeDirection: -1 | 1 = 1;
  private dodgeTimer = 0;
  private isDodgeActive = false;
  private readonly DODGE_DURATION = 0.24; // 240ms dynamic lateral dodge window

  private isJumping = false;
  private isSliding = false;
  private isStumbling = false;
  private isCaughtSequence = false;
  private caughtProgress = 0;
  private jumpElapsedTime = 0;
  private jumpBufferTimer = 0;
  private slideElapsedTime = 0;
  private totalDistance = 0;
  private collisionFlashTimer = 0;

  // Sel Roti shield orbiting aura (T046)
  private isShieldActive = false;
  private shieldRingEntity?: Entity;

  // Athletic Stride & Footstep cadence
  private appRef?: Application;
  private scarfMat?: StandardMaterial;
  private headRestY = 1.43;
  private currentSkinId: TukuSkinId = 'teal';
  private tukuBatchId?: number;
  private strideTime = 0;
  private lastStepPhase = 0;
  private onFootstepCb?: () => void;
  private onLandingCb?: (x: number, y: number, z: number) => void;
  private onJumpCb?: (variant: JumpStyle) => void;
  private onDodgeCb?: (dir: number, variant: DodgeStyle) => void;
  private onSlideCb?: (x: number, y: number, z: number, variant: SlideStyle) => void;

  // Camera Shake
  private cameraShakeTime = 0;
  private cameraShakeMagnitude = 0;
  private cameraShakeDuration = 0.25;
  private shakeScale = 1; // T039 setting: 0 turns camera shake off

  constructor(app: Application, camera: Entity) {
    this.appRef = app;
    this.cameraEntity = camera;

    // Root player entity
    this.entity = new Entity('PlayerRunner');
    this.entity.setPosition(0, PlayerController.GROUND_Y, 0);

    // Body (Teal runner capsule/box)
    this.bodyMat = new StandardMaterial();
    this.bodyMat.diffuse = new Color(0.184, 0.471, 0.459); // Tuku Teal (#2F7875)
    this.bodyMat.useMetalness = true;
    this.bodyMat.metalness = 0.15;
    this.bodyMat.gloss = 0.6;
    this.bodyMat.update();

    const body = new Entity('Body');
    body.addComponent('render', { type: 'box' });
    body.setLocalScale(0.7, 1.0, 0.6);
    body.setLocalPosition(0, 0, 0);
    if (body.render) body.render.material = this.bodyMat;
    this.entity.addChild(body);

    // Head / visor accent (Cream #E8DDCA) indicating forward direction
    const visorMat = new StandardMaterial();
    visorMat.diffuse = new Color(0.91, 0.87, 0.79);
    visorMat.gloss = 0.5;
    visorMat.update();

    const visor = new Entity('Visor');
    visor.addComponent('render', { type: 'box' });
    visor.setLocalScale(0.45, 0.2, 0.25);
    visor.setLocalPosition(0, 0.35, -0.28);
    if (visor.render) visor.render.material = visorMat;
    this.entity.addChild(visor);

    // Maroon accent band / scarf placeholder (#8C414B)
    const scarfMat = new StandardMaterial();
    scarfMat.diffuse = new Color(0.55, 0.25, 0.29);
    scarfMat.gloss = 0.3;
    scarfMat.update();
    this.scarfMat = scarfMat;

    const scarf = new Entity('Scarf');
    scarf.addComponent('render', { type: 'box' });
    scarf.setLocalScale(0.72, 0.14, 0.62);
    scarf.setLocalPosition(0, 0.2, 0);
    if (scarf.render) scarf.render.material = scarfMat;
    this.entity.addChild(scarf);

    if (ANIME_LOOK) {
      applyToon(this.bodyMat);
      applyToon(visorMat);
      applyToon(scarfMat);
    }

    // Load Tuku v0.2 3D Static Blockout Model
    app.assets.loadFromUrl(assetUrl('models/tuku_refined_v03.glb'), 'container', (err, asset) => {
      if (!err && asset && asset.resource) {
        const modelEntity = (asset.resource as any).instantiateRenderEntity();
        if (modelEntity) {
          modelEntity.name = 'Tuku_3D_Blockout'; // T063 C-07: refined v03 (UVs fixed by scripts/fix-glb-flip-v.mjs), same 54-node rig as v02
          // Ground feet at world Y = 0 (offset from entity origin at Y = GROUND_Y = 0.5)
          modelEntity.setLocalPosition(0, -PlayerController.GROUND_Y, 0);
          this.entity.addChild(modelEntity);

          this.modelRoot = modelEntity;
          const byName = (name: string) => modelEntity.findByName(name) as Entity;
          this.leftLegNode = byName(RIVAL_JOINTS[1]);
          this.rightLegNode = byName(RIVAL_JOINTS[2]);
          this.leftArmNode = byName(RIVAL_JOINTS[3]);
          this.rightArmNode = byName(RIVAL_JOINTS[4]);
          this.satchelNode = byName(RIVAL_JOINTS[5]);
          this.headNode = byName(RIVAL_JOINTS[6]);
          this.torsoNode = byName(RIVAL_JOINTS[7]);
          this.leftElbowNode = byName(RIVAL_JOINTS[8]);
          this.rightElbowNode = byName(RIVAL_JOINTS[9]);
          this.leftKneeNode = byName(RIVAL_JOINTS[10]);
          this.rightKneeNode = byName(RIVAL_JOINTS[11]);
          this.scarfTailNode = byName(RIVAL_JOINTS[12]);
          const headRestPos = this.headNode?.getLocalPosition();
          if (headRestPos) this.headRestY = headRestPos.y;

          // Enhance materials with stylized PBR properties so Tuku pops cleanly from dark alleyways
          const renders = modelEntity.findComponents('render');
          for (const r of renders) {
            if ((r as any).meshInstances) {
              for (const mi of (r as any).meshInstances) {
                const mat = mi.material as StandardMaterial;
                if (mat) {
                  mat.useMetalness = true;
                  mat.gloss = 0.65;
                  mat.update();
                }
              }
            }
          }

          // Seamlessly hide primitive graybox shapes
          body.enabled = false;
          visor.enabled = false;
          scarf.enabled = false;

          if (ANIME_LOOK) {
            applyAnimeLookToEntity(modelEntity, true, 0.015, undefined, { rim: true });
            // Keep eyes & specular catchlights free of thick inverted-hull black rings
            const eyeMeshes = new Set<unknown>();
            for (const r of modelEntity.findComponents('render')) {
              const mis = (r as any).meshInstances as MeshInstance[] | undefined;
              if (!mis) continue;
              for (const mi of mis) {
                const mName = (mi.material as StandardMaterial | undefined)?.name;
                if (!(mi as any)._isAnimeOutline && (mName === 'Mat_EyeWhite' || mName === 'Mat_EyeDark')) {
                  eyeMeshes.add(mi.mesh);
                }
              }
              if (eyeMeshes.size > 0) {
                const drop = mis.filter((mi) => (mi as any)._isAnimeOutline && eyeMeshes.has(mi.mesh));
                for (const d of drop) {
                  d.visible = false;
                  for (const lid of (r as any).layers ?? []) {
                    app.scene.layers.getLayerById(lid)?.removeMeshInstances([d]);
                  }
                  const idx = mis.indexOf(d);
                  if (idx !== -1) mis.splice(idx, 1);
                }
              }
            }
          }

          this.tukuBatchId = batchArticulatedModel(app, 'TukuBatch', modelEntity);
          this.applyOutfitTheme(this.currentSkinId);
        }
      }
    });

    // Sel Roti shield orbiting aura ring (T046 + sculpted Blender halo)
    const shieldAuraMat = new StandardMaterial();
    shieldAuraMat.diffuse = new Color(0.96, 0.68, 0.18);
    shieldAuraMat.emissive = new Color(0.88, 0.56, 0.10);
    shieldAuraMat.opacity = 0.88;
    shieldAuraMat.blendType = 2; // pc.BLEND_NORMAL
    shieldAuraMat.cull = 0; // Double-sided
    shieldAuraMat.update();

    const fallbackTorus = createTorus(app.graphicsDevice, {
      tubeRadius: 0.035,
      ringRadius: 0.58,
      segments: 32,
      sides: 10,
    });
    this.shieldRingEntity = new Entity('PlayerPrasadShieldRing');
    this.shieldRingEntity.addComponent('render', {
      meshInstances: [new MeshInstance(fallbackTorus, shieldAuraMat)],
    });
    this.shieldRingEntity.setLocalPosition(0, 0.25, 0);
    this.shieldRingEntity.setLocalEulerAngles(14, 0, 8);
    this.shieldRingEntity.enabled = false;
    this.entity.addChild(this.shieldRingEntity);

    // Upgrade synchronously available torus with sculpted Blender Sel Roti halo when loaded
    app.assets.loadFromUrl(assetUrl('models/sel_roti_shield.glb'), 'container', (err, asset) => {
      if (!err && asset && asset.resource && this.shieldRingEntity) {
        const haloModel = (asset.resource as any).instantiateRenderEntity();
        if (haloModel) {
          haloModel.name = 'SelRotiShieldModel';
          haloModel.setLocalScale(1, 1, 1);
          haloModel.setLocalEulerAngles(0, 0, 0);
          if (ANIME_LOOK) {
            applyAnimeLookToEntity(haloModel, { outline: false });
          }
          if (this.shieldRingEntity.render) {
            this.shieldRingEntity.render.enabled = false;
          }
          this.shieldRingEntity.addChild(haloModel);
        }
      }
    });

    app.root.addChild(this.entity);

    // Soft radial contact shadow grounded at Y = 0.01
    this.shadowEntity = createSoftGroundShadow(app, 'PlayerShadow', 1.15, 0.58, this.currentZ).entity;
    this.shadowEntity.setPosition(this.currentX, 0.01, this.currentZ);

    this.entity.setPosition(this.currentX, this.currentY, this.currentZ);
    this.entity.setEulerAngles(0, this.teaseYaw, 0);

    // Initialize camera into cinematic standoff framing with Lakhey commanding the scene
    this.frameStandoff();
  }

  /** Keep the pair in the open stage above/beside the home card. */
  private frameStandoff(): void {
    const camera = this.cameraEntity.camera;
    if (!camera) return;
    const aspect = innerWidth / innerHeight;
    const portrait = aspect < 1;
    const distance = Math.max(10.5, 6.8 / aspect);
    const direction = new Vec3(0.45, 0.36, -0.83).normalize();
    const target = new Vec3(0.3, 1.2, this.currentZ + 2.1);
    const position = direction.mulScalar(distance).add(target);
    camera.fov = 42;
    this.cameraEntity.setPosition(position);
    this.cameraEntity.lookAt(target);
    const halfHeight = Math.tan(21 * Math.PI / 180) * distance;
    const offset = this.cameraEntity.right.clone().mulScalar(portrait ? 0 : -0.40 * halfHeight * aspect);
    offset.add(this.cameraEntity.up.clone().mulScalar(portrait ? -0.30 * halfHeight : 0));
    this.standoffCameraPosition.copy(position).add(offset);
    this.standoffLookTarget.copy(target).add(offset);
    this.cameraEntity.setPosition(this.standoffCameraPosition);
    this.cameraEntity.lookAt(this.standoffLookTarget);
  }

  public startIntroPan(): void {
    // Shorten only the camera on later starts. Intro movement and hazard timing stay identical.
    this.introCameraDuration = this.hasStartedIntro ? 0.4 : PlayerController.INTRO_PAN_DURATION;
    this.hasStartedIntro = true;
    this.isReadyStandoff = false;
    this.isIntroPanning = true;
    this.introPanTime = 0;
  }

  public isIntroActive(): boolean {
    return this.isIntroPanning;
  }

  public setAllowedLaneLock(lane: LaneIndex | null): void {
    this.allowedLaneLock = lane;
  }

  public getAllowedLaneLock(): LaneIndex | null {
    return this.allowedLaneLock;
  }

  public snapToLane(lane: LaneIndex): void {
    this.targetLane = lane;
    this.currentLane = lane;
    this.currentX = RoadView.LANE_X[lane];
    this.lateralVelocity = 0;
  }

  public moveLeft(forcedVariant?: number): boolean {
    if (this.isTeasing) {
      this.cancelTease();
    }
    if (this.allowedLaneLock !== null && this.targetLane <= this.allowedLaneLock) {
      this.triggerRailTap(-1);
      return false;
    }
    if (this.targetLane > -1) {
      this.targetLane = (this.targetLane - 1) as LaneIndex;
      this.dodgeDirection = -1;
      this.dodgeVariant = (forcedVariant !== undefined ? Math.max(0, Math.min(2, forcedVariant)) : Math.floor(Math.random() * 3)) as DodgeStyle;
      this.dodgeTimer = this.DODGE_DURATION;
      this.isDodgeActive = true;
      if (this.onDodgeCb) this.onDodgeCb(-1, this.dodgeVariant);
      return true;
    }
    this.triggerEdgeBump(-1);
    return false;
  }

  public moveRight(forcedVariant?: number): boolean {
    if (this.isTeasing) {
      this.cancelTease();
    }
    if (this.allowedLaneLock !== null && this.targetLane >= this.allowedLaneLock) {
      this.triggerRailTap(1);
      return false;
    }
    if (this.targetLane < 1) {
      this.targetLane = (this.targetLane + 1) as LaneIndex;
      this.dodgeDirection = 1;
      this.dodgeVariant = (forcedVariant !== undefined ? Math.max(0, Math.min(2, forcedVariant)) : Math.floor(Math.random() * 3)) as DodgeStyle;
      this.dodgeTimer = this.DODGE_DURATION;
      this.isDodgeActive = true;
      if (this.onDodgeCb) this.onDodgeCb(1, this.dodgeVariant);
      return true;
    }
    this.triggerEdgeBump(1);
    return false;
  }

  private triggerRailTap(dir: -1 | 1): void {
    this.edgeBumpDir = dir;
    this.edgeBumpTimer = 0.14;
  }

  /** Swiping toward a side with no lane: knock against the edge (visual) and notify the game. */
  private triggerEdgeBump(dir: -1 | 1): void {
    this.edgeBumpDir = dir;
    this.edgeBumpTimer = PlayerController.EDGE_BUMP_DURATION;
    if (this.onEdgeBumpCb) this.onEdgeBumpCb(dir);
  }

  /** Tuku glances over a shoulder at Lakhey (alternating sides). Ignored while a glance is playing. */
  public triggerLookBack(): void {
    if (this.lookBackTimer > 0 || this.isCaughtSequence) return;
    this.lookBackSide = this.lookBackSide === 1 ? -1 : 1;
    this.lookBackTimer = PlayerController.LOOK_BACK_DURATION;
    this.lookBackCooldown = 2.4;
  }

  /** A quick cheeky fist pump after a close call or a tight vault. */
  public triggerCheer(): void {
    if (this.isCaughtSequence) return;
    this.cheerTimer = PlayerController.CHEER_DURATION;
  }

  public isLookingBack(): boolean { return this.lookBackTimer > 0; }
  public isCheering(): boolean { return this.cheerTimer > 0; }

  public onEdgeBump(cb: (dir: -1 | 1) => void): void {
    this.onEdgeBumpCb = cb;
  }

  public onSlide(cb: (x: number, y: number, z: number, variant: SlideStyle) => void): void {
    this.onSlideCb = cb;
  }

  public onJump(cb: (variant: JumpStyle) => void): void {
    this.onJumpCb = cb;
  }

  public jump(forcedVariant?: number): boolean {
    if (this.isTeasing) {
      this.cancelTease();
    }

    if (this.isSliding) {
      // Slide-cancel into jump immediately
      this.isSliding = false;
      this.slideElapsedTime = 0;
      this.slamTimer = 0;
      this.headNode?.setLocalPosition(0, this.headRestY, 0);
    }

    if (!this.isJumping) {
      this.isJumping = true;
      this.jumpElapsedTime = 0;
      this.jumpBufferTimer = 0;
      this.jumpVariant = (forcedVariant !== undefined ? Math.max(0, Math.min(2, forcedVariant)) : Math.floor(Math.random() * 3)) as JumpStyle;
      if (this.onJumpCb) this.onJumpCb(this.jumpVariant);
      return true;
    } else {
      // Buffer jump if tapped within landing window
      this.jumpBufferTimer = 0.16;
      return false;
    }
  }

  public slide(forcedVariant?: number): boolean {
    if (this.isTeasing) {
      this.cancelTease();
    }

    if (this.isSliding) return false;

    // If mid-air, slam down into a ground slide. The low slide hitbox applies immediately;
    // only the visual height and spin unwind over SLAM_DURATION instead of teleporting.
    if (this.isJumping) {
      const jumpProgress = Math.min(1.0, this.jumpElapsedTime / PlayerController.JUMP_DURATION);
      this.slamHeight = Math.max(0, this.currentY - PlayerController.GROUND_Y);
      this.slamPitch = this.jumpVariant === 1 ? PlayerController.wrapDegrees(-360.0 * jumpProgress) : 0;
      this.slamYaw = this.jumpVariant === 2 ? this.lastJumpSpinYaw : 0;
      this.slamTimer = PlayerController.SLAM_DURATION;
      this.isJumping = false;
      this.jumpElapsedTime = 0;
      this.jumpBufferTimer = 0;
    }

    this.isSliding = true;
    this.slideElapsedTime = 0;
    this.slideVariant = (forcedVariant !== undefined ? Math.max(0, Math.min(2, forcedVariant)) : Math.floor(Math.random() * 3)) as SlideStyle;
    if (this.onSlideCb) this.onSlideCb(this.currentX, 0.05, this.currentZ, this.slideVariant);
    return true;
  }

  /**
   * Mid-Run Turn and Tease Activation
   * Tuku turns 180°, runs backward facing Lakhey and the player camera,
   * performs a cheeky taunt gesture, and spins back forward into sprint.
   */
  public triggerTease(forcedVariant?: number): { started: boolean; variant: number; reason?: string } {
    if (this.isReadyStandoff || this.isIntroPanning || this.isCaughtSequence) {
      return { started: false, variant: 0, reason: 'cinematic_state' };
    }
    if (this.isJumping) {
      return { started: false, variant: 0, reason: 'in_air' };
    }
    if (this.isSliding) {
      return { started: false, variant: 0, reason: 'sliding' };
    }
    if (this.isStumbling) {
      return { started: false, variant: 0, reason: 'stumbling' };
    }
    if (this.isTeasing) {
      return { started: false, variant: this.teaseVariant, reason: 'already_teasing' };
    }

    this.isTeasing = true;
    this.teaseTime = 0;
    this.teaseVariant = forcedVariant !== undefined ? forcedVariant : Math.floor(Math.random() * 3);
    return { started: true, variant: this.teaseVariant };
  }

  public cancelTease(): void {
    if (this.isTeasing) {
      this.isTeasing = false;
      this.teaseTime = 0;
      this.teaseYaw = 0.0;
    }
  }

  public isTeasingActive(): boolean {
    return this.isTeasing;
  }

  public getTeaseVariant(): number {
    return this.teaseVariant;
  }

  public getJumpVariant(): JumpStyle {
    return this.jumpVariant;
  }

  public setJumpVariant(variant: number): void {
    this.jumpVariant = Math.max(0, Math.min(2, Math.floor(variant))) as JumpStyle;
  }

  public getSlideVariant(): SlideStyle {
    return this.slideVariant;
  }

  public setSlideVariant(variant: number): void {
    this.slideVariant = Math.max(0, Math.min(2, Math.floor(variant))) as SlideStyle;
  }

  public getDodgeVariant(): DodgeStyle {
    return this.dodgeVariant;
  }

  public setDodgeVariant(variant: number): void {
    this.dodgeVariant = Math.max(0, Math.min(2, Math.floor(variant))) as DodgeStyle;
  }

  public isDodge(): boolean {
    return this.isDodgeActive;
  }

  public setSpeed(speed: number): void {
    this.currentSpeed = speed;
  }

  /** A visual clone only: no controller, colliders, input, audio or new asset request. */
  public cloneRaceModel(): Entity | undefined { return this.modelRoot?.clone(); }
  public hasRaceRig(): boolean { return Boolean(this.modelRoot); }
  public setRaceView(enabled: boolean): void { this.raceView = enabled; }

  public hideForSpectate(): void {
    this.spectateCamX = this.currentX;
    this.entity.setPosition(0, -500, this.currentZ);
    this.shadowEntity.setPosition(0, -500, this.currentZ);
  }

  public setSpectateCamera(targetX: number, _targetY: number, targetZ: number, dt: number): void {
    if (!this.cameraEntity) return;
    const blend = 1.0 - Math.exp(-10.0 * Math.min(dt, 0.1));
    this.spectateCamX += (targetX - this.spectateCamX) * blend;
    this.cameraEntity.setPosition(this.spectateCamX * 0.15, 4.8, targetZ + 9.8);
    this.lookTarget.set(this.spectateCamX * 0.2, 0.8, targetZ - 4.5);
    this.cameraEntity.lookAt(this.lookTarget);
    if (this.cameraEntity.camera) {
      this.cameraEntity.camera.fov = 62.0;
    }
  }

  public getRacePose(): number[] {
    const position = this.entity.getPosition(), rotation = this.entity.getRotation();
    // The catch animation moves toward Lakhey and increments animation distance.
    // A finished ghost stays at the contact distance, with no spurious forward offset.
    const pose = [position.x, position.y, this.isCaughtSequence ? 0 : position.z + this.totalDistance,
      rotation.x, rotation.y, rotation.z, rotation.w];
    if (this.modelRoot && !this.racePoseNodes) {
      this.racePoseNodes = RIVAL_JOINTS.map(name => name ? this.modelRoot!.findByName(name) as Entity | null : this.modelRoot!);
    }
    for (let i = 0; i < RIVAL_JOINTS.length; i++) {
      const node = this.racePoseNodes?.[i];
      const p = node?.getLocalPosition(), q = node?.getLocalRotation();
      pose.push(p?.x ?? 0, p?.y ?? (i === 0 ? -0.5 : 0), p?.z ?? 0,
        q?.x ?? 0, q?.y ?? 0, q?.z ?? 0, q?.w ?? 1);
    }
    return pose.map(value => Math.round(value * 1000) / 1000);
  }

  public getSpeed(): number {
    return this.currentSpeed;
  }

  public setDistance(dist: number): void {
    this.currentZ = -dist;
    this.totalDistance = dist;
    this.isReadyStandoff = false;
    this.isIntroPanning = false;
    this.entity.setPosition(this.currentX, this.currentY, this.currentZ);
  }

  public setShakeScale(scale: number): void {
    this.shakeScale = scale;
  }

  public triggerCameraShake(magnitude = 0.22, duration = 0.25): void {
    this.cameraShakeMagnitude = magnitude * this.shakeScale;
    this.cameraShakeTime = duration;
    this.cameraShakeDuration = Math.max(0.001, duration);
  }

  public update(dt: number, isRunning: boolean, guardianDistance = 4.2): void {
    if (this.isReadyStandoff && document.hidden) return;
    if (this.isReadyStandoff) this.idleTime += dt;
    if (this.lookBackTimer > 0) this.lookBackTimer = Math.max(0, this.lookBackTimer - dt);
    if (this.lookBackCooldown > 0) this.lookBackCooldown = Math.max(0, this.lookBackCooldown - dt);
    if (this.cheerTimer > 0) this.cheerTimer = Math.max(0, this.cheerTimer - dt);

    // C-01: Chase proximity smoothed (0 at followDistance >= 3.4m, 1 at <= 1.2m)
    const targetProximity = (!isRunning || this.raceView)
      ? 0
      : Math.max(0, Math.min(1.0, (3.4 - guardianDistance) / 2.2));
    this.chaseProximity += (targetProximity - this.chaseProximity) * (1.0 - Math.exp(-12.0 * dt));

    // 1. Forward progression
    let speedFactor = 1.0;
    if (this.isReadyStandoff) {
      speedFactor = 0.0;
      this.teaseYaw = 160.0;
      this.currentX = 0.45;
    } else if (this.isIntroPanning) {
      this.introPanTime += dt;
      const panProgress = Math.min(1.0, this.introPanTime / PlayerController.INTRO_PAN_DURATION);
      const visProgress = Math.min(1.0, this.introPanTime / Math.max(0.05, this.introCameraDuration));

      // Keep forward speed/distance progression identical across first intro & retry,
      // while syncing Tuku's turn-around yaw with the shortened retry camera pan.
      if (this.introPanTime < 0.42) {
        speedFactor = 0.0;
      } else if (this.introPanTime < 0.85) {
        const tB = (this.introPanTime - 0.42) / 0.43;
        const sSpin = tB * tB * (3.0 - 2.0 * tB);
        speedFactor = sSpin * 0.45;
      } else {
        const tC = Math.min(1.0, (this.introPanTime - 0.85) / 0.60);
        speedFactor = 0.45 + 0.55 * tC;
      }

      if (this.introCameraDuration < PlayerController.INTRO_PAN_DURATION - 0.05) {
        const fastS = visProgress * visProgress * (3.0 - 2.0 * visProgress);
        this.teaseYaw = 160.0 * (1.0 - fastS);
        this.currentX = 0.45 * (1.0 - fastS);
      } else if (this.introPanTime < 0.42) {
        this.teaseYaw = 160.0;
      } else if (this.introPanTime < 0.85) {
        const tB = (this.introPanTime - 0.42) / 0.43;
        const sSpin = tB * tB * (3.0 - 2.0 * tB);
        this.teaseYaw = 160.0 * (1.0 - sSpin);
        this.currentX = 0.45 * (1.0 - sSpin);
      } else {
        this.teaseYaw = 0.0;
        this.currentX = 0.0;
      }

      if (panProgress >= 1.0) {
        this.isIntroPanning = false;
        speedFactor = 1.0;
        this.teaseYaw = 0.0;
        this.currentX = 0.0;
      }
    } else if (this.isTeasing) {
      this.teaseTime += dt;
      if (this.teaseTime >= this.TEASE_TOTAL_TIME) {
        this.isTeasing = false;
        this.teaseTime = 0;
        this.teaseYaw = 0.0;
      } else if (this.teaseTime < this.TEASE_ENTRY_TIME) {
        // Phase 1: Rapid 180° Spin Entry (0.00s -> 0.22s)
        const p = this.teaseTime / this.TEASE_ENTRY_TIME;
        const s = p * p * (3.0 - 2.0 * p);
        this.teaseYaw = 180.0 * s;
      } else if (this.teaseTime < this.TEASE_ENTRY_TIME + this.TEASE_HOLD_TIME) {
        // Phase 2: Backpedal Taunt (0.22s -> 1.32s)
        const holdP = (this.teaseTime - this.TEASE_ENTRY_TIME) / this.TEASE_HOLD_TIME;
        const wobble = Math.sin(holdP * Math.PI * 4.0) * 3.5;
        this.teaseYaw = 180.0 + wobble;
      } else {
        // Phase 3: Rapid 180° Spin Exit (1.32s -> 1.54s)
        const p = (this.teaseTime - (this.TEASE_ENTRY_TIME + this.TEASE_HOLD_TIME)) / this.TEASE_EXIT_TIME;
        const s = p * p * (3.0 - 2.0 * p);
        this.teaseYaw = 180.0 * (1.0 - s);
      }
    } else {
      this.teaseYaw = 0.0;
    }

    if (isRunning) {
      const distanceDelta = this.currentSpeed * speedFactor * dt;
      this.currentZ -= distanceDelta;
      this.totalDistance += distanceDelta;
    }

    // 2. Lateral lane transition (Critically damped 2nd-order spring physics)
    const targetX = RoadView.LANE_X[this.targetLane];
    const dx = targetX - this.currentX;

    // Critically damped spring (omega = 26.0 rad/s), advanced with its exact solution so it stays
    // stable and identical at any frame rate (an Euler step diverges below ~31 fps).
    const omega = 26.0;
    const offset = -dx;
    const c = this.lateralVelocity + omega * offset;
    // The home pose has a fixed lateral mark; the lane spring starts with the chase.
    const lateralDt = this.isReadyStandoff ? 0 : dt;
    const decay = Math.exp(-omega * lateralDt);
    this.currentX = targetX + (offset + c * lateralDt) * decay;
    this.lateralVelocity = (c - omega * (offset + c * lateralDt)) * decay;

    if (Math.abs(dx) < 0.003 && Math.abs(this.lateralVelocity) < 0.04) {
      this.currentX = targetX;
      this.lateralVelocity = 0;
      this.currentLane = this.targetLane;
    }

    if (this.isDodgeActive) {
      this.dodgeTimer -= dt;
      if (this.dodgeTimer <= 0) {
        this.dodgeTimer = 0;
        this.isDodgeActive = false;
      }
    }

    // Dynamic bank angle: driven directly by lateral velocity for true athletic skater carve
    const targetBank = isRunning ? Math.max(-18.0, Math.min(18.0, -(this.lateralVelocity / 16.0) * 16.0)) : 0;
    this.currentBankAngle += (targetBank - this.currentBankAngle) * (1.0 - Math.exp(-26.0 * dt));
    const bankAngle = this.currentBankAngle;

    // Torso cut yaw into the lateral dodge
    const cutYaw = isRunning ? -(this.lateralVelocity / 16.0) * 11.0 : 0;

    // 3. Jump arc progression & Landing kinetic compression
    if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer -= dt;
    }

    if (this.isJumping) {
      this.jumpElapsedTime += dt;
      const progress = this.jumpElapsedTime / PlayerController.JUMP_DURATION;

      if (progress >= 1.0) {
        // Landing complete: trigger heavy stone pavement landing sound & particle impact
        if (this.onLandingCb) this.onLandingCb(this.currentX, PlayerController.GROUND_Y, this.currentZ);

        // Check if jump was buffered
        if (this.jumpBufferTimer > 0 && isRunning) {
          this.isJumping = true;
          this.jumpElapsedTime = 0;
          this.jumpBufferTimer = 0;
          // A buffered jump is a real new jump: new style plus its sound/feedback
          this.jumpVariant = Math.floor(Math.random() * 3) as JumpStyle;
          if (this.onJumpCb) this.onJumpCb(this.jumpVariant);
        } else {
          this.isJumping = false;
          this.jumpElapsedTime = 0;
          this.landingCompressionTimer = 0.14; // 140ms landing kinetic compression
          this.currentY = PlayerController.GROUND_Y;
        }
      } else {
        // Asymmetric parkour jump curve: explosive liftoff + buoyant apex hangtime
        const arc = Math.pow(Math.sin(progress * Math.PI), 0.78);
        this.currentY = PlayerController.GROUND_Y + PlayerController.JUMP_HEIGHT * arc;
      }
    } else {
      // Handle Slide Duration & Low Ground Level
      if (this.isSliding) {
        this.slideElapsedTime += dt;
        if (this.slideElapsedTime >= PlayerController.SLIDE_DURATION) {
          this.isSliding = false;
          this.slideElapsedTime = 0;
          this.headNode?.setLocalPosition(0, this.headRestY, 0);
        }
      }

      // Landing kinetic squash & spring recovery
      let landingSquash = 0;
      if (this.landingCompressionTimer > 0) {
        this.landingCompressionTimer -= dt;
        const compProgress = Math.max(0, this.landingCompressionTimer / 0.14);
        landingSquash = Math.sin(compProgress * Math.PI) * 0.08;
      }

      if (this.isSliding) {
        // Smooth slide entry and push-off recovery to authentic low ground clearance (-0.38m)
        const slideProg = Math.min(1.0, this.slideElapsedTime / PlayerController.SLIDE_DURATION);
        let dropCurve = 1.0;
        if (slideProg < 0.15) {
          const t = slideProg / 0.15;
          dropCurve = t * t * (3.0 - 2.0 * t);
        } else if (slideProg > 0.80) {
          const recov = (slideProg - 0.80) / 0.20;
          dropCurve = 1.0 - recov * recov * (3.0 - 2.0 * recov);
        }
        const slideDrop = -0.38 * dropCurve;
        let slamOffset = 0;
        if (this.slamTimer > 0) {
          this.slamTimer = Math.max(0, this.slamTimer - dt);
          const remaining = this.slamTimer / PlayerController.SLAM_DURATION;
          slamOffset = this.slamHeight * remaining * remaining; // accelerates into the ground
        }
        this.currentY = PlayerController.GROUND_Y + slideDrop + slamOffset;
      } else if (this.isIntroPanning) {
        const panProgress = Math.min(1.0, this.introPanTime / PlayerController.INTRO_PAN_DURATION);
        const s = panProgress * panProgress * (3.0 - 2.0 * panProgress);
        this.strideTime += dt * (this.currentSpeed * 1.05) * s;
        const strideBob = Math.abs(Math.cos(this.strideTime)) * 0.045 * s;
        this.currentY = PlayerController.GROUND_Y + strideBob - landingSquash;
      } else if (isRunning) {
        // Athletic sprint stride cadence
        this.strideTime += dt * (this.currentSpeed * 1.05);
        // Two alternating leg plants per 2π stride; low at each forward-leg plant.
        const strideBob = Math.abs(Math.cos(this.strideTime)) * 0.048;

        let dodgeHopArc = 0;
        if (this.isDodgeActive && this.dodgeVariant === 1) {
          const dodgeProg = 1.0 - (this.dodgeTimer / this.DODGE_DURATION);
          dodgeHopArc = Math.sin(dodgeProg * Math.PI) * 0.20;
        }

        this.currentY = PlayerController.GROUND_Y + strideBob - landingSquash + dodgeHopArc;

        // Trigger footstep sound on stone pavement contact
        const stepPhase = Math.sin(this.strideTime * 2.0);
        if (stepPhase < 0.15 && this.lastStepPhase >= 0.15) {
          if (this.onFootstepCb) this.onFootstepCb();
        }
        this.lastStepPhase = stepPhase;
      } else {
        this.currentY = PlayerController.GROUND_Y - landingSquash;
      }
    }

    // Collision flash & stumble decay
    this.decayCollisionFlash(dt);

    // 4. Procedural 3D Character Articulation (True Joint Kinetics)
    if (this.modelRoot) {
      if (this.isStumbling) {
        // Harmless, agile stumble & balance recovery pose upon obstacle brush
        this.leftLegNode?.setLocalEulerAngles(14, 0, 5);
        this.rightLegNode?.setLocalEulerAngles(-18, 0, -5);
        this.leftKneeNode?.setLocalEulerAngles(-28, 0, 0);
        this.rightKneeNode?.setLocalEulerAngles(-15, 0, 0);
        this.leftArmNode?.setLocalEulerAngles(-32, 0, -38);
        this.rightArmNode?.setLocalEulerAngles(-32, 0, 38);
        this.leftElbowNode?.setLocalEulerAngles(40, 0, 0);
        this.rightElbowNode?.setLocalEulerAngles(40, 0, 0);
        this.satchelNode?.setLocalEulerAngles(28.0, -18, 0);
        this.scarfTailNode?.setLocalEulerAngles(-45.0, 15, 0);
        this.headNode?.setLocalEulerAngles(-12.0, 0, 0);
        this.torsoNode?.setLocalEulerAngles(-16.0, 0, 0);
      } else if (this.isJumping) {
        const jumpProgress = Math.min(1.0, this.jumpElapsedTime / PlayerController.JUMP_DURATION);
        const tuckCurve = Math.sin(jumpProgress * Math.PI);
        const airBankZ = -(this.lateralVelocity / 16.0) * 12.0;

        if (this.jumpVariant === 1) {
          // Style 1: Front Flip Somersault (Acrobatic pitch somersault)
          if (jumpProgress < 0.22) {
            // Liftoff coil & knee tuck initiate
            const p = jumpProgress / 0.22;
            this.leftLegNode?.setLocalEulerAngles(-20.0 + p * 45.0, 0, 4 + airBankZ);
            this.rightLegNode?.setLocalEulerAngles(20.0 - p * 45.0, 0, -4 + airBankZ);
            this.leftKneeNode?.setLocalEulerAngles(-(30.0 + p * 50.0), 0, 0);
            this.rightKneeNode?.setLocalEulerAngles(-(30.0 + p * 50.0), 0, 0);

            this.leftArmNode?.setLocalEulerAngles(-30.0 + p * 70.0, 0, -20.0);
            this.rightArmNode?.setLocalEulerAngles(-30.0 + p * 70.0, 0, 20.0);
            this.leftElbowNode?.setLocalEulerAngles(50.0 + p * 25.0, 0, 0);
            this.rightElbowNode?.setLocalEulerAngles(50.0 + p * 25.0, 0, 0);

            this.torsoNode?.setLocalEulerAngles(15.0 * p, cutYaw, airBankZ);
            this.headNode?.setLocalEulerAngles(12.0 * p, 0, 0);
          } else if (jumpProgress < 0.78) {
            // Apex somersault tight tuck
            const tuckPeak = Math.sin(((jumpProgress - 0.22) / 0.56) * Math.PI);
            this.leftLegNode?.setLocalEulerAngles(52.0 + tuckPeak * 12.0, 0, 4);
            this.rightLegNode?.setLocalEulerAngles(52.0 + tuckPeak * 12.0, 0, -4);
            this.leftKneeNode?.setLocalEulerAngles(-(108.0 + tuckPeak * 12.0), 0, 0);
            this.rightKneeNode?.setLocalEulerAngles(-(108.0 + tuckPeak * 12.0), 0, 0);

            // Arms hugging shins/knees tightly
            this.leftArmNode?.setLocalEulerAngles(48.0, 0, -22.0);
            this.rightArmNode?.setLocalEulerAngles(48.0, 0, 22.0);
            this.leftElbowNode?.setLocalEulerAngles(82.0, 0, 0);
            this.rightElbowNode?.setLocalEulerAngles(82.0, 0, 0);

            this.torsoNode?.setLocalEulerAngles(22.0, cutYaw, airBankZ);
            this.headNode?.setLocalEulerAngles(24.0, 0, 0); // Chin tight to chest
          } else {
            // Landing uncoil & shock absorption prep
            const p = (jumpProgress - 0.78) / 0.22;
            this.leftLegNode?.setLocalEulerAngles(52.0 * (1.0 - p), 0, 4);
            this.rightLegNode?.setLocalEulerAngles(52.0 * (1.0 - p) - 8.0 * p, 0, -4);
            this.leftKneeNode?.setLocalEulerAngles(-(108.0 * (1.0 - p) + 20.0), 0, 0);
            this.rightKneeNode?.setLocalEulerAngles(-(108.0 * (1.0 - p) + 20.0), 0, 0);

            this.leftArmNode?.setLocalEulerAngles(48.0 * (1.0 - p) - 15.0 * p, 0, -22.0);
            this.rightArmNode?.setLocalEulerAngles(48.0 * (1.0 - p) + 15.0 * p, 0, 22.0);
            this.leftElbowNode?.setLocalEulerAngles(82.0 * (1.0 - p) + 30.0 * p, 0, 0);
            this.rightElbowNode?.setLocalEulerAngles(82.0 * (1.0 - p) + 30.0 * p, 0, 0);

            this.torsoNode?.setLocalEulerAngles(22.0 * (1.0 - p), cutYaw, airBankZ);
            this.headNode?.setLocalEulerAngles(24.0 * (1.0 - p), 0, 0);
          }
          this.satchelNode?.setLocalEulerAngles(tuckCurve * 28.0, -8, 0);
          this.scarfTailNode?.setLocalEulerAngles(-35.0 - tuckCurve * 30.0, 0, 0);
        } else if (this.jumpVariant === 2) {
          // Style 2: Backward Teasing Jump (Airborne 180° glance & taunt wave at Lakhey)
          if (jumpProgress < 0.28) {
            const p = jumpProgress / 0.28;
            this.leftLegNode?.setLocalEulerAngles(18.0 * p, 0, 4);
            this.rightLegNode?.setLocalEulerAngles(-22.0 * p, 0, -4);
            this.leftKneeNode?.setLocalEulerAngles(-(30.0 + p * 40.0), 0, 0);
            this.rightKneeNode?.setLocalEulerAngles(-(40.0 + p * 30.0), 0, 0);

            this.rightArmNode?.setLocalEulerAngles(110.0 * p, 0, 26.0 * p);
            this.rightElbowNode?.setLocalEulerAngles(52.0 * p, 0, 0);
            this.leftArmNode?.setLocalEulerAngles(18.0 * p, 0, -24.0 * p);
            this.leftElbowNode?.setLocalEulerAngles(68.0 * p, 0, 0);

            this.headNode?.setLocalEulerAngles(-6.0 * p, 10.0 * p, 0);
            this.torsoNode?.setLocalEulerAngles(-8.0 * p, 0, airBankZ);
          } else if (jumpProgress < 0.72) {
            const teaseWave = Math.sin((jumpProgress - 0.28) * 32.0) * 25.0;
            this.leftLegNode?.setLocalEulerAngles(24.0, 0, 4);
            this.rightLegNode?.setLocalEulerAngles(-26.0, 0, -4);
            this.leftKneeNode?.setLocalEulerAngles(-68.0, 0, 0);
            this.rightKneeNode?.setLocalEulerAngles(-82.0, 0, 0);

            // High playful wave while peeking back at Lakhey (positive elbow flex only)
            this.rightArmNode?.setLocalEulerAngles(96.0 + teaseWave * 0.25, 0, 38.0);
            this.rightElbowNode?.setLocalEulerAngles(58.0 + Math.abs(teaseWave), 0, 0);

            // Left hand braced on hip
            this.leftArmNode?.setLocalEulerAngles(18.0, 0, -24.0);
            this.leftElbowNode?.setLocalEulerAngles(68.0, 0, 0);

            this.headNode?.setLocalEulerAngles(-8.0, 14.0, 8.0);
            this.torsoNode?.setLocalEulerAngles(-8.0, 4.0, airBankZ);
          } else {
            const p = (jumpProgress - 0.72) / 0.28;
            this.leftLegNode?.setLocalEulerAngles(24.0 * (1.0 - p), 0, 4);
            this.rightLegNode?.setLocalEulerAngles(-26.0 * (1.0 - p), 0, -4);
            this.leftKneeNode?.setLocalEulerAngles(-(68.0 * (1.0 - p) + 20.0), 0, 0);
            this.rightKneeNode?.setLocalEulerAngles(-(82.0 * (1.0 - p) + 20.0), 0, 0);

            this.rightArmNode?.setLocalEulerAngles(96.0 * (1.0 - p) + 15.0 * p, 0, 38.0 * (1.0 - p) + 20.0 * p);
            this.rightElbowNode?.setLocalEulerAngles(58.0 * (1.0 - p) + 30.0 * p, 0, 0);
            this.leftArmNode?.setLocalEulerAngles(18.0 * (1.0 - p) - 15.0 * p, 0, -24.0 * (1.0 - p) - 20.0 * p);
            this.leftElbowNode?.setLocalEulerAngles(68.0 * (1.0 - p) + 30.0 * p, 0, 0);

            this.headNode?.setLocalEulerAngles(-8.0 * (1.0 - p), 14.0 * (1.0 - p), 0);
            this.torsoNode?.setLocalEulerAngles(-8.0 * (1.0 - p), 0, airBankZ);
          }
          const apexP = Math.sin(jumpProgress * Math.PI);
          this.satchelNode?.setLocalEulerAngles(apexP * 18.0, -8, 0);
          this.scarfTailNode?.setLocalEulerAngles(25.0 * apexP, 12.0 * apexP, 0);
        } else {
          // Style 0: Multi-phase parkour vault articulation (Default)
          if (jumpProgress < 0.35) {
            // Liftoff phase: lead knee driving up, push-off trailing leg, arms driving skyward
            const p = jumpProgress / 0.35;
            this.leftLegNode?.setLocalEulerAngles(-15.0 + p * 35.0, 0, 4 + airBankZ);
            this.rightLegNode?.setLocalEulerAngles(25.0 - p * 45.0, 0, -4 + airBankZ);
            this.leftKneeNode?.setLocalEulerAngles(-(20.0 + p * 60.0), 0, 0);
            this.rightKneeNode?.setLocalEulerAngles(-(40.0 + p * 30.0), 0, 0);

            // Arms drive up for lift
            this.leftArmNode?.setLocalEulerAngles(-25.0 + p * 60.0, 0, -22.0);
            this.rightArmNode?.setLocalEulerAngles(30.0 - p * 30.0, 0, 22.0);
            this.leftElbowNode?.setLocalEulerAngles(70.0 - p * 25.0, 0, 0);
            this.rightElbowNode?.setLocalEulerAngles(50.0 - p * 15.0, 0, 0);

            this.torsoNode?.setLocalEulerAngles(8.0 - p * 4.0, cutYaw, airBankZ);
            this.headNode?.setLocalEulerAngles(-5.0, 0, 0);
          } else if (jumpProgress < 0.75) {
            // Apex hurdle vault: high tuck, balanced arms, satchel floating
            const apexTuck = Math.sin(((jumpProgress - 0.35) / 0.40) * Math.PI);
            this.leftLegNode?.setLocalEulerAngles(22.0 + apexTuck * 10.0, 0, 4 + airBankZ);
            this.rightLegNode?.setLocalEulerAngles(-22.0 - apexTuck * 10.0, 0, -4 + airBankZ);
            this.leftKneeNode?.setLocalEulerAngles(-(75.0 + apexTuck * 15.0), 0, 0);
            this.rightKneeNode?.setLocalEulerAngles(-(85.0 + apexTuck * 10.0), 0, 0);

            // Arms spread wide for aerodynamic balance
            this.leftArmNode?.setLocalEulerAngles(32.0, 0, -32.0);
            this.rightArmNode?.setLocalEulerAngles(32.0, 0, 32.0);
            this.leftElbowNode?.setLocalEulerAngles(35.0, 0, 0);
            this.rightElbowNode?.setLocalEulerAngles(35.0, 0, 0);

            this.torsoNode?.setLocalEulerAngles(12.0, cutYaw, airBankZ);
            this.headNode?.setLocalEulerAngles(-4.0, 0, 0);
          } else {
            // Descent & touchdown prep: legs uncoil towards stone pavement
            const p = (jumpProgress - 0.75) / 0.25;
            this.leftLegNode?.setLocalEulerAngles(22.0 * (1.0 - p), 0, 4 + airBankZ);
            this.rightLegNode?.setLocalEulerAngles(-20.0 * (1.0 - p), 0, -4 + airBankZ);
            this.leftKneeNode?.setLocalEulerAngles(-(85.0 * (1.0 - p) + 15.0), 0, 0);
            this.rightKneeNode?.setLocalEulerAngles(-(90.0 * (1.0 - p) + 15.0), 0, 0);

            this.leftArmNode?.setLocalEulerAngles(32.0 * (1.0 - p) - 10.0 * p, 0, -22.0);
            this.rightArmNode?.setLocalEulerAngles(32.0 * (1.0 - p) + 10.0 * p, 0, 22.0);
            this.leftElbowNode?.setLocalEulerAngles(35.0 + p * 20.0, 0, 0);
            this.rightElbowNode?.setLocalEulerAngles(35.0 + p * 20.0, 0, 0);

            this.torsoNode?.setLocalEulerAngles(12.0 * (1.0 - p), cutYaw, airBankZ);
            this.headNode?.setLocalEulerAngles(0, 0, 0);
          }

          // Satchel weightlessness float & scarf updraft
          this.satchelNode?.setLocalEulerAngles(tuckCurve * 24.0, -8, 0);
          this.scarfTailNode?.setLocalEulerAngles(-18.0 - tuckCurve * 26.0, 0, 0);
        }
      } else if (this.isIntroPanning) {
        // Dynamic launch transition: sync pose blend with the active camera pan duration
        const panProgress = Math.min(1.0, this.introPanTime / Math.max(0.05, this.introCameraDuration));
        const s = panProgress * panProgress * (3.0 - 2.0 * panProgress);

        const legSwing = Math.sin(this.strideTime) * 32.0 * s;
        const armSwing = -legSwing * 0.95;

        // Smoothly blend head glance from backward look (-36°) to forward (+3°)
        const headGlance = -36.0 * (1.0 - s);
        const headNod = Math.sin(this.strideTime * 2.0) * 3.5 * s;
        this.headNode?.setLocalEulerAngles(headNod + 3.0 * s, headGlance, 0);

        // Torso counter twist blend
        const torsoTwist = -18.0 * (1.0 - s) + Math.sin(this.strideTime) * 4.0 * s;
        this.torsoNode?.setLocalEulerAngles(0, torsoTwist, 0);

        // Arms & Legs blend from ready stance to sprint stride
        this.leftLegNode?.setLocalEulerAngles(legSwing * s + 12.0 * (1.0 - s), 0, 4.0 * (1.0 - s));
        this.rightLegNode?.setLocalEulerAngles(-legSwing * s - 8.0 * (1.0 - s), 0, -4.0 * (1.0 - s));
        this.leftKneeNode?.setLocalEulerAngles(-(legSwing < 0 ? Math.abs(legSwing) * 1.85 : 0) * s, 0, 0);
        this.rightKneeNode?.setLocalEulerAngles(-(legSwing > 0 ? Math.abs(legSwing) * 1.85 : 0) * s, 0, 0);

        const leftElbowBend = (65.0 - Math.sin(this.strideTime) * 20.0) * s + 35.0 * (1.0 - s);
        const rightElbowBend = (65.0 + Math.sin(this.strideTime) * 20.0) * s + 20.0 * (1.0 - s);
        this.leftArmNode?.setLocalEulerAngles(armSwing * s - 18.0 * (1.0 - s), 0, -18.0);
        this.rightArmNode?.setLocalEulerAngles(-armSwing * s + 14.0 * (1.0 - s), 0, 18.0);
        this.leftElbowNode?.setLocalEulerAngles(leftElbowBend, 0, 0);
        this.rightElbowNode?.setLocalEulerAngles(rightElbowBend, 0, 0);
        this.satchelNode?.setLocalEulerAngles(Math.sin(this.strideTime * 2.0 - 0.4) * 12.0 * s, -8, 0);
        this.scarfTailNode?.setLocalEulerAngles(-10.0 - s * 20.0 + Math.sin(this.strideTime * 3.0) * 10.0 * s, 0, 0);
      } else if (this.isSliding) {
        const slideProg = Math.min(1.0, this.slideElapsedTime / PlayerController.SLIDE_DURATION);
        let dropCurve = 1.0;
        if (slideProg < 0.15) {
          const t = slideProg / 0.15;
          dropCurve = t * t * (3.0 - 2.0 * t);
        } else if (slideProg > 0.80) {
          const recov = (slideProg - 0.80) / 0.20;
          dropCurve = 1.0 - recov * recov * (3.0 - 2.0 * recov);
        }

        if (this.slideVariant === 1) {
          // Style 1: Rolling slide / parkour dive roll under hurdles
          if (slideProg < 0.20) {
            const p = slideProg / 0.20;
            this.torsoNode?.setLocalEulerAngles(20.0 * p, cutYaw * 0.5, bankAngle * 0.5);
            this.headNode?.setLocalPosition(0, this.headRestY - 0.08 * p, -0.08 * p);
            this.headNode?.setLocalEulerAngles(26.0 * p, 0, 0);

            this.leftArmNode?.setLocalEulerAngles(-50.0 * p, 0, -20.0);
            this.rightArmNode?.setLocalEulerAngles(-50.0 * p, 0, 20.0);
            this.leftElbowNode?.setLocalEulerAngles(45.0 * p, 0, 0);
            this.rightElbowNode?.setLocalEulerAngles(45.0 * p, 0, 0);

            this.leftLegNode?.setLocalEulerAngles(40.0 * p, 0, 4);
            this.rightLegNode?.setLocalEulerAngles(40.0 * p, 0, -4);
            this.leftKneeNode?.setLocalEulerAngles(-85.0 * p, 0, 0);
            this.rightKneeNode?.setLocalEulerAngles(-85.0 * p, 0, 0);
          } else if (slideProg < 0.80) {
            this.torsoNode?.setLocalEulerAngles(25.0, cutYaw * 0.5, bankAngle * 0.5);
            this.headNode?.setLocalPosition(0, this.headRestY - 0.08, -0.08);
            this.headNode?.setLocalEulerAngles(32.0, 0, 0);

            this.leftArmNode?.setLocalEulerAngles(35.0, 0, -24.0);
            this.rightArmNode?.setLocalEulerAngles(35.0, 0, 24.0);
            this.leftElbowNode?.setLocalEulerAngles(75.0, 0, 0);
            this.rightElbowNode?.setLocalEulerAngles(75.0, 0, 0);

            this.leftLegNode?.setLocalEulerAngles(55.0, 0, 4);
            this.rightLegNode?.setLocalEulerAngles(55.0, 0, -4);
            this.leftKneeNode?.setLocalEulerAngles(-110.0, 0, 0);
            this.rightKneeNode?.setLocalEulerAngles(-110.0, 0, 0);
          } else {
            const p = (slideProg - 0.80) / 0.20;
            this.torsoNode?.setLocalEulerAngles(25.0 * (1.0 - p), cutYaw * 0.5, bankAngle * 0.5);
            this.headNode?.setLocalPosition(0, this.headRestY - 0.08 * (1.0 - p), -0.08 * (1.0 - p));
            this.headNode?.setLocalEulerAngles(32.0 * (1.0 - p), 0, 0);

            this.leftArmNode?.setLocalEulerAngles(35.0 * (1.0 - p), 0, -18.0);
            this.rightArmNode?.setLocalEulerAngles(35.0 * (1.0 - p), 0, 18.0);
            this.leftElbowNode?.setLocalEulerAngles(75.0 * (1.0 - p) + 60.0 * p, 0, 0);
            this.rightElbowNode?.setLocalEulerAngles(75.0 * (1.0 - p) + 60.0 * p, 0, 0);

            this.leftLegNode?.setLocalEulerAngles(55.0 * (1.0 - p), 0, 4);
            this.rightLegNode?.setLocalEulerAngles(55.0 * (1.0 - p), 0, -4);
            this.leftKneeNode?.setLocalEulerAngles(-110.0 * (1.0 - p) - 20.0 * p, 0, 0);
            this.rightKneeNode?.setLocalEulerAngles(-110.0 * (1.0 - p) - 20.0 * p, 0, 0);
          }
          this.satchelNode?.setLocalEulerAngles(22.0 * dropCurve, -6, 0);
          this.scarfTailNode?.setLocalEulerAngles(-60.0 * dropCurve, 0, 0);
        } else if (this.slideVariant === 2) {
          // Style 2: Double-knee rockstar power slide
          this.torsoNode?.setLocalEulerAngles(38.0 * dropCurve, cutYaw * 0.5, bankAngle * 0.5);

          this.headNode?.setLocalPosition(0, this.headRestY - 0.05 * dropCurve, -0.08 * dropCurve);
          this.headNode?.setLocalEulerAngles(-18.0 * dropCurve, cutYaw * 0.3, 0);

          this.leftLegNode?.setLocalEulerAngles(74.0 * dropCurve, 0, 6.0 * dropCurve);
          this.rightLegNode?.setLocalEulerAngles(74.0 * dropCurve, 0, -6.0 * dropCurve);
          this.leftKneeNode?.setLocalEulerAngles(-122.0 * dropCurve, 0, 0);
          this.rightKneeNode?.setLocalEulerAngles(-122.0 * dropCurve, 0, 0);

          this.leftArmNode?.setLocalEulerAngles(-52.0 * dropCurve, 0, -38.0 * dropCurve);
          this.leftElbowNode?.setLocalEulerAngles(45.0 * dropCurve, 0, 0);

          this.rightArmNode?.setLocalEulerAngles(35.0 * dropCurve, 0, 36.0 * dropCurve);
          this.rightElbowNode?.setLocalEulerAngles(26.0 * dropCurve, 0, 0);

          this.satchelNode?.setLocalEulerAngles(20.0 * dropCurve, -6, 0);
          this.scarfTailNode?.setLocalEulerAngles(-68.0 * dropCurve, 0, 0);
        } else {
          // Style 0: Authentic Temple Run athletic feet-first slide on flagstone pavement (Default)
          this.torsoNode?.setLocalEulerAngles(28.0 * dropCurve, cutYaw * 0.5, bankAngle * 0.5);

          // Head tracks forward along pavement horizon (chin tucked, eyes sharp on lane ahead - NEVER bent back!)
          this.headNode?.setLocalPosition(0, this.headRestY - 0.04 * dropCurve, -0.06 * dropCurve);
          this.headNode?.setLocalEulerAngles(-12.0 * dropCurve, cutYaw * 0.3, 0);

          // Lead leg (Left) extended straight out gliding along flagstones
          this.leftLegNode?.setLocalEulerAngles(86.0 * dropCurve, 0, 4.0 * dropCurve);
          this.leftKneeNode?.setLocalEulerAngles(0, 0, 0);

          // Trailing leg (Right) folded tightly beneath hip in classic runner triangle
          this.rightLegNode?.setLocalEulerAngles(-38.0 * dropCurve, 0, -10.0 * dropCurve);
          this.rightKneeNode?.setLocalEulerAngles(-116.0 * dropCurve, 0, 0);

          // Trailing arm (Right): skimming near stone pavement for balance (positive forward elbow flex)
          this.rightArmNode?.setLocalEulerAngles(24.0 * dropCurve, 0, 18.0 + 18.0 * dropCurve);
          this.rightElbowNode?.setLocalEulerAngles(28.0 * dropCurve, 0, 0);

          // Lead arm (Left): flexed protectively across lower chest/ribs (positive forward elbow flex)
          this.leftArmNode?.setLocalEulerAngles(22.0 * dropCurve, 0, -18.0 - 10.0 * dropCurve);
          this.leftElbowNode?.setLocalEulerAngles(68.0 * dropCurve, 0, 0);

          this.satchelNode?.setLocalEulerAngles(18.0 * dropCurve, -6, 0);
          this.scarfTailNode?.setLocalEulerAngles(-55.0 * dropCurve, 0, 0);
        }
      } else if (isRunning && this.isTeasing) {
        this.headNode?.setLocalPosition(0, this.headRestY, 0);

        // Dynamic transition blending during entry spin and exit spin
        let blendWeight = 1.0;
        if (this.teaseTime < this.TEASE_ENTRY_TIME) {
          const p = this.teaseTime / this.TEASE_ENTRY_TIME;
          blendWeight = p * p * (3.0 - 2.0 * p);
        } else if (this.teaseTime > this.TEASE_ENTRY_TIME + this.TEASE_HOLD_TIME) {
          const p = (this.teaseTime - (this.TEASE_ENTRY_TIME + this.TEASE_HOLD_TIME)) / this.TEASE_EXIT_TIME;
          blendWeight = 1.0 - (p * p * (3.0 - 2.0 * p));
        }

        // Backpedal stride cadence (legs push backward with athletic spring)
        const strideAngle = this.strideTime;
        const legSwing = Math.sin(strideAngle) * 30.0;
        const pelvicRoll = Math.sin(strideAngle) * 2.8;
        const pelvicYaw = -Math.sin(strideAngle) * 3.5;

        // In reverse run / backpedal:
        this.leftLegNode?.setLocalEulerAngles(-legSwing, pelvicYaw, pelvicRoll + 3.0);
        this.rightLegNode?.setLocalEulerAngles(legSwing, -pelvicYaw, -pelvicRoll - 3.0);

        const leftKneeBend = legSwing > 0 ? -Math.pow(Math.abs(legSwing) / 30.0, 1.2) * 72.0 : -Math.sin(Math.max(0, -legSwing) / 30.0 * Math.PI) * 16.0;
        const rightKneeBend = legSwing < 0 ? -Math.pow(Math.abs(legSwing) / 30.0, 1.2) * 72.0 : -Math.sin(Math.max(0, legSwing) / 30.0 * Math.PI) * 16.0;
        this.leftKneeNode?.setLocalEulerAngles(leftKneeBend, 0, 0);
        this.rightKneeNode?.setLocalEulerAngles(rightKneeBend, 0, 0);

        // Standard sprint arm values for smooth blending
        const sprintArmSwing = -legSwing * 0.95;
        const sprintLeftElbow = 68.0 - Math.sin(strideAngle) * 20.0;
        const sprintRightElbow = 68.0 + Math.sin(strideAngle) * 20.0;

        let targetRightArmPitch = 0;
        let targetRightArmYaw = 0;
        let targetRightArmRoll = 18.0;
        let targetRightElbow = 0;

        let targetLeftArmPitch = 0;
        let targetLeftArmYaw = 0;
        let targetLeftArmRoll = -18.0;
        let targetLeftElbow = 0;

        let targetHeadPitch = 0;
        let targetHeadYaw = 0;
        let targetHeadRoll = 0;

        let targetTorsoPitch = 0;
        let targetTorsoYaw = 0;
        let targetTorsoRoll = 0;

        if (this.teaseVariant === 0) {
          // Variant 0: "Come Catch Me!" Beckon Wave
          // Right Arm: High playful wave beckoning towards Lakhey
          const teaseWave = Math.sin(this.teaseTime * 14.0) * 24.0;
          targetRightArmPitch = -78.0 + teaseWave * 0.15;
          targetRightArmRoll = 32.0;
          targetRightElbow = -85.0 + teaseWave;

          // Left Arm: Confidently planted on hip
          targetLeftArmPitch = -16.0;
          targetLeftArmRoll = -26.0;
          targetLeftElbow = -72.0;

          // Head: Cheeky nod & sideways tilt glancing directly at Lakhey
          targetHeadPitch = Math.sin(this.teaseTime * 9.0) * 5.0 - 4.0;
          targetHeadYaw = Math.sin(this.teaseTime * 4.5) * 8.0 - 10.0;
          targetHeadRoll = 6.0;

          // Torso: Swagger sway
          targetTorsoPitch = 2.0;
          targetTorsoYaw = Math.sin(this.teaseTime * 4.5) * 5.5;
          targetTorsoRoll = -3.0;
        } else if (this.teaseVariant === 1) {
          // Variant 1: Cheeky Double-Handed Festival Wave
          const waveA = Math.sin(this.teaseTime * 15.0) * 22.0;
          const waveB = Math.cos(this.teaseTime * 15.0) * 22.0;

          targetRightArmPitch = -84.0 + waveA * 0.15;
          targetRightArmRoll = 36.0;
          targetRightElbow = -76.0 + waveA;

          targetLeftArmPitch = -84.0 + waveB * 0.15;
          targetLeftArmRoll = -36.0;
          targetLeftElbow = -76.0 + waveB;

          // Head: Bouncing double nod to the Dhime festival rhythm
          targetHeadPitch = Math.sin(this.teaseTime * 12.0) * 7.5 - 4.0;
          targetHeadYaw = 0;
          targetHeadRoll = 0;

          targetTorsoPitch = 0;
          targetTorsoYaw = 0;
          targetTorsoRoll = Math.sin(this.teaseTime * 6.0) * 5.5;
        } else {
          // Variant 2: "Too Fast For You!" Confident Thumb-to-Chest
          const chestThump = Math.sin(this.teaseTime * 8.0) * 5.0;
          targetRightArmPitch = -48.0;
          targetRightArmYaw = 24.0;
          targetRightArmRoll = 14.0;
          targetRightElbow = -96.0 + chestThump;

          targetLeftArmPitch = -18.0;
          targetLeftArmRoll = -22.0;
          targetLeftElbow = -52.0;

          // Head: Confident chin-up tilt with cheeky smirk
          targetHeadPitch = -14.0;
          targetHeadYaw = -8.0;
          targetHeadRoll = 4.0;

          targetTorsoPitch = -6.0;
          targetTorsoYaw = 4.0;
          targetTorsoRoll = 0;
        }

        // Smooth blend from sprint pose to tease pose
        const finalRightArmPitch = -sprintArmSwing * (1.0 - blendWeight) + targetRightArmPitch * blendWeight;
        const finalRightArmYaw = targetRightArmYaw * blendWeight;
        const finalRightArmRoll = 18.0 * (1.0 - blendWeight) + targetRightArmRoll * blendWeight;
        const finalRightElbow = sprintRightElbow * (1.0 - blendWeight) + targetRightElbow * blendWeight;

        const finalLeftArmPitch = sprintArmSwing * (1.0 - blendWeight) + targetLeftArmPitch * blendWeight;
        const finalLeftArmYaw = targetLeftArmYaw * blendWeight;
        const finalLeftArmRoll = -18.0 * (1.0 - blendWeight) + targetLeftArmRoll * blendWeight;
        const finalLeftElbow = sprintLeftElbow * (1.0 - blendWeight) + targetLeftElbow * blendWeight;

        this.rightArmNode?.setLocalEulerAngles(finalRightArmPitch, finalRightArmYaw, finalRightArmRoll);
        this.rightElbowNode?.setLocalEulerAngles(finalRightElbow, 0, 0);

        this.leftArmNode?.setLocalEulerAngles(finalLeftArmPitch, finalLeftArmYaw, finalLeftArmRoll);
        this.leftElbowNode?.setLocalEulerAngles(finalLeftElbow, 0, 0);

        this.headNode?.setLocalEulerAngles(targetHeadPitch * blendWeight, targetHeadYaw * blendWeight, targetHeadRoll * blendWeight);
        this.torsoNode?.setLocalEulerAngles(targetTorsoPitch * blendWeight, targetTorsoYaw * blendWeight, targetTorsoRoll * blendWeight);

        // Satchel & Scarf dynamics
        this.satchelNode?.setLocalEulerAngles(Math.sin(strideAngle * 2.0) * 12.0, -8, 0);
        this.scarfTailNode?.setLocalEulerAngles(18.0 * blendWeight - 32.0 * (1.0 - blendWeight) + Math.sin(strideAngle * 3.5) * 14.0, Math.cos(strideAngle * 2.2) * 10.0, 0);
      } else if (isRunning) {
        this.headNode?.setLocalPosition(0, this.headRestY, 0);
        // Full athletic sprint stride cycle with true biomechanical counter-rotation (C-08 fuller reach)
        const speedRatio = Math.min(1.0, Math.max(0, (this.currentSpeed - 10.5) / 5.5));
        const strideAngle = this.strideTime;
        const legSwing = Math.sin(strideAngle) * 42.0;
        const armSwing = -legSwing * 0.85;

        // Dynamic pelvic sway and roll matching leg drive
        const pelvicRoll = Math.sin(strideAngle) * 3.5;
        const pelvicYaw = -Math.sin(strideAngle) * 4.5;

        // Hip swing with subtle stance width (slight lateral flare for stability)
        this.leftLegNode?.setLocalEulerAngles(legSwing, pelvicYaw, pelvicRoll + 3.0);
        this.rightLegNode?.setLocalEulerAngles(-legSwing, -pelvicYaw, -pelvicRoll - 3.0);

        // Biomechanical knee kinematics:
        // Knee bends BACKWARD (heel kicks up towards buttocks behind runner, negative pitch around local X)
        // When leg swings back (legSwing < 0), heel kicks up high behind hip (flex -76°)
        // When swinging forward (legSwing > 0), knee extends smoothly for full stride reach (-14°)
        const leftKneeBend = legSwing < 0 ? -Math.pow(Math.abs(legSwing) / 42.0, 1.2) * 78.0 : -Math.sin(Math.max(0, legSwing) / 42.0 * Math.PI) * 14.0;
        const rightKneeBend = legSwing > 0 ? -Math.pow(Math.abs(legSwing) / 42.0, 1.2) * 78.0 : -Math.sin(Math.max(0, -legSwing) / 42.0 * Math.PI) * 14.0;

        // Landing impact compression
        const compFlex = this.landingCompressionTimer > 0 ? -(this.landingCompressionTimer / 0.14) * 24.0 : 0;

        // Lateral dodge joint adjustments
        let dodgeKneeLeft = 0;
        let dodgeKneeRight = 0;
        let dodgeArmLeftRoll = -18.0;
        let dodgeArmRightRoll = 18.0;

        if (this.isDodgeActive) {
          const dodgeProg = 1.0 - (this.dodgeTimer / this.DODGE_DURATION);
          if (this.dodgeVariant === 1) {
            // Lateral Barrel hop tuck
            const hopFlex = Math.sin(dodgeProg * Math.PI) * -38.0;
            dodgeKneeLeft = hopFlex;
            dodgeKneeRight = hopFlex;
            dodgeArmLeftRoll = -18.0 - Math.sin(dodgeProg * Math.PI) * 22.0;
            dodgeArmRightRoll = 18.0 + Math.sin(dodgeProg * Math.PI) * 22.0;
          } else if (this.dodgeVariant === 2) {
            // 360 Spin step - arms fold close to torso
            dodgeArmLeftRoll = -12.0;
            dodgeArmRightRoll = 12.0;
          } else {
            // Skater carve
            dodgeKneeLeft = this.lateralVelocity < -1.0 ? -12.0 : 0;
            dodgeKneeRight = this.lateralVelocity > 1.0 ? -12.0 : 0;
          }
        } else {
          dodgeKneeLeft = this.lateralVelocity < -1.0 ? -12.0 : 0;
          dodgeKneeRight = this.lateralVelocity > 1.0 ? -12.0 : 0;
        }

        this.leftKneeNode?.setLocalEulerAngles(leftKneeBend + compFlex + dodgeKneeLeft, 0, 0);
        this.rightKneeNode?.setLocalEulerAngles(rightKneeBend + compFlex + dodgeKneeRight, 0, 0);

        // Athletic sprint bent-elbow arm drive:
        // Elbow bends FORWARD (pumping fists in front of chest into running direction, positive pitch around local X)
        // Elbow angle flexes to ~75° on forward punch, opens to ~55° on backswing
        const leftElbowBend = 68.0 - Math.sin(strideAngle) * 20.0;
        const rightElbowBend = 68.0 + Math.sin(strideAngle) * 20.0;
        // T059 overlays. Edge stumble: arms flail out for balance. Cheer: right fist pumps up.
        let leftArmPitch = armSwing, leftArmRoll = dodgeArmLeftRoll, leftElbow = leftElbowBend;
        let rightArmPitch = -armSwing, rightArmRoll = dodgeArmRightRoll, rightElbow = rightElbowBend;
        const stumble = this.edgeBumpTimer > 0
          ? Math.sin((1.0 - this.edgeBumpTimer / PlayerController.EDGE_BUMP_DURATION) * Math.PI) : 0;
        if (stumble > 0) {
          leftArmPitch += (-55.0 - leftArmPitch) * stumble;
          leftArmRoll += (-70.0 - leftArmRoll) * stumble;
          leftElbow += (15.0 - leftElbow) * stumble;
          rightArmPitch += (-35.0 - rightArmPitch) * stumble;
          rightArmRoll += (70.0 - rightArmRoll) * stumble;
          rightElbow += (25.0 - rightElbow) * stumble;
        }
        const cheerP = 1.0 - this.cheerTimer / PlayerController.CHEER_DURATION;
        const cheer = this.cheerTimer > 0 ? Math.sin(cheerP * Math.PI) : 0;
        if (cheer > 0 && stumble === 0) {
          const pump = Math.sin(cheerP * Math.PI * 3.0) * 10.0;
          rightArmPitch += (142.0 + pump - rightArmPitch) * cheer;
          rightArmRoll += (14.0 - rightArmRoll) * cheer;
          rightElbow += (52.0 - rightElbow) * cheer;
        }
        this.leftArmNode?.setLocalEulerAngles(leftArmPitch, 0, leftArmRoll);
        this.rightArmNode?.setLocalEulerAngles(rightArmPitch, 0, rightArmRoll);
        this.leftElbowNode?.setLocalEulerAngles(leftElbow, 0, 0);
        this.rightElbowNode?.setLocalEulerAngles(rightElbow, 0, 0);

        // Satchel inertia: lags behind pelvic bounce + lateral inertia
        const satchelWobble = Math.sin(strideAngle * 2.0 - 0.4) * 14.0;
        const satchelCentrifugal = -(this.lateralVelocity / 16.0) * 16.0;
        this.satchelNode?.setLocalEulerAngles(satchelWobble, -8 + satchelCentrifugal, satchelCentrifugal * 0.7);

        // Scarf tail aerodynamic wind flutter and speed drag
        const windFlutter = Math.sin(strideAngle * 3.5) * 16.0;
        const windDrift = Math.cos(strideAngle * 2.6) * 10.0;
        this.scarfTailNode?.setLocalEulerAngles(-32.0 - speedRatio * 22.0 + windFlutter, windDrift, 0);

        // Focused running head nod. When Lakhey is close Tuku looks back over a shoulder now and then
        // (and on every surge, via triggerLookBack), which reads clearly from the chase camera.
        if (guardianDistance < 3.0 && this.lookBackCooldown <= 0) this.triggerLookBack();
        const headNod = Math.sin(strideAngle * 2.0) * 3.8;
        let headPitch = headNod - 5.0; // Compensates for torso sprint lean, keeping eyes focused ahead
        let headYaw = 0;
        let headRoll = 0;
        let lookTwist = 0;
        if (this.lookBackTimer > 0) {
          const p = 1.0 - this.lookBackTimer / PlayerController.LOOK_BACK_DURATION;
          // Fast turn, short hold, quick return
          const look = p < 0.3 ? Math.sin((p / 0.3) * Math.PI * 0.5)
            : (p < 0.6 ? 1.0 : Math.cos(((p - 0.6) / 0.4) * Math.PI * 0.5));
          headYaw = this.lookBackSide * 78.0 * look;
          headPitch += 6.0 * look;
          headRoll = -this.lookBackSide * 6.0 * look;
          lookTwist = this.lookBackSide * 20.0 * look;
        }
        if (stumble > 0) {
          headRoll += this.edgeBumpDir * 14.0 * stumble; // head snaps away from the wall
          headPitch += 8.0 * stumble;
        }
        if (cheer > 0) {
          headPitch -= 10.0 * cheer; // chin up
          headRoll += 6.0 * cheer;
        }
        this.headNode?.setLocalEulerAngles(headPitch, headYaw, headRoll);

        // Spine counter-rotation: shoulders rotate opposite to pelvis to maintain angular balance!
        const torsoCounterTwist = Math.sin(strideAngle) * 5.5 + cutYaw + lookTwist;
        const torsoMicroPitch = Math.abs(Math.sin(strideAngle * 2.0)) * 2.0;
        this.torsoNode?.setLocalEulerAngles(torsoMicroPitch, torsoCounterTwist, -pelvicRoll * 0.5 + this.edgeBumpDir * 10.0 * stumble);
      } else if (this.isReadyStandoff) {
        // Fictional call-and-response: Lakhey sways first, Tuku answers with a wave/hop.
        const motion = this.idleMotion.matches ? 0.2 : 1;
        const phase = this.idleTime * Math.PI * 2 / 3.2;
        const answer = Math.max(0, -Math.sin(phase));
        const bounceY = answer * answer * 0.14 * motion;
        this.currentY = PlayerController.GROUND_Y + bounceY;

        // Right Arm: Playful forward-up teasing "Come on, catch me!" wave towards Lakhey (+X pitches arm forward-up)
        const teaseWave = Math.sin(phase * 4) * answer * 26.0 * motion;
        this.rightArmNode?.setLocalEulerAngles(96.0 + teaseWave * 0.2, 0, 38.0);
        this.rightElbowNode?.setLocalEulerAngles(58.0 + teaseWave, 0, 0);

        // Left Arm: Hand confidently braced near hip (positive pitch bends elbow forward cleanly)
        this.leftArmNode?.setLocalEulerAngles(16.0, 0, -24.0);
        this.leftElbowNode?.setLocalEulerAngles(68.0, 0, 0);

        // Torso & Pelvis swagger sway
        const torsoSway = Math.sin(phase) * 7.0 * motion;
        this.torsoNode?.setLocalEulerAngles(torsoSway * 0.5, torsoSway, -4.0);

        // Head: Nodding & tilting cheekily at Lakhey with an expressive grin
        const headNod = Math.sin(phase * 2) * 8.0 * motion;
        const headTilt = Math.sin(phase) * 8.0 * motion;
        this.headNode?.setLocalEulerAngles(headNod - 4.0, headTilt - 12.0, 8.0);

        // Legs: Bouncing rhythmically to the festival beat (natural backward knee flexion)
        this.leftLegNode?.setLocalEulerAngles(12.0, -4.0, 6.0);
        this.leftKneeNode?.setLocalEulerAngles(-(18.0 + bounceY * 180.0), 0, 0);
        this.rightLegNode?.setLocalEulerAngles(-8.0, 4.0, -6.0);
        this.rightKneeNode?.setLocalEulerAngles(-(22.0 + bounceY * 180.0), 0, 0);

        // Scarf tail & Satchel
        this.scarfTailNode?.setLocalEulerAngles(-14.0 + Math.sin(phase * 2) * 14.0 * motion, Math.cos(phase) * 10.0 * motion, 0);
        this.satchelNode?.setLocalEulerAngles(6.0, -10.0, 0);
      } else if (this.isIntroPanning && this.introPanTime < 0.42) {
        // Intro Phase 1: The Climax Tease Leap ("Catch me if you can!")
        const tA = this.introPanTime / 0.42;
        const leapArc = Math.sin(tA * Math.PI);
        this.currentY = PlayerController.GROUND_Y + leapArc * 0.26;

        // Both arms throw forward & upward in a cheeky celebration/taunt gesture (positive elbow flex)
        this.leftArmNode?.setLocalEulerAngles(112.0 * leapArc, 0, -38.0 * leapArc);
        this.leftElbowNode?.setLocalEulerAngles(32.0 * leapArc, 0, 0);
        this.rightArmNode?.setLocalEulerAngles(112.0 * leapArc, 0, 38.0 * leapArc);
        this.rightElbowNode?.setLocalEulerAngles(32.0 * leapArc, 0, 0);

        this.headNode?.setLocalEulerAngles(-18.0 * leapArc, 0, 0);
        this.torsoNode?.setLocalEulerAngles(-8.0 * leapArc, 0, 0);
        this.leftKneeNode?.setLocalEulerAngles(-48.0 * leapArc, 0, 0);
        this.rightKneeNode?.setLocalEulerAngles(-48.0 * leapArc, 0, 0);
        this.scarfTailNode?.setLocalEulerAngles(28.0 * leapArc, 0, 0);
      } else if (this.isIntroPanning && this.introPanTime < 0.85) {
        // Intro Phase 2: The 180° Spin Takeoff!
        const tB = (this.introPanTime - 0.42) / 0.43;
        const sSpin = tB * tB * (3.0 - 2.0 * tB);
        this.currentY = PlayerController.GROUND_Y;

        // Sprint takeoff crouch drive (knees flex backwards, elbows flex forward into sprint pump)
        this.leftLegNode?.setLocalEulerAngles(-28.0 * sSpin, 0, 0);
        this.leftKneeNode?.setLocalEulerAngles(-55.0 * sSpin, 0, 0);
        this.rightLegNode?.setLocalEulerAngles(22.0 * sSpin, 0, 0);
        this.rightKneeNode?.setLocalEulerAngles(-20.0 * sSpin, 0, 0);

        this.leftArmNode?.setLocalEulerAngles(35.0 * sSpin, 0, -18.0);
        this.leftElbowNode?.setLocalEulerAngles(60.0 * sSpin, 0, 0);
        this.rightArmNode?.setLocalEulerAngles(-45.0 * sSpin, 0, 18.0);
        this.rightElbowNode?.setLocalEulerAngles(60.0 * sSpin, 0, 0);

        this.headNode?.setLocalEulerAngles(4.0 * (1.0 - sSpin), 0, 0);
        this.torsoNode?.setLocalEulerAngles(8.0 * sSpin, 0, 0);
        this.scarfTailNode?.setLocalEulerAngles(-25.0 * sSpin, 15.0 * Math.sin(sSpin * Math.PI), 0);
      } else {
        // Neutral idle A-pose
        this.leftLegNode?.setLocalEulerAngles(0, 0, 0);
        this.rightLegNode?.setLocalEulerAngles(0, 0, 0);
        this.leftKneeNode?.setLocalEulerAngles(0, 0, 0);
        this.rightKneeNode?.setLocalEulerAngles(0, 0, 0);
        this.leftArmNode?.setLocalEulerAngles(0, 0, -18);
        this.rightArmNode?.setLocalEulerAngles(0, 0, 18);
        this.leftElbowNode?.setLocalEulerAngles(0, 0, 0);
        this.rightElbowNode?.setLocalEulerAngles(0, 0, 0);
        this.satchelNode?.setLocalEulerAngles(0, -8, 0);
        this.scarfTailNode?.setLocalEulerAngles(0, 0, 0);
        this.headNode?.setLocalEulerAngles(0, 0, 0);
        this.torsoNode?.setLocalEulerAngles(0, 0, 0);
      }
    }

    // Apply transform to player mesh (with dynamic forward sprint lean, skater bank, & multi-style rotations)
    const leanProgress = this.isIntroPanning ? Math.min(1.0, this.introPanTime / PlayerController.INTRO_PAN_DURATION) : (isRunning ? 1.0 : 0);
    const speedLean = 7.0 + (this.currentSpeed - 10.5) * 0.85; // Athletic 7° to 15° forward lean
    const forwardLean = this.isTeasing ? 3.0 : (isRunning && !this.isJumping && !this.isSliding && !this.isStumbling ? speedLean * leanProgress : (this.isStumbling ? -10.0 : 0));

    let entityPitch = forwardLean;
    let entityYaw = this.teaseYaw + cutYaw * 0.4;
    let entityRoll = bankAngle;

    // 1. Jump Multi-Style Pitch / Yaw Rotation
    if (this.isJumping) {
      const jumpProgress = Math.min(1.0, this.jumpElapsedTime / PlayerController.JUMP_DURATION);
      if (this.jumpVariant === 1) {
        // Style 1: Front flip somersault (full 360° forward pitch roll)
        entityPitch = -360.0 * jumpProgress;
      } else if (this.jumpVariant === 2) {
        // Style 2: Backward teasing jump (180° airborne spin-glance facing Lakhey)
        let jumpSpinYaw = 0;
        if (jumpProgress < 0.28) {
          const t = jumpProgress / 0.28;
          jumpSpinYaw = 180.0 * (t * t * (3.0 - 2.0 * t));
        } else if (jumpProgress < 0.70) {
          jumpSpinYaw = 180.0 + Math.sin(((jumpProgress - 0.28) / 0.42) * Math.PI) * 6.0;
        } else {
          const t = (jumpProgress - 0.70) / 0.30;
          jumpSpinYaw = 180.0 * (1.0 - (t * t * (3.0 - 2.0 * t)));
        }
        this.lastJumpSpinYaw = jumpSpinYaw;
        entityYaw = jumpSpinYaw;
      }
    }
    // 2. Slide Multi-Style Pitch Rotation
    else if (this.isSliding) {
      if (this.slideVariant === 1) {
        // Style 1: Rolling slide / parkour dive roll (full 360° pitch roll along ground)
        const slideProg = Math.min(1.0, this.slideElapsedTime / PlayerController.SLIDE_DURATION);
        entityPitch = -360.0 * slideProg;
      }
    }

    // 3. Dodge Multi-Style Barrel Hop Roll & 360° Spin Quick-Step
    if (this.isDodgeActive && !this.isJumping && !this.isSliding && !this.isTeasing) {
      const dodgeProg = 1.0 - (this.dodgeTimer / this.DODGE_DURATION);
      if (this.dodgeVariant === 1) {
        // Style 1: Lateral aerial barrel roll into target lane
        const hopRoll = this.dodgeDirection * Math.sin(dodgeProg * Math.PI) * 28.0;
        entityRoll += hopRoll;
      } else if (this.dodgeVariant === 2) {
        // Style 2: 360° trickster pirouette spin step
        const s = dodgeProg * dodgeProg * (3.0 - 2.0 * dodgeProg);
        entityYaw += this.dodgeDirection * s * 360.0;
      }
    }

    // Unwind any flip/spin left over from a jump that was slammed into a slide
    if (this.slamTimer > 0) {
      const remaining = this.slamTimer / PlayerController.SLAM_DURATION;
      entityPitch += this.slamPitch * remaining;
      entityYaw += this.slamYaw * remaining;
    }

    // Edge bump: brief knock toward the blocked side, then back (visual only; hitbox unchanged)
    let bumpOffsetX = 0;
    if (this.edgeBumpTimer > 0) {
      this.edgeBumpTimer = Math.max(0, this.edgeBumpTimer - dt);
      const p = 1.0 - this.edgeBumpTimer / PlayerController.EDGE_BUMP_DURATION;
      const knock = Math.sin(Math.min(1.0, p * 3.0) * Math.PI * 0.5) * (1.0 - p) * (1.0 - p);
      bumpOffsetX = this.edgeBumpDir * 0.55 * knock;
      entityRoll += -this.edgeBumpDir * 24.0 * knock;
    }

    // Dive roll: rotate around the tucked body centre so the body rolls above the road
    let pivotX = 0;
    let pivotY = 0;
    let pivotZ = 0;
    if (this.isSliding && this.slideVariant === 1) {
      const h = PlayerController.DIVE_ROLL_PIVOT;
      this.pivotQuat.setFromEulerAngles(entityPitch, entityYaw, entityRoll);
      this.pivotVec.set(0, h, 0);
      this.pivotQuat.transformVector(this.pivotVec, this.pivotVec);
      pivotX = -this.pivotVec.x;
      pivotY = h - this.pivotVec.y;
      pivotZ = -this.pivotVec.z;
    }

    this.entity.setPosition(this.currentX + bumpOffsetX + pivotX, this.currentY + pivotY, this.currentZ + pivotZ);
    this.entity.setEulerAngles(entityPitch, entityYaw, entityRoll);

    // Rotate the shield aura ring
    if (this.isShieldActive && this.shieldRingEntity) {
      this.shieldRingEntity.rotate(24 * dt, 130 * dt, 18 * dt);
    }

    // Apply transform to ground shadow
    // Shadow shrinks slightly as player gets higher to provide altitude depth cue
    const altitude = this.currentY - PlayerController.GROUND_Y;
    const shadowScale = Math.max(0.4, 0.8 - altitude * 0.2);
    this.shadowEntity.setPosition(this.currentX, 0.01, this.currentZ);
    this.shadowEntity.setLocalScale(shadowScale, 1, shadowScale);

    // 5. Camera positioning & dynamic speed-scaled FOV
    let shakeOffsetX = 0;
    let shakeOffsetY = 0;
    if (this.cameraShakeTime > 0) {
      this.cameraShakeTime -= dt;
      const progress = Math.max(0, this.cameraShakeTime / this.cameraShakeDuration);
      const intensity = this.cameraShakeMagnitude * progress;
      shakeOffsetX = (Math.random() * 2 - 1) * intensity;
      shakeOffsetY = (Math.random() * 2 - 1) * intensity;
    }

    if (this.isReadyStandoff) {
      this.frameStandoff();
    } else if (this.isIntroPanning && this.introPanTime < this.introCameraDuration) {
      // Exhilarating cinematic camera swoop and roll:
      // Orbiting from facing Lakhey around the side into trailing behind Tuku's shoulders
      const panProgress = Math.min(1.0, this.introPanTime / this.introCameraDuration);
      const s = panProgress * panProgress * (3.0 - 2.0 * panProgress);

      // Wide orbit arc sweeping smoothly along the right flank
      const arcBulgeX = Math.sin(s * Math.PI) * 1.65;
      const arcBulgeY = Math.sin(s * Math.PI) * 0.45;

      const startCamX = this.standoffCameraPosition.x;
      const endCamX = this.currentX * (this.raceView ? 0.15 : 0.35) + shakeOffsetX;
      const camX = (startCamX + (endCamX - startCamX) * s) + arcBulgeX;

      const startCamY = this.standoffCameraPosition.y;
      const endCamY = (this.raceView ? 4.8 : 4.2) + shakeOffsetY;
      const camY = (startCamY + (endCamY - startCamY) * s) + arcBulgeY;

      const startCamRelZ = this.standoffCameraPosition.z;
      const endCamRelZ = this.raceView ? 9.8 : 6.6;
      const camZ = this.currentZ + (startCamRelZ + (endCamRelZ - startCamRelZ) * s);

      this.cameraEntity.setPosition(camX, camY, camZ);

      // LookAt target smoothly tracks from Lakhey's mask down to Tuku's sprinting back
      const startLookX = this.standoffLookTarget.x;
      const endLookX = this.currentX * 0.2;
      const lookX = startLookX + (endLookX - startLookX) * s;

      const startLookY = this.standoffLookTarget.y;
      const endLookY = 0.8;
      const lookY = startLookY + (endLookY - startLookY) * s;

      const startLookRelZ = this.standoffLookTarget.z;
      const endLookRelZ = -4.5;
      const lookZ = this.currentZ + (startLookRelZ + (endLookRelZ - startLookRelZ) * s);

      this.cameraEntity.lookAt(new Vec3(lookX, lookY, lookZ));

      // Dynamic Camera Roll (Dutch tilt banking into the curve)
      // Rolls up to 5.5° during the mid-swoop, smoothly leveling off upright as chase begins
      const rollAngle = Math.sin(s * Math.PI) * 5.5;
      this.cameraEntity.rotateLocal(0, 0, rollAngle);

      if (this.cameraEntity.camera) {
        this.cameraEntity.camera.fov = 42.0 + ((this.raceView ? 62 : 56) - 42.0) * s;
      }
    } else {
      // Standard sprint chase trailing camera
      const camSwayX = isRunning && !this.isJumping ? Math.sin(this.strideTime) * 0.035 : 0;
      const camSwayY = isRunning && !this.isJumping ? Math.abs(Math.cos(this.strideTime)) * 0.025 : 0;
      // Ease the slide camera dip in/out (~200 ms) instead of a one-frame 0.42 m pop
      const slideCamTarget = this.isSliding ? -0.42 : 0;
      this.slideCamOffset += (slideCamTarget - this.slideCamOffset) * (1.0 - Math.exp(-15.0 * dt));

      // C-01 close-chase framing + C-12 outer-lane stumble camera follow bias
      const trackingFactor = this.raceView ? 0.15 : (0.35 + 0.25 * this.chaseProximity);
      const bumpCamBias = this.raceView ? 0 : bumpOffsetX * 0.30;
      const proximityLift = this.raceView ? 0 : 2.2 * this.chaseProximity;
      const cameraTargetX = this.currentX * trackingFactor + bumpCamBias + shakeOffsetX + camSwayX;
      const cameraTargetY = (this.raceView ? 4.8 : 4.2) + proximityLift + shakeOffsetY + camSwayY + this.slideCamOffset;
      const cameraTargetZ = this.currentZ + (this.raceView ? 9.8 : 6.6);

      this.cameraEntity.setPosition(cameraTargetX, cameraTargetY, cameraTargetZ);
      // Camera looks forward along track with excellent lane visibility and guardian framing
      const lookTargetX = this.currentX * (this.raceView ? 0.2 : (0.2 + 0.5 * this.chaseProximity)) + bumpCamBias;
      const lookTargetY = this.raceView ? 0.8 : (0.8 - 0.4 * this.chaseProximity);
      const lookTargetZ = this.currentZ - 4.5;
      this.lookTarget.set(lookTargetX, lookTargetY, lookTargetZ);
      this.cameraEntity.lookAt(this.lookTarget);

      // Dynamic speed-scaled FOV: expands from 56° to 63° to simulate speed rush
      if (this.cameraEntity.camera) {
        const speedRatio = Math.min(1.0, Math.max(0, (this.currentSpeed - 10.5) / 5.5));
        // 56° → 63° over the early ramp, then up to 67° at the late-run top speed
        const lateRatio = Math.min(1.0, Math.max(0, (this.currentSpeed - EARLY_TOP_SPEED) / (MAX_RUN_SPEED - EARLY_TOP_SPEED)));
        const targetFov = 56.0 + speedRatio * 7.0 + lateRatio * 4.0 + (this.raceView ? 6 : 0);
        this.cameraEntity.camera.fov = targetFov;
      }
    }
  }

  public onFootstep(cb: () => void): void {
    this.onFootstepCb = cb;
  }

  public onLanding(cb: (x: number, y: number, z: number) => void): void {
    this.onLandingCb = cb;
  }

  public onDodge(cb: (dir: number, variant: DodgeStyle) => void): void {
    this.onDodgeCb = cb;
  }

  public flashCollision(): void {
    if (this.isTeasing) this.cancelTease();
    this.collisionFlashTimer = 0.35;
    this.isStumbling = true;
    this.triggerCameraShake(0.28, 0.3);
    this.setDamageFlash(true);
  }

  private cachedBounds: BoundingBox3D = {
    minX: 0,
    maxX: 0,
    minY: 0,
    maxY: 0,
    minZ: 0,
    maxZ: 0,
  };

  private cachedTelemetry: PlayerTelemetry = {
    lane: 0,
    targetLane: 0,
    x: 0,
    y: PlayerController.GROUND_Y,
    z: 0,
    isJumping: false,
    isSliding: false,
    isTeasing: false,
    jumpVariant: 0,
    slideVariant: 0,
    dodgeVariant: 0,
    distance: 0,
    coins: 0,
    bounds: { minX: 0, maxX: 0, minY: 0, maxY: 0, minZ: 0, maxZ: 0 },
  };

  public getBounds(): BoundingBox3D {
    this.cachedBounds.minX = this.currentX - 0.35;
    this.cachedBounds.maxX = this.currentX + 0.35;
    if (this.isSliding) {
      this.cachedBounds.minY = 0.0;
      this.cachedBounds.maxY = 0.38; // Crouch slide low profile
      this.cachedBounds.minZ = this.currentZ - 0.55;
      this.cachedBounds.maxZ = this.currentZ + 0.55;
    } else {
      this.cachedBounds.minY = this.currentY - 0.5;
      this.cachedBounds.maxY = this.currentY + 0.5;
      this.cachedBounds.minZ = this.currentZ - 0.3;
      this.cachedBounds.maxZ = this.currentZ + 0.3;
    }
    return this.cachedBounds;
  }

  public isPlayerSliding(): boolean {
    return this.isSliding;
  }

  public triggerCaughtSequence(): void {
    if (this.isTeasing) this.cancelTease();
    this.isCaughtSequence = true;
    this.caughtProgress = 0;
    this.isStumbling = false;
    this.isJumping = false;
    this.isSliding = false;
  }

  public isCaught(): boolean {
    return this.isCaughtSequence;
  }

  // T061 (D-019): a Pulu Kisi hit flings Tuku clear in a cartoon arc; he lands sitting, dazed but fine.
  private flyDir: -1 | 1 = 1;
  private flyStartX = 0;
  private flyStartZ = 0;
  private flyCamStart = new Vec3();
  private puluClashStyle: PuluClashStyle = 'FLY_SIDE';

  public triggerFlyAway(dir: -1 | 1, style: PuluClashStyle = 'FLY_SIDE'): void {
    this.triggerCaughtSequence();
    this.flyDir = dir;
    this.puluClashStyle = style;
    this.flyStartX = this.currentX;
    this.flyStartZ = this.currentZ;
    this.flyCamStart.copy(this.cameraEntity.getPosition());
  }

  public triggerRiverSweep(dir: -1 | 1): void {
    this.triggerCaughtSequence();
    this.flyDir = dir;
    this.flyStartX = this.currentX;
    this.flyStartZ = this.currentZ;
    this.flyCamStart.copy(this.cameraEntity.getPosition());
  }

  /** Progress 0..1 when the mountain river current sweeps Tuku downstream across the rapid channel. */
  public updateSweptByRiver(progress: number): void {
    this.caughtProgress = progress;
    this.currentSpeed = 0;
    const dir = this.flyDir;
    const sweepEase = Math.pow(Math.min(1, progress), 0.78);
    this.currentX = this.flyStartX + dir * 5.8 * sweepEase;
    this.currentZ = this.flyStartZ - 1.4 * Math.sin(sweepEase * Math.PI * 0.5);
    this.currentY = PlayerController.GROUND_Y - 0.42 * Math.sin(Math.min(1, progress * 1.4) * Math.PI * 0.5) + Math.abs(Math.sin(progress * Math.PI * 4)) * 0.14;
    this.entity.setPosition(this.currentX, this.currentY, this.currentZ);
    this.entity.setEulerAngles(-24 + Math.sin(progress * 18) * 14, 180 + dir * (65 + progress * 220), Math.cos(progress * 14) * 28);
    this.shadowEntity.setPosition(this.currentX, 0.01, this.currentZ);
    this.shadowEntity.setLocalScale(0.5, 1, 0.5);
    if (this.modelRoot) {
      const flail = Math.sin(progress * 32) * 32;
      this.leftArmNode?.setLocalEulerAngles(-135 + flail, 0, -45);
      this.rightArmNode?.setLocalEulerAngles(-135 - flail, 0, 45);
      this.leftLegNode?.setLocalEulerAngles(40 + flail * 0.6, 0, 14);
      this.rightLegNode?.setLocalEulerAngles(25 - flail * 0.6, 0, -14);
    }
    const c = Math.min(1, progress / 0.65);
    const s = c * c * (3 - 2 * c);
    this.cameraEntity.setPosition(
      this.flyCamStart.x + dir * 2.2 * s,
      this.flyCamStart.y + (3.2 - this.flyCamStart.y) * s,
      this.flyCamStart.z + 1.2 * s
    );
    this.cameraEntity.lookAt(new Vec3(this.currentX * 0.7, Math.max(0.4, this.currentY), this.currentZ));
  }

  /**
   * Progress 0..1 over the Pulu Kisi clash sequence (supports 4 distinct comic choreography styles):
   * - FLY_SIDE: cartwheel flung clear to street curb, sitting dazed.
   * - STAND_STUN_CATCH: stands wobbling dizzy in-place while Lakhey sprints up & scoops aloft.
   * - LAUNCH_UP_CATCH: skyward 720-degree trunk toss ending straight into Lakhey's joyful arms.
   * - BARREL_ROLL_CATCH: tucked forward bowling roll along flagstones before Lakhey hoists aloft.
   */
  public updatePuluClash(dt: number, progress: number, guardianX: number): void {
    const style = this.puluClashStyle;
    if (style === 'FLY_SIDE') {
      this.updateFlyAway(progress);
      return;
    }

    if (style === 'STAND_STUN_CATCH') {
      const stunEnd = 0.36;
      if (progress < stunEnd) {
        const p = progress / stunEnd;
        this.caughtProgress = progress;
        this.currentSpeed = 0;
        this.currentX = this.flyStartX + this.flyDir * 0.55 * p;
        this.currentZ = this.flyStartZ - 0.55 * p;
        this.currentY = PlayerController.GROUND_Y + Math.abs(Math.sin(p * Math.PI * 2)) * 0.04;
        const swayZ = Math.sin(p * Math.PI * 5) * 14;
        const wobbleYaw = Math.sin(p * Math.PI * 4) * 22;
        this.entity.setPosition(this.currentX, this.currentY, this.currentZ);
        this.entity.setEulerAngles(0, wobbleYaw, swayZ);
        this.shadowEntity.setPosition(this.currentX, 0.01, this.currentZ);
        if (this.modelRoot) {
          this.headNode?.setLocalEulerAngles(-14, Math.sin(p * 24) * 26, Math.cos(p * 18) * 14);
          this.torsoNode?.setLocalEulerAngles(-6, wobbleYaw * 0.5, swayZ * 0.7);
          this.leftArmNode?.setLocalEulerAngles(-35, 0, -55);
          this.rightArmNode?.setLocalEulerAngles(-35, 0, 55);
          this.leftElbowNode?.setLocalEulerAngles(25, 0, 0);
          this.rightElbowNode?.setLocalEulerAngles(25, 0, 0);
          this.leftLegNode?.setLocalEulerAngles(14, 0, 8);
          this.rightLegNode?.setLocalEulerAngles(-14, 0, -8);
          this.leftKneeNode?.setLocalEulerAngles(-18, 0, 0);
          this.rightKneeNode?.setLocalEulerAngles(-18, 0, 0);
        }
        const s = p * p * (3 - 2 * p);
        const camX = this.flyCamStart.x + (this.currentX + this.flyDir * 2.8 - this.flyCamStart.x) * s;
        this.cameraEntity.setPosition(
          Math.max(-3.0, Math.min(3.0, camX)),
          this.flyCamStart.y + (2.15 - this.flyCamStart.y) * s,
          this.flyCamStart.z + (this.currentZ + 2.2 - this.flyCamStart.z) * s
        );
        this.cameraEntity.lookAt(new Vec3(this.currentX, 1.10, this.currentZ));
        return;
      }
      this.updateCaught(dt, (progress - stunEnd) / (1 - stunEnd), guardianX);
      return;
    }

    if (style === 'LAUNCH_UP_CATCH') {
      const airEnd = 0.52;
      if (progress < airEnd) {
        const p = progress / airEnd;
        this.caughtProgress = progress;
        this.currentSpeed = 0;
        this.currentX = this.flyStartX + this.flyDir * 0.55 * Math.sin(p * Math.PI);
        this.currentZ = this.flyStartZ + 1.2 * p;
        this.currentY = PlayerController.GROUND_Y + Math.sin(p * Math.PI) * 3.1;
        this.entity.setPosition(this.currentX, this.currentY, this.currentZ);
        this.entity.setEulerAngles(360 * p, 720 * p, -this.flyDir * 120 * p);
        this.shadowEntity.setPosition(this.currentX, 0.01, this.currentZ);
        const sScale = Math.max(0.25, 0.85 - (this.currentY - PlayerController.GROUND_Y) * 0.18);
        this.shadowEntity.setLocalScale(sScale, 1, sScale);
        if (this.modelRoot) {
          const wave = Math.sin(p * 28) * 26;
          this.leftArmNode?.setLocalEulerAngles(-155 + wave, 0, -35);
          this.rightArmNode?.setLocalEulerAngles(-155 - wave, 0, 35);
          this.leftLegNode?.setLocalEulerAngles(25 + wave, 0, 14);
          this.rightLegNode?.setLocalEulerAngles(-20 - wave, 0, -14);
          this.scarfTailNode?.setLocalEulerAngles(Math.sin(p * 24) * 28, 0, 0);
        }
        const s = Math.sin(p * Math.PI * 0.5);
        const camX = this.flyCamStart.x + (this.currentX + this.flyDir * 3.1 - this.flyCamStart.x) * s;
        this.cameraEntity.setPosition(
          Math.max(-3.0, Math.min(3.0, camX)),
          this.flyCamStart.y + (2.4 - this.flyCamStart.y) * s,
          this.flyCamStart.z + (this.currentZ + 2.6 - this.flyCamStart.z) * s
        );
        this.cameraEntity.lookAt(new Vec3(this.currentX, Math.max(1.0, this.currentY * 0.72 + 0.45), this.currentZ));
        return;
      }
      this.updateCaught(dt, (progress - airEnd) / (1 - airEnd), guardianX);
      return;
    }

    // BARREL_ROLL_CATCH: angled bowling arc & same-side forward camera so Lakhey never eclipses Tuku
    const rollEnd = 0.46;
    if (progress < rollEnd) {
      const p = progress / rollEnd;
      this.caughtProgress = progress;
      this.currentSpeed = 0;
      this.currentX = this.flyStartX + this.flyDir * 0.85 * Math.sin(p * Math.PI * 0.72);
      this.currentZ = this.flyStartZ + 2.2 * p;
      const bounce = Math.abs(Math.sin(p * Math.PI * 2.0)) * 0.65;
      this.currentY = PlayerController.GROUND_Y + bounce;
      this.entity.setPosition(this.currentX, this.currentY, this.currentZ);
      this.entity.setEulerAngles(-720 * p, 0, this.flyDir * 24 * p);
      this.shadowEntity.setPosition(this.currentX, 0.01, this.currentZ);
      if (this.modelRoot) {
        this.torsoNode?.setLocalEulerAngles(35, 0, 0);
        this.leftLegNode?.setLocalEulerAngles(75, 0, 0);
        this.rightLegNode?.setLocalEulerAngles(75, 0, 0);
        this.leftKneeNode?.setLocalEulerAngles(-95, 0, 0);
        this.rightKneeNode?.setLocalEulerAngles(-95, 0, 0);
      }
      const s = p * p * (3 - 2 * p);
      const camX = this.flyCamStart.x + (this.currentX + this.flyDir * 3.0 - this.flyCamStart.x) * s;
      this.cameraEntity.setPosition(
        Math.max(-3.0, Math.min(3.0, camX)),
        this.flyCamStart.y + (1.95 - this.flyCamStart.y) * s,
        this.flyCamStart.z + (this.currentZ + 1.8 - this.flyCamStart.z) * s
      );
      this.cameraEntity.lookAt(new Vec3(this.currentX, Math.max(0.8, this.currentY), this.currentZ));
      return;
    }
    this.updateCaught(dt, (progress - rollEnd) / (1 - rollEnd), guardianX);
  }

  /** Progress 0..1 over the end-of-run sequence. */
  public updateFlyAway(progress: number): void {
    this.caughtProgress = progress;
    this.currentSpeed = 0;
    const FLIGHT = 0.55; // share of the sequence spent in the air
    const dir = this.flyDir;
    const landingX = dir * 2.6;
    let pitch = 0, yaw = 0, roll = 0;
    if (progress < FLIGHT) {
      const p = progress / FLIGHT;
      this.currentX = this.flyStartX + (landingX - this.flyStartX) * p;
      this.currentZ = this.flyStartZ + 2.6 * p; // knocked back the way he came
      this.currentY = PlayerController.GROUND_Y + Math.sin(p * Math.PI) * 3.0 - 0.15 * p;
      roll = -dir * 540 * p; // tumbling cartwheel
      pitch = -160 * p;
    } else {
      const p = (progress - FLIGHT) / (1 - FLIGHT);
      this.currentX = landingX;
      this.currentZ = this.flyStartZ + 2.6;
      // Bounce once, then sit on the street (hips ~0.1 m above the ground, legs out in front)
      this.currentY = PlayerController.GROUND_Y - 0.58 + Math.max(0, Math.sin(Math.min(1, p * 3) * Math.PI)) * 0.3;
      yaw = 180 - dir * 30; // sits facing the camera side
      roll = Math.sin(p * 18) * 4 * (1 - p); // dizzy wobble
    }
    this.entity.setPosition(this.currentX, this.currentY, this.currentZ);
    this.entity.setEulerAngles(pitch, yaw, roll);
    this.shadowEntity.setPosition(this.currentX, 0.01, this.currentZ);
    const shadowScale = Math.max(0.3, 0.8 - (this.currentY - PlayerController.GROUND_Y) * 0.2);
    this.shadowEntity.setLocalScale(shadowScale, 1, shadowScale);

    if (this.modelRoot) {
      if (progress < FLIGHT) {
        // Starfish flail in the air
        const flail = Math.sin(progress * 40) * 18;
        this.leftArmNode?.setLocalEulerAngles(-150 + flail, 0, -40);
        this.rightArmNode?.setLocalEulerAngles(-150 - flail, 0, 40);
        this.leftElbowNode?.setLocalEulerAngles(10, 0, 0);
        this.rightElbowNode?.setLocalEulerAngles(10, 0, 0);
        this.leftLegNode?.setLocalEulerAngles(20 + flail, 0, 18);
        this.rightLegNode?.setLocalEulerAngles(-10 - flail, 0, -18);
        this.leftKneeNode?.setLocalEulerAngles(-30, 0, 0);
        this.rightKneeNode?.setLocalEulerAngles(-40, 0, 0);
        this.headNode?.setLocalEulerAngles(-10, 0, 0);
        this.torsoNode?.setLocalEulerAngles(0, 0, 0);
      } else {
        // Sitting on the street, legs out, propped on hands, head wobbling ("whoa…")
        const p = (progress - FLIGHT) / (1 - FLIGHT);
        this.leftLegNode?.setLocalEulerAngles(80, 0, 10);
        this.rightLegNode?.setLocalEulerAngles(75, 0, -10);
        this.leftKneeNode?.setLocalEulerAngles(-15, 0, 0);
        this.rightKneeNode?.setLocalEulerAngles(-25, 0, 0);
        this.leftArmNode?.setLocalEulerAngles(-25, 0, -30);
        this.rightArmNode?.setLocalEulerAngles(-25, 0, 30);
        this.leftElbowNode?.setLocalEulerAngles(0, 0, 0);
        this.rightElbowNode?.setLocalEulerAngles(0, 0, 0);
        this.torsoNode?.setLocalEulerAngles(-12, 0, 0);
        this.headNode?.setLocalEulerAngles(-6, Math.sin(p * 14) * 18, Math.sin(p * 9) * 10);
      }
      this.scarfTailNode?.setLocalEulerAngles(Math.sin(progress * 30) * 25, 0, 0);
      this.satchelNode?.setLocalEulerAngles(Math.sin(progress * 25) * 20, -8, 0);
    }

    // Camera pans to follow the flight and settles beside where Tuku lands
    const c = Math.min(1, progress / 0.6);
    const s = c * c * (3 - 2 * c);
    const endX = landingX - dir * 3.6;
    const endY = 2.4;
    const endZ = this.flyStartZ + 2.6 + 4.4;
    this.cameraEntity.setPosition(
      this.flyCamStart.x + (endX - this.flyCamStart.x) * s,
      this.flyCamStart.y + (endY - this.flyCamStart.y) * s,
      this.flyCamStart.z + (endZ - this.flyCamStart.z) * s);
    this.cameraEntity.lookAt(new Vec3(this.currentX, Math.max(0.8, this.currentY * 0.8 + 0.3), this.currentZ));
  }

  public getCaughtProgress(): number {
    return this.caughtProgress;
  }


  /**
   * Cinematic Friendly Caught Sequence Update
   * Progress runs from 0.0 to 1.0. Tuku is scooped into the air, turns toward Lakhey,
   * kicks feet playfully, and camera sweeps around for a celebratory 3/4 hero view.
   */
  public updateCaught(dt: number, progress: number, guardianX: number): void {
    this.caughtProgress = progress;

    // 1. Decelerate forward momentum gently
    this.currentSpeed = Math.max(0, this.currentSpeed - dt * 25.0);
    this.currentZ += this.currentSpeed * dt;
    this.totalDistance += this.currentSpeed * dt;

    // 2. Lateral alignment with guardian (C-04: dt-independent exponential decay)
    this.currentX += (guardianX - this.currentX) * (1.0 - Math.exp(-8.0 * dt));

    // 3. Vertical Lift (carried aloft into Lakhey's arms!)
    // Phase 1 (0.0 -> 0.35): Lift from GROUND_Y (0.5m) to chest height (1.45m)
    // Phase 2 (0.35 -> 0.75): Hoisted high in celebratory arc (1.58m)
    // Phase 3 (0.75 -> 1.0): Settled securely into Lakhey's carry posture (1.46m)
    if (progress < 0.35) {
      const p1 = progress / 0.35;
      const easeLift = p1 * p1 * (3.0 - 2.0 * p1);
      this.currentY = PlayerController.GROUND_Y + easeLift * 0.95;
    } else if (progress < 0.75) {
      const p2 = (progress - 0.35) / 0.40;
      this.currentY = 1.45 + Math.sin(p2 * Math.PI) * 0.16;
    } else {
      this.currentY = 1.46;
    }

    // 4. Yaw Turn: Tuku spins smoothly ~135° to face Lakhey & camera during scoop
    const spinProgress = Math.min(1.0, progress / 0.35);
    const easeSpin = spinProgress * spinProgress * (3.0 - 2.0 * spinProgress);
    const currentYaw = 135.0 * easeSpin;
    this.entity.setEulerAngles(0, currentYaw, 0);
    this.entity.setPosition(this.currentX, this.currentY, this.currentZ);

    // 5. Ground shadow scales down as Tuku is lifted into the air
    const shadowScale = Math.max(0.35, 0.8 - (this.currentY - PlayerController.GROUND_Y) * 0.4);
    this.shadowEntity.setPosition(this.currentX, 0.01, this.currentZ);
    this.shadowEntity.setLocalScale(shadowScale, 1, shadowScale);

    // 6. Expressive Joint Articulation on Tuku's Procedural 3D Rig
    if (this.modelRoot) {
      // Head: Looks up playfully towards Lakhey's mask with a grin/nod
      this.headNode?.setLocalEulerAngles(-18.0, 0, 0);

      // Arms: Raised in playful surrender / celebration ("You got me!")
      this.leftArmNode?.setLocalEulerAngles(-52.0, 0, -32.0);
      this.leftElbowNode?.setLocalEulerAngles(55.0, 0, 0);

      this.rightArmNode?.setLocalEulerAngles(-52.0, 0, 32.0);
      this.rightElbowNode?.setLocalEulerAngles(55.0, 0, 0);

      // Legs: Dangle in mid-air and kick playfully with alternating rhythm (knees flexed backwards)
      const legKick = Math.sin(progress * 14.0) * 16.0;
      this.leftLegNode?.setLocalEulerAngles(22.0 + legKick, 0, 4);
      this.rightLegNode?.setLocalEulerAngles(22.0 - legKick, 0, -4);
      this.leftKneeNode?.setLocalEulerAngles(-(48.0 + Math.abs(legKick)), 0, 0);
      this.rightKneeNode?.setLocalEulerAngles(-(48.0 + Math.abs(-legKick)), 0, 0);

      // Satchel & scarf tail react to upward lift
      this.satchelNode?.setLocalEulerAngles(14.0, -10.0, 0);
      this.scarfTailNode?.setLocalEulerAngles(18.0 + Math.sin(progress * 8.0) * 8.0, 0, 0);
      this.torsoNode?.setLocalEulerAngles(-8.0, 0, 0);
    }

    // 7. Dynamic Cinematic Hero Camera Sweep (C-02)
    // Sweeps from behind-back chase position around to front/side 3/4 low angle.
    // Radius widened with outward arc bulge to stay >= 0.6m clear of all Lakhey mesh AABBs.
    const camP = Math.min(1.0, progress / 0.82);
    const camS = camP * camP * (3.0 - 2.0 * camP); // Smoothstep

    const startCamX = this.currentX * 0.35;
    const endCamX = this.currentX + 3.8;
    const arcBulgeX = Math.sin(camP * Math.PI) * 1.5;
    const camX = startCamX + (endCamX - startCamX) * camS + arcBulgeX;

    const startCamY = 4.2;
    const endCamY = 2.3;
    const arcBulgeY = Math.sin(camP * Math.PI) * 0.35;
    const camY = startCamY + (endCamY - startCamY) * camS + arcBulgeY;

    const startCamZ = this.currentZ + 6.6;
    const endCamZ = this.currentZ - 4.0;
    const camZ = startCamZ + (endCamZ - startCamZ) * camS;

    this.cameraEntity.setPosition(camX, camY, camZ);
    this.cameraEntity.lookAt(new Vec3(this.currentX, 1.35, this.currentZ));

    if (this.cameraEntity.camera) {
      this.cameraEntity.camera.fov = 54.0;
    }
  }

  public reset(): void {
    this.currentLane = 0;
    this.targetLane = 0;
    this.allowedLaneLock = null;
    this.currentX = 0.45;
    this.currentY = PlayerController.GROUND_Y;
    this.currentZ = 0;
    this.currentSpeed = PlayerController.BASE_RUN_SPEED;
    this.lateralVelocity = 0;
    this.currentBankAngle = 0;
    this.isJumping = false;
    this.isSliding = false;
    this.isStumbling = false;
    this.isCaughtSequence = false;
    this.caughtProgress = 0;
    this.jumpElapsedTime = 0;
    this.jumpBufferTimer = 0;
    this.slideElapsedTime = 0;
    this.totalDistance = 0;
    this.collisionFlashTimer = 0;
    this.cameraShakeTime = 0;
    this.cameraShakeMagnitude = 0;
    this.applyOutfitTheme(this.currentSkinId);

    this.isReadyStandoff = true;
    this.isIntroPanning = false;
    this.introPanTime = 0;
    this.idleTime = 0;
    this.landingCompressionTimer = 0;
    this.slamTimer = 0;
    this.slamHeight = 0;
    this.slamPitch = 0;
    this.slamYaw = 0;
    this.slideCamOffset = 0;
    this.spectateCamX = 0;
    this.chaseProximity = 0;
    this.edgeBumpTimer = 0;
    this.lookBackTimer = 0;
    this.lookBackCooldown = 0;
    this.cheerTimer = 0;
    this.isDodgeActive = false;
    this.dodgeTimer = 0;
    this.isTeasing = false;
    this.teaseTime = 0;
    this.teaseYaw = 160.0;
    this.setShieldActive(false);

    this.entity.setPosition(this.currentX, PlayerController.GROUND_Y, 0);
    this.entity.setEulerAngles(0, this.teaseYaw, 0);
    this.shadowEntity.setPosition(this.currentX, 0.01, 0);
    this.shadowEntity.setLocalScale(0.8, 1, 0.8);

    // Expressive festival ready teasing standoff pose: Tuku faces Lakhey and playfully waves
    this.rightArmNode?.setLocalEulerAngles(96.0, 0, 38.0);
    this.rightElbowNode?.setLocalEulerAngles(58.0, 0, 0);
    this.leftArmNode?.setLocalEulerAngles(16.0, 0, -24.0);
    this.leftElbowNode?.setLocalEulerAngles(68.0, 0, 0);
    this.torsoNode?.setLocalEulerAngles(0, 0, -4.0);
    this.headNode?.setLocalPosition(0, this.headRestY, 0);
    this.headNode?.setLocalEulerAngles(-4.0, -12.0, 8.0);
    this.leftLegNode?.setLocalEulerAngles(12.0, -4.0, 6.0);
    this.leftKneeNode?.setLocalEulerAngles(-18.0, 0, 0);
    this.rightLegNode?.setLocalEulerAngles(-8.0, 4.0, -6.0);
    this.rightKneeNode?.setLocalEulerAngles(-22.0, 0, 0);
    this.satchelNode?.setLocalEulerAngles(6.0, -10.0, 0);
    this.scarfTailNode?.setLocalEulerAngles(-14.0, 0, 0);

    this.frameStandoff();
  }

  public getTelemetry(): PlayerTelemetry {
    const t = this.cachedTelemetry;
    t.lane = this.currentLane;
    t.targetLane = this.targetLane;
    t.x = this.currentX;
    t.y = this.currentY;
    t.z = this.currentZ;
    t.isJumping = this.isJumping;
    t.isSliding = this.isSliding;
    t.isTeasing = this.isTeasing;
    t.jumpVariant = this.jumpVariant;
    t.slideVariant = this.slideVariant;
    t.dodgeVariant = this.dodgeVariant;
    t.distance = this.totalDistance;
    const b = this.getBounds();
    t.bounds = b;
    return t;
  }

  public getX(): number {
    return this.currentX;
  }

  public getY(): number {
    return this.currentY;
  }

  public getZ(): number {
    return this.currentZ;
  }

  public teleportZ(z: number): void {
    this.currentZ = z;
    this.totalDistance = Math.max(0, -z);
    this.isIntroPanning = false;
    this.isReadyStandoff = false;
    this.entity.setPosition(this.currentX, this.currentY, this.currentZ);
    this.cameraEntity.setPosition(this.currentX * 0.45, 2.75, this.currentZ + 6.6);
  }

  public setShieldActive(active: boolean): void {
    this.isShieldActive = active;
    this.updateShieldAura(-1);
  }

  public updateShieldAura(warningElapsed: number): void {
    if (this.shieldRingEntity) {
      // Keep the aura visible for most of each 400 ms cycle.
      const flickerOff = this.shakeScale > 0 && !this.idleMotion.matches &&
        warningElapsed >= 0 && warningElapsed % 0.4 >= 0.28;
      this.shieldRingEntity.enabled = this.isShieldActive && !flickerOff;
    }
  }

  private visitTukuMaterials(fn: (mat: StandardMaterial) => void): void {
    const visited = new Set<StandardMaterial>();
    const visit = (mat: StandardMaterial | undefined | null) => {
      if (!mat || visited.has(mat)) return;
      visited.add(mat);
      fn(mat);
    };

    if (this.modelRoot) {
      for (const r of this.modelRoot.findComponents('render')) {
        const mis = (r as any).meshInstances as Array<{ material?: StandardMaterial; _isAnimeOutline?: boolean }> | undefined;
        if (!mis) continue;
        for (const mi of mis) {
          if (!mi._isAnimeOutline) visit(mi.material);
        }
      }
    }

    const batches = (this.appRef?.batcher as any)?._batchList as Array<{ batchGroupId: number; meshInstance?: { material?: StandardMaterial; _isAnimeOutline?: boolean } }> | undefined;
    if (batches && this.tukuBatchId !== undefined) {
      for (const batch of batches) {
        if (batch.batchGroupId === this.tukuBatchId && !batch.meshInstance?._isAnimeOutline) {
          visit(batch.meshInstance?.material);
        }
      }
    }
  }

  private static readonly DAMAGE_FLASH_OUTFIT_MATS = new Set([
    'Mat_TealJacket',
    'Mat_CreamShirt',
    'Mat_MaroonScarf',
    'Mat_CharcoalPants',
    'Mat_CharcoalBag',
    'Mat_CreamSole',
    'Mat_MarigoldAccent',
  ]);

  /** Clears any active hit flash and stumble state immediately. */
  public clearCollisionFlash(): void {
    if (this.collisionFlashTimer <= 0 && !this.isStumbling) return;
    this.collisionFlashTimer = 0;
    this.isStumbling = false;
    this.setDamageFlash(false);
  }

  /** Decays the temporary red hit flash back to the equipped outfit materials. */
  public decayCollisionFlash(dt: number): void {
    if (this.collisionFlashTimer <= 0) return;
    this.collisionFlashTimer -= dt;
    if (this.collisionFlashTimer <= 0) {
      this.collisionFlashTimer = 0;
      this.isStumbling = false;
      this.setDamageFlash(false);
    }
  }

  private setDamageFlash(active: boolean): void {
    const skin = TUKU_SKINS.find((s) => s.id === this.currentSkinId) ?? TUKU_SKINS[0];
    if (active) {
      this.bodyMat.diffuse.set(0.88, 0.12, 0.15);
    } else {
      this.bodyMat.diffuse.set(...skin.jacketRgb);
    }
    this.bodyMat.update();

    // Only pulse named clothing/body materials with lighting enabled so ink outlines stay black
    this.visitTukuMaterials((mat) => {
      if (mat.useLighting === false) return;
      if (PlayerController.DAMAGE_FLASH_OUTFIT_MATS.has(mat.name)) {
        if (active) mat.emissive.set(0.72, 0.08, 0.10);
        else mat.emissive.set(0, 0, 0);
        mat.update();
      } else if (mat.name === 'Mat_WarmSkin') {
        if (active) mat.emissive.set(0.26, 0.03, 0.04);
        else mat.emissive.set(0, 0, 0);
        mat.update();
      }
    });
  }

  public applyOutfitTheme(skinId: TukuSkinId): void {
    this.currentSkinId = skinId;
    const skin = TUKU_SKINS.find((s) => s.id === skinId) ?? TUKU_SKINS[0];

    this.bodyMat.diffuse.set(...skin.jacketRgb);
    this.bodyMat.update();
    if (this.scarfMat) {
      this.scarfMat.diffuse.set(...skin.scarfRgb);
      this.scarfMat.update();
    }

    this.visitTukuMaterials((mat) => {
      if (mat.name === 'Mat_TealJacket') {
        mat.diffuse.set(...skin.jacketRgb);
        mat.update();
      } else if (mat.name === 'Mat_MaroonScarf') {
        mat.diffuse.set(...skin.scarfRgb);
        mat.update();
      } else if (mat.name === 'Mat_MarigoldAccent') {
        mat.diffuse.set(...skin.accentRgb);
        mat.update();
      }
    });
    if (this.collisionFlashTimer <= 0) {
      this.setDamageFlash(false);
    }
  }

  public isShieldProtected(): boolean {
    return this.isShieldActive;
  }
}
