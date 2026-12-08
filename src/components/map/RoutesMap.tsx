import { View } from 'react-native';
import MapView, { Polyline } from 'react-native-maps';
import { useTheme } from '@/context/theme';
import type { RoutePoint } from '@/data/workouts';
import { regionFor } from './region';

type Props = {
  routes: RoutePoint[][]; // one list of GPS points per workout
  height?: number;
};

// Many routes on one real map (Google Maps on Android, Apple Maps on iPhone).
// Used by Stats to show where you trained this week or month.
export function RoutesMap({ routes, height = 240 }: Props) {
  const { mode, colors } = useTheme();

  // Fit the map around every point of every route
  const allPoints: RoutePoint[] = [];
  routes.forEach((route) => {
    route.forEach((point) => allPoints.push(point));
  });
  const region = regionFor(allPoints);

  return (
    <View className="overflow-hidden rounded-2xl border border-line" style={{ height }} accessibilityLabel="Map of your routes">
      <MapView style={{ flex: 1 }} region={region} userInterfaceStyle={mode}>
        {routes.map((route, index) => (
          <Polyline key={index} coordinates={route} strokeColor={colors.ink} strokeWidth={4} />
        ))}
      </MapView>
    </View>
  );
}