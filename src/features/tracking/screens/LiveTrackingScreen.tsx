import { Pressable, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { RootScreenProps } from '@/app/navigation/types';
import { RouteMap } from '@/components/map/RouteMap';
import { Map3D } from '@/components/map3d/Map3D';
import { AppButton } from '@/components/ui/AppButton';
import { LoadingState } from '@/components/ui/States';
import { LiveStat } from '../components/LiveStat';
import { LocationPermission } from '../components/LocationPermission';
import { StopConfirm } from '../components/StopConfirm';
import { useLiveTrackingViewModel } from '../hooks/useLiveTrackingViewModel';

// VIEW: full screen while a workout is being recorded: the 3D walking map behind,
// the game (level, XP, rewards) on top, the live numbers and the buttons at the bottom.
export function LiveTrackingScreen({ navigation, route }: RootScreenProps<'LiveTracking'>) {
  // replace: Back from the summary must not return to a finished workout
  const vm = useLiveTrackingViewModel(route.params.type, route.params.routeId, route.params.destination, () =>
    navigation.replace('WorkoutSummary'),
  );
  // The Google Map fills the whole screen, like the 3D view
  const { height } = useWindowDimensions();

  // 1. Still asking the phone about the permission
  if (vm.access === 'checking') {
    return (
      <SafeAreaView className="flex-1 justify-center bg-page">
        <LoadingState label="Checking location permission…" />
      </SafeAreaView>
    );
  }

  // 2. Not allowed yet, or refused for good
  if (vm.access !== 'allowed') {
    return (
      <SafeAreaView className="flex-1 justify-center bg-page p-5">
        <LocationPermission
          canAsk={vm.access === 'ask'}
          onAllow={vm.allowLocation}
          onOpenSettings={vm.openSettings}
          onBack={() => navigation.goBack()}
        />
      </SafeAreaView>
    );
  }

  // 3. Allowed: the 3D walking view, or the Google Map of the route
  return (
    <View className="flex-1 bg-page">
      {vm.view === '3d' ? (
        <Map3D
          mode="walk"
          points={vm.path}
          guide={vm.guide}
          me={vm.me}
          heading={vm.heading}
          coins={vm.coins}
          pin={vm.pin}
          label="3D map of your workout"
        />
      ) : (
        <RouteMap points={vm.path} guide={vm.guide} height={height} live />
      )}

      {/* Top: workout, recording, level */}
      <SafeAreaView edges={['top']} className="absolute left-0 right-0 top-0 gap-2 px-4 pt-2" pointerEvents="box-none">
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center gap-2 rounded-full bg-page/85 px-3 py-1.5">
            <View className={`h-2.5 w-2.5 rounded-full ${vm.running ? 'bg-danger' : 'bg-muted'}`} />
            <Text className="font-bold text-ink">
              {vm.title} · {vm.running ? 'Recording' : 'Paused'}
            </Text>
          </View>
          <View
            className="w-36 gap-1 rounded-2xl bg-page/85 px-3 py-2"
            accessibilityLabel={`Level ${vm.level}, ${vm.xp} XP, ${vm.toNextLevel} XP to the next level`}
          >
            <View className="flex-row items-baseline justify-between">
              <Text className="font-bold text-ink">Lv {vm.level}</Text>
              <Text className="text-xs text-muted">{vm.xp} XP</Text>
            </View>
            <View className="h-1.5 overflow-hidden rounded-full bg-track">
              <View className="h-full rounded-full bg-ink" style={{ width: `${Math.round(vm.levelProgress * 100)}%` }} />
            </View>
          </View>
        </View>
        <Pressable
          onPress={vm.toggleView}
          accessibilityRole="button"
          accessibilityLabel={vm.view === '3d' ? 'Show the Google Map' : 'Show the 3D view'}
          className="self-start rounded-full bg-page/85 px-3 py-1.5 active:opacity-70"
        >
          <Text className="font-bold text-ink">{vm.view === '3d' ? 'Map view' : '3D view'}</Text>
        </Pressable>
        {vm.destinationName ? (
          <View className="self-start rounded-full bg-page/85 px-3 py-1.5">
            <Text className="text-body">To {vm.destinationName}</Text>
          </View>
        ) : null}
        {vm.reward ? (
          <View className="mt-4 self-center rounded-full bg-ink px-5 py-2" accessibilityLiveRegion="polite">
            <Text className="text-lg font-bold text-on-ink">{vm.reward}</Text>
          </View>
        ) : null}
      </SafeAreaView>

      {/* Bottom: time, numbers, buttons */}
      <SafeAreaView edges={['bottom']} className="absolute bottom-0 left-0 right-0 px-3 pb-2">
        <View className="gap-3 rounded-3xl bg-page/90 p-4">
          <View className="items-center">
            <Text className="text-5xl font-bold text-ink" accessibilityLabel={`Time ${vm.time}`}>{vm.time}</Text>
            <Text className={vm.hasError ? 'text-danger' : 'text-muted'}>{vm.status}</Text>
          </View>

          <View className="flex-row flex-wrap justify-between gap-y-2">
            {vm.mapTiles.map((tile) => (
              <LiveStat key={tile.label} label={tile.label} value={tile.value} />
            ))}
          </View>

          {vm.confirmingStop ? (
            <StopConfirm onKeepGoing={vm.keepGoing} onFinish={vm.finish} />
          ) : (
            <View className="flex-row gap-3">
              <View className="flex-1">
                <AppButton label={vm.running ? 'Pause' : 'Resume'} variant="ghost" onPress={vm.togglePause} />
              </View>
              <View className="flex-1">
                <AppButton label="Stop" variant="danger" onPress={vm.askStop} />
              </View>
            </View>
          )}
        </View>
      </SafeAreaView>
    </View>
  );
}