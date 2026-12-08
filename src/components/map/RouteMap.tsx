import { View } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';
import { useTheme } from '@/context/theme';
import type { RoutePoint } from '@/data/workouts';
import { regionFor } from './region';

type Props = {
  points: RoutePoint[];
  height?: number;
  live?: boolean; // during a workout: follow the newest point, no dragging
  guide?: RoutePoint[]; // during a workout: the suggested route to follow, drawn faint
};

// The route on a real map: Apple Maps on iPhone, Google Maps on Android.
// Shared by Live Tracking, Workout Summary and Workout Details.
export function RouteMap({ points, height = 220, live = false, guide = [] }: Props) {
  const { mode, colors } = useTheme();
  const start = points[0];
  const end = points[points.length - 1];
  // Fit the route; before the first GPS point, fit the guide instead
  const fit = regionFor(points.length > 0 ? points : guide);
  const region = live && end ? { ...fit, latitude: end.latitude, longitude: end.longitude } : fit;

  return (
    <View className="overflow-hidden rounded-2xl border border-line" style={{ height }} accessibilityLabel="Map of the route">
      <MapView style={{ flex: 1 }} region={region} userInterfaceStyle={mode} scrollEnabled={!live} zoomEnabled={!live} showsUserLocation={live}>
        {guide.length > 1 ? <Polyline coordinates={guide} strokeColor={colors.muted} strokeWidth={3} lineDashPattern={[6, 6]} /> : null}
        {points.length > 1 ? <Polyline coordinates={points} strokeColor={colors.ink} strokeWidth={5} /> : null}
        {start ? <Marker coordinate={start} title="Start" pinColor="green" /> : null}
        {end && points.length > 1 && !live ? <Marker coordinate={end} title="Finish" pinColor="red" /> : null}
      </MapView>
    </View>
  );
}