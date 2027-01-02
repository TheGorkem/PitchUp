import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { PrimaryButton } from '@/components/Night';
import { applyResult, bestOf, GUEST, newRun, runOver, stageGeo, type GameId } from '@/domain/arcade';
import { useArcadeBoard } from '@/hooks/useArcade';
import { tr } from '@/i18n/tr';
import { saveScore, useScores } from '@/lib/arcadeStore';
import { radius } from '@/theme';
import { JuggleGame } from './JuggleGame';
import { SaveGame } from './SaveGame';
import { ShootGame } from './ShootGame';

type Phase = 'ready' | 'play' | 'over';

/** Bir oyunun tamamı: başlangıç, puan ve haklar, bitiş ve skorun telefona yazılması. */
export function ArcadeGame({ game, uid }: { game: GameId; uid: string | undefined }) {
  const owner = uid ?? GUEST;
  const best = bestOf(useScores(), owner, game);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [phase, setPhase] = useState<Phase>('ready');
  const [round, setRound] = useState(0);
  const [run, setRun] = useState(newRun);
  const [flash, setFlash] = useState<{ id: number; text: string; good: boolean } | null>(null);
  const [record, setRecord] = useState(false);
  // Yarıda çıkılırsa o ana kadarki skor da yazılır.
  const live = useRef({ score: 0, owner });

  useEffect(() => {
    const l = live.current;
    return () => void saveScore(l.owner, game, l.score);
  }, [game]);
  useEffect(() => {
    live.current.owner = owner;
  }, [owner]);
  useEffect(() => {
    if (!flash) return;
    const t = setTimeout(() => setFlash(null), 850);
    return () => clearTimeout(t);
  }, [flash]);

  const start = () => {
    setRun(newRun());
    setRound((n) => n + 1);
    setFlash(null);
    setPhase('play');
  };
  const finish = () => {
    const score = live.current.score;
    live.current.score = 0;
    setRecord(score > best);
    setPhase('over');
    void saveScore(owner, game, score);
  };
  const onResult = (points: number, label: string) => {
    const { run: next, gained } = applyResult(run, points);
    setRun(next);
    live.current.score = next.score;
    setFlash({ id: Date.now(), text: gained ? `${label} +${gained}` : label, good: gained > 0 });
    if (runOver(next)) finish();
  };

  const active = phase === 'play';
  const info = tr.arcade.games[game];
  const geo = size ? stageGeo(size.w, size.h) : null;
  const common = { level: run.level, active, onResult };
  return (
    <View style={styles.root} onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      {/* Yeni turda ve ekran ölçüsü değişince oyun baştan kurulur. */}
      {size && geo ? (
        <View key={`${round}-${size.w}x${size.h}`} style={StyleSheet.absoluteFill}>
          {game === 'juggle' ? (
            <JuggleGame w={size.w} h={size.h} active={active} onOver={finish}
              onTouch={(n) => {
                live.current.score = n;
                setRun((r) => ({ ...r, score: n }));
              }} />
          ) : game === 'save' ? (
            <SaveGame geo={geo} {...common} />
          ) : (
            <ShootGame mode={game} geo={geo} {...common} />
          )}
        </View>
      ) : null}
      <View pointerEvents="none" style={styles.hud}>
        <View>
          <Text style={styles.label}>{tr.arcade.score}</Text>
          <Text testID="score" style={styles.score}>{run.score}</Text>
        </View>
        {run.streak >= 2 ? <Text style={styles.streak}>{tr.arcade.streak(run.streak)}</Text> : null}
        {game === 'juggle' ? null : (
          <View accessible accessibilityLabel={tr.arcade.lives(run.lives)} style={styles.lives}>
            {[0, 1, 2].map((i) => (
              <View key={i} style={[styles.life, i >= run.lives && styles.lifeOff]} />
            ))}
          </View>
        )}
      </View>
      {flash ? (
        <Animated.View key={flash.id} entering={ZoomIn.duration(160)} pointerEvents="none" style={styles.flash}>
          <Text accessibilityLiveRegion="polite" style={[styles.flashText, { color: flash.good ? '#F4D35E' : '#FFFFFF' }]}>{flash.text}</Text>
        </Animated.View>
      ) : null}
      {phase !== 'play' ? (
        <View style={styles.cover}>
          <View style={styles.panel}>
            {phase === 'over' ? (
              <>
                <Text style={styles.title}>{record ? tr.arcade.newBest : tr.arcade.over}</Text>
                <Text style={styles.big}>{run.score}</Text>
                <Text style={styles.how}>{tr.arcade.best(Math.max(best, run.score))}</Text>
                {uid ? <MyRank uid={uid} game={game} /> : <Text style={styles.how}>{tr.arcade.guestHint}</Text>}
              </>
            ) : (
              <>
                <Text style={styles.title}>{info.name}</Text>
                <Text style={styles.how}>{info.how}</Text>
              </>
            )}
            <PrimaryButton label={phase === 'over' ? tr.arcade.again : tr.arcade.start} onPress={start} />
          </View>
        </View>
      ) : null}
    </View>
  );
}

function MyRank({ uid, game }: { uid: string; game: GameId }) {
  const { rows } = useArcadeBoard(uid, game, null, true);
  const me = rows.find((r) => r.userId === uid);
  if (!me || rows.length < 2) return null;
  return <Text style={styles.how}>{tr.arcade.rank(me.rank)}</Text>;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0E2A3B', overflow: 'hidden' },
  hud: { position: 'absolute', left: 20, right: 20, top: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  label: { color: 'rgba(255,255,255,0.75)', fontSize: 12, fontWeight: '600' },
  score: { color: '#fff', fontSize: 30, fontWeight: '800', fontVariant: ['tabular-nums'] },
  streak: { color: '#F4D35E', fontSize: 16, fontWeight: '800' },
  lives: { flexDirection: 'row', gap: 6 },
  life: { width: 16, height: 16, borderRadius: 8, backgroundColor: '#fff' },
  lifeOff: { backgroundColor: 'rgba(255,255,255,0.22)' },
  flash: { position: 'absolute', left: 0, right: 0, top: '56%', alignItems: 'center' },
  flashText: { fontSize: 32, fontWeight: '900', textShadowColor: 'rgba(0,0,0,0.6)', textShadowRadius: 8, textShadowOffset: { width: 0, height: 2 } },
  cover: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(5,14,20,0.62)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  panel: { width: '100%', maxWidth: 360, borderRadius: radius.card, backgroundColor: '#12202A', padding: 24, gap: 12 },
  title: { color: '#fff', fontSize: 24, fontWeight: '800', textAlign: 'center' },
  big: { color: '#F4D35E', fontSize: 56, fontWeight: '900', textAlign: 'center', fontVariant: ['tabular-nums'] },
  how: { color: '#C4D0D6', fontSize: 15, lineHeight: 22, textAlign: 'center' },
});
