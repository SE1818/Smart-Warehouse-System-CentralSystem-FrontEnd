import React from "react";
import {
  Clock,
  AlertTriangle,
  MapPin,
  ArrowRightLeft,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { formatShortTaskCode } from "@/domain/services/transferFormattingService";
import type { StaffKdsController } from "@/application/kds/useStaffKdsController";

export const KdsMissionQueuePanel: React.FC<{ ctrl: StaffKdsController }> = ({
  ctrl,
}) => {
  const {
    handleOpenTaskAssignStation,
    missionQueueTasks,
    queuePage,
    queueTotalPages,
    paginatedQueueTasks,
    setQueuePage,
    handleOpenWorkflowRerouteModal,
  } = ctrl;

  return (
    <div className="bg-white rounded-[10px] border border-slate-200 p-3.5 space-y-2.5">
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
        <div className="flex items-center gap-2 min-w-0">
          <h3 className="text-[13px] font-semibold text-slate-900 truncate">
            Hàng đợi nhiệm vụ robot
          </h3>
          <span className="text-[11px] font-mono font-medium text-slate-500 whitespace-nowrap shrink-0">
            {missionQueueTasks.length} nhiệm vụ
          </span>
        </div>

        {queueTotalPages > 1 && (
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              disabled={queuePage <= 1}
              onClick={() => setQueuePage(queuePage - 1)}
              className="w-6 h-6 rounded-md border border-slate-200 bg-white flex items-center justify-center text-slate-600 hover:bg-slate-50 disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
              title="Trang trước"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <span className="text-[11px] font-mono font-medium text-slate-600 px-1">
              {queuePage}/{queueTotalPages}
            </span>
            <button
              type="button"
              disabled={queuePage >= queueTotalPages}
              onClick={() => setQueuePage(queuePage + 1)}
              className="w-6 h-6 rounded-md border border-slate-200 bg-white flex items-center justify-center text-slate-600 hover:bg-slate-50 disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
              title="Trang kế tiếp"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Task List */}
      <div className="space-y-2">
        {missionQueueTasks.length === 0 ? (
          <div className="py-5 px-3 text-center text-xs text-slate-500 bg-slate-50 rounded-lg border border-dashed border-slate-200 flex flex-col items-center gap-1">
            <Clock className="w-4 h-4 text-slate-400" />
            <span className="font-medium text-slate-700">
              Hàng đợi nhiệm vụ đang trống
            </span>
            <span className="text-[11px] text-slate-500">
              Chọn bàn cho Khay 1 hoặc Khay 2 rồi phát lệnh giao.
            </span>
          </div>
        ) : (
          paginatedQueueTasks.map((task, idx) => {
            const isCurrent = task.isLive;
            const isCompleted =
              task.workflowStep === 4 && task.status.includes("Hoàn tất");
            return (
              <div
                key={`${task.taskId}-${idx}`}
                className={`p-3 rounded-lg border space-y-2 ${
                  isCurrent
                    ? "bg-white border-blue-300"
                    : "bg-slate-50 border-slate-200"
                }`}
              >
                {/* Top row */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold bg-slate-200 text-slate-700 shrink-0">
                      Khay {task.trayLevel}
                    </span>
                    <span
                      className="font-mono font-bold text-xs text-slate-900 truncate"
                      title={task.taskId}
                    >
                      #{formatShortTaskCode(task.taskId)}
                    </span>
                    <span className="text-[11px] font-mono text-slate-500 shrink-0">
                      {task.robotCode}
                    </span>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1.5 text-[11px] font-medium whitespace-nowrap shrink-0 ${
                      isCompleted
                        ? "text-emerald-700"
                        : isCurrent
                          ? task.workflowStep === 3
                            ? "text-amber-700"
                            : "text-[#0062FF]"
                          : "text-slate-600"
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                        isCompleted
                          ? "bg-emerald-600"
                          : isCurrent
                            ? task.workflowStep === 3
                              ? "bg-amber-600"
                              : "bg-[#0062FF]"
                            : "bg-slate-400"
                      }`}
                    />
                    <span>{task.status}</span>
                  </span>
                </div>

                {/* Details */}
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-600">
                  <span className="font-semibold text-slate-900">{task.tableNo}</span>
                  <span className="text-slate-300">·</span>
                  {task.stationName ? (
                    <span className="font-mono text-slate-700">
                      {task.stationName}
                    </span>
                  ) : (
                    <span className="font-mono text-amber-700">Chưa gán trạm</span>
                  )}
                  {task.orderId && (
                    <>
                      <span className="text-slate-300">·</span>
                      <span className="font-mono text-slate-700">{task.orderId}</span>
                    </>
                  )}
                  <span className="text-slate-300">·</span>
                  <span className="font-mono text-slate-400">{task.time}</span>
                </div>

                {/* Assisted Drop-off Arrival Note */}
                {task.workflowStep === 3 && (
                  <div className="px-2.5 py-1.5 rounded-md bg-amber-50 border border-amber-200 text-amber-900 text-[11px] font-medium flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 truncate">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                      <span className="truncate">
                        Đã tới {task.stationName || "trạm giao"} — bàn giao cho {task.tableNo}
                      </span>
                    </span>
                    <span className="text-[10px] font-mono font-semibold text-amber-800 shrink-0">
                      Đã Đến Trạm
                    </span>
                  </div>
                )}

                {/* Action buttons — flat neutral outlines */}
                <div className="flex items-center gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={() => handleOpenWorkflowRerouteModal(task.legIndex)}
                    className="h-7 px-2.5 rounded-md text-[11px] font-medium bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                    title="Đổi bàn đích đến cho nhiệm vụ này"
                  >
                    <ArrowRightLeft className="w-3 h-3 text-slate-500" />
                    <span>Đổi Bàn</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleOpenTaskAssignStation(task.tableNo)}
                    className="h-7 px-2.5 rounded-md text-[11px] font-medium bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                    title="Gán hoặc đổi trạm dừng cho bàn này"
                  >
                    <MapPin className="w-3 h-3 text-slate-500" />
                    <span>Đổi Trạm Giao</span>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Pagination Footer */}
      {queueTotalPages > 1 && (
        <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px] text-slate-500">
          <span>
            Trang {queuePage} / {queueTotalPages} ({missionQueueTasks.length} nhiệm vụ)
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={queuePage <= 1}
              onClick={() => setQueuePage(queuePage - 1)}
              className="px-2.5 py-1 rounded-md text-[11px] font-medium border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
            >
              Trước
            </button>
            <button
              type="button"
              disabled={queuePage >= queueTotalPages}
              onClick={() => setQueuePage(queuePage + 1)}
              className="px-2.5 py-1 rounded-md text-[11px] font-medium border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
            >
              Sau
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
