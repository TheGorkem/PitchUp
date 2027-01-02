import { useEffect, useEffectEvent } from 'react';

/** Her karede çalışır. Oyun hareketi buradan sürülür; "hareketi azalt" ayarı topu hedefe ışınlamasın diye Reanimated süreleri kullanılmaz. */
export function useFrame(cb: (now: number, dt: number) => void, active = true) {
  const run = useEffectEvent(cb);
  useEffect(() => {
    if (!active) return;
    let last = Date.now();
    let id = requestAnimationFrame(function tick() {
      const now = Date.now();
      run(now, Math.min((now - last) / 1000, 0.034));
      last = now;
      id = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(id);
  }, [active]);
}
