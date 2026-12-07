import { Text, View } from 'react-native';
import type { Challenge } from '@/data/challenges';
import { AppButton } from '@/components/ui/AppButton';
import { Card } from '@/components/ui/Card';
import { ProgressBar } from '@/components/ui/ProgressBar';

type Props = { challenge: Challenge; busy: boolean; onToggle: () => void };

// One challenge: who it is for, the goal, the progress, my friends in it and Join / Leave
export function ChallengeCard({ challenge, busy, onToggle }: Props) {
  const who = challenge.kind === 'team' ? `Team · ${challenge.members} members` : 'Solo';
  const ended = challenge.daysLeft <= 0;
  const timeText = ended ? 'Ended' : `${challenge.daysLeft} ${challenge.daysLeft === 1 ? 'day' : 'days'} left`;
  const caption = `${challenge.progressKm} of ${challenge.targetKm} km · ${timeText}`;

  let buttonLabel = challenge.joined ? 'Leave challenge' : 'Join challenge';
  if (busy) buttonLabel = 'Please wait…';

  return (
    <Card title={challenge.title}>
      <View className="flex-row gap-2">
        <Text className="rounded-full border border-line px-3 py-1 text-xs font-bold text-ink">{who}</Text>
        {challenge.joined ? (
          <Text className="rounded-full bg-ink px-3 py-1 text-xs font-bold text-on-ink">Joined ✓</Text>
        ) : null}
      </View>
      <Text className="text-body">{challenge.description}</Text>
      {challenge.friendsJoined.length > 0 ? (
        <Text className="text-muted">With {challenge.friendsJoined.join(', ')}</Text>
      ) : null}
      <ProgressBar label="Progress" value={challenge.progressKm / challenge.targetKm} caption={caption} />
      {ended && !challenge.joined ? null : (
        <AppButton
          label={buttonLabel}
          variant={challenge.joined ? 'ghost' : 'primary'}
          onPress={onToggle}
          disabled={busy}
        />
      )}
    </Card>
  );
}