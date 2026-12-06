export type Point = { x: number; z: number };
export type Point3 = Point & { y: number };
export type PlayerId = 0 | 1;
export type EncounterPhase = 'shield' | 'hunt' | 'finisher' | 'falling' | 'complete';
export type HazardKind = 'wave' | 'scissors' | 'book';
export type EffectKind = 'coat' | 'blast' | 'hit' | 'impact' | 'crash';

/** Room authors supply the story; the simulation knows only targets and patterns. */
export interface EncounterDefinition {
  title: string;
  kicker: string;
  introduction: string;
  basementReveal: [string, string, string];
  controls: string;
  phaseNames: [string, string, string];
  phaseMessages: [string, string, string];
  targetIds: { shield: string; weakspot: string; finisher: string };
  targetNames: Record<string, string>;
  maxPlayerHealth: number;
  shieldCycles: number;
  huntHits: number;
  coatingSeconds: number;
  exposureSeconds: number;
  guides: Record<'shield' | 'exposed' | 'hunt' | 'coated' | 'finisher' | 'falling' | 'complete' | 'outOfRange', string>;
  attackNames: Record<HazardKind, string>;
  attackGuides: Record<HazardKind, string>;
  defeatMessage: string;
  ui: {
    playerNames: [string, string];
    playerRoles: [string, string];
    movementKeys: [string, string];
    actionKeys: [string, string];
    guideName: string;
    readyTitle: string;
    readyText: string;
    readyButton: string;
    pauseTitle: string;
    pauseText: string;
    pauseButton: string;
    resumeButton: string;
    soundLabel: string;
    motionLabel: string;
    skipReveal: string;
    skipFight: string;
    assistedLabel: string;
    healthLossTitle: string;
    timeLossTitle: string;
    winTitle: string;
    winReport: string;
    controlsHint: string;
    shieldLabel: string;
    exposedLabel: string;
    coatedLabel: string;
    attackLabel: string;
    exitLabel: string;
    reportLabels: [string, string, string, string];
  };
}

export interface CombatPlayer extends Point {
  health: number;
  moving: number;
  yaw: number;
  invulnerableUntil: number;
  lastHitAt: number;
  lastShotAt: number;
}

export interface CombatInput {
  players: [{ x: number; z: number; fire: boolean }, { x: number; z: number; fire: boolean }];
}

export interface Hazard {
  id: number;
  kind: HazardKind;
  start: number;
  warning: number;
  duration: number;
  at: Point;
  from: Point;
  direction: number;
  hitPlayers: PlayerId[];
}

export interface Projectile {
  id: number;
  player: PlayerId;
  from: Point3;
  to: Point3;
  born: number;
  duration: number;
  targetId: string | null;
  targetEpoch: number;
}

export interface CombatEffect {
  id: number;
  kind: EffectKind;
  at: Point3;
  born: number;
}

export interface EncounterState {
  ready: boolean;
  assisted: boolean;
  paused: boolean;
  time: number;
  phase: EncounterPhase;
  phaseAt: number;
  players: [CombatPlayer, CombatPlayer];
  boss: Point;
  shieldHits: number;
  huntHits: number;
  exposedUntil: number;
  guardUntil: number;
  coatedUntil: number;
  coatedTargetId: string | null;
  targetEpoch: number;
  nextAttackAt: number;
  attackIndex: number;
  recoveryAt: number;
  lastBossHitAt: number;
  hazards: Hazard[];
  projectiles: Projectile[];
  effects: CombatEffect[];
  nextId: number;
  stats: { combos: number; shots: [number, number]; damage: [number, number] };
}
