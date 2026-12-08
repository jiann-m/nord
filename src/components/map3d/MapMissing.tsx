import { Text, View } from 'react-native';

// Shown instead of the map when there is no Mapbox token in .env
export function MapMissing({ height }: { height?: number }) {
  return (
    <View
      className="items-center justify-center gap-1 rounded-2xl border border-line bg-card p-5"
      style={height ? { height } : { flex: 1 }}
    >
      <Text className="font-bold text-ink">3D map needs a Mapbox token</Text>
      <Text className="text-center text-muted">Add EXPO_PUBLIC_MAPBOX_TOKEN=pk.… to .env, then restart Expo.</Text>
    </View>
  );
}