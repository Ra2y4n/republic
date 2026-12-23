export const revenue = (economy: number, copper: number) =>
  Math.round(300 * (0.55 + economy / 100) * (0.8 + 0.002 * copper));
export const BASE_SPENDING = 305;
