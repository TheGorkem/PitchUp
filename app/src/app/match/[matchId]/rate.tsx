import { useState } from 'react';
import { Alert, ScrollView } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery } from '@tanstack/react-query';
import { tr } from '@/i18n/tr';
import { participantName } from '@/api/matches';
import { fetchMyMvpVote, fetchMyRatingStatus, submitMvpVote, submitRatings } from '@/api/ratings';
import { useMatch } from '@/hooks/useMatch';
import { RatingForm, type RatingInput } from '@/components/RatingForm';
import { fetchMyFunVotes, submitFunVotes, type FunCategory } from '@/api/predictions';

export default function RateScreen() {
  const { matchId } = useLocalSearchParams<{ matchId: string }>();
  const match = useMatch(matchId);
  const status = useQuery({ queryKey: ['rating-status', matchId], queryFn: () => fetchMyRatingStatus(matchId) });
  const myVote = useQuery({ queryKey: ['mvp-vote', matchId], queryFn: () => fetchMyMvpVote(matchId) });
  const myFun = useQuery({ queryKey: ['fun-votes', matchId], queryFn: () => fetchMyFunVotes(matchId) });
  const [submitted, setSubmitted] = useState(false);
  const submit = useMutation({
    mutationFn: async ({ scores, mvp, fun }: { scores: RatingInput[]; mvp: string | null; fun: Partial<Record<FunCategory, string>> }) => {
      if (scores.length) await submitRatings(matchId, scores);
      if (mvp) await submitMvpVote(matchId, mvp);
      await submitFunVotes(matchId, fun);
    },
    onSuccess: () => setSubmitted(true),
    onError: (e: Error) => Alert.alert(e.message),
  });
  if (!match.data || !status.data || myVote.isLoading || myFun.isLoading) return <Stack.Screen options={{ title: tr.rate.title }} />;
  const rateable = new Set(status.data.map((s) => s.ratee_participant_id));
  const ratees = match.data.participants.filter((p) => rateable.has(p.id)).map((p) => ({ id: p.id, name: participantName(p) }));
  const alreadyRated = status.data.some((s) => s.rated);
  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic">
      <Stack.Screen options={{ title: tr.rate.title }} />
      <RatingForm
        ratees={ratees}
        initialMvp={myVote.data ?? null}
        initialFun={myFun.data ?? {}}
        onSubmit={(scores, mvp, fun) => submit.mutate({ scores, mvp, fun })}
        submitted={submitted || alreadyRated || !!myVote.data || Object.keys(myFun.data ?? {}).length > 0}
        saving={submit.isPending}
      />
    </ScrollView>
  );
}
