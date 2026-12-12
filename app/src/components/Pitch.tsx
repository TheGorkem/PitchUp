// Task 8'de saha çizimi ve sürükle-bırak ile doldurulur.
import { Text, View } from 'react-native';
import type { Match, Participant } from '@/api/matches';
import { participantName } from '@/api/matches';

type Props = { match: Match; participants: Participant[] };

export function Pitch({ participants }: Props) {
  return (
    <View>
      {(['A', 'B'] as const).map((t) => (
        <Text key={t}>
          {t}: {participants.filter((p) => p.team === t).map(participantName).join(', ')}
        </Text>
      ))}
    </View>
  );
}
