import React from "react";
import {
  CheckCircle2,
  RotateCcw,
  Pause,
  Play,
  Navigation,
  X,
  SkipForward,
} from "lucide-react";
import {
  formatTransferStatusLabel,
  formatCommandTypeLabel,
  formatCommandStatusLabel,
} from "@/domain/services/transferFormattingService";
import type { StaffKdsController } from "@/application/kds/useStaffKdsController";

export const KdsActiveMissionMonitor: React.FC<{ ctrl: StaffKdsController }> = ({
  ctrl,
}) => {
  const {
    missionPhase,
    activeSequence,
    setActiveSequence,
    setMissionPhase,
    isConfirmingTable,
    liveTaskAudit,
    handleConfirmNextTable,
    isTaskPaused,
    isDeferringStop,
    handleTogglePauseTask,
    handleDeferCurrentStop,
    handleOpenAbortModal,
  } = ctrl;

  if (!activeSequence) return null;

  const currentLeg = activeSequence.legs[activeSequence.currentLegIndex];
  const nextLeg = activeSequence.legs[activeSequence.currentLegIndex + 1];
  const currentCargoLevel = currentLeg?.cargoLevel ?? 1;
  const hasRemainingStop =
    activeSequence.currentLegIndex < activeSequence.legs.length - 1;

  return (
    <div className="bg-white text-slate-900 rounded-[10px] p-3.5 border border-slate-300 space-y-3">
      {/* Header */}
      <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-slate-100">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                activeSequence.status === "completed"
                  ? "bg-emerald-600"
                  : missionPhase === "arrived"
                    ? "bg-amber-600"
                    : "bg-[#0062FF]"
              }`}
            />
            <span className="text-[13px] font-semibold text-slate-900">
              Lệnh Điều Phối Đang Thực Hiện
            </span>
            <span className="font-mono text-[11px] font-medium text-slate-500">
              {activeSequence.sequenceId}
            </span>
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5 flex flex-wrap items-center gap-1.5">
            <span className="font-mono text-slate-700 font-medium">
              {activeSequence.robotCode}
            </span>
            <span>({activeSequence.robotName})</span>
            <span className="text-slate-300">·</span>
            <span>Bắt đầu {activeSequence.startTime}</span>
          </div>
        </div>

        <span
          className={`shrink-0 whitespace-nowrap text-[11px] font-mono font-semibold px-2 py-0.5 rounded-md ${
            activeSequence.status === "completed"
              ? "bg-emerald-50 text-emerald-700"
              : missionPhase === "arrived"
                ? "bg-amber-50 text-amber-700"
                : "bg-blue-50 text-[#0062FF]"
          }`}
        >
          {activeSequence.status === "completed"
            ? missionPhase === "returning"
              ? "Đang quay về bếp"
              : "Hoàn tất toàn chuỗi"
            : missionPhase === "arrived"
              ? `Chờ lấy món: Chặng ${activeSequence.currentLegIndex + 1}/${activeSequence.legs.length}`
              : `Đang giao: Chặng ${activeSequence.currentLegIndex + 1}/${activeSequence.legs.length}`}
        </span>
      </div>

      {/* Flat Stepper */}
      <div
        className={`grid gap-1.5 ${
          activeSequence.legs.length === 1 ? "grid-cols-3" : "grid-cols-4"
        }`}
      >
        <div className="p-2 rounded-lg bg-slate-50 border border-slate-200 flex flex-col justify-between">
          <div>
            <div className="text-[10px] text-slate-500 font-medium">Khởi hành</div>
            <div className="text-xs font-semibold text-slate-900 mt-0.5 truncate">
              Bếp chính
            </div>
          </div>
          <div className="text-[10px] text-emerald-700 font-medium mt-1">
            Đã đi
          </div>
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
                <div className="text-[10px] text-slate-500 font-medium truncate">
                  Khay {leg.cargoLevel}
                </div>
                <div className="text-xs font-semibold text-slate-900 mt-0.5 truncate">
                  {leg.tableNo}
                </div>
              </div>
              <div
                className={`text-[10px] font-medium mt-1 truncate ${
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
                      : "Đang tới"
                    : `Chờ chặng ${idx + 1}`}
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
            <div className="text-[10px] text-slate-500 font-medium">Trạm cuối</div>
            <div className="text-xs font-semibold text-slate-900 mt-0.5 truncate">
              Về bếp
            </div>
          </div>
          <div
            className={`text-[10px] font-medium mt-1 truncate ${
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
          {/* Status note strip */}
          <div className="px-2.5 py-2 rounded-lg bg-slate-50 border border-slate-200 flex items-start gap-2 text-[11px] text-slate-700">
            <Navigation className="w-3.5 h-3.5 text-[#0062FF] shrink-0 mt-0.5" />
            <div className="min-w-0 leading-relaxed">
              {missionPhase === "moving" ? (
                <>
                  Đang di chuyển tới{" "}
                  <strong className="text-slate-900">{currentLeg?.tableNo}</strong>{" "}
                  (Khay {currentCargoLevel} · {currentCargoLevel === 1 ? "tầng dưới" : "tầng trên"}).{" "}
                  Khi cập trạm sẽ chuyển sang chờ xác nhận lấy món.
                </>
              ) : activeSequence.legs.length === 1 ? (
                <>
                  Robot đã dừng tại{" "}
                  <strong className="text-slate-900">{activeSequence.legs[0]?.tableNo}</strong>{" "}
                  (Khay {currentCargoLevel}). Lấy món xong, bấm xác nhận để xe quay về bếp.
                </>
              ) : hasRemainingStop && nextLeg ? (
                <>
                  Robot đã dừng tại{" "}
                  <strong className="text-slate-900">{currentLeg?.tableNo}</strong>{" "}
                  (Khay {currentCargoLevel}). Xác nhận để xe đi tiếp tới{" "}
                  <strong className="text-slate-900">{nextLeg.tableNo}</strong> (Khay {nextLeg.cargoLevel}).
                </>
              ) : (
                <>
                  Chặng trước đã giao xong. Sau khi bàn{" "}
                  <strong className="text-slate-900">{currentLeg?.tableNo}</strong> nhận Khay{" "}
                  {currentCargoLevel}, bấm xác nhận để xe quay về bếp.
                </>
              )}
            </div>
          </div>

          {/* Compact 5-Stage Lifecycle Summary */}
          {(() => {
            const reqSt = (
              liveTaskAudit?.request?.status ||
              (missionPhase === "arrived" ? "arrived" : "in_transit")
            ).toLowerCase();
            const cmdItem = liveTaskAudit?.commands?.[0];
            const cmdSt = (
              cmdItem?.status ||
              (missionPhase === "arrived" ? "executed" : "executing")
            ).toLowerCase();
            const latestResp = liveTaskAudit?.responses?.[0];
            const logSt = (
              liveTaskAudit?.transferLog?.statusResult || reqSt
            ).toLowerCase();
            const stages = [
              { k: "1. Yêu cầu", v: formatTransferStatusLabel(reqSt) },
              { k: "2. Lệnh", v: `${formatCommandTypeLabel(cmdItem?.commandType)} · ${formatCommandStatusLabel(cmdSt)}` },
              { k: "3. Phản hồi", v: formatTransferStatusLabel(latestResp?.status || (missionPhase === "arrived" ? "arrived" : "in_transit")) },
              { k: "4. Nhật ký", v: formatTransferStatusLabel(logSt) },
              { k: "5. Trả món", v: missionPhase === "arrived" ? "Chờ lấy" : "Đang đến" },
            ];
            return (
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-1">
                {stages.map((st, idx) => (
                  <div
                    key={st.k}
                    className={`px-2 py-1.5 rounded-md border text-[10px] ${
                      idx === 4 && missionPhase === "arrived"
                        ? "bg-amber-50 border-amber-300 text-amber-900"
                        : "bg-slate-50/70 border-slate-200 text-slate-600"
                    }`}
                  >
                    <div className="font-medium truncate">{st.k}</div>
                    <div className="font-mono font-semibold text-slate-900 truncate mt-0.5">
                      {st.v}
                    </div>
                  </div>
                ))}
              </div>
            );
          })()}

          {/* Single Unified Confirmation Button */}
          <button
            type="button"
            disabled={
              isConfirmingTable ||
              missionPhase === "moving" ||
              currentLeg?.status === "completed"
            }
            onClick={() => handleConfirmNextTable(false)}
            className={`w-full py-2.5 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-colors border ${
              isConfirmingTable ||
              missionPhase === "moving" ||
              currentLeg?.status === "completed"
                ? "bg-slate-100 text-slate-500 border-slate-200 cursor-not-allowed"
                : "bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600 cursor-pointer"
            }`}
          >
            {isConfirmingTable ? (
              <>
                <RotateCcw className="w-3.5 h-3.5 animate-spin" />
                <span>Đang ghi nhận hoàn tất...</span>
              </>
            ) : missionPhase === "moving" ? (
              <>
                <RotateCcw className="w-3.5 h-3.5 animate-spin text-slate-400" />
                <span>
                  Robot đang di chuyển tới {currentLeg?.tableNo}... (Chờ cập trạm)
                </span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {activeSequence.currentLegIndex >= activeSequence.legs.length - 1
                    ? "Xác Nhận Đã Lấy Món • Cho Xe Quay Về Bếp"
                    : `Xác Nhận Đã Lấy Món • Đi Tiếp Tới ${nextLeg?.tableNo || "Bàn Tiếp Theo"}`}
                </span>
              </>
            )}
          </button>

          {/* Operational Override Controls */}
          {missionPhase === "moving" && hasRemainingStop && nextLeg && (
            <button
              type="button"
              disabled={isDeferringStop}
              onClick={handleDeferCurrentStop}
              className="w-full h-8 px-3 rounded-lg text-[11px] font-semibold border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 transition-colors cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-60 disabled:cursor-not-allowed"
              title={`Hoãn Khay ${currentLeg?.cargoLevel ?? 1} (${currentLeg?.tableNo}) xuống sau để giao Khay ${nextLeg.cargoLevel} (${nextLeg.tableNo}) trước`}
            >
              {isDeferringStop ? (
                <RotateCcw className="w-3.5 h-3.5 animate-spin text-slate-500" />
              ) : (
                <SkipForward className="w-3.5 h-3.5 text-slate-500" />
              )}
              <span>
                Hoãn Khay {currentLeg?.cargoLevel ?? 1} • Giao Khay {nextLeg.cargoLevel} Trước ({nextLeg.tableNo})
              </span>
            </button>
          )}

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleTogglePauseTask}
              className={`h-8 px-3 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                isTaskPaused
                  ? "bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100"
                  : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
              }`}
            >
              {isTaskPaused ? (
                <Play className="w-3.5 h-3.5 text-amber-700" />
              ) : (
                <Pause className="w-3.5 h-3.5 text-slate-500" />
              )}
              <span>
                {isTaskPaused ? "Tiếp Tục Di Chuyển" : "Tạm Dừng Tránh Vật Cản"}
              </span>
            </button>

            <button
              type="button"
              onClick={handleOpenAbortModal}
              className="h-8 px-3 rounded-lg text-[11px] font-semibold border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-600 transition-colors cursor-pointer flex items-center justify-center gap-1.5"
              title="Dừng khẩn cấp và hủy nhiệm vụ điều phối hiện tại"
            >
              <X className="w-3.5 h-3.5 text-rose-600" />
              <span>Hủy Lệnh / Dừng Xe</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="font-medium">
              {missionPhase === "returning"
                ? "Đã xác nhận trả món. Robot đang tự động quay về bếp."
                : "Toàn bộ lượt giao đã hoàn tất. Robot đã về trạm bếp."}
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
            Tạo Lượt Mới
          </button>
        </div>
      )}
    </div>
  );
};
