export function isNight(hour = new Date().getHours()) {
  return hour < 6 || hour >= 18;
}

// Wake only at a day/night boundary. Rendering uses the current local hour.
export function nextBoundary(now = new Date()) {
  const next = new Date(now.getTime());
  const hour = now.getHours();
  next.setHours(hour < 6 ? 6 : hour < 18 ? 18 : 30, 0, 0, 0);
  return Math.max(1000, next.getTime() - now.getTime());
}
