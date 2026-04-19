/**
 * Returns the CSS color for a crowd density percentage.
 * Green: < 40%, Amber: 40-70%, Red: > 70%
 */
export function getDensityColor(density, alpha = 1) {
  if (density < 40) {
    return alpha < 1 ? `rgba(34, 197, 94, ${alpha})` : '#22C55E';
  } else if (density < 70) {
    return alpha < 1 ? `rgba(245, 158, 11, ${alpha})` : '#F59E0B';
  } else {
    return alpha < 1 ? `rgba(239, 68, 68, ${alpha})` : '#EF4444';
  }
}

export function getDensityLabel(density) {
  if (density < 40) return 'Low';
  if (density < 70) return 'Moderate';
  return 'High';
}

export function getDensityClass(density) {
  if (density < 40) return 'green';
  if (density < 70) return 'amber';
  return 'red';
}

export function getWaitColor(minutes) {
  if (minutes <= 3) return '#22C55E';
  if (minutes <= 8) return '#F59E0B';
  return '#EF4444';
}

export function getWaitLabel(minutes) {
  if (minutes <= 3) return 'Short wait';
  if (minutes <= 8) return 'Moderate wait';
  return 'Long wait';
}

export function getWaitClass(minutes) {
  if (minutes <= 3) return 'green';
  if (minutes <= 8) return 'amber';
  return 'red';
}

export function getCongestionClass(level) {
  if (level === 'low') return 'green';
  if (level === 'medium') return 'amber';
  return 'red';
}
