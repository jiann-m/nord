import { ScrollView, Text, View } from 'react-native';
import { RoutesMap } from '@/components/map/RoutesMap';
import { Card } from '@/components/ui/Card';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/States';
import { BarChart } from '../components/BarChart';
import { PeriodPicker } from '../components/PeriodPicker';
import { StatTile } from '../components/StatTile';
import { useStatsViewModel } from '../hooks/useStatsViewModel';

// VIEW: only shows what the view-model gives it.
export function StatsScreen() {
  const vm = useStatsViewModel();

  if (vm.loading) {
    return (
      <View className="flex-1 bg-page p-5">
        <LoadingState label="Loading your stats…" />
      </View>
    );
  }

  return (
    <ScrollView className="flex-1 bg-page" contentContainerClassName="gap-4 p-5 pb-10">
      {vm.error ? <ErrorState message={vm.error} onRetry={vm.retry} /> : null}
      <PeriodPicker value={vm.period} onChange={vm.setPeriod} />

      {vm.isEmpty ? (
        <EmptyState title={vm.emptyTitle} message="Start a workout and your progress will show up here." />
      ) : (
        <>
          <Card title="Totals">
            <View className="flex-row flex-wrap justify-between gap-y-3">
              {vm.tiles.map((tile) => (
                <StatTile key={tile.label} label={tile.label} value={tile.value} />
              ))}
            </View>
            <Text className="text-body">{vm.changeText}</Text>
          </Card>

          <Card title={vm.period === 'week' ? 'Distance per day (km)' : 'Distance per week (km)'}>
            <BarChart bars={vm.bars} units={vm.units} />
          </Card>

          <Card title="By workout type">
            {vm.typeRows.map((row) => (
              <ProgressBar key={row.type} label={row.label} value={row.share} caption={row.caption} />
            ))}
          </Card>

          <Card title="Where you trained">
            {vm.routes.length > 0 ? <RoutesMap routes={vm.routes} height={240} /> : null}
            <Text className="text-muted">{vm.mapCaption}</Text>
          </Card>
        </>
      )}

      <Card title="Steps from your phone">
        {vm.stepsLoading ? (
          <LoadingState label="Reading your steps…" />
        ) : vm.stepsError ? (
          <ErrorState message={vm.stepsError} onRetry={vm.retrySteps} />
        ) : (
          <>
            <View className="flex-row flex-wrap justify-between gap-y-3">
              {vm.stepTiles.map((tile) => (
                <StatTile key={tile.label} label={tile.label} value={tile.value} />
              ))}
            </View>
            <Text className="text-muted">Counted by your phone all day, even when Nord is closed.</Text>
          </>
        )}
      </Card>
    </ScrollView>
  );
}