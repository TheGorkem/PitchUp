import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { tr } from '@/i18n/tr';
import { endFromPickedTime } from '@/domain/matchTime';
import { formatDateTime, formatTime } from '@/lib/format';

export type MatchInput = {
  venueName: string;
  venueAddress: string;
  mapUrl: string;
  startsAt: Date;
  endsAt: Date;
  playersPerTeam: number;
  feeNote: string;
};

type Props = { initial?: Partial<MatchInput>; onSubmit: (m: MatchInput) => void; saving?: boolean };

const HOUR = 3600_000;
export const MIN_PLAYERS = 4;
export const MAX_PLAYERS = 11;

function nextEvening(): Date {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(21, 0, 0, 0);
  return d;
}

function pick(value: Date, mode: 'date' | 'time', onChange: (d: Date) => void) {
  if (Platform.OS === 'android') {
    DateTimePickerAndroid.open({ value, mode, is24Hour: true, onChange: (_e, d) => d && onChange(d) });
  }
}

export function MatchForm({ initial, onSubmit, saving }: Props) {
  const [venueName, setVenueName] = useState(initial?.venueName ?? '');
  const [venueAddress, setVenueAddress] = useState(initial?.venueAddress ?? '');
  const [mapUrl, setMapUrl] = useState(initial?.mapUrl ?? '');
  const [startsAt, setStartsAt] = useState(initial?.startsAt ?? nextEvening());
  const [endsAt, setEndsAt] = useState(initial?.endsAt ?? new Date((initial?.startsAt ?? nextEvening()).getTime() + HOUR));
  const [playersPerTeam, setPlayersPerTeam] = useState(initial?.playersPerTeam ?? 7);
  const [feeNote, setFeeNote] = useState(initial?.feeNote ?? '');
  const [error, setError] = useState<string | null>(null);
  const [iosPicker, setIosPicker] = useState<null | 'start' | 'end'>(null);

  const moveStart = (d: Date) => {
    const duration = endsAt.getTime() - startsAt.getTime();
    setStartsAt(d);
    setEndsAt(new Date(d.getTime() + (duration > 0 ? duration : HOUR)));
  };

  const submit = () => {
    if (!venueName.trim()) return setError(tr.match.venueRequired);
    if (endsAt <= startsAt) return setError(tr.match.endBeforeStart);
    setError(null);
    onSubmit({
      venueName: venueName.trim(),
      venueAddress: venueAddress.trim(),
      mapUrl: mapUrl.trim(),
      startsAt,
      endsAt,
      playersPerTeam,
      feeNote: feeNote.trim(),
    });
  };

  const field = (label: string, value: string, set: (s: string) => void, extra?: object) => (
    <TextInput accessibilityLabel={label} placeholder={label} value={value} onChangeText={set} style={styles.input} {...extra} />
  );

  return (
    <View style={styles.container}>
      {field(tr.match.venueName, venueName, setVenueName, { maxLength: 80 })}
      {field(tr.match.venueAddress, venueAddress, setVenueAddress)}
      {field(tr.match.mapUrl, mapUrl, setMapUrl, { autoCapitalize: 'none', keyboardType: 'url' })}

      <View style={styles.row}>
        <Pressable style={styles.time} onPress={() => (Platform.OS === 'ios' ? setIosPicker('start') : pick(startsAt, 'date', moveStart))}>
          <Text style={styles.label}>{tr.match.start}</Text>
          <Text>{formatDateTime(startsAt.toISOString())}</Text>
        </Pressable>
        <Pressable style={styles.time} onPress={() => (Platform.OS === 'ios' ? setIosPicker('end') : pick(endsAt, 'time', (d) => setEndsAt(endFromPickedTime(startsAt, d))))}>
          <Text style={styles.label}>{tr.match.end}</Text>
          <Text>{formatTime(endsAt.toISOString())}</Text>
        </Pressable>
      </View>
      {Platform.OS === 'android' ? (
        <Pressable onPress={() => pick(startsAt, 'time', moveStart)}>
          <Text style={styles.link}>{tr.match.start}: {formatTime(startsAt.toISOString())}</Text>
        </Pressable>
      ) : null}
      {iosPicker ? (
        <DateTimePicker
          value={iosPicker === 'start' ? startsAt : endsAt}
          mode={iosPicker === 'start' ? 'datetime' : 'time'}
          display="inline"
          locale="tr-TR"
          onChange={(_e, d) => d && (iosPicker === 'start' ? moveStart(d) : setEndsAt(endFromPickedTime(startsAt, d)))}
        />
      ) : null}

      <View style={styles.row}>
        <Text style={styles.label}>{tr.match.playersPerTeam}</Text>
        <Pressable accessibilityLabel={tr.match.fewerPlayers} onPress={() => setPlayersPerTeam((n) => Math.max(MIN_PLAYERS, n - 1))} style={styles.step}>
          <Text>−</Text>
        </Pressable>
        <Text style={styles.count}>{playersPerTeam}</Text>
        <Pressable accessibilityLabel={tr.match.morePlayers} onPress={() => setPlayersPerTeam((n) => Math.min(MAX_PLAYERS, n + 1))} style={styles.step}>
          <Text>+</Text>
        </Pressable>
      </View>
      {field(tr.match.feeNote, feeNote, setFeeNote)}
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Pressable accessibilityRole="button" disabled={saving} onPress={submit} style={styles.button}>
        <Text style={styles.buttonText}>{tr.common.save}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 12, padding: 16 },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  time: { flex: 1, borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 12 },
  label: { fontWeight: '600' },
  link: { color: '#1e8449' },
  step: { borderWidth: 1, borderColor: '#ccc', borderRadius: 16, width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  count: { fontSize: 18, fontWeight: '600', minWidth: 24, textAlign: 'center' },
  error: { color: '#c0392b' },
  button: { backgroundColor: '#1e8449', borderRadius: 8, padding: 14, alignItems: 'center' },
  buttonText: { color: '#fff', fontWeight: '600' },
});
