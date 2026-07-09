export function rssiToPercent(rssi: number): number {
  const min = -90;
  const max = -30;
  const clamped = Math.min(max, Math.max(min, rssi));
  return Math.round(((clamped - min) / (max - min)) * 100);
}

export function getSignalColor(strength: number): string {
  if (strength >= 75) return "text-emerald-400";
  if (strength >= 50) return "text-cyan-400";
  if (strength >= 25) return "text-amber-400";
  return "text-red-400";
}

export function getSignalBarColor(strength: number): string {
  if (strength >= 75) return "bg-emerald-500";
  if (strength >= 50) return "bg-cyan-500";
  if (strength >= 25) return "bg-amber-500";
  return "bg-red-500";
}

export function getSignalLabel(strength: number): string {
  if (strength >= 75) return "Excellent";
  if (strength >= 50) return "Good";
  if (strength >= 25) return "Fair";
  return "Weak";
}

export function formatUptime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}m ${String(s).padStart(2, "0")}s`;
}

export function formatEventTime(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}
