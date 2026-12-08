import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import type { RootScreenProps } from '@/app/navigation/types';
import { RouteMap } from '@/components/map/RouteMap';
import { AppButton } from '@/components/ui/AppButton';
import { Card } from '@/components/ui/Card';
import { ErrorState } from '@/components/ui/States';
import { useTheme } from '@/context/theme';
import { ForecastRow } from '../components/ForecastRow';
import { PlacePicker } from '../components/PlacePicker';
import { RouteOption } from '../components/RouteOption';
import { TypePicker } from '../components/TypePicker';
import { usePlacePickerViewModel } from '../hooks/usePlacePickerViewModel';
import { useWorkoutSetupViewModel } from '../hooks/useWorkoutSetupViewModel';

// VIEW: choose the workout, check the weather, pick a place on the 3D map or a suggested route, start.
export function WorkoutSetupScreen({ navigation }: RootScreenProps<'WorkoutSetup'>) {
  const { colors } = useTheme();
  // replace: when the workout ends, Back goes to Home, not to this screen
  const vm = useWorkoutSetupViewModel((type, routeId) =>
    // A suggested route wins over a picked place: only one line to follow
    navigation.replace('LiveTracking', { type, routeId, destination: routeId ? undefined : picker.destination }),
  );
  const picker = usePlacePickerViewModel(vm.type);

  return (
    <ScrollView className="flex-1 bg-page" contentContainerClassName="gap-4 p-5 pb-10">
      <Card title="Workout type">
        <TypePicker value={vm.type} onChange={vm.chooseType} />
      </Card>

      <Card title="Next hours">
        {vm.loading ? (
          <View className="flex-row items-center gap-3">
            <ActivityIndicator color={colors.ink} />
            <Text className="text-muted">Loading the forecast…</Text>
          </View>
        ) : vm.error ? (
          <ErrorState message={vm.error} onRetry={vm.retry} />
        ) : (
          <ForecastRow hours={vm.forecast} />
        )}
      </Card>

      <Card title="Where to? (optional)">
        <PlacePicker
          query={picker.query}
          onQuery={picker.setQuery}
          results={picker.results}
          searching={picker.searching}
          searchError={picker.searchError}
          onChoose={picker.choose}
          me={picker.me}
          locating={picker.locating}
          locationError={picker.locationError}
          onLocate={picker.locate}
          place={picker.place}
          route={picker.route}
          routeInfo={picker.routeInfo}
          focus={picker.focus}
          onPick={picker.pick}
          onClear={picker.clear}
        />
      </Card>

      <Card title="Suggested routes">
        <Text className="text-body">Optional. Without a route, Nord just follows you.</Text>
        {vm.routesLoading ? (
          <View className="flex-row items-center gap-3">
            <ActivityIndicator color={colors.ink} />
            <Text className="text-muted">Loading the routes…</Text>
          </View>
        ) : vm.routesError ? (
          <ErrorState message={vm.routesError} onRetry={vm.retryRoutes} />
        ) : vm.routes.length === 0 ? (
          <Text className="text-muted">No suggested routes for this workout type yet.</Text>
        ) : (
          vm.routes.map((route) => (
            <RouteOption
              key={route.id}
              name={route.name}
              distanceKm={route.distanceKm}
              selected={route.id === vm.routeId}
              onPress={() => vm.chooseRoute(route.id)}
            />
          ))
        )}
      </Card>

      {vm.routeId ? (
        <Card title="Route preview">
          {vm.previewLoading ? (
            <View className="flex-row items-center gap-3">
              <ActivityIndicator color={colors.ink} />
              <Text className="text-muted">Loading the route map…</Text>
            </View>
          ) : vm.previewError ? (
            <ErrorState message={vm.previewError} onRetry={vm.retryPreview} />
          ) : (
            <>
              <RouteMap points={vm.previewPoints} height={220} />
              <AppButton label="Directions to the start" variant="ghost" onPress={vm.openDirections} />
              {vm.directionsError ? <Text className="text-danger">{vm.directionsError}</Text> : null}
            </>
          )}
        </Card>
      ) : null}

      <AppButton label="Start workout" onPress={vm.start} />
    </ScrollView>
  );
}