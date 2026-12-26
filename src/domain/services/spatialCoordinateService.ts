/**
 * ==============================================================================
 *  VORA ROBOTICS - ROS 2 & SLAM COORDINATE TRANSFORMATION UTILITIES
 * ==============================================================================
 */

export interface SlamMapMetadata {
  resolution: number; // mét / pixel (ví dụ: 0.05m = 5cm/pixel)
  originX: number;    // Tọa độ X của pixel (0,0) góc trái-dưới của map trong ROS (mét)
  originY: number;    // Tọa độ Y của pixel (0,0) góc trái-dưới của map trong ROS (mét)
  width: number;      // Chiều rộng bản đồ (pixel)
  height: number;     // Chiều cao bản đồ (pixel)
}

export interface WorldPoint {
  x: number;
  y: number;
}

export interface PixelPoint {
  x: number;
  y: number;
}

export interface Quaternion {
  x: number;
  y: number;
  z: number;
  w: number;
}

export const DEFAULT_SLAM_METADATA: SlamMapMetadata = {
  resolution: 0.05,
  originX: -20.0,
  originY: -15.0,
  width: 800,
  height: 600,
};

export function rosToCanvasPixel(
  worldX: number,
  worldY: number,
  meta: SlamMapMetadata = DEFAULT_SLAM_METADATA
): PixelPoint {
  const pixelX = (worldX - meta.originX) / meta.resolution;
  const pixelY = meta.height - (worldY - meta.originY) / meta.resolution;
  return {
    x: pixelX,
    y: pixelY,
  };
}

export function extractRobotXY(r: {
  localizationValid?: boolean;
  pose?: { frame?: string; x?: number; y?: number } | null;
  metricX?: number | null;
  metricY?: number | null;
} | null | undefined): WorldPoint | null {
  if (!r || r.localizationValid === false || r.pose === null) return null;
  const finite = (x: unknown, y: unknown): boolean =>
    typeof x === 'number' && typeof y === 'number' && Number.isFinite(x) && Number.isFinite(y);
  if ('pose' in r && r.pose !== undefined) {
    const p = r.pose;
    return r.localizationValid === true && p?.frame === 'map' && finite(p.x, p.y)
      ? { x: p.x as number, y: p.y as number }
      : null;
  }
  return finite(r.metricX, r.metricY)
    ? { x: r.metricX as number, y: r.metricY as number }
    : null;
}

export function canvasPixelToRos(
  pixelX: number,
  pixelY: number,
  meta: SlamMapMetadata = DEFAULT_SLAM_METADATA
): WorldPoint {
  const worldX = meta.originX + pixelX * meta.resolution;
  const worldY = meta.originY + (meta.height - pixelY) * meta.resolution;
  return {
    x: Math.round(worldX * 1000) / 1000,
    y: Math.round(worldY * 1000) / 1000,
  };
}

export function rosYawToCanvasAngleRad(yawRad: number): number {
  return -yawRad;
}

export function quaternionToYaw(q: Quaternion): number {
  const siny_cosp = 2 * (q.w * q.z + q.x * q.y);
  const cosy_cosp = 1 - 2 * (q.y * q.y + q.z * q.z);
  return Math.atan2(siny_cosp, cosy_cosp);
}

export function calculateEuclideanDistance(p1: WorldPoint, p2: WorldPoint): number {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  return Math.sqrt(dx * dx + dy * dy);
}
