import React from "react";
import { CheckCircle2 } from "lucide-react";
import { useStaffKdsController } from "@/application/kds/useStaffKdsController";
import { KdsSidebar } from "../components/KdsSidebar";
import { KdsTopHeader } from "../components/KdsTopHeader";
import { AssistedDropoffBanner } from "../components/AssistedDropoffBanner";
import { KdsFloorMapSection } from "../components/KdsFloorMapSection";
import { KdsTargetTableBanner } from "../components/KdsTargetTableBanner";
import { KdsActiveMissionMonitor } from "../components/KdsActiveMissionMonitor";
import { KdsTrayDispatchConsole } from "../components/KdsTrayDispatchConsole";
import { KdsMissionQueuePanel } from "../components/KdsMissionQueuePanel";
import { KdsStickyBottomDispatchBar } from "../components/KdsStickyBottomDispatchBar";
import { KdsAbortMissionModal } from "../components/modals/KdsAbortMissionModal";
import { KdsRerouteTableModal } from "../components/modals/KdsRerouteTableModal";
import { KdsCreateTableModal } from "../components/modals/KdsCreateTableModal";
import { KdsImportTablesCsvModal } from "../components/modals/KdsImportTablesCsvModal";
import { KdsAssignStationModal } from "../components/modals/KdsAssignStationModal";
import { KdsRerouteConflictModal } from "../components/modals/KdsRerouteConflictModal";
import { KdsTaskDetailModal } from "../components/modals/KdsTaskDetailModal";

export const StaffKdsPage: React.FC = () => {
  const ctrl = useStaffKdsController();

  return (
    <div className="fixed inset-0 flex h-screen w-screen overflow-hidden bg-[#F4F6F8] text-slate-800 font-sans antialiased selection:bg-[#0062FF] selection:text-white">
      {/* Toast notifications */}
      <div className="fixed top-5 right-5 z-50 flex flex-col gap-2 pointer-events-none">
        {ctrl.toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto px-4 py-3 rounded-xl shadow-xl flex items-center gap-2.5 text-xs font-semibold animate-in slide-in-from-right duration-200 border ${
              toast.type === "success"
                ? "bg-emerald-600 text-white border-emerald-500"
                : "bg-blue-600 text-white border-blue-500"
            }`}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0 text-white" />
            <span>{toast.message}</span>
          </div>
        ))}
      </div>

      <KdsSidebar ctrl={ctrl} />

      {/* Main Operational Workspace Canvas */}
      <div className="flex-1 flex flex-col h-full min-w-0 overflow-hidden">
        <KdsTopHeader ctrl={ctrl} />

        {/* Main Staff Operational Canvas */}
        <main className="flex-1 overflow-y-auto bg-transparent p-2.5 sm:p-3.5 lg:p-4 pb-24 lg:pb-4">
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_380px] xl:grid-cols-[minmax(0,1fr)_410px] gap-3.5 max-w-[1920px] mx-auto w-full">
            <AssistedDropoffBanner ctrl={ctrl} />
            <KdsFloorMapSection ctrl={ctrl} />
            {/* RIGHT COLUMN: ACTIVE MISSION FIRST, THEN TABLE & TRAY DISPATCH */}
            <div className="min-w-0 flex flex-col gap-2.5">
              <KdsActiveMissionMonitor ctrl={ctrl} />
              <KdsTargetTableBanner ctrl={ctrl} />
              <KdsTrayDispatchConsole ctrl={ctrl} />
              <KdsMissionQueuePanel ctrl={ctrl} />
            </div>
          </div>
        </main>
      </div>

      <KdsStickyBottomDispatchBar ctrl={ctrl} />
      <KdsAbortMissionModal ctrl={ctrl} />
      <KdsRerouteTableModal ctrl={ctrl} />
      <KdsCreateTableModal ctrl={ctrl} />
      <KdsImportTablesCsvModal ctrl={ctrl} />
      <KdsAssignStationModal ctrl={ctrl} />
      <KdsRerouteConflictModal ctrl={ctrl} />
      <KdsTaskDetailModal ctrl={ctrl} />
    </div>
  );
};
