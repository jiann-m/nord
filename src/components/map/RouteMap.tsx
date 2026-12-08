import { Map3D } from '@/components/map3d/Map3D';
import type { RoutePoint } from '@/data/workouts';

type Props = {
  points: RoutePoint[];
  height?: number;
  live?: boolean; // during a workout: the 3D walking view that follows you
  guide?: RoutePoint[]; // the suggested route to follow
};

// The route on a real 3D map (Mapbox: 3D buildings, terrain, real light), on the phone and in the browser.
// Shared by Workout Setup, Workout Summary and Workout Details.
export function RouteMap({ points, height = 220, live = false, guide = [] }: Props) {
  const me = live && points.length > 0 ? points[points.length - 1] : null;
  return <Map3D mode={live ? 'walk' : 'preview'} points={points} guide={guide} me={me} height={height} label="Map of the route" />;
}