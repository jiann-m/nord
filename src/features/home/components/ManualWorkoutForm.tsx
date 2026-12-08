import { Pressable, Text, View } from 'react-native';
import type { WorkoutType } from '@/data/workouts';
import { AppButton } from '@/components/ui/AppButton';
import { AppInput } from '@/components/ui/AppInput';

type Props = {
  type: WorkoutType;
  distance: string;
  minutes: string;
  date: string;
  errors: { distance: string; minutes: string; date: string };
  saving: boolean;
  saveError: string;
  onType: (type: WorkoutType) => void;
  onDistance: (text: string) => void;
  onMinutes: (text: string) => void;
  onDate: (text: string) => void;
  onSave: () => void;
  onCancel: () => void;
};

const TYPES = [
  { type: 'running', label: 'Run' },
  { type: 'walking', label: 'Walk' },
  { type: 'cycling', label: 'Ride' },
] as const;

// The form to log a workout without GPS: type, distance, time and date
export function ManualWorkoutForm(props: Props) {
  return (
    <View className="gap-3">
      <View className="flex-row gap-2">
        {TYPES.map((option) => {
          const selected = option.type === props.type;
          return (
            <Pressable
              key={option.type}
              onPress={() => props.onType(option.type)}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              accessibilityLabel={option.label}
              className={`flex-1 rounded-full py-2 active:opacity-70 ${selected ? 'bg-ink' : 'border border-line'}`}
            >
              <Text className={`text-center font-bold ${selected ? 'text-on-ink' : 'text-ink'}`}>{option.label}</Text>
            </Pressable>
          );
        })}
      </View>

      <AppInput label="Distance (km)" keyboardType="decimal-pad" placeholder="5" value={props.distance} onChangeText={props.onDistance} error={props.errors.distance} />
      <AppInput label="Time (minutes)" keyboardType="number-pad" placeholder="30" value={props.minutes} onChangeText={props.onMinutes} error={props.errors.minutes} />
      <AppInput label="Date (year-month-day)" placeholder="2026-12-08" autoCapitalize="none" value={props.date} onChangeText={props.onDate} error={props.errors.date} />
      <Text className="text-xs text-muted">Steps and calories are only counted when Nord tracks the workout.</Text>

      {props.saveError ? <Text className="text-danger">{props.saveError}</Text> : null}
      <View className="flex-row gap-3">
        <View className="flex-1">
          <AppButton label="Cancel" variant="ghost" onPress={props.onCancel} disabled={props.saving} />
        </View>
        <View className="flex-1">
          <AppButton label={props.saving ? 'Saving…' : 'Save workout'} onPress={props.onSave} disabled={props.saving} />
        </View>
      </View>
    </View>
  );
}