import { useBlocks } from '@/hooks/useBlocks';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { tr } from '@/i18n/tr';
import { inviteUrl, setMemberRole } from '@/api/groups';
import { fetchMyParticipations, participantName, setAttendance, type AttendanceChoice } from '@/api/matches';
import { fetchLeaderboard, formatRating } from '@/api/stats';
import { useGroup } from '@/hooks/useGroups';
import { useGroupCards } from '@/hooks/useGroupCards';
import { OverallBadge } from '@/components/PlayerCard';
import { useMatch } from '@/hooks/useMatch';
import { useSession } from '@/hooks/useSession';
import { matchChip, nextMatch, scoreLine, type HubMatch, type MyParticipation } from '@/domain/groupHub';
import { isRanked, rankLeaderboard } from '@/components/Stats';
import { Avatar, FadeInItem, GlassCard, PillSwitch, PressScale, PrimaryButton, ProgressBar, StatusChip } from '@/components/Night';
import { makeStyles, radius, useTheme } from '@/theme';

type Tab = 'matches' | 'ranking' | 'members';

const partsFmt = new Intl.DateTimeFormat('tr-TR', { timeZone: 'Europe/Istanbul', weekday: 'short', day: 'numeric', month: 'short' });
const timeFmt = new Intl.DateTimeFormat('tr-TR', { timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit' });
const part = (iso: string, type: Intl.DateTimeFormatPartTypes) => partsFmt.formatToParts(new Date(iso)).find((p) => p.type === type)?.value ?? '';

export default function GroupScreen() {
  const { night, glass, primaryGlow } = useTheme();
  const styles = useStyles();
  const { isBlocked } = useBlocks();
  const { groupId } = useLocalSearchParams<{ groupId: string }>();
  const { session } = useSession();
  const q = useGroup(groupId);
  const qc = useQueryClient();
  const [tab, setTab] = useState<Tab>('matches');
  const cards = useGroupCards(groupId);
  const board = useQuery({ queryKey: ['leaderboard', groupId], queryFn: () => fetchLeaderboard(groupId) });
  const ids = q.data ? [...q.data.matches, ...q.data.pastMatches].map((m) => m.id) : [];
  const mine = useQuery({
    queryKey: ['my-participations', groupId, ids.join(',')],
    queryFn: () => fetchMyParticipations(ids),
    enabled: ids.length > 0,
  });
  const promote = useMutation({
    mutationFn: (userId: string) => setMemberRole(groupId, userId, 'admin'),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['group', groupId] }),
    onError: (e: Error) => Alert.alert(e.message),
  });

  if (!q.data) return <Stack.Screen options={{ title: '' }} />;
  const { group, members, matches, pastMatches } = q.data;
  const iAmAdmin = members.some((m) => m.user_id === session?.user.id && m.role === 'admin');
  const next = nextMatch(matches);
  const others = [...matches.filter((m) => m.id !== next?.id), ...pastMatches];
  const me = (id: string): MyParticipation => (mine.data as Record<string, MyParticipation> | undefined)?.[id] ?? null;
  const invite = () => Share.share({ message: tr.groups.inviteMessage(group.name, inviteUrl(group.invite_code)) });

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ title: group.name }} />
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.container}>
        {next ? (
          <FadeInItem>
            <NextMatchCard matchId={next.id} groupId={groupId} />
          </FadeInItem>
        ) : (
          <GlassCard>
            <Text style={styles.label}>{tr.groups.nextMatch}</Text>
            <Text style={styles.emptyTitle}>{tr.groups.noNextMatch}</Text>
            <Text style={styles.muted}>{tr.groups.noNextMatchHint}</Text>
          </GlassCard>
        )}

        <View style={styles.tabsRow}>
          <View style={{ flex: 1 }}>
            <PillSwitch<Tab>
              height={40}
              strong={false}
              value={tab}
              onChange={setTab}
              options={[
                { value: 'matches', label: tr.groups.tabMatches },
                { value: 'ranking', label: tr.groups.tabRanking },
                { value: 'members', label: tr.groups.tabMembers },
              ]}
            />
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel={tr.groups.invite} onPress={invite} style={[glass, styles.roundBtn]}>
            <SymbolView name="person.badge.plus" tintColor={night.green} size={18} />
          </Pressable>
        </View>

        {tab === 'matches' ? (
          others.length === 0 ? (
            <Text style={styles.muted}>{tr.groups.noMatches}</Text>
          ) : (
            others.map((m, i) => (
              <FadeInItem key={m.id} index={i + 1}>
                <MatchRow match={m} venue={m.venue_name} chip={matchChip(m, me(m.id))} />
              </FadeInItem>
            ))
          )
        ) : null}

        {tab === 'ranking' ? (
          <>
            <PressScale onPress={() => router.push(`/groups/${groupId}/season`)} style={styles.seasonLink}>
              <View style={{ flex: 1 }}>
                <Text style={styles.seasonTitle}>{tr.season.open}</Text>
                <Text style={styles.muted}>{tr.season.openHint}</Text>
              </View>
              <SymbolView name="chevron.right" tintColor={night.green} size={16} />
            </PressScale>
            <PressScale onPress={() => router.push(`/groups/${groupId}/games`)} style={styles.seasonLink}>
              <View style={{ flex: 1 }}>
                <Text style={styles.seasonTitle}>{tr.games.title}</Text>
                <Text style={styles.muted}>{tr.games.hint}</Text>
              </View>
              <SymbolView name="chevron.right" tintColor={night.green} size={16} />
            </PressScale>
            <PressScale onPress={() => router.push(`/groups/${groupId}/tournaments`)} style={styles.seasonLink}>
              <View style={{ flex: 1 }}>
                <Text style={styles.seasonTitle}>{tr.tournament.list}</Text>
                <Text style={styles.muted}>{tr.tournament.listHint}</Text>
              </View>
              <SymbolView name="chevron.right" tintColor={night.green} size={16} />
            </PressScale>
            <Ranking rows={board.data ?? []} />
          </>
        ) : null}

        {tab === 'members' ? (
          <GlassCard style={styles.listCard}>
            <Text style={styles.listCaption}>{tr.groups.memberCount(members.length)}</Text>
            {session && cards.isSuccess && !cards.data[session.user.id] ? (
              <Pressable onPress={() => router.push(`/card/${groupId}/${session.user.id}`)} style={styles.cardPrompt}>
                <Text style={styles.cardPromptTitle}>{tr.cards.createTitle}</Text>
                <Text style={styles.cardPromptText}>{tr.cards.createHint}</Text>
              </Pressable>
            ) : null}
            {members.map((m, i) => (
              <Pressable key={m.user_id} accessibilityRole="button" onPress={() => router.push(`/card/${groupId}/${m.user_id}`)}
                style={[styles.listRow, i > 0 && styles.divider]}>
                <Avatar name={m.profiles?.display_name ?? '?'} id={m.user_id} size={36} photoUrl={isBlocked(m.user_id) ? null : m.profiles?.avatar_url} />
                {cards.data?.[m.user_id] ? <OverallBadge value={cards.data[m.user_id].overall} form={cards.data[m.user_id].form} /> : null}
                <Text style={styles.rowName}>{m.profiles?.display_name}</Text>
                {m.role === 'admin' ? (
                  <View style={styles.tag}>
                    <Text style={styles.tagText}>{tr.groups.admin}</Text>
                  </View>
                ) : iAmAdmin ? (
                  <Pressable hitSlop={8} onPress={() => promote.mutate(m.user_id)}>
                    <Text style={styles.link}>{tr.groups.makeAdmin}</Text>
                  </Pressable>
                ) : null}
              </Pressable>
            ))}
          </GlassCard>
        ) : null}
      </ScrollView>

      <View style={styles.bottomBar}>
        <PrimaryButton label={`+  ${tr.groups.newMatch}`} onPress={() => router.push({ pathname: '/match/new', params: { groupId } })} />
      </View>
    </View>
  );
}

