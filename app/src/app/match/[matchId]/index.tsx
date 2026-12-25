import { useBlocks } from '@/hooks/useBlocks';
import { useState } from 'react';
import { Alert, Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useMutation, useQuery } from '@tanstack/react-query';
import { tr } from '@/i18n/tr';
import { addGuest, participantName, removeParticipant, setAttendance, type AttendanceChoice, type Participant } from '@/api/matches';
import { useMatch } from '@/hooks/useMatch';
import { useGroupCards } from '@/hooks/useGroupCards';
import { MatchPreviewFor } from '@/components/MatchPreview';
import { PredictionsCard } from '@/components/Predictions';
import { fetchPredictions, savePredictions, setFormaGoal } from '@/api/predictions';
import { captainSide } from '@/api/captains';
import { useSession } from '@/hooks/useSession';
import { formatDateTime, formatTime } from '@/lib/format';
import { Pitch } from '@/components/Pitch';
import { TEAM_COLORS } from '@/components/TeamBuilder';
import { Avatar, FadeInItem, GlassCard, PillSwitch, PressScale, PrimaryButton, ProgressBar } from '@/components/Night';
import { defaultFormation } from '@/domain/formations';
import { matchPhase } from '@/domain/score';
import { currentStep, MATCH_STEPS } from '@/domain/matchSteps';
import { makeStyles, radius, useTheme } from '@/theme';

type Action = { label: string; href: string };

