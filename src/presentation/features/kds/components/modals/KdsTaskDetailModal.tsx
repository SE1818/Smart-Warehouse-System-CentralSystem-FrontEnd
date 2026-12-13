import React from "react";
import { CheckCircle2, Clock, MapPin, ArrowRightLeft, Cpu, Navigation, X } from "lucide-react";
import { formatShortTaskCode, formatTransferStatusLabel, formatCommandTypeLabel, formatCommandStatusLabel, formatExecutionResultLabel } from "@/domain/services/transferFormattingService";
import type { StaffKdsController } from "@/application/kds/useStaffKdsController";

export const KdsTaskDetailModal: React.FC<{ ctrl: StaffKdsController }> = ({ ctrl }) => {
  const {
    activeSequence,
    isConfirmingTable,
    modalTaskAudit,
    modalCmdStatuses,
    modalCmdLog,
    selectedTaskDetail,
    setSelectedTaskDetail,
    handleOpenTaskAssignStation,
    handleConfirmNextTable,
    handleOpenWorkflowRerouteModal,
  } = ctrl;
  return (
    <>
      {/* MODAL: CHI TIẾT TIẾN TRÌNH NHIỆM VỤ ROBOT (4 BƯỚC PHỤC VỤ TỰ ĐỘNG) */}
      {selectedTaskDetail && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-2xl w-full p-5 space-y-4 text-slate-800 max-h-[92vh] overflow-y-auto animate-in zoom-in-95">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600">
                  <Navigation className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900 font-heading flex items-center gap-2">
                    <span title={selectedTaskDetail.taskId}>
                      Tiến Trình Nhiệm Vụ #{formatShortTaskCode(selectedTaskDetail.taskId)}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-xs font-mono font-bold ${
                        selectedTaskDetail.trayLevel === 1
                          ? "bg-blue-600 text-white"
                          : "bg-indigo-600 text-white"
                      }`}
                    >
                      Khay {selectedTaskDetail.trayLevel}
                    </span>
                  </h3>
                  <p className="text-xs text-slate-500 font-sans mt-0.5">
                    Theo dõi quy trình phục vụ tự động và chuyển hướng điều phối trực tiếp
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTaskDetail(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Quick Information Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-xs text-slate-400 block font-semibold">Robot AMR:</span>
                <span className="font-extrabold text-slate-900 text-xs">{selectedTaskDetail.robotCode}</span>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-xs text-slate-400 block font-semibold">Bàn Đích Đến:</span>
                <span className="font-extrabold text-blue-700 text-xs">{selectedTaskDetail.tableNo}</span>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-xs text-slate-400 block font-semibold">Trạm Robot:</span>
                <span className="font-mono font-bold text-purple-700 text-xs">
                  {selectedTaskDetail.stationName || "Chưa gán trạm"}
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-xs text-slate-400 block font-semibold">Thời Gian Xuất:</span>
                <span className="font-mono text-slate-700 text-xs">{selectedTaskDetail.time || "Vừa xong"}</span>
              </div>
            </div>

            {/* 4-Step Interactive Pipeline */}
            <div className="p-4 rounded-2xl bg-gradient-to-b from-blue-50/70 via-slate-50/60 to-white border border-blue-200 space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-blue-100">
                <span className="font-bold text-blue-950 text-xs flex items-center gap-1.5 font-heading">
                  <Navigation className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  <span>Quy Trình Phục Vụ Tự Động</span>
                </span>
                <span className="text-[11px] font-mono font-bold bg-white text-blue-700 px-2.5 py-0.5 rounded-full border border-blue-200 flex items-center gap-1.5 shadow-2xs">
                  {selectedTaskDetail.isLive && (
                    <span className="inline-flex rounded-full h-2 w-2 bg-blue-600" />
                  )}
                  <span>
                    {selectedTaskDetail.workflowStep === 1
                      ? "Bước 1/4 • Nạp Món Tại Bếp"
                      : selectedTaskDetail.workflowStep === 2
                        ? `Bước 2/4 • Đang Đến ${selectedTaskDetail.tableNo}`
                        : selectedTaskDetail.workflowStep === 3
                          ? `Bước 3/4 • Trả Món Tại ${selectedTaskDetail.tableNo}`
                          : "Bước 4/4 • Tự Động Về Bếp"}
                  </span>
                </span>
              </div>

              {/* 4 Steps Visual Cards Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-xs font-mono">
                {/* STEP 1: XUẤT BẾP */}
                {(() => {
                  const isActive = selectedTaskDetail.workflowStep === 1;
                  const isDone = selectedTaskDetail.workflowStep > 1;
                  return (
                    <div
                      className={`relative p-2.5 rounded-xl border transition-all flex flex-col justify-between overflow-hidden ${
                        isActive
                          ? "bg-blue-50/90 border-blue-500 text-blue-950 shadow-md ring-2 ring-blue-400/50"
                          : isDone
                            ? "bg-emerald-50/80 border-emerald-300 text-emerald-950 shadow-2xs"
                            : "bg-white/80 border-slate-200 text-slate-500 opacity-75"
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-center gap-1 mb-1">
                          {isActive ? (
                            <span className="inline-flex rounded-full h-2 w-2 bg-blue-600" />
                          ) : isDone ? (
                            <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
                          ) : (
                            <Clock className="w-2.5 h-2.5 text-slate-400 shrink-0" />
                          )}
                          <span
                            className={`text-[11px] font-black uppercase tracking-wider ${
                              isActive ? "text-blue-700" : isDone ? "text-emerald-700 font-bold" : "text-slate-400"
                            }`}
                          >
                            {isActive ? "Đang Ở Bếp" : isDone ? "Đã Xong" : "Chờ"}
                          </span>
                        </div>
                        <div className="font-black text-xs text-slate-900">1. Xuất Bếp</div>
                      </div>
                      <div className="mt-1.5 pt-1 border-t border-slate-200/50 text-xs font-sans text-slate-500">
                        {isDone ? "Đã nạp món" : "Nạp khay tại quầy"}
                      </div>
                    </div>
                  );
                })()}

                {/* STEP 2: ĐẾN BÀN */}
                {(() => {
                  const isActive = selectedTaskDetail.workflowStep === 2;
                  const isDone = selectedTaskDetail.workflowStep > 2;
                  return (
                    <div
                      className={`relative p-2.5 rounded-xl border transition-all flex flex-col justify-between overflow-hidden ${
                        isActive
                          ? "bg-blue-50/90 border-blue-600 text-blue-950 shadow-md ring-2 ring-blue-500/60"
                          : isDone
                            ? "bg-emerald-50/80 border-emerald-300 text-emerald-950 shadow-2xs"
                            : "bg-white/80 border-slate-200 text-slate-500 opacity-75"
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-center gap-1 mb-1">
                          {isActive ? (
                            <span className="inline-flex rounded-full h-2 w-2 bg-blue-600" />
                          ) : isDone ? (
                            <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
                          ) : (
                            <Clock className="w-2.5 h-2.5 text-slate-400 shrink-0" />
                          )}
                          <span
                            className={`text-[11px] font-black uppercase tracking-wider ${
                              isActive ? "text-blue-700" : isDone ? "text-emerald-700 font-bold" : "text-slate-400"
                            }`}
                          >
                            {isActive ? "Đang Chạy" : isDone ? "Đã Xong" : "Chờ"}
                          </span>
                        </div>
                        <div className="font-black text-xs text-slate-900">2. Đến Bàn</div>
                      </div>
                      <div className="mt-1.5 pt-1 border-t border-slate-200/50 text-xs font-sans text-slate-500 truncate">
                        {isActive
                          ? `Đang tới ${selectedTaskDetail.tableNo}...`
                          : isDone
                            ? `Đã đến ${selectedTaskDetail.tableNo}`
                            : "Di chuyển tự động"}
                      </div>
                    </div>
                  );
                })()}

                {/* STEP 3: TRẢ MÓN */}
                {(() => {
                  const isActive = selectedTaskDetail.workflowStep === 3;
                  const isDone = selectedTaskDetail.workflowStep > 3;
                  return (
                    <div
                      className={`relative p-2.5 rounded-xl border transition-all flex flex-col justify-between overflow-hidden ${
                        isActive
                          ? "bg-amber-50/90 border-amber-500 text-amber-950 shadow-md ring-2 ring-amber-400/60"
                          : isDone
                            ? "bg-emerald-50/80 border-emerald-300 text-emerald-950 shadow-2xs"
                            : "bg-white/80 border-slate-200 text-slate-500 opacity-75"
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-center gap-1 mb-1">
                          {isActive ? (
                            <span className="inline-flex rounded-full h-2 w-2 bg-amber-600" />
                          ) : isDone ? (
                            <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
                          ) : (
                            <Clock className="w-2.5 h-2.5 text-slate-400 shrink-0" />
                          )}
                          <span
                            className={`text-[11px] font-black uppercase tracking-wider ${
                              isActive ? "text-amber-800" : isDone ? "text-emerald-700 font-bold" : "text-slate-400"
                            }`}
                          >
                            {isActive ? "Đang Trả Món" : isDone ? "Đã Xong" : "Chờ"}
                          </span>
                        </div>
                        <div className="font-black text-xs text-slate-900">3. Trả Món</div>
                      </div>
                      <div className="mt-1.5 pt-1 border-t border-slate-200/50 text-xs font-sans text-slate-500 truncate">
                        {isActive ? "Chờ khách nhận món" : isDone ? "Khách đã lấy món" : "Nhận món tại bàn"}
                      </div>
                    </div>
                  );
                })()}

                {/* STEP 4: VỀ BẾP */}
                {(() => {
                  const isActive = selectedTaskDetail.workflowStep === 4 && !selectedTaskDetail.status.includes("Hoàn tất");
                  const isDone = selectedTaskDetail.workflowStep === 4 && selectedTaskDetail.status.includes("Hoàn tất");
                  return (
                    <div
                      className={`relative p-2.5 rounded-xl border transition-all flex flex-col justify-between overflow-hidden ${
                        isActive
                          ? "bg-teal-50/90 border-teal-500 text-teal-950 shadow-md ring-2 ring-teal-400/60"
                          : isDone
                            ? "bg-emerald-50/80 border-emerald-300 text-emerald-950 shadow-2xs"
                            : "bg-white/80 border-slate-200 text-slate-500 opacity-75"
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-center gap-1 mb-1">
                          {isActive ? (
                            <span className="inline-flex rounded-full h-2 w-2 bg-teal-600" />
                          ) : isDone ? (
                            <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
                          ) : (
                            <Clock className="w-2.5 h-2.5 text-slate-400 shrink-0" />
                          )}
                          <span
                            className={`text-[11px] font-black uppercase tracking-wider ${
                              isActive ? "text-teal-800" : isDone ? "text-emerald-700 font-bold" : "text-slate-400"
                            }`}
                          >
                            {isActive ? "Đang Về" : isDone ? "Hoàn Tất" : "Chờ"}
                          </span>
                        </div>
                        <div className="font-black text-xs text-slate-900">4. Về Bếp</div>
                      </div>
                      <div className="mt-1.5 pt-1 border-t border-slate-200/50 text-xs font-sans text-slate-500 truncate">
                        {isDone ? "Đã về bến an toàn" : "Quay về quầy bếp"}
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>

            {/* LIVE TRANSFER AUDIT RECORDS */}
            {modalTaskAudit && (
              <div className="p-3.5 rounded-2xl bg-slate-900 text-slate-100 border border-slate-700 space-y-2.5 text-xs font-mono">
                <div className="flex items-center justify-between pb-2 border-b border-slate-700">
                  <span className="font-bold text-cyan-300 tracking-wide flex items-center gap-1.5">
                    <Cpu className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Tiến Trình &amp; Nhật Ký Chuyến Giao</span>
                  </span>
                  <span className="text-xs bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded border border-emerald-400/30 font-bold">
                    Yêu cầu giao: {formatTransferStatusLabel(modalTaskAudit.request.status)}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {/* 1. Transfer Status History */}
                  <div className="p-2.5 rounded-xl bg-slate-800/80 border border-slate-700 space-y-1">
                    <div className="text-xs font-bold text-emerald-300">
                      1. Lịch sử trạng thái ({modalTaskAudit.statusHistory.length} mốc)
                    </div>
                    <div className="space-y-0.5 max-h-24 overflow-y-auto text-xs text-slate-300">
                      {modalTaskAudit.statusHistory.map((st) => (
                        <div key={st.id} className="truncate">
                          • {formatTransferStatusLabel(st.previousStatus)} -&gt; <strong className="text-white">{formatTransferStatusLabel(st.newStatus)}</strong>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* 2. Transfer Command + Command Status + Log Command */}
                  <div className="p-2.5 rounded-xl bg-slate-800/80 border border-slate-700 space-y-1">
                    <div className="text-xs font-bold text-cyan-300">
                      2. Lệnh điều phối AMR ({modalTaskAudit.commands.length} lệnh)
                    </div>
                    <div className="space-y-0.5 text-xs text-slate-300">
                      {modalTaskAudit.commands.length > 0 ? (
                        modalTaskAudit.commands.slice(0, 2).map((cmd) => (
                          <div key={cmd.id} className="truncate">
                            • {formatCommandTypeLabel(cmd.commandType)} • <strong className="text-white">{formatCommandStatusLabel(cmd.status)}</strong>
                          </div>
                        ))
                      ) : (
                        <div className="text-slate-400">Chưa có lệnh</div>
                      )}
                      {modalCmdStatuses.length > 0 && (
                        <div className="text-slate-400 truncate">
                          Trạng thái: {modalCmdStatuses.map((cs) => formatCommandStatusLabel(cs.newStatus)).join(" -> ")}
                        </div>
                      )}
                      {modalCmdLog && (
                        <div className="text-emerald-300 truncate">
                          Kết quả: {formatExecutionResultLabel(modalCmdLog.executionResult)}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* 3. Transfer Responses */}
                  <div className="p-2.5 rounded-xl bg-slate-800/80 border border-slate-700 space-y-1">
                    <div className="text-xs font-bold text-amber-300">
                      3. Phản hồi từ Robot ({modalTaskAudit.responses.length} lượt)
                    </div>
                    <div className="space-y-0.5 max-h-20 overflow-y-auto text-xs text-slate-300">
                      {modalTaskAudit.responses.slice(0, 3).map((r) => (
                        <div key={r.id} className="truncate">
                          • <strong className="text-white">{formatTransferStatusLabel(r.status)}</strong>{" "}
                          {r.currentX != null ? `(${r.currentX},${r.currentY})` : ""}{" "}
                          {r.batteryAtResponse != null ? `• Pin ${r.batteryAtResponse}%` : ""}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* 4. Log Transfer */}
                  <div className="p-2.5 rounded-xl bg-slate-800/80 border border-slate-700 space-y-1">
                    <div className="text-xs font-bold text-indigo-300">
                      4. Nhật ký hành trình
                    </div>
                    {modalTaskAudit.transferLog ? (
                      <div className="space-y-0.5 text-xs text-slate-300">
                        <div>
                          • Kết quả: <strong className="text-white">{formatTransferStatusLabel(modalTaskAudit.transferLog.statusResult)}</strong>
                        </div>
                        <div className="truncate">
                          • Bắt đầu: {new Date(modalTaskAudit.transferLog.startedAt).toLocaleTimeString("vi-VN")}
                        </div>
                        {modalTaskAudit.transferLog.finishedAt && (
                          <div className="truncate text-emerald-300">
                            • Kết thúc: {new Date(modalTaskAudit.transferLog.finishedAt).toLocaleTimeString("vi-VN")}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="text-slate-400 text-xs">Chưa có nhật ký hành trình</div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Quick Actions Footer inside Detail Modal */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const task = selectedTaskDetail;
                    setSelectedTaskDetail(null);
                    handleOpenWorkflowRerouteModal(task.legIndex);
                  }}
                  className="px-3 py-2 rounded-xl text-xs font-bold bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs"
                >
                  <ArrowRightLeft className="w-3.5 h-3.5 text-amber-600" />
                  <span>Đổi Bàn Nhiệm Vụ Này</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const task = selectedTaskDetail;
                    setSelectedTaskDetail(null);
                    handleOpenTaskAssignStation(task.tableNo);
                  }}
                  className="px-3 py-2 rounded-xl text-xs font-bold bg-purple-50 hover:bg-purple-100 text-purple-800 border border-purple-300 transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs"
                >
                  <MapPin className="w-3.5 h-3.5 text-purple-600" />
                  <span>Đổi Trạm Giao</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                {selectedTaskDetail.workflowStep === 3 && activeSequence && (
                  <button
                    type="button"
                    disabled={isConfirmingTable}
                    onClick={() => {
                      setSelectedTaskDetail(null);
                      handleConfirmNextTable(false);
                    }}
                    className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 transition-all cursor-pointer shadow-md flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-4 h-4 text-white" />
                    <span>Xác Nhận Đã Nhận Món</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedTaskDetail(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 border border-slate-200 cursor-pointer"
                >
                  Đóng
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