/** Sıradaki maç kartı + hızlı katılım cevabı. */
function NextMatchCard({ matchId, groupId }: { matchId: string; groupId: string }) {
  const { night, glass, primaryGlow } = useTheme();
  const styles = useStyles();
  const { session } = useSession();
  const qc = useQueryClient();
  const q = useMatch(matchId);
  const attend = useMutation({
    mutationFn: (c: AttendanceChoice) => setAttendance(matchId, c),
    onError: (e: Error) => Alert.alert(e.message),
    onSuccess: () => {
      q.refetch();
      qc.invalidateQueries({ queryKey: ['my-participations', groupId] });
    },
  });
  if (!q.data) return <GlassCard style={{ height: 220 }}>{null}</GlassCard>;
  const { match, participants } = q.data;
  const playing = participants.filter((p) => p.attendance === 'going' && p.role !== 'spectator');
  const mine = participants.find((p) => p.user_id === session?.user.id);
  const choice: AttendanceChoice | null = mine
    ? mine.role === 'spectator' ? 'spectator' : mine.attendance === 'not_going' ? 'not_going' : 'going'
    : null;
  const cap = match.players_per_team * 2;
  const chip = matchChip(match, mine ? { attendance: mine.attendance, role: mine.role } : null);

  return (
    <View style={{ gap: 12 }}>
      <PressScale scaleTo={0.985} onPress={() => router.push(`/match/${matchId}`)}>
        <GlassCard>
          <View style={styles.cardTop}>
            <Text style={styles.label}>{tr.groups.nextMatch}</Text>
            <StatusChip chip={chip} />
          </View>
          <Text style={styles.bigDate}>
            {part(match.starts_at, 'weekday')} {part(match.starts_at, 'day')} {part(match.starts_at, 'month')} · {timeFmt.format(new Date(match.starts_at))}
          </Text>
          <InfoLine icon="mappin.and.ellipse" text={[match.venue_name, match.venue_address].filter(Boolean).join(' · ')} />
          {match.fee_note ? <InfoLine icon="banknote" text={match.fee_note} /> : null}
          <View style={styles.rosterTop}>
            <Text style={styles.rosterText}>{tr.groups.players(playing.length, cap)}</Text>
            <View style={styles.avatarStack}>
              {playing.slice(0, 4).map((p, i) => (
                <View key={p.id} style={[styles.stacked, i > 0 && { marginLeft: -8 }]}>
                  <Avatar name={participantName(p)} id={p.user_id ?? p.id} size={30} />
                </View>
              ))}
              {playing.length > 4 ? (
                <View style={[styles.stacked, styles.more]}>
                  <Text style={styles.moreText}>+{playing.length - 4}</Text>
                </View>
              ) : null}
            </View>
          </View>
          <ProgressBar value={playing.length / cap} />
        </GlassCard>
      </PressScale>
      {match.status === 'planned' ? (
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

function MatchRow({ match, venue, chip }: { match: HubMatch; venue: string; chip: ReturnType<typeof matchChip> }) {
  const { night, glass, primaryGlow } = useTheme();
  const styles = useStyles();
  const score = scoreLine(match);
  return (
    <PressScale onPress={() => router.push(`/match/${match.id}`)} style={[glass, styles.matchRow]}>
      <View style={styles.dateBlock}>
        <Text style={styles.dateMonth}>{part(match.starts_at, 'month')}</Text>
        <Text style={styles.dateDay}>{part(match.starts_at, 'day')}</Text>
        <Text style={styles.dateWeekday}>{part(match.starts_at, 'weekday')}</Text>
      </View>
      <View style={{ flex: 1, gap: 6 }}>
        <Text style={styles.rowTitle}>
          {venue} · {timeFmt.format(new Date(match.starts_at))}
        </Text>
        {score ? <Text style={styles.rowScore}>{score}</Text> : null}
        <StatusChip chip={chip} />
      </View>
      <SymbolView name="chevron.right" tintColor={night.textFaint} size={14} />
    </PressScale>
  );
}

function Ranking({ rows }: { rows: Parameters<typeof rankLeaderboard>[0] }) {
  const { night, glass, primaryGlow } = useTheme();
  const styles = useStyles();
  if (rows.length === 0) return <Text style={styles.muted}>{tr.groups.noRanking}</Text>;
  const sorted = rankLeaderboard(rows);
  return (
    <GlassCard style={styles.listCard}>
      {sorted.map((r, i) => (
        <View key={r.userId} style={[styles.listRow, i > 0 && styles.divider]}>
          <Text style={styles.rank}>{isRanked(r) ? i + 1 : '–'}</Text>
          <Avatar name={r.name} id={r.userId} size={36} />
          <Text testID="lb-name" style={styles.rowName}>
            {r.name}
          </Text>
          <Text style={[styles.rating, isRanked(r) && (r.rating ?? 0) >= 8 && { color: night.green }]}>{formatRating(r.rating, r.ratedMatches)}</Text>
        </View>
      ))}
    </GlassCard>
  );
}

const useStyles = makeStyles((night, glass, primaryGlow) => ({
  seasonLink: { ...glass, borderRadius: radius.row, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: night.greenTint, borderColor: night.greenTint },
  seasonTitle: { color: night.green, fontSize: 16, fontWeight: '700' },
  cardPrompt: { margin: 6, padding: 14, borderRadius: radius.row, backgroundColor: night.greenTint, gap: 4 },
  cardPromptTitle: { color: night.green, fontSize: 16, fontWeight: '700' },
  cardPromptText: { color: night.textSecondary, fontSize: 13, lineHeight: 18 },
  screen: { flex: 1, backgroundColor: night.bg },
  container: { padding: 20, paddingBottom: 120, gap: 16 },
  label: { color: night.textMuted, fontSize: 13, fontWeight: '600', letterSpacing: 0.6, textTransform: 'uppercase' },
  muted: { color: night.textMuted, fontSize: 14 },
  emptyTitle: { color: night.text, fontSize: 20, fontWeight: '700', marginTop: 10, marginBottom: 4 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  bigDate: { color: night.text, fontSize: 26, fontWeight: '700', marginBottom: 12 },
  infoLine: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
  infoIcon: { width: 32, height: 32, borderRadius: 16, backgroundColor: night.fill, alignItems: 'center', justifyContent: 'center' },
  infoText: { color: night.textSecondary, fontSize: 15, flex: 1 },
  rosterTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, marginBottom: 8 },
  rosterText: { color: night.text, fontSize: 15, fontWeight: '600' },
  avatarStack: { flexDirection: 'row' },
  stacked: { borderWidth: 2, borderColor: night.bgRaised, borderRadius: 999 },
  more: { marginLeft: -8, width: 34, height: 34, backgroundColor: night.line, alignItems: 'center', justifyContent: 'center' },
  moreText: { color: night.textSecondary, fontSize: 11, fontWeight: '700' },
  progressTrack: { height: 8, borderRadius: 4, backgroundColor: night.line, overflow: 'hidden' },
  progressFill: { height: 8, borderRadius: 4, backgroundColor: night.green, boxShadow: '0px 0px 12px rgba(91,227,166,0.6)' },
  tabsRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 8 },
  roundBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  matchRow: { borderRadius: radius.row, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 16 },
  dateBlock: { width: 56, height: 68, borderRadius: 16, backgroundColor: night.fill, alignItems: 'center', justifyContent: 'center' },
  dateMonth: { color: night.orange, fontSize: 11, fontWeight: '700', textTransform: 'uppercase' },
  dateDay: { color: night.text, fontSize: 22, fontWeight: '700' },
  dateWeekday: { color: night.textMuted, fontSize: 11, fontWeight: '500' },
  rowTitle: { color: night.text, fontSize: 15, fontWeight: '600' },
  rowScore: { color: night.textSecondary, fontSize: 14 },
  listCard: { paddingVertical: 6, paddingHorizontal: 16 },
  listCaption: { color: night.textMuted, fontSize: 13, paddingTop: 10, paddingBottom: 4 },
  listRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  divider: { borderTopWidth: 1, borderTopColor: night.fill },
  rowName: { color: night.text, fontSize: 16, fontWeight: '500', flex: 1 },
  tag: { backgroundColor: night.line, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 },
  tagText: { color: night.textMuted, fontSize: 12, fontWeight: '600' },
  link: { color: night.green, fontSize: 14, fontWeight: '600' },
  rank: { color: night.textMuted, width: 18, fontSize: 14, fontWeight: '600' },
  rating: { color: night.text, fontSize: 15, fontWeight: '700' },
  bottomBar: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 12, backgroundColor: night.overlay },
}));
