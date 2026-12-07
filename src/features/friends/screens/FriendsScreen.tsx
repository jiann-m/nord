import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { AppButton } from '@/components/ui/AppButton';
import { AppInput } from '@/components/ui/AppInput';
import { Card } from '@/components/ui/Card';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/States';
import { PersonRow } from '../components/PersonRow';
import { useFriendsViewModel } from '../hooks/useFriendsViewModel';

// VIEW: find people, answer requests, see friends. Only shows what the view-model gives it.
export function FriendsScreen() {
  const vm = useFriendsViewModel();

  if (vm.loading) {
    return (
      <View className="flex-1 bg-page p-5">
        <LoadingState label="Loading your friends…" />
      </View>
    );
  }

  if (vm.error) {
    return (
      <View className="flex-1 bg-page p-5">
        <ErrorState message={vm.error} onRetry={vm.retry} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView className="flex-1 bg-page" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerClassName="gap-4 p-5 pb-10" keyboardShouldPersistTaps="handled">
        {vm.actionError ? <Text className="text-danger">{vm.actionError}</Text> : null}

        <Card title="Find people">
          <AppInput
            label="Name"
            placeholder="e.g. Rahma"
            autoCapitalize="words"
            returnKeyType="search"
            value={vm.query}
            onChangeText={vm.setQuery}
            onSubmitEditing={vm.search}
            error={vm.searchError}
          />
          <AppButton label={vm.searching ? 'Searching…' : 'Search'} onPress={vm.search} disabled={vm.searching} />
          {vm.searched && vm.results.length === 0 ? <Text className="text-muted">Nobody with that name.</Text> : null}
          {vm.results.map((person) => (
            <PersonRow
              key={person.id}
              name={person.name}
              disabled={vm.busyId === person.id}
              note={
                person.relation === 'friend'
                  ? 'Already friends'
                  : person.relation === 'outgoing'
                    ? 'Request sent'
                    : person.relation === 'incoming'
                      ? 'Sent you a request'
                      : undefined
              }
              actions={
                person.relation === 'none'
                  ? [{ label: 'Add', onPress: () => vm.add(person.id) }]
                  : person.relation === 'incoming'
                    ? [{ label: 'Accept', onPress: () => vm.accept(person.id) }]
                    : []
              }
            />
          ))}
        </Card>

        {vm.requests.length > 0 ? (
          <Card title={`Requests · ${vm.requests.length}`}>
            {vm.requests.map((person) => (
              <PersonRow
                key={person.id}
                name={person.name}
                note="Wants to be your friend"
                disabled={vm.busyId === person.id}
                actions={[
                  { label: 'Accept', onPress: () => vm.accept(person.id) },
                  { label: 'Decline', onPress: () => vm.decline(person.id), danger: true },
                ]}
              />
            ))}
          </Card>
        ) : null}

        <Card title={vm.friendsTitle}>
          {vm.friends.length === 0 ? (
            <EmptyState title="No friends yet" message="Search for a name above and send a request." />
          ) : (
            vm.friends.map((person) => (
              <PersonRow
                key={person.id}
                name={person.name}
                disabled={vm.busyId === person.id}
                actions={[
                  {
                    label: vm.confirmRemoveId === person.id ? 'Tap again' : 'Remove',
                    onPress: () => vm.remove(person.id),
                    danger: true,
                  },
                ]}
              />
            ))
          )}
        </Card>

        {vm.sent.length > 0 ? (
          <Card title="Sent requests">
            {vm.sent.map((person) => (
              <PersonRow
                key={person.id}
                name={person.name}
                note="Waiting for an answer"
                disabled={vm.busyId === person.id}
                actions={[{ label: 'Cancel', onPress: () => vm.decline(person.id), danger: true }]}
              />
            ))}
          </Card>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}