import { Text, View } from 'react-native';
import type { RoutePoint } from '@/data/workouts';

type Props = { routes: RoutePoint[][]; height?: number };

// BROWSER ONLY. react-native-maps does not work on the web, so Expo uses this file
// instead (".web.tsx") in the browser. On the phone, RoutesMap.tsx (the real map) is used.
export function RoutesMap({ routes, height = 240 }: Props) {
  return (
    <View
      className="items-center justify-center rounded-2xl border border-line bg-card"
      style={{ height }}
      accessibilityLabel="Map of your routes"
    >
      <Text className="text-muted">
        {routes.length} {routes.length === 1 ? 'route' : 'routes'} · map preview on the phone only
      </Text>
    </View>
  );
}