// Distance on the map, shared by every feature that works with GPS points.
import type { RoutePoint } from '@/data/workouts';

// Distance between two points in km (haversine formula)
export function kmBetween(a: RoutePoint, b: RoutePoint) {
  const rad = Math.PI / 180;
  const dLat = (b.latitude - a.latitude) * rad;
  const dLng = (b.longitude - a.longitude) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.latitude * rad) * Math.cos(b.latitude * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}