/** Normal causes move a stat by at most 6 a month, within 0 to 100. */
export function applyMonthly(value: number, deltas: number[]): number {
  const total = Math.max(-6, Math.min(6, deltas.reduce((a, b) => a + b, 0)));
  return Math.max(0, Math.min(100, value + total));
}
/** Intended effect scaled by State Capacity and luck (0.85 to 1.15). */
export function effect(intended: number, capacity: number, roll: number): number {
  return intended * (capacity / 100) * (0.85 + 0.3 * roll);
}
/** Events may exceed the monthly cap, but stats stay within 0 to 100. */
export function applyEventStats<T extends Record<string, number>>(stats: T, changes: Record<string, number>): T {
  const out: Record<string, number> = { ...stats };
  for (const [k, v] of Object.entries(changes)) if (k in out) out[k] = Math.max(0, Math.min(100, out[k] + v));
  return out as T;
}
