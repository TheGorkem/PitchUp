import { useState } from 'react';
import { Alert, ScrollView } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery } from '@tanstack/react-query';
import { tr } from '@/i18n/tr';
import { participantName } from '@/api/matches';
import { fetchMyMvpVote, fetchMyRatingStatus, submitMvpVote, submitRatings } from '@/api/ratings';
import { useMatch } from '@/hooks/useMatch';
import { RatingForm, type RatingInput } from '@/components/RatingForm';

export default function RateScreen() {
  const { matchId } = useLocalSearchParams<{ matchId: string }>();
  const match = useMatch(matchId);
  const status = useQuery({ queryKey: ['rating-status', matchId], queryFn: () => fetchMyRatingStatus(matchId) });
  const myVote = useQuery({ queryKey: ['mvp-vote', matchId], queryFn: () => fetchMyMvpVote(matchId) });
  const [submitted, setSubmitted] = useState(false);
  const submit = useMutation({
    mutationFn: async ({ scores, mvp }: { scores: RatingInput[]; mvp: string | null }) => {
      if (scores.length) await submitRatings(matchId, scores);
      if (mvp) await submitMvpVote(matchId, mvp);
    },
    onSuccess: () => setSubmitted(true),
    onError: (e: Error) => Alert.alert(e.message),
  });
  if (!match.data || !status.data || myVote.isLoading) return <Stack.Screen options={{ title: tr.rate.title }} />;
  const rateable = new Set(status.data.map((s) => s.ratee_participant_id));
  const ratees = match.data.participants.filter((p) => rateable.has(p.id)).map((p) => ({ id: p.id, name: participantName(p) }));
  const alreadyRated = status.data.some((s) => s.rated);
  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic">
      <Stack.Screen options={{ title: tr.rate.title }} />
      <RatingForm
        ratees={ratees}
        initialMvp={myVote.data ?? null}
        onSubmit={(scores, mvp) => submit.mutate({ scores, mvp })}
        submitted={submitted || alreadyRated || !!myVote.data}
        saving={submit.isPending}
      />
    </ScrollView>
  );
}
