import { Text, View } from 'react-native';
import { AppButton } from '@/components/ui/AppButton';

type Props = {
  canAsk: boolean; // false when the user said no for good: only Settings can change it
  onAllow: () => void;
  onOpenSettings: () => void;
  onBack: () => void;
};

// Shown before tracking starts, until the user allows the location (Lab 07: the camera permission)
export function LocationPermission({ canAsk, onAllow, onOpenSettings, onBack }: Props) {
  return (
    <View className="gap-3 rounded-2xl border border-line bg-card p-5">
      <Text className="text-lg font-bold text-ink">Location permission needed</Text>
      <Text className="text-body">
        Nord uses your location only while you record a workout, to draw your route and measure the distance.
      </Text>
      {canAsk ? (
        <AppButton label="Allow location" onPress={onAllow} />
      ) : (
        <AppButton label="Open settings" onPress={onOpenSettings} />
      )}
      <AppButton label="Back" variant="ghost" onPress={onBack} />
    </View>
  );
}