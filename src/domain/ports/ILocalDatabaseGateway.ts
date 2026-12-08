import type { LogTransfer, Robot } from '../entities/robot';
import type { DiningTableDto, SlamMapResponse } from '../entities/table';
import type { SqliteAuditEntry, SqliteDbStats } from '../entities/edgeLog';

export interface ILocalDatabaseGateway {
  init(): Promise<void>;
  getRobots(): Promise<Robot[]>;
  saveRobots(robots: Robot[]): Promise<void>;
  getSlamMap(): Promise<SlamMapResponse | null>;
  saveSlamMap(map: SlamMapResponse): Promise<void>;
  getTables(): Promise<DiningTableDto[]>;
  saveTables(tables: DiningTableDto[]): Promise<void>;
  saveTransferLog(log: Partial<LogTransfer>): Promise<void>;
  getStats(): Promise<SqliteDbStats>;
  getAuditLogs(): Promise<SqliteAuditEntry[]>;
}
