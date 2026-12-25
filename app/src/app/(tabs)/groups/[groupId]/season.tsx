import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { tr } from '@/i18n/tr';
import { fetchSeason } from '@/api/season';
import { bestPairs, leaders, rangeStart, seasonBadges, seasonTable, teamOfWeek, type Range } from '@/domain/season';
import { PillSwitch } from '@/components/Night';
import { BadgeList, LeaderList, PairList, SeasonTable, SectionTitle, TeamOfWeek } from '@/components/Season';
import { makeStyles, useTheme } from '@/theme';

export default function SeasonScreen() {
  const { night, glass, primaryGlow } = useTheme();
  const styles = useStyles();
  const { groupId } = useLocalSearchParams<{ groupId: string }>();
  const [range, setRange] = useState<Range>('month');
  const q = useQuery({ queryKey: ['season', groupId, range], queryFn: () => fetchSeason(groupId, rangeStart(range)) });
  const data = useMemo(() => {
    const matches = q.data ?? [];
    const table = seasonTable(matches);
    return {
      matches,
      table,
      scorers: leaders(table, 'goals'),
      assisters: leaders(table, 'assists'),
      week: teamOfWeek(matches),
      badges: seasonBadges(matches),
      pairs: bestPairs(matches),
      names: Object.fromEntries(table.map((r) => [r.userId, r.name])),
    };
  }, [q.data]);

  return (
    <ScrollView style={styles.screen} contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.container}>
      <Stack.Screen options={{ title: tr.season.title }} />
      <PillSwitch<Range>
        height={40}
        strong={false}
        value={range}
        onChange={setRange}
        options={(['month', 'quarter', 'year', 'all'] as Range[]).map((r) => ({ value: r, label: tr.season.ranges[r] }))}
      />
      {q.isSuccess && data.matches.length === 0 ? <Text style={styles.muted}>{tr.season.empty}</Text> : null}
      {data.matches.length ? (
        <>
          <SectionTitle title={tr.season.table} hint={`${tr.season.matches(data.matches.length)} · ${tr.season.tableHint}`} />
          <SeasonTable rows={data.table} />
          {data.week.players.length ? (
            <>
              <SectionTitle title={tr.season.week} hint={tr.season.weekHint} />
              <TeamOfWeek players={data.week.players} />
            </>
          ) : null}
          {data.scorers.length ? (
            <>
              <SectionTitle title={tr.season.scorers} />
              <LeaderList rows={data.scorers} metric="goals" />
            </>
          ) : null}
          {data.assisters.length ? (
            <>
              <SectionTitle title={tr.season.assisters} />
              <LeaderList rows={data.assisters} metric="assists" />
            </>
          ) : null}
          {Object.values(data.badges).some((b) => b.length) ? (
            <>
              <SectionTitle title={tr.season.badges} />
              <BadgeList badges={data.badges} names={data.names} />
            </>
          ) : null}
          {data.pairs.length ? (
            <>
              <SectionTitle title={tr.season.pairs} />
              <PairList pairs={data.pairs} />
            </>
          ) : null}
        </>
      ) : null}
      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const useStyles = makeStyles((night, glass, primaryGlow) => ({
  screen: { flex: 1, backgroundColor: night.bg },
  container: { padding: 20, gap: 12 },
  muted: { color: night.textMuted, fontSize: 15, textAlign: 'center', marginTop: 30 },
}));
