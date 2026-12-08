import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import type { RootScreenProps } from '@/app/navigation/types';
import { AppButton } from '@/components/ui/AppButton';
import { AppInput } from '@/components/ui/AppInput';
import { useForgotPasswordViewModel } from '../hooks/useForgotPasswordViewModel';

// VIEW: only shows what the view-model gives it.
export function ForgotPasswordScreen({ navigation }: RootScreenProps<'ForgotPassword'>) {
  // reset: after the new password is saved, Back must not return to these forms
  const vm = useForgotPasswordViewModel(() =>
    navigation.reset({ index: 0, routes: [{ name: 'Main', params: { screen: 'Home' } }] }),
  );

  return (
    <KeyboardAvoidingView className="flex-1 bg-page" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerClassName="gap-6 p-6" keyboardShouldPersistTaps="handled">
        {vm.step === 'email' ? (
          <View className="gap-4">
            <Text className="text-body">Enter the email of your Nord account. We will send you a code to set a new password.</Text>
            <AppInput
              label="Email"
              placeholder="you@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              value={vm.email}
              onChangeText={vm.setEmail}
              error={vm.errors.email}
            />
            <AppButton label={vm.loading ? 'Sending…' : 'Send code'} onPress={vm.sendCode} disabled={vm.loading} />
          </View>
        ) : (
          <View className="gap-4">
            <Text className="text-body">{vm.message}</Text>
            <AppInput
              label="Code"
              placeholder="123456"
              keyboardType="number-pad"
              maxLength={6}
              value={vm.code}
              onChangeText={vm.setCode}
              error={vm.errors.code}
            />
            <AppInput
              label="New password"
              placeholder="8+ characters, A-Z, a-z, 0-9, symbol"
              secureTextEntry
              value={vm.password}
              onChangeText={vm.setPassword}
              error={vm.errors.password}
            />
            <View className="gap-1" accessibilityLabel="Password rules">
              {vm.rules.map((rule) => (
                <Text key={rule.label} className={rule.met ? 'text-ink' : 'text-muted'}>
                  {rule.met ? '✓' : '○'} {rule.label}
                </Text>
              ))}
            </View>
            <AppInput
              label="Confirm new password"
              secureTextEntry
              value={vm.confirm}
              onChangeText={vm.setConfirm}
              error={vm.errors.confirm}
            />
            <AppButton label={vm.loading ? 'Saving…' : 'Save new password'} onPress={vm.save} disabled={vm.loading} />
            <Pressable onPress={vm.changeEmail} accessibilityRole="button" className="self-center active:opacity-70">
              <Text className="font-bold text-ink">Use a different email</Text>
            </Pressable>
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}