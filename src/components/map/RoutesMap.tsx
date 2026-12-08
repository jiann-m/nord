import { Map3D } from '@/components/map3d/Map3D';
import type { RoutePoint } from '@/data/workouts';

type Props = {
  routes: RoutePoint[][]; // one list of GPS points per workout
  height?: number;
};

// Many routes on one 3D map. Used by Stats to show where you trained this week or month.
export function RoutesMap({ routes, height = 240 }: Props) {
  return <Map3D mode="preview" routes={routes} height={height} label="Map of your routes" />;
}