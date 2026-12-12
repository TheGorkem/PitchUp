const DAY = 24 * 3600_000;

/** Saat seçiciden gelen bitişin saatini başlangıç gününe koyar; başlangıçtan önce kalırsa ertesi güne kaydırır. */
export function endFromPickedTime(start: Date, picked: Date): Date {
  const pickedMs = picked.getTime() % DAY;
  const startDay = start.getTime() - (start.getTime() % DAY);
  let end = startDay + pickedMs;
  // UTC gün sınırı yerel günle örtüşmeyebilir: en yakın, başlangıçtan sonraki ilk ana getir
  while (end <= start.getTime()) end += DAY;
  while (end - DAY > start.getTime()) end -= DAY;
  return new Date(end);
}
