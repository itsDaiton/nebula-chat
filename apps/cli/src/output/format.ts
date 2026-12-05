export const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** `in 1h 5m 3s`: how long from `from` until `to`, never negative. */
export const timeLeft = (from: Date, to: Date) => {
  const seconds = Math.max(0, Math.round((to.getTime() - from.getTime()) / 1000));
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  const parts = [h && `${h}h`, m && `${m}m`, (s || seconds === 0) && `${s}s`].filter(Boolean);
  return `in ${parts.join(' ')}`;
};
