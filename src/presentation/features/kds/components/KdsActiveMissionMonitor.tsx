import React from "react";
import {
  CheckCircle2,
  RotateCcw,
  Pause,
  Play,
  Navigation,
  X,
  SkipForward,
  ArrowRightLeft,
  ChevronRight,
} from "lucide-react";
import { matchesTableIdentifier } from "@/domain/services/tableDomainService";
import type { StaffKdsController } from "@/application/kds/useStaffKdsController";

export const KdsActiveMissionMonitor: React.FC<{ ctrl: StaffKdsController }> = ({
  ctrl,
}) => {
  const {
    missionPhase,
    activeSequence,
    setActiveSequence,
    setMissionPhase,
    setSelectedTaskDetail,
    tables,
    currentWorkflowStep,
    isConfirmingTable,
    handleConfirmNextTable,
    isTaskPaused,
    isDeferringStop,
    handleTogglePauseTask,
    handleDeferCurrentStop,
    handleOpenAbortModal,
    handleOpenWorkflowRerouteModal,
  } = ctrl;

  if (!activeSequence) return null;

  const currentLeg = activeSequence.legs[activeSequence.currentLegIndex];
  const nextLeg = activeSequence.legs[activeSequence.currentLegIndex + 1];
  const currentCargoLevel = currentLeg?.cargoLevel ?? 1;
  const hasRemainingStop =
    activeSequence.currentLegIndex < activeSequence.legs.length - 1;

  const handleOpenDetail = () => {
    const leg = currentLeg || activeSequence.legs[0];
    if (!leg || typeof setSelectedTaskDetail !== "function") return;
    const matchedTable = tables?.find((t) => matchesTableIdentifier(t, leg.tableNo));
    setSelectedTaskDetail({
      taskId: leg.taskId,
      missionId: activeSequence.sequenceId,
      legIndex: activeSequence.currentLegIndex,
      trayLevel: (leg.cargoLevel === 2 ? 2 : 1) as 1 | 2,
      tableNo: leg.tableNo,
      stationName: matchedTable?.stationName || matchedTable?.stationId || undefined,
      robotCode: activeSequence.robotCode,
      orderId: leg.orderId,
      status:
        activeSequence.status === "completed"
          ? "Hoàn tất"
          : missionPhase === "arrived"
            ? "Đã đến bàn"
            : isTaskPaused
              ? "Đang tạm dừng"
              : "Đang giao",
      workflowStep: currentWorkflowStep || (missionPhase === "arrived" ? 3 : 2),
      time: activeSequence.startTime,
      isLive: activeSequence.status === "in_progress",
    });
  };

  return (
    <div className="bg-white text-slate-900 rounded-[10px] p-3.5 border border-slate-300 space-y-3">
      {/* Header */}
      <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-slate-100">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${
                activeSequence.status === "completed"
                  ? "bg-emerald-600"
                  : missionPhase === "arrived"
                    ? "bg-amber-600"
                    : "bg-[#0062FF]"
              }`}
            />
            <span className="text-sm font-bold text-slate-900">Đang giao</span>
          </div>
          <div className="text-xs text-slate-600 mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
            <span>
              <span className="font-mono text-slate-800 font-semibold">
                {activeSequence.robotCode}
              </span>{" "}
              {activeSequence.status === "completed"
                ? missionPhase === "returning"
                  ? "đang về bếp"
                  : "đã về bếp"
                : missionPhase === "arrived"
                  ? `đã đến ${currentLeg?.tableNo || "bàn"}`
                  : isTaskPaused
                    ? "đang tạm dừng"
                    : `đang đến ${currentLeg?.tableNo || "bàn"}`}
            </span>
            <span className="text-slate-300">·</span>
            <span className="whitespace-nowrap">{activeSequence.startTime}</span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span
            className={`whitespace-nowrap text-[11px] font-mono font-bold px-2 py-0.5 rounded-md ${
              activeSequence.status === "completed"
                ? "bg-emerald-50 text-emerald-700"
                : missionPhase === "arrived"
                  ? "bg-amber-50 text-amber-700"
                  : "bg-blue-50 text-[#0062FF]"
            }`}
          >
            {activeSequence.status === "completed"
              ? missionPhase === "returning"
                ? "Đang về bếp"
                : "Hoàn tất"
              : `Điểm giao ${activeSequence.currentLegIndex + 1}/${activeSequence.legs.length}`}
          </span>
          {typeof setSelectedTaskDetail === "function" && (
            <button
              type="button"
              onClick={handleOpenDetail}
              className="text-xs font-semibold text-slate-500 hover:text-slate-900 inline-flex items-center gap-0.5 cursor-pointer whitespace-nowrap"
              title={`Xem chi tiết chuyến (${activeSequence.sequenceId})`}
            >
              <span>Chi tiết</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Flat Stepper */}
      <div
        className={`grid gap-1.5 ${
          activeSequence.legs.length === 1 ? "grid-cols-3" : "grid-cols-4"
        }`}
      >
        <div className="p-2 rounded-lg bg-slate-50 border border-slate-200 flex flex-col justify-between">
          <div>
            <div className="text-[11px] text-slate-500 font-medium">Khởi hành</div>
            <div className="text-xs font-semibold text-slate-900 mt-0.5 truncate">
              Bếp chính
            </div>
          </div>
          <div className="text-[11px] text-emerald-700 font-medium mt-1">Đã đi</div>
        </div>

        {activeSequence.legs.map((leg, idx) => {
          const isCompleted = leg.status === "completed";
          const isCurrent =
            activeSequence.currentLegIndex === idx &&
            activeSequence.status === "in_progress";
          return (
            <div
              key={leg.taskId || idx}
              className={`p-2 rounded-lg border flex flex-col justify-between ${
                isCurrent
                  ? missionPhase === "arrived"
                    ? "bg-amber-50/70 border-amber-500"
                    : "bg-[#F5F9FF] border-[#0062FF]"
                  : "bg-slate-50 border-slate-200"
              }`}
            >
              <div>
                <div className="text-[11px] text-slate-500 font-medium truncate">
                  {leg.cargoLevel === 2 ? "Khay trên" : "Khay dưới"}
                </div>
                <div className="text-xs font-semibold text-slate-900 mt-0.5 truncate">
                  {leg.tableNo}
                </div>
              </div>
              <div
                className={`text-[11px] font-medium mt-1 truncate ${
                  isCompleted
                    ? "text-emerald-700"
                    : isCurrent
                      ? missionPhase === "arrived"
                        ? "text-amber-700"
                        : "text-[#0062FF]"
                      : "text-slate-500"
                }`}
              >
                {isCompleted
                  ? "Đã lấy món"
                  : isCurrent
                    ? missionPhase === "arrived"
                      ? "Chờ lấy món"
                      : isTaskPaused
                        ? "Tạm dừng"
                        : "Đang tới"
                    : "Đang chờ"}
              </div>
            </div>
          );
        })}

        <div
          className={`p-2 rounded-lg border flex flex-col justify-between ${
            activeSequence.status === "completed"
              ? "bg-emerald-50/60 border-emerald-400"
              : "bg-slate-50 border-slate-200"
          }`}
        >
          <div>
            <div className="text-[11px] text-slate-500 font-medium">Trạm cuối</div>
            <div className="text-xs font-semibold text-slate-900 mt-0.5 truncate">
              Về bếp
            </div>
          </div>
          <div
            className={`text-[11px] font-medium mt-1 truncate ${
              activeSequence.status === "completed"
                ? "text-emerald-700"
                : "text-slate-500"
            }`}
          >
            {activeSequence.status === "completed"
              ? missionPhase === "returning"
                ? "Đang về bếp"
                : "Đã về bếp"
              : "Tự động"}
          </div>
        </div>
      </div>

      {/* Mission Body */}
      {activeSequence.status === "in_progress" ? (
        <div className="space-y-2.5">
          {/* Status Strip (plain status text while moving — never looks like a broken button) */}
          <div className="px-3 py-2.5 rounded-lg bg-slate-50 border border-slate-200 flex items-start gap-2 text-xs text-slate-700">
            <Navigation className="w-4 h-4 text-[#0062FF] shrink-0 mt-0.5" />
            <div className="min-w-0 leading-relaxed">
              {missionPhase === "moving" ? (
                isTaskPaused ? (
                  <>
                    Robot đang dừng trên đường tới{" "}
                    <strong className="text-slate-900">{currentLeg?.tableNo}</strong>. Bấm{" "}
                    <strong className="text-slate-900">Đi tiếp</strong> khi đường đã thông.
                  </>
                ) : (
                  <>
                    Đang chờ robot đến{" "}
                    <strong className="text-slate-900">{currentLeg?.tableNo}</strong> (
                    {currentCargoLevel === 2 ? "Khay trên" : "Khay dưới"}). Đến nơi sẽ bật nút
                    xác nhận lấy món.
                  </>
                )
              ) : activeSequence.legs.length === 1 ? (
                <>
                  Đã đến{" "}
                  <strong className="text-slate-900">{activeSequence.legs[0]?.tableNo}</strong>.
                  Lấy món ở {currentCargoLevel === 2 ? "khay trên" : "khay dưới"} rồi bấm xác nhận.
                </>
              ) : hasRemainingStop && nextLeg ? (
                <>
                  Đã đến <strong className="text-slate-900">{currentLeg?.tableNo}</strong>. Lấy
                  món ở {currentCargoLevel === 2 ? "khay trên" : "khay dưới"} rồi bấm xác nhận để
                  đi tiếp tới <strong className="text-slate-900">{nextLeg.tableNo}</strong>.
                </>
              ) : (
                <>
                  Đã đến <strong className="text-slate-900">{currentLeg?.tableNo}</strong>. Lấy
                  món ở {currentCargoLevel === 2 ? "khay trên" : "khay dưới"} rồi bấm xác nhận để
                  robot về bếp.
                </>
              )}
            </div>
          </div>

          {/* Primary Confirmation CTA — shown ONLY when robot has arrived */}
          {missionPhase === "arrived" && (
            <button
              type="button"
              disabled={isConfirmingTable || currentLeg?.status === "completed"}
              onClick={() => handleConfirmNextTable(false)}
              className={`w-full py-2.5 px-3 rounded-lg text-[13px] font-bold flex items-center justify-center gap-2 transition-colors border ${
                isConfirmingTable || currentLeg?.status === "completed"
                  ? "bg-slate-100 text-slate-500 border-slate-200 cursor-not-allowed"
                  : "bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600 cursor-pointer"
              }`}
            >
              {isConfirmingTable ? (
                <>
                  <RotateCcw className="w-4 h-4 animate-spin" />
                  <span>Đang ghi nhận hoàn tất...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    {activeSequence.currentLegIndex >= activeSequence.legs.length - 1
                      ? "Xác nhận đã lấy món • Cho robot về bếp"
                      : `Xác nhận đã lấy món • Đi tiếp tới ${nextLeg?.tableNo || "bàn tiếp theo"}`}
                  </span>
                </>
              )}
            </button>
          )}

          {/* 2-Tray Priority Switch (available mid-transit & while paused, blocked on ETM-14 arrived) */}
          {missionPhase === "moving" && hasRemainingStop && nextLeg && (
            <button
              type="button"
              disabled={isDeferringStop}
              onClick={handleDeferCurrentStop}
              className="w-full h-9 px-3 rounded-lg text-[13px] font-semibold border border-blue-200 bg-blue-50 hover:bg-blue-100 text-[#0062FF] transition-colors cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-60 disabled:cursor-not-allowed"
              title={`Giao khay ${nextLeg.cargoLevel} (${nextLeg.tableNo}) trước, sau đó quay lại ${currentLeg?.tableNo}`}
            >
              {isDeferringStop ? (
                <RotateCcw className="w-3.5 h-3.5 animate-spin text-[#0062FF]" />
              ) : (
                <SkipForward className="w-3.5 h-3.5 text-[#0062FF]" />
              )}
              <span>
                Giao khay {nextLeg.cargoLevel} trước ({nextLeg.tableNo})
              </span>
            </button>
          )}

          {/* Secondary Controls: 2 clear buttons — never truncated */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() =>
                handleOpenWorkflowRerouteModal(activeSequence.currentLegIndex)
              }
              className="h-9 px-3 rounded-lg text-[13px] font-semibold border border-blue-200 bg-blue-50/70 hover:bg-blue-100 text-[#0062FF] transition-colors cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap"
              title="Đổi bàn đích đến cho chuyến đang giao"
            >
              <ArrowRightLeft className="w-3.5 h-3.5 shrink-0" />
              <span>Đổi bàn</span>
            </button>

            <button
              type="button"
              onClick={handleTogglePauseTask}
              className={`h-9 px-3 rounded-lg text-[13px] font-semibold border transition-colors cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap ${
                isTaskPaused
                  ? "bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100"
                  : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
              }`}
              title={isTaskPaused ? "Cho robot tiếp tục di chuyển" : "Tạm dừng robot tránh vật cản"}
            >
              {isTaskPaused ? (
                <Play className="w-3.5 h-3.5 text-amber-700 shrink-0" />
              ) : (
                <Pause className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              )}
              <span>{isTaskPaused ? "Đi tiếp" : "Tạm dừng"}</span>
            </button>
          </div>

          {/* Separated Destructive Action */}
          <div className="pt-2.5 border-t border-slate-200">
            <button
              type="button"
              onClick={handleOpenAbortModal}
              className="w-full h-9 px-3 rounded-lg text-xs font-semibold border border-rose-200 bg-white hover:bg-rose-50 text-rose-600 transition-colors cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap"
              title="Dừng robot và hủy chuyến đang giao"
            >
              <X className="w-3.5 h-3.5 text-rose-600 shrink-0" />
              <span>Hủy chuyến</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="font-medium">
              {missionPhase === "returning"
                ? "Đã xác nhận trả món. Robot đang về bếp."
                : "Hoàn tất lượt giao. Robot đã về bếp."}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              setMissionPhase("idle");
              setActiveSequence(null);
            }}
            className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-emerald-100 text-emerald-800 border border-emerald-300 text-xs font-semibold transition-colors cursor-pointer shrink-0"
          >
            Tạo chuyến mới
          </button>
        </div>
      )}
    </div>
  );
};
