// The same stops drive the painted gradients, their moving tips and the legend.
export const statisticColors = {
  blue: "var(--stat-blue)",
  indigo: "var(--stat-indigo)",
  violet: "var(--stat-violet)",
  fuchsia: "var(--stat-fuchsia)",
  pink: "var(--stat-pink)",
  remaining: "rgb(255 255 255 / 85%)",
} as const;

export const statisticStops = [
  { at: 0, color: statisticColors.blue },
  { at: 0.26, color: statisticColors.indigo },
  { at: 0.52, color: statisticColors.violet },
  { at: 0.78, color: statisticColors.fuchsia },
  { at: 1, color: statisticColors.pink },
] as const;
