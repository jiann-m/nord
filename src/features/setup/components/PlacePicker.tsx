import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { Map3D } from '@/components/map3d/Map3D';
import { AppButton } from '@/components/ui/AppButton';
import { AppInput } from '@/components/ui/AppInput';
import { useTheme } from '@/context/theme';
import type { RoutePoint } from '@/data/workouts';
import type { Place } from '../api';

type Props = {
  query: string;
  onQuery: (text: string) => void;
  results: Place[];
  searching: boolean;
  searchError: string;
  onChoose: (place: Place) => void;
  me: RoutePoint | null;
  locating: boolean;
  locationError: string;
  onLocate: () => void;
  place: Place | null;
  route: RoutePoint[];
  routeInfo: string;
  focus: RoutePoint | null;
  onPick: (point: RoutePoint) => void;
  onClear: () => void;
};

// "Where to?": search a place by name, or tap the exact spot on the 3D map
export function PlacePicker(props: Props) {
  const { colors } = useTheme();

  return (
    <View className="gap-3">
      <AppInput
        label="Search a place"
        placeholder="Park, street, café…"
        value={props.query}
        onChangeText={props.onQuery}
        autoCorrect={false}
        returnKeyType="search"
      />
      {props.searching ? (
        <View className="flex-row items-center gap-3">
          <ActivityIndicator color={colors.ink} />
          <Text className="text-muted">Searching…</Text>
        </View>
      ) : null}
      {props.searchError ? <Text className="text-danger">{props.searchError}</Text> : null}
      {props.results.map((result) => (
        <Pressable
          key={result.id}
          onPress={() => props.onChoose(result)}
          accessibilityRole="button"
          accessibilityLabel={`Go to ${result.name}`}
          className="rounded-xl border border-line px-4 py-3 active:opacity-70"
        >
          <Text className="font-bold text-ink">{result.name}</Text>
          {result.address ? <Text className="text-sm text-muted">{result.address}</Text> : null}
        </Pressable>
      ))}

      <Map3D
        mode="pick"
        me={props.me}
        pin={props.place}
        guide={props.route}
        focus={props.focus}
        onPick={props.onPick}
        height={320}
        label="3D map: tap to choose the exact spot"
      />
      <Text className="text-sm text-muted">Tap the map to drop a pin on the exact spot. Drag with two fingers to tilt and turn.</Text>

      {props.locating ? <Text className="text-muted">Finding where you are…</Text> : null}
      {props.locationError ? (
        <View className="gap-2">
          <Text className="text-danger">{props.locationError}</Text>
          <AppButton label="Try again" variant="ghost" onPress={props.onLocate} />
        </View>
      ) : null}

      {props.place ? (
        <View className="gap-2 rounded-xl border border-line p-4">
          <Text className="text-lg font-bold text-ink">{props.place.name}</Text>
          {props.place.address ? <Text className="text-body">{props.place.address}</Text> : null}
          {props.routeInfo ? <Text className="text-muted">{props.routeInfo}</Text> : null}
          <AppButton label="Clear the place" variant="ghost" onPress={props.onClear} />
        </View>
      ) : null}
    </View>
  );
}