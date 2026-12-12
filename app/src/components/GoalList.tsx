import { Pressable, StyleSheet, Text, View } from 'react-native';
import { tr } from '@/i18n/tr';
import type { TeamSide } from '@/domain/types';
import { TEAM_COLORS } from './TeamBuilder';

export type GoalRow = {
  id: string;
  team: TeamSide;
  minute: number | null;
  scorer: string;
  assist: string | null;
  keyPass: string | null;
  ownGoal: boolean;
  deleted: boolean;
};
export type DisputeRow = { id: string; goalId: string; note: string | null; status: 'open' | 'resolved' | 'dismissed' | 'expired' };

type Props = {
  goals: GoalRow[];
  disputes: DisputeRow[];
  canDispute: boolean;
  isScorekeeper: boolean;
  onDispute: (goalId: string) => void;
  onResolve: (disputeId: string, action: 'resolved' | 'dismissed') => void;
};

export function GoalList({ goals, disputes, canDispute, isScorekeeper, onDispute, onResolve }: Props) {
  return (
    <View style={styles.list}>
      {goals
        .filter((g) => !g.deleted)
        .map((g) => {
          const open = disputes.filter((d) => d.goalId === g.id && d.status === 'open');
          return (
            <View key={g.id} style={styles.goal}>
              <View style={styles.row}>
                <View style={[styles.dot, { backgroundColor: TEAM_COLORS[g.team] }]} />
                <Text style={styles.text}>
                  {g.minute !== null ? `${g.minute}' ` : ''}
                  {g.scorer}
                  {g.ownGoal ? ` (${tr.live.ownGoal.toLowerCase()})` : ''}
                  {g.assist ? ` · ${tr.live.assist}: ${g.assist}` : ''}
                  {g.keyPass ? ` · ${tr.live.keyPass}: ${g.keyPass}` : ''}
                </Text>
                {canDispute ? (
                  <Pressable onPress={() => onDispute(g.id)}>
                    <Text style={styles.link}>{tr.disputes.raise}</Text>
                  </Pressable>
                ) : null}
              </View>
              {open.map((d) => (
                <View key={d.id} style={styles.dispute}>
                  <Text style={styles.bold}>{tr.disputes.open}</Text>
                  {d.note ? <Text>{d.note}</Text> : null}
                  {isScorekeeper ? (
                    <View style={styles.row}>
                      <Pressable onPress={() => onResolve(d.id, 'resolved')} style={styles.button}>
                        <Text>{tr.disputes.resolve}</Text>
                      </Pressable>
                      <Pressable onPress={() => onResolve(d.id, 'dismissed')} style={styles.button}>
                        <Text>{tr.disputes.dismiss}</Text>
                      </Pressable>
                    </View>
                  ) : null}
                </View>
              ))}
            </View>
          );
        })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: 8 },
  goal: { gap: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  text: { flex: 1 },
  link: { color: '#1e8449' },
  dispute: { marginLeft: 18, padding: 8, backgroundColor: '#fef5e7', borderRadius: 8, gap: 4 },
  bold: { fontWeight: '600' },
  button: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6 },
});
