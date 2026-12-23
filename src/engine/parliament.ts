export interface Party { id: string; seats: number; attitude: number }
export const share = (attitude: number) => Math.min(1, Math.max(0, 0.5 + 0.25 * attitude));
export const votes = (parties: Party[]) => parties.reduce((n, p) => n + p.seats * share(p.attitude), 0);
export const support = (parties: Party[]) => Math.round((votes(parties) / 120) * 100);
export const shift = (parties: Party[], id: string, by: number): Party[] =>
  parties.map((p) => (p.id === id ? { ...p, attitude: Math.min(2, Math.max(-2, p.attitude + by)) } : p));
