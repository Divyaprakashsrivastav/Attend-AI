export function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;

  if (h > 0) {
    return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function formatTimelineTime(
  timestamp: number,
  sessionStart?: number,
): string {
  if (!sessionStart) {
    return new Date(timestamp).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  }

  const elapsed = Math.max(0, Math.floor((timestamp - sessionStart) / 1000));
  return `+${formatDuration(elapsed)}`;
}

export function getBleSignalLabel(strength: number): string {
  if (strength >= 80) return "Excellent";
  if (strength >= 60) return "Good";
  if (strength >= 40) return "Fair";
  if (strength >= 20) return "Weak";
  return "Poor";
}

export function getBleSignalColor(strength: number): string {
  if (strength >= 80) return "bg-emerald-500";
  if (strength >= 60) return "bg-cyan-500";
  if (strength >= 40) return "bg-amber-500";
  return "bg-red-500";
}
