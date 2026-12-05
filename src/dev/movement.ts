export interface Obstacle { minX: number; maxX: number; minZ: number; maxZ: number }

export const PLAYER_RADIUS = 0.24;
export const WALK_RADIUS = 4.55;
export const WALK_SPEED = 2.55;
export const LOFT_HEIGHT = 2.99;

const STAIR_START = 0.54;
const STAIR_END = 2.35;
const STAIR_RISE = 2.78;

export const furnitureObstacles: Obstacle[] = [
  { minX: -0.86, maxX: 0.86, minZ: -0.8, maxZ: 0.8 }, // center table
  { minX: -3.15, maxX: -1.8, minZ: -2.9, maxZ: -1.8 }, // chest and dressing table
  { minX: -4.9, maxX: -3.65, minZ: -1.45, maxZ: 0.4 }, // fireplace
  { minX: 2.86, maxX: 3.64, minZ: -0.79, maxZ: -0.01 }, // music box pedestal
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
  return radius >= 3.65 && radius <= WALK_RADIUS - PLAYER_RADIUS && angle >= STAIR_START && angle <= STAIR_END;
}

function onLoft(x: number, z: number): boolean {
  return x >= -2.83 && x <= 3.2 && z >= -4.45 && z <= -2.88 && Math.hypot(x, z) <= WALK_RADIUS - PLAYER_RADIUS;
}

function elevationAt(x: number, z: number, currentElevation: number): number | null {
  const radius = Math.hypot(x, z);
  if (radius > WALK_RADIUS - PLAYER_RADIUS) return null;
  // The loft overlaps the ground floor in plan. Keep the player on the level
  // they reached through the stair landing instead of lifting them from below.
  if (onLoft(x, z) && currentElevation > 1.4) return LOFT_HEIGHT;
  if (onStairs(x, z)) {
    const angle = Math.atan2(x, z);
    return 0.2 + (angle - STAIR_START) / (STAIR_END - STAIR_START) * STAIR_RISE;
  }
  // A short ground-level approach leads onto the first tread. The old stair
  // collision ring begins before the visible treads and otherwise seals it off.
  const angle = Math.atan2(x, z);
  if (currentElevation < 0.38 && radius >= 3.5 && radius < 3.65 && angle >= 0.48 && angle <= 0.7) return 0;
  if (currentElevation > 0.38) return null;
  return canOccupy(x, z) ? 0 : null;
}

/** Resolve a horizontal step and its floor height, including the stair and loft. */
export function resolveWalkPosition(
  x: number, z: number, elevation: number, nextX: number, nextZ: number,
): [number, number, number] {
  let [resolvedX, resolvedZ, resolvedElevation] = [x, z, elevation];
  const tryStep = (candidateX: number, candidateZ: number) => {
    const nextElevation = elevationAt(candidateX, candidateZ, resolvedElevation);
    if (nextElevation === null || Math.abs(nextElevation - resolvedElevation) > 0.38) return;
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
