export interface Obstacle { minX: number; maxX: number; minZ: number; maxZ: number }

export const ROOM_SCALE = 1.12;
export const PLAYER_RADIUS = 0.24 / ROOM_SCALE;
export const TABLE_X = 1.65;
export const TABLE_Z = -0.2;
export const TABLE_RADIUS = 0.72;
export const CHAIR_X = -2.95;
export const CHAIR_Z = 1.85;
export const DESK_X = -1.85;
export const DESK_Z = 2.65;
export const CALENDAR_STAND_RADIUS = 0.3;
export const WALK_RADIUS = 4.55;
export const WALK_SPEED = 2.55;
export const LOFT_HEIGHT = 2.99;

const STAIR_START = 0.46;
const STAIR_FIRST_TREAD = 0.68;
const STAIR_END = 2.35;
const STAIR_RISE = 2.78;
const MAX_STEP_HEIGHT = 0.38;
const STAIR_INNER_RADIUS = 3.58;

export const furnitureObstacles: Obstacle[] = [
  { minX: -CALENDAR_STAND_RADIUS, maxX: CALENDAR_STAND_RADIUS, minZ: -0.3, maxZ: 0.3 },
  { minX: TABLE_X - TABLE_RADIUS, maxX: TABLE_X + TABLE_RADIUS, minZ: TABLE_Z - TABLE_RADIUS, maxZ: TABLE_Z + TABLE_RADIUS },
  { minX: CHAIR_X - 0.37, maxX: CHAIR_X + 0.37, minZ: CHAIR_Z - 0.37, maxZ: CHAIR_Z + 0.37 },
  { minX: DESK_X - 0.68, maxX: DESK_X + 0.68, minZ: DESK_Z - 0.96, maxZ: DESK_Z + 0.48 },
  { minX: -4.9, maxX: -3.65, minZ: -1.45, maxZ: 0.4 }, // fireplace
  { minX: -4.82, maxX: -3.65, minZ: -2.97, maxZ: -1.98 }, // bookcase
];

export function canOccupy(x: number, z: number, obstacles = furnitureObstacles): boolean {
  if (Math.hypot(x, z) > WALK_RADIUS - PLAYER_RADIUS) return false;
  const stairAngle = Math.atan2(x, z);
  if (Math.hypot(x, z) >= 3.5 && stairAngle >= 0.48 && stairAngle <= 2.36) return false;
  return obstacles.every(box => {
    const nearestX = Math.max(box.minX, Math.min(x, box.maxX));
    const nearestZ = Math.max(box.minZ, Math.min(z, box.maxZ));
    return Math.hypot(x - nearestX, z - nearestZ) >= PLAYER_RADIUS;
  });
}

export function resolveWalk(x: number, z: number, nextX: number, nextZ: number): [number, number] {
  const resolvedX = canOccupy(nextX, z) ? nextX : x;
  const resolvedZ = canOccupy(resolvedX, nextZ) ? nextZ : z;
  return [resolvedX, resolvedZ];
}

const directionKeys = {
  forward: ['w', 'arrowup'],
  backward: ['s', 'arrowdown'],
  left: ['a', 'arrowleft'],
  right: ['d', 'arrowright'],
};

export const movementKeys = new Set(Object.values(directionKeys).flat());

export function walkDirection(heldKeys: ReadonlySet<string>): [number, number] {
  const isHeld = (keys: string[]) => Number(keys.some(key => heldKeys.has(key)));
  return [
    isHeld(directionKeys.forward) - isHeld(directionKeys.backward),
    isHeld(directionKeys.right) - isHeld(directionKeys.left),
  ];
}

function onStairs(x: number, z: number): boolean {
  const radius = Math.hypot(x, z);
  const angle = Math.atan2(x, z);
  return radius >= STAIR_INNER_RADIUS && angle >= STAIR_START && angle <= STAIR_END;
}

function onLoft(x: number, z: number): boolean {
  const onBalcony = x >= -2.83 && x <= 3.0 && z >= -4.45 && z <= -2.88;
  const onLanding = x >= 2.68 && x <= 3.36 && z >= -3.4 && z <= -2.58;
  return onBalcony || onLanding;
}

function elevationAt(x: number, z: number, currentElevation: number): number | null {
  const radius = Math.hypot(x, z);
  if (radius > WALK_RADIUS - PLAYER_RADIUS) return null;
  // The loft overlaps the ground floor in plan. Keep the player on the level
  // they reached through the stair landing instead of lifting them from below.
  if (onLoft(x, z) && currentElevation >= LOFT_HEIGHT - MAX_STEP_HEIGHT) return LOFT_HEIGHT;
  if (onStairs(x, z)) {
    const angle = Math.atan2(x, z);
    const progress = Math.max(0, angle - STAIR_FIRST_TREAD) / (STAIR_END - STAIR_FIRST_TREAD);
    return 0.22 + progress * STAIR_RISE;
  }
  // Let players approach the first tread from the open floor on either side.
  const angle = Math.atan2(x, z);
  if (currentElevation <= MAX_STEP_HEIGHT && radius >= 3.5 && radius < STAIR_INNER_RADIUS
    && angle >= STAIR_START && angle <= STAIR_FIRST_TREAD + 0.08) return 0;
  if (currentElevation > MAX_STEP_HEIGHT) return null;
  return canOccupy(x, z) ? 0 : null;
}

/** Resolve a horizontal step and its floor height, including the stair and loft. */
export function resolveWalkPosition(
  x: number, z: number, elevation: number, nextX: number, nextZ: number,
): [number, number, number] {
  let [resolvedX, resolvedZ, resolvedElevation] = [x, z, elevation];
  const tryStep = (candidateX: number, candidateZ: number) => {
    const nextElevation = elevationAt(candidateX, candidateZ, resolvedElevation);
    if (nextElevation === null || Math.abs(nextElevation - resolvedElevation) > MAX_STEP_HEIGHT) return;
    [resolvedX, resolvedZ, resolvedElevation] = [candidateX, candidateZ, nextElevation];
  };
  tryStep(nextX, nextZ);
  // Slide along walls or furniture only if the full movement was obstructed.
  if (resolvedX === x && resolvedZ === z) {
    tryStep(nextX, z);
    tryStep(resolvedX, nextZ);
  }
  return [resolvedX, resolvedZ, resolvedElevation];
}

export function walkStep(forward: number, strafe: number, frameDelta: number): [number, number] {
  const length = Math.hypot(forward, strafe);
  if (!length) return [0, 0];
  const distance = WALK_SPEED * Math.min(Math.max(frameDelta, 0), 0.05) / length;
  return [forward * distance, strafe * distance];
}
