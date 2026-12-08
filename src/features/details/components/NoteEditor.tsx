import { Text, View } from 'react-native';
import { AppButton } from '@/components/ui/AppButton';
import { AppInput } from '@/components/ui/AppInput';

type Props = {
  value: string;
  count: string;
  tooLong: boolean;
  error: string;
  saving: boolean;
  canSave: boolean;
  onChange: (text: string) => void;
  onSave: () => void;
  onCancel: () => void;
};

// The edit-note form: the input, a character count, Save and Cancel
export function NoteEditor({ value, count, tooLong, error, saving, canSave, onChange, onSave, onCancel }: Props) {
  return (
    <View className="gap-3">
      <AppInput
        label="Your note"
        placeholder="Felt strong on the last lap."
        multiline
        autoFocus
        value={value}
        onChangeText={onChange}
        error={error}
        style={{ minHeight: 80, textAlignVertical: 'top' }}
      />
      <Text className={`self-end text-xs ${tooLong ? 'text-danger' : 'text-muted'}`}>{count}</Text>
      <View className="flex-row gap-3">
        <View className="flex-1">
          <AppButton label="Cancel" variant="ghost" onPress={onCancel} disabled={saving} />
        </View>
        <View className="flex-1">
          <AppButton label={saving ? 'Saving…' : 'Save note'} onPress={onSave} disabled={!canSave} />
        </View>
      </View>
    </View>
  );
}