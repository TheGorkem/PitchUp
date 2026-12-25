const dateFmt = new Intl.DateTimeFormat('tr-TR', {
  timeZone: 'Europe/Istanbul', weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
});
const timeFmt = new Intl.DateTimeFormat('tr-TR', { timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit' });

/** "Cum 13 Ara 21:00" */
export const formatDateTime = (iso: string) => dateFmt.format(new Date(iso));
/** "22:00" */
export const formatTime = (iso: string) => timeFmt.format(new Date(iso));