export default function MatchDetail() {
  const { night, glass, primaryGlow } = useTheme();
  const styles = useStyles();
  const { isBlocked } = useBlocks();
  const { matchId } = useLocalSearchParams<{ matchId: string }>();
  const { session } = useSession();
  const q = useMatch(matchId);
  const cards = useGroupCards(q.data?.match.group_id);
  const [guest, setGuest] = useState('');
  const onError = (e: Error) => Alert.alert(e.message);
  const attend = useMutation({ mutationFn: (c: AttendanceChoice) => setAttendance(matchId, c), onError, onSuccess: () => q.refetch() });
  const addG = useMutation({ mutationFn: () => addGuest(matchId, guest), onError, onSuccess: () => { setGuest(''); q.refetch(); } });
  const remove = useMutation({ mutationFn: removeParticipant, onError, onSuccess: () => q.refetch() });
  const preds = useQuery({ queryKey: ['predictions', matchId], queryFn: () => fetchPredictions(matchId) });
  const savePreds = useMutation({
    mutationFn: ({ goals, forma }: { goals: Record<string, number>; forma: string | null }) => savePredictions(matchId, goals, forma),
    onError,
    onSuccess: () => preds.refetch(),
  });
  const forma = useMutation({ mutationFn: (pid: string | null) => setFormaGoal(matchId, pid), onError, onSuccess: () => preds.refetch() });

  if (!q.data) return <Stack.Screen options={{ title: '' }} />;
  const { match, participants, canManage } = q.data;
  const playing = participants.filter((p) => p.attendance === 'going' && p.role !== 'spectator');
  const waitlist = participants.filter((p) => p.attendance === 'waitlist');
  const spectators = participants.filter((p) => p.role === 'spectator');
  const me = participants.find((p) => p.user_id === session?.user.id);
  const myStatus = me ? (me.role === 'spectator' ? 'spectator' : me.attendance) : null;
  const choice: AttendanceChoice | null = myStatus === 'spectator' ? 'spectator' : myStatus === 'not_going' ? 'not_going' : myStatus ? 'going' : null;
  const phase = matchPhase(match);
  const iPlayed = me?.role === 'player' && me.attendance === 'going';
  const hasTeams = playing.some((p) => p.team);
  const step = currentStep(phase, hasTeams);
  const cap = match.players_per_team * 2;
  // Maç başladıktan sonra katılım, takım kurma ve misafir ekleme kapanır; sıradaki iş skor.
  const planned = match.status === 'planned' && phase === 'planned';

  // Ana işlem altta; ikincil işlemler listede.
  const actions: Action[] = [];
  if (canManage && planned) actions.push({ label: tr.match.buildTeams, href: `/match/${matchId}/teams` });
  if (!canManage && planned && !match.teams_locked && captainSide(match, participants, session?.user.id)) {
    actions.push({ label: tr.captain.arrange, href: `/match/${matchId}/teams` });
  }
  if (phase === 'enterScore' && canManage) actions.push({ label: tr.match.enterScore, href: `/match/${matchId}/score` });
  if (phase === 'rating' && iPlayed) actions.push({ label: tr.match.rate, href: `/match/${matchId}/rate` });
  if (phase === 'pending' || phase === 'rating') actions.push({ label: tr.match.approveScore, href: `/match/${matchId}/approve` });
  if (phase === 'rating' || phase === 'results') actions.push({ label: tr.match.summary, href: `/match/${matchId}/summary` });
  // Maç bitince herkes mahkemeye girebilir.
  if (match.status === 'ended' || match.status === 'finalized') actions.push({ label: tr.court.title, href: `/match/${matchId}/court` });
  const [primary, ...secondary] = actions;

  const person = (p: Participant, i: number) => (
    <View key={p.id} style={[styles.listRow, i > 0 && styles.divider]}>
      <Avatar name={participantName(p)} id={p.user_id ?? p.id} size={34} photoUrl={isBlocked(p.user_id) ? null : p.profiles?.avatar_url} />
      <Text style={styles.rowName}>
        {participantName(p)}
        {p.role === 'guest' ? <Text style={styles.muted}>{`  ${tr.match.guest}`}</Text> : null}
      </Text>
      {canManage && planned && p.user_id !== session?.user.id ? (
        <Pressable hitSlop={8} onPress={() => remove.mutate(p.id)}>
          <Text style={styles.danger}>{tr.match.remove}</Text>
        </Pressable>
      ) : null}
    </View>
  );

  const list = (title: string, people: Participant[]) =>
    people.length ? (
      <FadeInItem index={2}>
        <GlassCard style={styles.listCard}>
          <Text style={styles.listCaption}>{title}</Text>
          {people.map(person)}
        </GlassCard>
      </FadeInItem>
    ) : null;

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ title: match.venue_name }} />
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={[styles.container, primary && { paddingBottom: 120 }]}>
        <View style={styles.steps}>
          {MATCH_STEPS.map((s, i) => (
            <View key={s} style={styles.stepItem}>
              <View style={[styles.stepDot, i < step && styles.stepDone, i === step && styles.stepNow]}>
                <Text style={[styles.stepNum, i < step && { color: night.bg }]}>{i < step ? '✓' : i + 1}</Text>
              </View>
              <Text style={[styles.stepLabel, i <= step && { color: night.text }]}>{tr.match.steps[s]}</Text>
            </View>
          ))}
        </View>

        <FadeInItem>
        <GlassCard>
          <Text style={styles.when}>
            {formatDateTime(match.starts_at)} – {formatTime(match.ends_at)}
          </Text>
          <InfoLine icon="mappin.and.ellipse" text={[match.venue_name, match.venue_address].filter(Boolean).join(' · ')} />
          {match.fee_note ? <InfoLine icon="banknote" text={match.fee_note} /> : null}
          {match.map_url ? (
            <Pressable onPress={() => Linking.openURL(match.map_url!)} style={styles.mapBtn}>
              <SymbolView name="map" tintColor={night.green} size={15} />
              <Text style={styles.link}>{tr.match.openMap}</Text>
            </Pressable>
          ) : null}
          <View style={styles.rosterTop}>
            <Text style={styles.rosterText}>{tr.match.roster(playing.length, cap)}</Text>
            {myStatus ? <Text style={styles.myStatus}>{tr.match.myStatus[myStatus]}</Text> : null}
          </View>
          <ProgressBar value={playing.length / cap} />
        </GlassCard>
        </FadeInItem>

        {planned ? (
          <PillSwitch<AttendanceChoice>
            value={choice}
            disabled={attend.isPending}
            onChange={(c) => attend.mutate(c)}
            options={[
              { value: 'going', label: tr.match.going },
              { value: 'not_going', label: tr.match.notGoing },
              { value: 'spectator', label: tr.match.spectator },
            ]}
          />
        ) : null}

        {hasTeams ? (
          <FadeInItem index={1}>
          <GlassCard style={{ gap: 12 }}>
            <Text style={styles.label}>{tr.match.teams}</Text>
            {(['A', 'B'] as const).map((t) => (
              <View key={t} style={{ gap: 6 }}>
                <Text style={{ fontWeight: '700', color: TEAM_COLORS[t] }}>{tr.teams.teamName[t]}</Text>
                <Pitch
                  formation={(t === 'A' ? match.formation_a : match.formation_b) ?? defaultFormation(match.players_per_team)}
                  color={TEAM_COLORS[t]}
                  players={playing.filter((p) => p.team === t).map((p) => ({ id: p.id, name: participantName(p), slot: p.slot }))}
                  captainIds={[match.captain_a, match.captain_b]}
                />
              </View>
            ))}
            {playing.some((p) => !p.team) ? (
              <Text style={styles.muted}>
                {tr.match.unassigned}: {playing.filter((p) => !p.team).map(participantName).join(', ')}
              </Text>
            ) : null}
          </GlassCard>
          </FadeInItem>
        ) : null}

        {hasTeams && cards.data ? (
          <FadeInItem index={2}>
            <MatchPreviewFor
              matchId={matchId}
              playing={playing}
              cards={cards.data}
              nameOf={(p) => participantName(playing.find((x) => x.id === p.id)!)}
              minutes={Math.max(20, Math.round((new Date(match.ends_at).getTime() - new Date(match.starts_at).getTime()) / 60_000)) || 60}
              actual={match.score_state === 'confirmed' && match.score_a !== null && match.score_b !== null ? [match.score_a, match.score_b] : undefined}
            />
          </FadeInItem>
        ) : null}

        {preds.data && playing.length >= 2 && (me?.attendance === 'going' || !preds.data.open) ? (
          <FadeInItem index={2}>
            <PredictionsCard
              summary={preds.data}
              players={playing.map((p) => ({ id: p.id, name: participantName(p), team: p.team }))}
              canManage={canManage}
              ended={match.status === 'ended' || match.status === 'finalized'}
              onSave={(goals, f) => savePreds.mutate({ goals, forma: f })}
              onSetForma={(pid) => forma.mutate(pid)}
              saving={savePreds.isPending}
              saved={savePreds.isSuccess}
            />
          </FadeInItem>
        ) : null}

        {list(tr.match.roster(playing.length, cap), playing)}
        {list(tr.match.waitlist, waitlist)}
        {list(tr.match.spectators, spectators)}

        {canManage && planned ? (
          <View style={[glass, styles.inputWrap]}>
            <TextInput
              placeholder={tr.match.guestPlaceholder}
              placeholderTextColor={night.textFaint}
              keyboardAppearance="dark"
              value={guest}
              onChangeText={setGuest}
              style={styles.input}
            />
            <Pressable disabled={!guest.trim()} onPress={() => addG.mutate()} style={[styles.smallBtn, !guest.trim() && { opacity: 0.5 }]}>
              <Text style={styles.smallBtnText}>{tr.match.addGuest}</Text>
            </Pressable>
          </View>
        ) : null}

        {secondary.map((a) => (
          <PressScale key={a.href} onPress={() => router.push(a.href as never)} style={[glass, styles.secondary]}>
            <Text style={styles.secondaryText}>{a.label}</Text>
            <SymbolView name="chevron.right" tintColor={night.textFaint} size={14} />
          </PressScale>
        ))}
      </ScrollView>

      {primary ? (
        <View style={styles.bottomBar}>
          <PrimaryButton label={primary.label} onPress={() => router.push(primary.href as never)} />
        </View>
      ) : null}
    </View>
  );
}

