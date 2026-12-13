import type { Robot } from '../entities/robot';

export function normalizeRobotStatus(status?: string | null): Robot['status'] {
  const normalized = (status || '').trim().toLowerCase().replace(/[\s_-]+/g, '');
  switch (normalized) {
    case 'moving':
    case 'delivering':
    case 'intransit':
      return 'Moving';
    case 'arrived':
    case 'waitingattable':
      return 'Arrived';
    case 'lowbatterywaitingswap':
    case 'lowbattery':
      return 'LowBatteryWaitingSwap';
    case 'swappingbattery':
    case 'charging':
      return 'SwappingBattery';
    case 'maintenance':
      return 'Maintenance';
    case 'emergencystopped':
    case 'estop':
      return 'EmergencyStopped';
    case 'error':
    case 'fault':
      return 'Error';
    case 'offline':
      return 'Offline';
    case 'idle':
    default:
      return 'Idle';
  }
}
