import { useRef, type ComponentRef } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { tr } from '@/i18n/tr';
import { participantName } from '@/api/matches';
import { fetchScoreDetails } from '@/api/score';
import { fetchMatchScores } from '@/api/stats';
import { fetchAwards } from '@/api/predictions';
import { fetchCourt } from '@/api/court';
import { buildExpose } from '@/domain/expose';
import { ExposeShareCard } from '@/components/share/ExposeShareCard';
import { useMatch } from '@/hooks/useMatch';
import { formatDateTime } from '@/lib/format';
import { LineupShareCard, type LineupTeam } from '@/components/share/LineupShareCard';
import { ResultShareCard } from '@/components/share/ResultShareCard';
import { ShareButton } from '@/components/share/ShareButton';
import { defaultFormation } from '@/domain/formations';
import type { Scorer } from '@/domain/headline';
import type { TeamSide } from '@/domain/types';
import { makeStyles } from '@/theme';

/** Paylaşım resmi: ?kind=lineup kadro, ?kind=result maç sonu manşeti, ?kind=expose ifşa. */
export default function ShareScreen() {
  const styles = useStyles();
  const { matchId, kind } = useLocalSearchParams<{ matchId: string; kind?: string }>();
  const result = kind === 'result';
  const expose = kind === 'expose';
  const q = useMatch(matchId);
  const confirmed = q.data?.match.score_state === 'confirmed';
  const details = useQuery({ queryKey: ['score', matchId], queryFn: () => fetchScoreDetails(matchId), enabled: result && confirmed });
  const scores = useQuery({ queryKey: ['match-scores', matchId], queryFn: () => fetchMatchScores(matchId), enabled: result && confirmed });
  const awards = useQuery({ queryKey: ['awards', matchId], queryFn: () => fetchAwards(matchId), enabled: expose });
  const court = useQuery({ queryKey: ['court', matchId], queryFn: () => fetchCourt(matchId), enabled: expose });
  const card = useRef<ComponentRef<typeof View>>(null);

  const title = expose ? tr.share.exposeTitle : result ? tr.share.result : tr.share.lineup;
  if (!q.data) return <Stack.Screen options={{ title }} />;
  const { match: m, participants } = q.data;
  const when = formatDateTime(m.starts_at);
  const players = participants.filter((p) => p.team && p.attendance === 'going' && p.role !== 'spectator');
  const byId = new Map(participants.map((p) => [p.id, p]));

  let body;
  if (expose) {
    if (!confirmed || m.score_a === null || m.score_b === null) return <Empty title={title} text={tr.share.noExpose} />;
    if (awards.isError || court.isError) return <Empty title={title} text={tr.common.error} />;
    if (!awards.data || !court.data) return <Stack.Screen options={{ title }} />;
    const nameOf = (id: string | null) => {
      if (id === null) return tr.awards.post;
      const p = byId.get(id);
      return p ? participantName(p) : '?';
    };
    const content = buildExpose({
      playerCount: players.length,
      startsAt: m.starts_at,
      awards: awards.data,
      guilty: court.data.filter((c) => c.verdict === 'suclu').map((c) => nameOf(c.accused)),
      nameOf,
    });
    if (!content) return <Empty title={title} text={tr.share.noExpose} />;
    body = <ExposeShareCard ref={card} expose={content} venue={m.venue_name} when={when} scoreA={m.score_a} scoreB={m.score_b} />;
  } else if (!result) {
    const team = (s: TeamSide): LineupTeam => ({
      formation: (s === 'A' ? m.formation_a : m.formation_b) ?? defaultFormation(m.players_per_team),
      players: players.filter((p) => p.team === s).map((p) => ({ id: p.id, name: participantName(p), slot: p.slot })),
      captainId: s === 'A' ? m.captain_a : m.captain_b,
    });
    body = players.length ? <LineupShareCard ref={card} venue={m.venue_name} when={when} teams={{ A: team('A'), B: team('B') }} /> : null;
    if (!body) return <Empty title={title} text={tr.share.noTeams} />;
  } else {
    if (!confirmed || m.score_a === null || m.score_b === null) return <Empty title={title} text={tr.share.noScore} />;
    if (!details.data || !scores.data) return <Stack.Screen options={{ title }} />;
    const scorers: Scorer[] = details.data.lines.flatMap((l) => {
      const p = byId.get(l.participant_id);
      return p?.team ? [{ name: participantName(p), team: p.team, goals: l.goals, assists: l.assists }] : [];
    });
    const mvpRow = scores.data.find((s) => s.is_mvp);
    const mvpP = mvpRow ? byId.get(mvpRow.participant_id) : undefined;
    body = (
      <ResultShareCard
        ref={card}
        matchId={m.id}
        venue={m.venue_name}
        when={when}
        scoreA={m.score_a}
        scoreB={m.score_b}
        scorers={scorers}
        mvp={mvpP?.team ? { name: participantName(mvpP), team: mvpP.team } : null}
      />
    );
  }

  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.container}>
      <Stack.Screen options={{ title }} />
      <View style={styles.frame}>{body}</View>
      <ShareButton target={card} label={expose ? tr.share.expose : title} dialogTitle={title} />
    </ScrollView>
  );
}

function Empty({ title, text }: { title: string; text: string }) {
  const styles = useStyles();
  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title }} />
      <Text style={styles.empty}>{text}</Text>
    </View>
  );
}

const useStyles = makeStyles((night, glass, primaryGlow) => ({
  container: { padding: 16, gap: 16 },
  frame: { alignSelf: 'center', borderRadius: 24, overflow: 'hidden', borderWidth: 1, borderColor: night.glassBorder },
  empty: { color: night.textSecondary, fontSize: 16, textAlign: 'center', marginTop: 40 },
}));
