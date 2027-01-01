import React, { useEffect, useRef, useState } from "react";
import { CheckCircle2, Clock, Info, Plus } from "lucide-react";
import { useStaffKdsController } from "@/application/kds/useStaffKdsController";
import { KdsSidebar } from "../components/KdsSidebar";
import { KdsTopHeader } from "../components/KdsTopHeader";
import { AssistedDropoffBanner } from "../components/AssistedDropoffBanner";
import { KdsFloorMapSection } from "../components/KdsFloorMapSection";
import { KdsTargetTableBanner } from "../components/KdsTargetTableBanner";
import { KdsActiveMissionMonitor } from "../components/KdsActiveMissionMonitor";
import { KdsTrayDispatchConsole } from "../components/KdsTrayDispatchConsole";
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
  const [rightTab, setRightTab] = useState<"active" | "create">(() =>
    ctrl.activeSequence ? "active" : "create",
  );
  const prevHasActiveSeqRef = useRef<boolean>(Boolean(ctrl.activeSequence));

  // Auto-switch between "Đang giao" and "Tạo chuyến" when a mission starts or finishes
  useEffect(() => {
    const hasActive = Boolean(ctrl.activeSequence);
    if (hasActive && !prevHasActiveSeqRef.current) {
      setRightTab("active");
    } else if (!hasActive && prevHasActiveSeqRef.current) {
      setRightTab("create");
    }
    prevHasActiveSeqRef.current = hasActive;
  }, [ctrl.activeSequence]);

  // Switch to "Tạo chuyến" when sidebar quick-focus targets robot selector or pending orders
  useEffect(() => {
    if (ctrl.highlightedPanel === "dispatch" || ctrl.highlightedPanel === "orders") {
      setRightTab("create");
    }
  }, [ctrl.highlightedPanel]);

  const activeCount = ctrl.activeSequence ? 1 : 0;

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
            {toast.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 text-white" />
            ) : (
              <Info className="w-4 h-4 shrink-0 text-white" />
            )}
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
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_390px] xl:grid-cols-[minmax(0,1fr)_420px] gap-3.5 max-w-[1920px] mx-auto w-full">
            <AssistedDropoffBanner ctrl={ctrl} />
            <KdsFloorMapSection ctrl={ctrl} />

            {/* RIGHT COLUMN: 2-TAB WORKSPACE ("Đang giao" | "Tạo chuyến") */}
            <div className="min-w-0 flex flex-col gap-2.5">
              <div
                role="tablist"
                aria-label="Chế độ cột điều phối"
                className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={rightTab === "active"}
                  onClick={() => setRightTab("active")}
                  className={`h-9 px-3 rounded-[7px] text-[13px] transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
                    rightTab === "active"
                      ? "bg-white text-[#0062FF] font-bold border border-slate-200 shadow-2xs"
                      : "text-slate-600 hover:text-slate-900 font-semibold"
                  }`}
                >
                  <span>Đang giao</span>
                  {activeCount > 0 && (
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[11px] font-mono font-bold leading-none ${
                        rightTab === "active"
                          ? "bg-blue-50 text-[#0062FF]"
                          : "bg-slate-200 text-slate-600"
                      }`}
                    >
                      {activeCount}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={rightTab === "create"}
                  onClick={() => setRightTab("create")}
                  className={`h-9 px-3 rounded-[7px] text-[13px] transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
                    rightTab === "create"
                      ? "bg-white text-[#0062FF] font-bold border border-slate-200 shadow-2xs"
                      : "text-slate-600 hover:text-slate-900 font-semibold"
                  }`}
                >
                  <span>Tạo chuyến</span>
                </button>
              </div>

              {rightTab === "active" ? (
                ctrl.activeSequence ? (
                  <>
                    <KdsActiveMissionMonitor ctrl={ctrl} />
                    {ctrl.readyRobotsCount > 0 && (
                      <div className="bg-white rounded-xl border border-slate-200 px-3.5 py-3 flex items-center justify-between gap-2.5">
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-slate-900 truncate">
                            Còn {ctrl.readyRobotsCount} robot rảnh
                            {ctrl.autoSelectedRobot
                              ? ` (${ctrl.autoSelectedRobot.code} · ${ctrl.autoSelectedRobot.battery}% pin)`
                              : ""}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5 truncate">
                            Mở tab Tạo chuyến để gửi món bàn khác
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setRightTab("create")}
                          className="h-8 px-2.5 rounded-lg bg-blue-50 hover:bg-blue-100 border border-blue-200 text-[#0062FF] text-xs font-semibold inline-flex items-center gap-1 shrink-0 cursor-pointer transition-colors"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Tạo chuyến</span>
                        </button>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="bg-white rounded-xl border border-slate-200 p-6 text-center space-y-2.5">
                    <Clock className="w-6 h-6 text-slate-400 mx-auto" />
                    <div className="text-sm font-semibold text-slate-900">
                      Chưa có chuyến nào đang giao
                    </div>
                    <p className="text-xs text-slate-500">
                      Chọn bàn trên sơ đồ hoặc mở tab Tạo chuyến để gửi robot giao món.
                    </p>
                    <button
                      type="button"
                      onClick={() => setRightTab("create")}
                      className="h-9 px-3.5 rounded-lg bg-[#0062FF] hover:bg-[#0052CC] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Tạo chuyến mới</span>
                    </button>
                  </div>
                )
              ) : (
                <>
                  <KdsTargetTableBanner ctrl={ctrl} />
                  <KdsTrayDispatchConsole ctrl={ctrl} />
                </>
              )}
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
