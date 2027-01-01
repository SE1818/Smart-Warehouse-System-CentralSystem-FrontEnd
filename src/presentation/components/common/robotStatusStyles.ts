/**
 * Shared robot status badge classes aligned to the Technical Dashboard legend palette:
 * Active = blue, Moving/Delivering = cyan, Idle = amber, SwappingBattery = indigo,
 * Maintenance = amber (strong), EmergencyStopped/Alert/Error = rose, Offline = slate.
 */
export function getRobotStatusBadgeClass(
  status?: string | null,
  emergencyStopped?: boolean,
): string {
  const normalized = (status || '').trim().toLowerCase().replace(/[\s_-]+/g, '');
  if (
    emergencyStopped ||
    normalized === 'alert' ||
    normalized === 'emergencystopped' ||
    normalized === 'estop' ||
    normalized === 'error' ||
    normalized === 'fault'
  ) {
    return 'bg-rose-100 text-rose-800 border-rose-300';
  }
  switch (normalized) {
    case 'active':
      return 'bg-blue-100 text-blue-800 border-blue-200';
    case 'moving':
    case 'delivering':
    case 'intransit':
      return 'bg-cyan-100 text-cyan-800 border-cyan-200';
    case 'swappingbattery':
    case 'lowbatterywaitingswap':
    case 'charging':
      return 'bg-indigo-100 text-indigo-800 border-indigo-200';
    case 'maintenance':
      return 'bg-amber-100 text-amber-900 border-amber-300';
    case 'idle':
      return 'bg-amber-50 text-amber-800 border-amber-200';
    case 'offline':
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
}
