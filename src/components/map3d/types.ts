import type { RoutePoint } from '@/data/workouts';

// pick: search or tap to choose a place · preview: look at a route · walk: the live 3D walking view
export type MapMode = 'pick' | 'preview' | 'walk';

export type Coin = { id: string; latitude: number; longitude: number };

// What the 3D map page draws. The app sends this every time something changes.
export type MapState = {
  points: RoutePoint[]; // where you went (the neon trail)
  guide: RoutePoint[]; // the route to follow (yellow dashes)
  routes: RoutePoint[][]; // many past routes (Stats)
  me: RoutePoint | null; // where you are now
  heading: number | null; // where you face, degrees from north
  pin: RoutePoint | null; // the chosen place (a pin, or a flag in walk mode)
  coins: Coin[]; // coins to collect (walk mode)
  focus: RoutePoint | null; // fly the camera here (a search result)
};

export type Map3DProps = Partial<MapState> & {
  mode: MapMode;
  height?: number; // leave out to fill the screen
  onPick?: (point: RoutePoint) => void; // pick mode: the user tapped this spot
  label?: string;
};