function InfoLine({ icon, text }: { icon: string; text: string }) {
  const { night, glass, primaryGlow } = useTheme();
  const styles = useStyles();
  return (
    <View style={styles.infoLine}>
      <View style={styles.infoIcon}>
        <SymbolView name={icon as never} tintColor={night.green} size={15} />
      </View>
      <Text style={styles.infoText}>{text}</Text>
    </View>
  );
}

const useStyles = makeStyles((night, glass, primaryGlow) => ({
  screen: { flex: 1, backgroundColor: night.bg },
  container: { padding: 20, gap: 16 },
  steps: { flexDirection: 'row', justifyContent: 'space-between' },
  stepItem: { alignItems: 'center', gap: 6, flex: 1 },
  stepDot: { width: 26, height: 26, borderRadius: 13, backgroundColor: night.glassStrong, alignItems: 'center', justifyContent: 'center' },
  stepDone: { backgroundColor: night.green },
  stepNow: { borderWidth: 2, borderColor: night.green, backgroundColor: night.greenTint },
  stepNum: { color: night.textSecondary, fontSize: 12, fontWeight: '700' },
  stepLabel: { color: night.textFaint, fontSize: 11, fontWeight: '600' },
  label: { color: night.textMuted, fontSize: 13, fontWeight: '600', letterSpacing: 0.6, textTransform: 'uppercase' },
  when: { color: night.text, fontSize: 22, fontWeight: '700', marginBottom: 12 },
  infoLine: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
  infoIcon: { width: 32, height: 32, borderRadius: 16, backgroundColor: night.fill, alignItems: 'center', justifyContent: 'center' },
  infoText: { color: night.textSecondary, fontSize: 15, flex: 1 },
  mapBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6 },
  link: { color: night.green, fontSize: 15, fontWeight: '600' },
  rosterTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, marginBottom: 8 },
  rosterText: { color: night.text, fontSize: 15, fontWeight: '600' },
  myStatus: { color: night.green, fontSize: 13, fontWeight: '600' },
  progressTrack: { height: 8, borderRadius: 4, backgroundColor: night.line, overflow: 'hidden' },
  progressFill: { height: 8, borderRadius: 4, backgroundColor: night.green },
  muted: { color: night.textMuted, fontSize: 14 },
  listCard: { paddingVertical: 6, paddingHorizontal: 16 },
  listCaption: { color: night.textMuted, fontSize: 13, paddingTop: 10, paddingBottom: 4 },
  listRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 9 },
  divider: { borderTopWidth: 1, borderTopColor: night.fill },
  rowName: { color: night.text, fontSize: 16, fontWeight: '500', flex: 1 },
  danger: { color: night.danger, fontSize: 14, fontWeight: '600' },
  inputWrap: { borderRadius: radius.pill, height: 56, flexDirection: 'row', alignItems: 'center', paddingLeft: 18, paddingRight: 6, gap: 8 },
  input: { flex: 1, color: night.text, fontSize: 16 },
  smallBtn: { height: 44, borderRadius: radius.pill, paddingHorizontal: 16, justifyContent: 'center', backgroundColor: night.glassStrong },
  smallBtnText: { color: night.text, fontWeight: '600', fontSize: 15 },
  secondary: { borderRadius: radius.row, padding: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  secondaryText: { color: night.text, fontSize: 16, fontWeight: '600' },
  bottomBar: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 28, backgroundColor: night.overlay },
}));
