import type { TableNode } from '../entities/table';

export const normalizeEnumKey = (raw?: string | null): string =>
  (raw || '').trim().toLowerCase().replace(/[\s_-]+/g, '');

export const mapBackendTables = (backendTables?: any[]): TableNode[] => {
  return (backendTables || []).map((t) => {
    let rawNo = t.tableNo || t.table_number || '';
    if (!rawNo || (rawNo.length > 20 && rawNo.includes('-'))) {
      const match = (t.tableName || '').match(/\d+/);
      rawNo = match ? `T${match[0].padStart(2, '0')}` : 'Bàn';
    }
    const statusKey = normalizeEnumKey(t.status);
    return {
      id: t.id ? t.id.toString() : rawNo || 'Table',
      tableNo: rawNo,
      name: t.tableName || (rawNo ? (rawNo.startsWith('Bàn') ? rawNo : `Bàn ${rawNo}`) : `Bàn ${t.id}`),
      zone: t.zone || 'Khu Trong Nhà',
      status: (statusKey === 'serving'
        ? 'serving'
        : statusKey === 'served'
          ? 'served'
          : statusKey === 'occupied'
            ? 'occupied'
            : statusKey === 'waiting' || statusKey === 'waitingforservice'
              ? 'waiting'
              : 'empty') as TableNode['status'],
      guestsCount: t.capacity || 4,
      currentOrders: t.currentOrders || [],
      assignedRobot: t.assignedRobotCode || null,
      stationId: t.stationId,
      stationName: t.stationName,
      isRestricted: t.isRestricted,
      worldX: t.worldX,
      worldY: t.worldY,
    };
  });
};

export const formatTableShortCode = (table?: TableNode | null): string => {
  if (!table) return 'Bàn';
  const numMatch = (table.tableNo || table.name || '').match(/\d+/);
  if (table.tableNo && table.tableNo.length <= 5 && !table.tableNo.includes('-')) {
    return table.tableNo;
  }
  if (numMatch) {
    return `T${numMatch[0].padStart(2, '0')}`;
  }
  return 'Bàn';
};

export function normalizeTableCode(value?: string | null): string {
  return (value || '').replace(/^Bàn\s+/i, '').trim().toLowerCase();
}

export function matchesTableIdentifier(
  table: { id?: string; tableNo?: string; name?: string },
  candidate?: string | null
): boolean {
  if (!candidate) return false;
  const trimmed = candidate.trim();
  if (!trimmed) return false;

  const lower = trimmed.toLowerCase();
  if (table.id && table.id === trimmed) return true;
  if (table.name && table.name.trim().toLowerCase() === lower) return true;
  if (table.tableNo && table.tableNo.trim().toLowerCase() === lower) return true;

  const normCandidate = normalizeTableCode(trimmed);
  if (!normCandidate) return false;

  const normName = normalizeTableCode(table.name);
  const normNo = normalizeTableCode(table.tableNo);
  return normName === normCandidate || normNo === normCandidate;
}
