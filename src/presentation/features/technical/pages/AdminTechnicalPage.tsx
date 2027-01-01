import React from 'react';
import { AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { useAdminTechnicalController } from '@/application/technical/useAdminTechnicalController';
import { RobotMonitorPage } from './RobotMonitorPage';
import { LocalSqliteSyncCard } from '../components/LocalSqliteSyncCard';
import { EdgeRobotLogsPanel } from '../components/EdgeRobotLogsPanel';
import { MapStationManager } from '../components/MapStationManager';
import { TechnicalSidebar } from '../components/TechnicalSidebar';
import { TechnicalTopHeader } from '../components/TechnicalTopHeader';
import { TechnicalDashboardTab } from '../components/tabs/TechnicalDashboardTab';
import { TechnicalRobotsTab } from '../components/tabs/TechnicalRobotsTab';
import { TechnicalMissionsTab } from '../components/tabs/TechnicalMissionsTab';
import { TechnicalAnalyticsTab } from '../components/tabs/TechnicalAnalyticsTab';
import { TechnicalSettingsTab } from '../components/tabs/TechnicalSettingsTab';
import { NewMissionModal } from '../components/modals/NewMissionModal';
import { MaintenanceModeModal } from '../components/modals/MaintenanceModeModal';

export const AdminTechnicalPage: React.FC = () => {
  const ctrl = useAdminTechnicalController();

  return (
    <div className="fixed inset-0 flex h-screen w-screen overflow-hidden bg-[#F4F6F8] text-slate-900 font-sans antialiased selection:bg-[#0062FF] selection:text-white">
      {/* Toast Notification Container */}
      {ctrl.toastMessage && (
        <div className="fixed top-5 right-5 z-50 flex flex-col gap-2 pointer-events-none animate-in slide-in-from-top-2 duration-200">
          <div
            className={`pointer-events-auto px-4 py-2.5 rounded-lg shadow-md flex items-center gap-2 text-xs font-semibold border ${
              ctrl.toastMessage.type === 'success'
                ? 'bg-emerald-600 text-white border-emerald-500'
                : ctrl.toastMessage.type === 'warning'
                  ? 'bg-rose-600 text-white border-rose-500'
                  : 'bg-blue-600 text-white border-blue-500'
            }`}
          >
            {ctrl.toastMessage.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 text-white" />
            ) : ctrl.toastMessage.type === 'warning' ? (
              <AlertTriangle className="w-4 h-4 shrink-0 text-white" />
            ) : (
              <Info className="w-4 h-4 shrink-0 text-white" />
            )}
            <span>{ctrl.toastMessage.text}</span>
          </div>
        </div>
      )}

      <TechnicalSidebar ctrl={ctrl} />

      {/* Main Operational Workspace Canvas */}
      <div className="flex-1 flex flex-col h-full min-w-0 overflow-hidden">
        <TechnicalTopHeader ctrl={ctrl} />

        {/* MAIN VIEW CONTENT CONTAINER */}
        <main className="flex-1 min-h-0 flex flex-col overflow-y-auto bg-transparent p-3 sm:p-4">
          <div className="max-w-[1920px] mx-auto w-full flex-1 min-h-0 flex flex-col">
            {ctrl.activeSubTab === 'dashboard' && <TechnicalDashboardTab ctrl={ctrl} />}
            {ctrl.activeSubTab === 'robots' && <TechnicalRobotsTab ctrl={ctrl} />}
            {ctrl.activeSubTab === 'missions' && <TechnicalMissionsTab ctrl={ctrl} />}
            {ctrl.activeSubTab === 'monitor' && (
              <div className="flex-1 min-h-0 flex flex-col space-y-4">
                <RobotMonitorPage embedded />
              </div>
            )}
            {ctrl.activeSubTab === 'edge-logs' && (
              <div className="flex-1 min-h-0 flex flex-col space-y-4">
                <EdgeRobotLogsPanel robots={ctrl.rawRobots} tenantSlug={ctrl.tenantSlug || undefined} />
              </div>
            )}
            {ctrl.activeSubTab === 'analytics' && <TechnicalAnalyticsTab ctrl={ctrl} />}
            {ctrl.activeSubTab === 'map-stations' && (
              <div className="space-y-4">
                <MapStationManager
                  tables={ctrl.mapTables}
                  robots={ctrl.mapRobots}
                  onMapUpdated={(updatedMap) => {
                    ctrl.showToast(
                      `Đã đồng bộ bản đồ ${updatedMap.name} (${updatedMap.stations?.length || 0} trạm)!`,
                      'success'
                    );
                  }}
                />
              </div>
            )}
            {ctrl.activeSubTab === 'settings' && <TechnicalSettingsTab ctrl={ctrl} />}
            {ctrl.activeSubTab === 'sqlite-sync' && (
              <div className="flex-1 min-h-0 flex flex-col space-y-4">
                <LocalSqliteSyncCard
                  liveSummary={{
                    robotsCount: ctrl.amrNodes.length,
                    tablesCount: ctrl.tables.length,
                    missionsCount: ctrl.missions.length,
                    alertsCount: ctrl.alerts.length,
                    tenantLabel: ctrl.currentUser?.tenantName || ctrl.tenantSlug || 'VORA Fleet',
                  }}
                />
              </div>
            )}
          </div>
        </main>
      </div>

      <NewMissionModal ctrl={ctrl} />
      <MaintenanceModeModal ctrl={ctrl} />
    </div>
  );
};
