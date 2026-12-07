import { Pressable, Text, View } from 'react-native';

type Action = { label: string; onPress: () => void; danger?: boolean };

type Props = {
  name: string;
  note?: string; // small grey text under the name
  actions: Action[]; // zero, one or two small buttons on the right
  disabled?: boolean; // while this person's request is being sent
};

// One person: their first letter, name, and the buttons that fit (Add, Accept, Decline…)
export function PersonRow({ name, note, actions, disabled = false }: Props) {
  return (
    <View className="flex-row items-center gap-3 py-2">
      <View className="h-10 w-10 items-center justify-center rounded-full border border-line">
        <Text className="font-bold text-ink">{name.charAt(0)}</Text>
      </View>
      <View className="flex-1 gap-0.5">
        <Text className="font-bold text-ink">{name}</Text>
        {note ? <Text className="text-xs text-muted">{note}</Text> : null}
      </View>
      {actions.map((action) => (
        <Pressable
          key={action.label}
          onPress={action.onPress}
          disabled={disabled}
          accessibilityRole="button"
          accessibilityLabel={`${action.label} ${name}`}
          accessibilityState={{ disabled }}
          className={`rounded-lg px-3 py-2 active:opacity-70 ${action.danger ? 'bg-rose-500/20' : 'bg-ink'} ${disabled ? 'opacity-40' : ''}`}
        >
          <Text className={`text-sm font-bold ${action.danger ? 'text-danger' : 'text-on-ink'}`}>{action.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}