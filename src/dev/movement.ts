export interface Obstacle { minX: number; maxX: number; minZ: number; maxZ: number }

export const PLAYER_RADIUS = 0.24;
export const WALK_RADIUS = 4.55;
export const WALK_SPEED = 2.55;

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

export function walkStep(forward: number, strafe: number, frameDelta: number): [number, number] {
  const length = Math.hypot(forward, strafe);
  if (!length) return [0, 0];
  const distance = WALK_SPEED * Math.min(Math.max(frameDelta, 0), 0.05) / length;
  return [forward * distance, strafe * distance];
}
