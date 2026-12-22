import { useEffect } from 'react';
import { Alert, ScrollView } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery } from '@tanstack/react-query';
import { tr } from '@/i18n/tr';
import { participantName } from '@/api/matches';
import { fetchScoreDetails, respondScore } from '@/api/score';
import { useMatch } from '@/hooks/useMatch';
import { useSession } from '@/hooks/useSession';
import { supabase } from '@/lib/supabase';
import { neededApprovals } from '@/domain/score';
import { ScoreApproval, type ApprovalRow } from '@/components/ScoreApproval';

export default function ApproveScreen() {
  const { matchId } = useLocalSearchParams<{ matchId: string }>();
  const { session } = useSession();
  const match = useMatch(matchId);
  const details = useQuery({ queryKey: ['score', matchId], queryFn: () => fetchScoreDetails(matchId) });
  useEffect(() => {
    const ch = supabase
      .channel(`approvals:${matchId}:${Date.now()}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'score_approvals', filter: `match_id=eq.${matchId}` }, () => details.refetch())
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [matchId]);
  const respond = useMutation({
    mutationFn: ({ ok, note }: { ok: boolean; note: string }) => respondScore(matchId, ok, note),
    onSuccess: () => {
      details.refetch();
      match.refetch();
    },
    onError: (e: Error) => Alert.alert(e.message),
  });

  if (!match.data || !details.data) return <Stack.Screen options={{ title: tr.approve.title }} />;
  const { match: m, participants, canManage } = match.data;
  const submitter = participants.find((p) => p.user_id === m.score_submitted_by);
  const voters = participants.filter(
    (p) => p.user_id && p.role === 'player' && p.attendance === 'going' && p.user_id !== m.score_submitted_by,
  );
  const current = (pid: string) => details.data.approvals.find((a) => a.participant_id === pid && a.version === m.score_version);
  const rows: ApprovalRow[] = voters.map((p) => {
    const a = current(p.id);
    return { id: p.id, name: participantName(p), decision: (a?.decision as ApprovalRow['decision']) ?? null, note: a?.note ?? null };
  });
  const me = voters.find((p) => p.user_id === session?.user.id);
  const myStats = me ? details.data.lines.find((l) => l.participant_id === me.id) : undefined;
  const confirmed = m.score_state === 'confirmed';
  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic">
      <Stack.Screen options={{ title: tr.approve.title }} />
      <ScoreApproval
        scoreA={m.score_a ?? 0}
        scoreB={m.score_b ?? 0}
        submitterName={submitter ? participantName(submitter) : '?'}
        need={neededApprovals(voters.length)}
        rows={rows}
        confirmed={confirmed}
        myLine={me ? tr.approve.line(myStats?.goals ?? 0, myStats?.assists ?? 0, myStats?.key_passes ?? 0) : undefined}
        myDecision={me ? ((current(me.id)?.decision as 'ok' | 'dispute' | undefined) ?? null) : null}
        onRespond={me ? (ok, note) => respond.mutate({ ok, note }) : undefined}
        onEdit={canManage && !confirmed ? () => router.push(`/match/${matchId}/score`) : undefined}
        onRate={confirmed && participants.some((p) => p.user_id === session?.user.id && p.role === 'player') ? () => router.push(`/match/${matchId}/rate`) : undefined}
        saving={respond.isPending}
      />
    </ScrollView>
  );
}
