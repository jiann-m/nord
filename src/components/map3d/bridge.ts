// Shared by Map3D.tsx (phone) and Map3D.web.tsx (browser): what to send to the map page,
// and how to read what it sends back.
import type { RoutePoint } from '@/data/workouts';
import type { Map3DProps, MapState } from './types';

// The BUE campus, El Shorouk: where the map opens when there is nothing to show yet
export const CAMPUS: RoutePoint = { latitude: 30.1185, longitude: 31.605 };

export function stateFrom(props: Map3DProps): MapState {
  return {
    points: props.points ?? [],
    guide: props.guide ?? [],
    routes: props.routes ?? [],
    me: props.me ?? null,
    heading: props.heading ?? null,
    pin: props.pin ?? null,
    coins: props.coins ?? [],
    focus: props.focus ?? null,
  };
}

// Where to open the map: you, then the route, then the pin, then the campus
export function startPoint(props: Map3DProps): RoutePoint {
  return props.me ?? props.points?.[0] ?? props.guide?.[0] ?? props.routes?.[0]?.[0] ?? props.pin ?? CAMPUS;
}

export function stateMessage(props: Map3DProps) {
  return JSON.stringify({ nord: true, type: 'state', state: stateFrom(props) });
}

export type PageMessage =
  | { type: 'ready' }
  | { type: 'pick'; latitude: number; longitude: number }
  | { type: 'error'; message: string };

// The page's message, or null if the text is not one of ours
export function readMessage(text: unknown): PageMessage | null {
  if (typeof text !== 'string') return null;
  try {
    const data = JSON.parse(text);
    if (data && data.nord === true && typeof data.type === 'string') return data as PageMessage;
  } catch {
    // not JSON: not ours
  }
  return null;
}