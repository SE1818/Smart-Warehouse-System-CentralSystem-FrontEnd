import React from "react";
import { Clock, AlertTriangle, MapPin, ArrowRightLeft, Navigation, ChevronLeft, ChevronRight } from "lucide-react";
import { formatShortTaskCode } from "@/domain/services/transferFormattingService";
import type { StaffKdsController } from "@/application/kds/useStaffKdsController";

export const KdsMissionQueuePanel: React.FC<{ ctrl: StaffKdsController }> = ({ ctrl }) => {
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
    <>
          {/* HÀNG ĐỢI NHIỆM VỤ TIẾP THEO CỦA ROBOT (ROBOT MISSION QUEUE) */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-3.5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center">
                  <Navigation className="w-4 h-4 text-blue-600" />
                </span>
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900 font-heading">
                    Hàng Đợi Nhiệm Vụ Robot
                  </h3>
                  <p className="text-xs text-slate-500 font-sans">
                    Nhiệm vụ chuẩn bị và đang thực hiện giao món
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-mono font-bold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-200">
                  {missionQueueTasks.length} nhiệm vụ
                </span>
                {queueTotalPages > 1 && (
                  <div className="flex items-center gap-1 bg-slate-100 border border-slate-200 rounded-lg p-0.5">
                    <button
                      type="button"
                      disabled={queuePage <= 1}
                      onClick={() => setQueuePage(queuePage - 1)}
                      className="w-6 h-6 rounded flex items-center justify-center text-slate-600 hover:bg-white hover:text-blue-600 disabled:opacity-30 disabled:pointer-events-none transition-all cursor-pointer"
                      title="Trang trước"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <span className="text-xs font-mono font-bold text-slate-700 px-1">
                      {queuePage}/{queueTotalPages}
                    </span>
                    <button
                      type="button"
                      disabled={queuePage >= queueTotalPages}
                      onClick={() => setQueuePage(queuePage + 1)}
                      className="w-6 h-6 rounded flex items-center justify-center text-slate-600 hover:bg-white hover:text-blue-600 disabled:opacity-30 disabled:pointer-events-none transition-all cursor-pointer"
                      title="Trang kế tiếp"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* List of Queue Tasks (Paginated & Filtered) */}
            <div className="space-y-3">
              {missionQueueTasks.length === 0 ? (
                <div className="py-6 px-4 text-center text-xs text-slate-400 italic bg-slate-50/60 rounded-2xl border border-dashed border-slate-200 flex flex-col items-center justify-center gap-1.5">
                  <Clock className="w-5 h-5 text-slate-300" />
                  <span className="font-semibold text-slate-600 text-xs">Hàng đợi nhiệm vụ đang trống</span>
                  <span className="text-xs text-slate-500 max-w-xs leading-relaxed font-sans">
                    Chọn bàn cho Khay 1 hoặc Khay 2 rồi bấm Phát lệnh giao để bắt đầu.
                  </span>
                </div>
              ) : (
                paginatedQueueTasks.map((task, idx) => {
                  const isCurrent = task.isLive;
                  const isCompleted = task.workflowStep === 4 && task.status.includes("Hoàn tất");
                  return (
                    <div
                      key={`${task.taskId}-${idx}`}
                      className={`p-3.5 rounded-2xl border transition-all duration-200 space-y-2.5 ${
                        isCurrent
                          ? "bg-gradient-to-r from-blue-50/70 via-indigo-50/40 to-white border-blue-400 shadow-sm ring-1 ring-blue-300/60"
                          : isCompleted
                            ? "bg-slate-50/50 border-slate-200 opacity-80"
                            : "bg-white border-slate-200 hover:border-slate-300 shadow-2xs"
                      }`}
                    >
                      {/* Top Row: Mission ID, Tray Badge, Robot, Status */}
                      <div className="flex flex-wrap items-center justify-between gap-1.5 pb-2 border-b border-slate-100">
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2 py-0.5 rounded-md text-xs font-mono font-bold ${
                              task.trayLevel === 1
                                ? "bg-blue-600 text-white"
                                : "bg-indigo-600 text-white"
                            }`}
                          >
                            Khay {task.trayLevel}
                          </span>
                          <span
                            className="font-mono font-extrabold text-xs text-slate-900"
                            title={task.taskId}
                          >
                            #{formatShortTaskCode(task.taskId)}
                          </span>
                          <span className="text-xs font-mono font-bold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">
                            {task.robotCode}
                          </span>
                        </div>
                        {/* Status Badge */}
                        <div className="flex items-center gap-1.5">
                          {isCurrent && (
                            <span className="inline-flex rounded-full h-2 w-2 bg-blue-600" />
                          )}
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-bold font-mono border ${
                              isCompleted
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : isCurrent
                                  ? task.workflowStep === 2
                                    ? "bg-blue-100 text-blue-800 border-blue-300"
                                    : task.workflowStep === 3
                                      ? "bg-amber-100 text-amber-800 border-amber-300"
                                      : "bg-indigo-100 text-indigo-800 border-indigo-300"
                                  : "bg-slate-100 text-slate-600 border-slate-200"
                            }`}
                          >
                            {task.status}
                          </span>
                        </div>
                      </div>

                      {/* Middle: Details (Destination, Station, Order, Time) */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                        <div className="flex items-center gap-1.5 text-slate-700">
                          <span className="text-slate-400 font-semibold text-xs">Đích đến:</span>
                          <span className="font-black text-slate-900 text-xs">
                            {task.tableNo}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 text-slate-700">
                          <span className="text-slate-400 font-semibold text-xs">Trạm robot:</span>
                          {task.stationName ? (
                            <span className="font-mono font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded border border-purple-200 flex items-center gap-1">
                              <MapPin className="w-3 h-3 text-purple-600" />
                              <span>{task.stationName}</span>
                            </span>
                          ) : (
                            <span className="font-mono text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200 text-xs">
                              Chưa gán trạm
                            </span>
                          )}
                        </div>
                        {task.orderId && (
                          <div className="flex items-center gap-1.5 text-slate-600">
                            <span className="text-slate-400 font-semibold text-xs">Đơn món:</span>
                            <span className="font-mono font-semibold text-slate-800 text-xs">
                              {task.orderId}
                            </span>
                          </div>
                        )}
                        <div className="flex items-center gap-1.5 text-slate-400 text-xs">
                          <Clock className="w-3 h-3 text-slate-400" />
                          <span>{task.time}</span>
                        </div>
                      </div>

                      {/* Assisted Drop-off Arrival Badge */}
                      {task.workflowStep === 3 && (
                        <div className="p-2 rounded-xl bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-300 text-amber-900 text-xs font-bold flex items-center justify-between gap-2 shadow-2xs">
                          <div className="flex items-center gap-1.5 truncate">
                            <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                            <span className="truncate">
                              Robot đã tới {task.stationName || "Trạm Giao"} — Nhân viên bàn giao món cho Bàn {task.tableNo}
                            </span>
                          </div>
                          <span className="px-1.5 py-0.5 rounded bg-amber-200/80 text-amber-950 font-mono text-xs shrink-0">
                            Đã Đến Trạm
                          </span>
                        </div>
                      )}

                      {/* Bottom Action Bar */}
                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() => handleOpenWorkflowRerouteModal(task.legIndex)}
                          className="px-2.5 py-1.5 rounded-xl text-xs font-bold bg-amber-50 hover:bg-amber-100 active:scale-95 text-amber-800 border border-amber-300 transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs"
                          title="Đổi bàn đích đến cho nhiệm vụ này"
                        >
                          <ArrowRightLeft className="w-3.5 h-3.5 text-amber-600" />
                          <span>Đổi Bàn</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleOpenTaskAssignStation(task.tableNo)}
                          className="px-2.5 py-1.5 rounded-xl text-xs font-bold bg-purple-50 hover:bg-purple-100 active:scale-95 text-purple-800 border border-purple-300 transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs"
                          title="Gán hoặc đổi trạm dừng cho bàn này"
                        >
                          <MapPin className="w-3.5 h-3.5 text-purple-600" />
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
              <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs text-slate-500">
                <span className="text-xs font-medium text-slate-500">
                  Trang {queuePage} / {queueTotalPages} ({missionQueueTasks.length} nhiệm vụ)
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={queuePage <= 1}
                    onClick={() => setQueuePage(queuePage - 1)}
                    className="px-2.5 py-1 rounded-lg text-xs font-bold border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 disabled:opacity-30 disabled:pointer-events-none transition-all cursor-pointer shadow-2xs"
                  >
                    Trước
                  </button>
                  <button
                    type="button"
                    disabled={queuePage >= queueTotalPages}
                    onClick={() => setQueuePage(queuePage + 1)}
                    className="px-2.5 py-1 rounded-lg text-xs font-bold border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 disabled:opacity-30 disabled:pointer-events-none transition-all cursor-pointer shadow-2xs"
                  >
                    Sau
                  </button>
                </div>
              </div>
            )}
          </div>

    </>
  );
};
