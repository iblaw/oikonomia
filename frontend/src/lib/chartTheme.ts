export const CHART_THEME = {
  grid: '#303030',
  axis: '#454545',
  label: '#a3a3a3',
  text: '#cecece',
  tooltipBackground: '#151515',
  tooltipBorder: '#454545',
  actual: '#d4d4d4',
  forecast: '#f5f5f5',
  baseline: '#737373',
  secondary: '#b0b0b0',
  phases: {
    prePandemic: '#171717',
    acute: '#252525',
    recovery: '#1d1d1d',
    postPandemic: '#222222',
    forecast: '#292929',
  },
  status: {
    improving: '#4ade80',
    nearBaseline: '#fbbf24',
    worsening: '#f87171',
  },
} as const

export function getRelativePerformanceColor(
  value: number,
  reference: number,
  betterDirection: 'lower' | 'higher',
): string {
  const difference = betterDirection === 'lower' ? reference - value : value - reference
  const tolerance = Math.abs(reference) * 0.05

  if (difference > tolerance) return CHART_THEME.status.improving
  if (difference < -tolerance) return CHART_THEME.status.worsening
  return CHART_THEME.status.nearBaseline
}
