import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { tr } from '@/i18n/tr';
import { fetchOpenObjections, objectCard, saveMyCard } from '@/api/cards';
import { fetchMyProfile } from '@/api/profile';
import { useGroup } from '@/hooks/useGroups';
import { groupCardsKey, useGroupCards } from '@/hooks/useGroupCards';
import { useSession } from '@/hooks/useSession';
import { defaultCard } from '@/domain/cards';
import { PlayerCard } from '@/components/PlayerCard';
import { CardEditor, type CardInput } from '@/components/CardEditor';
import { ObjectionForm, type ObjectionInput } from '@/components/ObjectionForm';
import { GlassCard, PressScale } from '@/components/Night';
import { makeStyles, radius, useTheme } from '@/theme';

/** Oyuncu kartı: kendi kartınsa oluştur/düzenle, başkasınınsa gör ve geçiciyse itiraz et. */
export default function CardScreen() {
  const { night, glass, primaryGlow } = useTheme();
  const styles = useStyles();
  const { groupId, userId } = useLocalSearchParams<{ groupId: string; userId: string }>();
  const { session } = useSession();
  const qc = useQueryClient();
  const group = useGroup(groupId);
  const cards = useGroupCards(groupId);
  const profile = useQuery({ queryKey: ['my-profile'], queryFn: fetchMyProfile });
  const objections = useQuery({ queryKey: ['objections', groupId, userId], queryFn: () => fetchOpenObjections(groupId, userId) });
  const [editing, setEditing] = useState(false);
  const [objecting, setObjecting] = useState(false);

  const refresh = () => {
    qc.invalidateQueries({ queryKey: groupCardsKey(groupId) });
    qc.invalidateQueries({ queryKey: ['objections', groupId, userId] });
  };
  const save = useMutation({
    mutationFn: (c: CardInput) => saveMyCard(groupId, c),
    onSuccess: () => { setEditing(false); refresh(); },
    onError: (e: Error) => Alert.alert(e.message),
  });
  const object = useMutation({
    mutationFn: (o: ObjectionInput) => objectCard(groupId, userId, o),
    onSuccess: (r) => { setObjecting(false); refresh(); Alert.alert(r.status === 'applied' ? tr.cards.applied : tr.cards.objectSent); },
    onError: (e: Error) => Alert.alert(e.message),
  });

  const isMe = session?.user.id === userId;
  const card = cards.data?.[userId];
  const member = group.data?.members.find((m) => m.user_id === userId);
  const name = member?.profiles?.display_name ?? '';
  const nameById = (id: string | null) => group.data?.members.find((m) => m.user_id === id)?.profiles?.display_name ?? '?';
  const fresh: CardInput = { position: (profile.data?.preferred_position as CardInput['position']) ?? 'mid', ...defaultCard() };

  return (
    <ScrollView
      testID="card-screen"
      contentInsetAdjustmentBehavior="automatic"
      automaticallyAdjustKeyboardInsets
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.container}>
      <Stack.Screen options={{ title: isMe ? tr.cards.myCard : name }} />
      {cards.isLoading ? <Text style={styles.muted}>{tr.common.loading}</Text> : null}
      {cards.isError ? <Text style={styles.muted}>{tr.common.error}</Text> : null}

      {card && !editing ? (
        <PlayerCard name={name} id={userId} position={card.position} base={card.base} drops={card.drops}
          reasons={card.reasons} status={card.status} windowMatches={card.windowMatches}
          nickname={member?.profiles?.nickname} shirtNumber={member?.profiles?.shirt_number} photoUrl={member?.profiles?.avatar_url} />
      ) : null}

      {cards.isSuccess && !card && !isMe ? <Text style={styles.muted}>{tr.cards.noCard}</Text> : null}

      {isMe && cards.isSuccess && (!card || editing) ? (
        <View style={{ gap: 10 }}>
          <Text style={styles.title}>{card ? tr.cards.edit : tr.cards.createTitle}</Text>
          <Text style={styles.muted}>{card ? tr.cards.editHint : tr.cards.createHint}</Text>
          <CardEditor initial={card ? { position: card.position, ...card.base } : fresh} busy={save.isPending} onSave={(c) => save.mutate(c)} />
        </View>
      ) : null}

      {isMe && card && !editing ? (
        card.status === 'locked' ? (
          <Text style={styles.muted}>{tr.cards.lockedHint}</Text>
        ) : (
          <PressScale style={[glass, styles.action]} onPress={() => setEditing(true)}>
            <Text style={styles.actionText}>{tr.cards.edit}</Text>
          </PressScale>
        )
      ) : null}

      {!isMe && card?.status === 'provisional' ? (
        objecting ? (
          <GlassCard style={{ padding: 16 }}>
            <ObjectionForm busy={object.isPending} onSubmit={(o) => object.mutate(o)} />
          </GlassCard>
        ) : (
          <PressScale style={[glass, styles.action]} onPress={() => setObjecting(true)}>
            <Text style={[styles.actionText, { color: night.orange }]}>{tr.cards.object}</Text>
          </PressScale>
        )
      ) : null}

      {objections.data && objections.data.length > 0 ? (
        <GlassCard style={{ padding: 16, gap: 10 }}>
          <Text style={styles.title}>{tr.cards.objections}</Text>
          {objections.data.map((o) => (
            <View key={o.id} style={{ gap: 2 }}>
              <Text style={styles.objHead}>
                {`${tr.cards.attrs[o.attribute]}${o.suggested ? ` → ${o.suggested}` : ''} · ${nameById(o.raised_by)}`}
              </Text>
              <Text style={styles.muted}>{o.note}</Text>
            </View>
          ))}
        </GlassCard>
      ) : null}
    </ScrollView>
  );
}

const useStyles = makeStyles((night, glass, primaryGlow) => ({
  container: { padding: 20, gap: 16, paddingBottom: 60 },
  title: { color: night.text, fontSize: 18, fontWeight: '700' },
  muted: { color: night.textMuted, fontSize: 14, lineHeight: 20 },
  action: { borderRadius: radius.pill, height: 52, alignItems: 'center', justifyContent: 'center' },
  actionText: { color: night.text, fontSize: 16, fontWeight: '600' },
  objHead: { color: night.text, fontWeight: '700' },
}));
