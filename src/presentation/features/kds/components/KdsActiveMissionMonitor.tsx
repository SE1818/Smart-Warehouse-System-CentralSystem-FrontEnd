import React from "react";
import { CheckCircle2, RotateCcw, AlertTriangle, Layers, Navigation, Radio, XCircle, SkipForward } from "lucide-react";
import { formatTransferStatusLabel, formatCommandTypeLabel, formatCommandStatusLabel } from "@/domain/services/transferFormattingService";
import type { StaffKdsController } from "@/application/kds/useStaffKdsController";

export const KdsActiveMissionMonitor: React.FC<{ ctrl: StaffKdsController }> = ({ ctrl }) => {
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
  return (
    <>
          {/* ACTIVE MULTI-TABLE 2-TRAY MISSION MONITOR */}
          {activeSequence && (
            <div className="bg-slate-900 text-white rounded-2xl p-4 sm:p-5 shadow-2xl border-2 border-blue-500 space-y-4 animate-in fade-in zoom-in-95 duration-200 relative overflow-hidden">
              {/* Ambient High-Tech Glow */}
              <div className="absolute -top-16 -right-16 w-48 h-48 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
              <div className="absolute -bottom-16 -left-16 w-48 h-48 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
              {/* Mission Telemetry Top Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-white/10 gap-2 relative z-10">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-blue-500/20 border border-blue-400/40 flex items-center justify-center shadow-inner shrink-0">
                    <Navigation className="w-4 h-4 text-cyan-300 animate-spin-slow" />
                  </div>
                  <div>
                    <div className="text-xs font-black tracking-tight flex items-center gap-2">
                      <span className="text-cyan-200">
                        Lệnh Điều Phối Đang Thực Hiện
                      </span>
                      <span className="font-mono text-xs font-bold bg-blue-500/30 text-cyan-300 px-2 py-0.5 rounded border border-blue-400/30">
                        {activeSequence.sequenceId}
                      </span>
                    </div>
                    <div className="text-xs text-slate-300 flex items-center gap-2 mt-0.5">
                      <span>
                        Robot:{" "}
                        <strong className="text-white font-mono">
                          {activeSequence.robotCode}
                        </strong>{" "}
                        ({activeSequence.robotName})
                      </span>
                      <span className="text-slate-500">•</span>
                      <span>
                        Bắt đầu:{" "}
                        <strong className="text-slate-200 font-mono">
                          {activeSequence.startTime}
                        </strong>
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`text-[11px] font-mono font-bold px-3 py-1 rounded-full border shadow-2xs ${
                      activeSequence.status === "completed"
                        ? "bg-emerald-500/20 text-emerald-300 border-emerald-400/40"
                        : missionPhase === "arrived"
                          ? "bg-amber-500/20 text-amber-300 border-amber-400/40"
                          : "bg-blue-500/25 text-cyan-200 border-cyan-400/40"
                    }`}
                  >
                    {activeSequence.status === "completed"
                      ? missionPhase === "returning"
                        ? "Đang quay về Bếp..."
                        : "Hoàn tất toàn chuỗi"
                      : missionPhase === "arrived"
                        ? `Chờ lấy món: Chặng ${activeSequence.currentLegIndex + 1}/${activeSequence.legs.length}`
                        : `Đang giao: Chặng ${activeSequence.currentLegIndex + 1}/${activeSequence.legs.length}`}
                  </span>
                </div>
              </div>
              {/* Dynamic Visual Sequence Stepper with Realtime Indicators */}
              <div className="relative z-10">
                <div className={`grid gap-2 text-center ${
                  activeSequence.legs.length === 1 ? "grid-cols-3" : "grid-cols-4"
                }`}>
                  {/* Step 1: Central Kitchen */}
                  <div className="p-2.5 rounded-xl bg-emerald-500/20 border border-emerald-500/40 shadow-inner flex flex-col justify-between">
                    <div>
                      <div className="text-[11px] text-emerald-300/80 font-mono font-bold uppercase">
                        Khởi hành
                      </div>
                      <div className="text-xs font-black text-emerald-300 mt-0.5">
                        Bếp Trung Tâm
                      </div>
                    </div>
                    <div className="text-xs text-emerald-400 font-mono mt-1 font-bold">
                      Đã xuất phát
                    </div>
                  </div>

                  {/* Dynamic Leg Steps */}
                  {activeSequence.legs.map((leg, idx) => {
                    const isCompleted = leg.status === "completed";
                    const isCurrent = activeSequence.currentLegIndex === idx && activeSequence.status === "in_progress";
                    return (
                      <div
                        key={leg.taskId || idx}
                        className={`p-2.5 rounded-xl border transition-all flex flex-col justify-between ${
                          isCompleted
                            ? "bg-emerald-500/20 border-emerald-500/40"
                            : isCurrent
                              ? missionPhase === "arrived"
                                ? "bg-amber-500/25 border-amber-400 ring-2 ring-amber-400/40 shadow-lg shadow-amber-500/20"
                                : "bg-blue-600/40 border-cyan-400 ring-2 ring-cyan-400/40 shadow-lg shadow-blue-500/20"
                              : "bg-white/5 border-white/10 opacity-60"
                        }`}
                      >
                        <div>
                          <div className="text-[11px] text-cyan-200/80 font-mono font-bold uppercase">
                            Khay {leg.cargoLevel} (Tầng {leg.cargoLevel})
                          </div>
                          <div className="text-xs font-black text-white mt-0.5">
                            {leg.tableNo}
                          </div>
                        </div>
                        <div>
                          <div
                            className={`text-xs font-mono mt-1 ${
                              isCompleted
                                ? "text-emerald-400 font-bold"
                                : isCurrent
                                  ? missionPhase === "arrived"
                                    ? "text-amber-300 font-extrabold"
                                    : "text-cyan-300 font-extrabold"
                                  : "text-slate-400"
                            }`}
                          >
                            {isCompleted
                              ? "Đã lấy món"
                              : isCurrent
                                ? missionPhase === "arrived"
                                  ? "Đang chờ lấy món!"
                                  : "Đang di chuyển tới bàn..."
                                : `Chờ chặng ${idx + 1}`}
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {/* Final Step: Back to Central Kitchen */}
                  <div
                    className={`p-2.5 rounded-xl border transition-all flex flex-col justify-between ${
                      activeSequence.status === "completed"
                        ? missionPhase === "returning"
                          ? "bg-cyan-500/20 border-cyan-400/50 ring-1 ring-cyan-400/40"
                          : "bg-emerald-500/20 border-emerald-500/40"
                        : "bg-white/5 border-white/10 opacity-60"
                    }`}
                  >
                    <div>
                      <div className="text-[11px] text-slate-400 font-mono font-bold uppercase">
                        Trạm Cuối
                      </div>
                      <div className="text-xs font-black text-white mt-0.5">
                        Về Bếp
                      </div>
                    </div>
                    <div className="text-xs font-mono mt-1 text-slate-300">
                      {activeSequence.status === "completed"
                        ? missionPhase === "returning"
                          ? "Đang về trạm bếp..."
                          : "Đã về trạm bếp"
                        : "Tự động quay về"}
                    </div>
                  </div>
                </div>
              </div>

              {/* SINGLE CONFIRMATION & TRANSFER LIFECYCLE TERMINAL */}
              {activeSequence.status === "in_progress" ? (
                <div className="p-4 rounded-xl bg-gradient-to-b from-blue-950/70 to-slate-900/95 border border-cyan-500/40 space-y-3.5 relative z-10 shadow-xl">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 pb-2 border-b border-white/10">
                    <span className="flex items-center gap-2 text-xs font-black text-cyan-300 tracking-wide">
                      <Radio className="w-4 h-4 text-cyan-400" />
                      <span>
                        {missionPhase === "arrived"
                          ? "Xác Nhận Đã Lấy Món Tại Bàn"
                          : "Tiến Trình Điều Phối & Di Chuyển Tự Động"}
                      </span>
                    </span>
                    <span
                      className={`text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full border flex items-center gap-1 ${
                        missionPhase === "arrived"
                          ? "text-amber-300 bg-amber-500/20 border-amber-400/40"
                          : "text-cyan-200 bg-blue-500/25 border-cyan-400/40"
                      }`}
                    >
                      <span>{missionPhase === "arrived" ? "Đang Chờ Lấy Tại:" : "Đang Di Chuyển Tới:"}</span>
                      <strong className="text-white">
                        {activeSequence.legs[activeSequence.currentLegIndex]?.tableNo || activeSequence.legs[0]?.tableNo}
                      </strong>
                    </span>
                  </div>

                  {/* Live 5-Stage SQLite Transfer Lifecycle Strip */}
                  {(() => {
                    const reqSt = (liveTaskAudit?.request?.status || (missionPhase === "arrived" ? "arrived" : "in_transit")).toLowerCase();
                    const cmdItem = liveTaskAudit?.commands?.[0];
                    const cmdSt = (cmdItem?.status || (missionPhase === "arrived" ? "executed" : "executing")).toLowerCase();
                    const respCount = liveTaskAudit?.responses?.length ?? 1;
                    const latestResp = liveTaskAudit?.responses?.[0];
                    const logSt = (liveTaskAudit?.transferLog?.statusResult || reqSt).toLowerCase();

                    return (
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 text-xs font-mono">
                        <div className="p-2 rounded-lg bg-emerald-500/15 border border-emerald-400/30">
                          <div className="text-[11px] text-emerald-300 font-bold uppercase">1. Yêu cầu &amp; Trạng thái</div>
                          <div className="text-white font-extrabold truncate mt-0.5">{formatTransferStatusLabel(reqSt)}</div>
                          <div className="text-xs text-slate-300 truncate">
                            {liveTaskAudit?.statusHistory?.length ?? 2} mốc lịch sử
                          </div>
                        </div>

                        <div
                          className={`p-2 rounded-lg border ${
                            cmdSt === "executed"
                              ? "bg-emerald-500/15 border-emerald-400/30"
                              : "bg-blue-500/20 border-cyan-400/40"
                          }`}
                        >
                          <div className="text-[11px] text-cyan-300 font-bold uppercase">2. Lệnh &amp; Thực thi</div>
                          <div className="text-white font-extrabold truncate mt-0.5">
                            {formatCommandTypeLabel(cmdItem?.commandType)}
                          </div>
                          <div className="text-xs text-slate-300 truncate">Lệnh: {formatCommandStatusLabel(cmdSt)}</div>
                        </div>

                        <div className="p-2 rounded-lg bg-emerald-500/15 border border-emerald-400/30">
                          <div className="text-[11px] text-emerald-300 font-bold uppercase">3. Phản hồi Robot</div>
                          <div className="text-white font-extrabold truncate mt-0.5">
                            {formatTransferStatusLabel(latestResp?.status || (missionPhase === "arrived" ? "arrived" : "in_transit"))}
                          </div>
                          <div className="text-xs text-slate-300 truncate">
                            {respCount} lượt{latestResp?.currentX != null ? ` (${latestResp.currentX},${latestResp.currentY})` : ""}
                          </div>
                        </div>

                        <div
                          className={`p-2 rounded-lg border ${
                            missionPhase === "arrived"
                              ? "bg-amber-500/15 border-amber-400/40"
                              : "bg-blue-500/20 border-cyan-400/40"
                          }`}
                        >
                          <div className="text-[11px] text-cyan-300 font-bold uppercase">4. Nhật ký giao món</div>
                          <div className="text-white font-extrabold truncate mt-0.5">{formatTransferStatusLabel(logSt)}</div>
                          <div className="text-xs text-slate-300 truncate">Nhật ký hành trình</div>
                        </div>

                        <div
                          className={`p-2 rounded-lg border col-span-2 sm:col-span-1 ${
                            missionPhase === "arrived"
                              ? "bg-amber-500/25 border-amber-400 ring-1 ring-amber-400/50"
                              : "bg-slate-800/80 border-white/10 opacity-75"
                          }`}
                        >
                          <div className="text-[11px] text-amber-300 font-bold uppercase">5. Trả Món</div>
                          <div className="text-white font-extrabold truncate mt-0.5">
                            {missionPhase === "arrived" ? "Đang chờ lấy" : "Đang di chuyển"}
                          </div>
                          <div className="text-xs text-slate-300 truncate">
                            {missionPhase === "arrived" ? "Sẵn sàng xác nhận" : "Đang đến bàn..."}
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Tray Guidance Banner */}
                  {(() => {
                    const curLeg = activeSequence.legs[activeSequence.currentLegIndex];
                    const nextLeg = activeSequence.legs[activeSequence.currentLegIndex + 1];
                    const curCargoLevel = curLeg?.cargoLevel ?? 1;
                    const hasRemainingStop =
                      activeSequence.currentLegIndex < activeSequence.legs.length - 1;
                    return (
                      <div
                        className={`p-3 rounded-xl border flex items-start gap-3 transition-all ${
                          curCargoLevel === 1
                            ? "bg-amber-500/15 border-amber-400/40 text-amber-200"
                            : "bg-indigo-500/15 border-indigo-400/40 text-indigo-200"
                        }`}
                      >
                        <div
                          className={`p-2 rounded-lg shrink-0 mt-0.5 ${
                            curCargoLevel === 1
                              ? "bg-amber-500/30 text-amber-300"
                              : "bg-indigo-500/30 text-indigo-300"
                          }`}
                        >
                          <Layers className="w-4 h-4" />
                        </div>
                        <div className="flex-1 space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-black tracking-wider uppercase">
                              {activeSequence.legs.length === 1
                                ? `GIAO MÓN TỚI BÀN ${activeSequence.legs[0]?.tableNo}`
                                : `CHẶNG ${activeSequence.currentLegIndex + 1}: GIAO MÓN BÀN ${curLeg?.tableNo}`}
                            </span>
                            <span className="text-xs font-mono px-2 py-0.5 rounded-md bg-white/10 font-bold">
                              Chặng {activeSequence.currentLegIndex + 1}/{activeSequence.legs.length}
                            </span>
                          </div>
                          <div className="text-xs font-bold text-white flex items-center gap-1.5 flex-wrap">
                            <span>Khay phục vụ:</span>
                            <span
                              className={`px-2 py-0.5 rounded-md font-mono font-black text-xs ${
                                curCargoLevel === 1
                                  ? "bg-amber-400 text-slate-950 shadow-xs"
                                  : "bg-indigo-400 text-slate-950 shadow-xs"
                              }`}
                            >
                              KHAY {curCargoLevel} ({curCargoLevel === 1 ? "TẦNG DƯỚI" : "TẦNG TRÊN"})
                            </span>
                          </div>
                          <p className="text-xs text-slate-300 leading-normal">
                            {missionPhase === "moving" ? (
                              <>
                                Robot đang thực thi lệnh điều hướng tới trạm dừng của bàn{" "}
                                <strong>{curLeg?.tableNo}</strong>. Khi xe cập trạm, trạng thái sẽ chuyển sang{" "}
                                <strong>Chờ lấy món</strong> để xác nhận.
                              </>
                            ) : activeSequence.legs.length === 1 ? (
                              <>
                                Robot đã dừng tại bàn <strong>{activeSequence.legs[0]?.tableNo}</strong>. Sau khi lấy món xong, bấm nút xác nhận bên dưới để xe tự động quay về trạm bếp.
                              </>
                            ) : hasRemainingStop && nextLeg ? (
                              <>
                                Robot đã dừng tại bàn <strong>{curLeg?.tableNo}</strong>. Sau khi lấy món ở Khay {curCargoLevel}, bấm xác nhận để xe đi tiếp tới bàn{" "}
                                <strong>{nextLeg.tableNo}</strong> (Khay {nextLeg.cargoLevel}).
                              </>
                            ) : (
                              <>
                                Chặng trước đã giao xong. Sau khi bàn <strong>{curLeg?.tableNo}</strong> nhận Khay {curCargoLevel}, bấm xác nhận để robot quay về trạm bếp.
                              </>
                            )}
                          </p>
                        </div>
                      </div>
                    );
                  })()}

                  {/* SINGLE UNIFIED CONFIRMATION BUTTON */}
                  <div className="pt-1">
                    <button
                      type="button"
                      disabled={
                        isConfirmingTable ||
                        missionPhase === "moving" ||
                        activeSequence.legs[activeSequence.currentLegIndex]?.status === "completed"
                      }
                      onClick={() => handleConfirmNextTable(false)}
                      className={`w-full py-3 px-4 rounded-xl text-xs sm:text-sm font-black flex items-center justify-center gap-2 transition-all border ${
                        isConfirmingTable ||
                        missionPhase === "moving" ||
                        activeSequence.legs[activeSequence.currentLegIndex]?.status === "completed"
                          ? "bg-slate-800/90 text-slate-300 border-cyan-500/30 cursor-not-allowed"
                          : "bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 active:scale-98 text-white shadow-lg shadow-emerald-500/25 border-emerald-400/60 cursor-pointer"
                      }`}
                    >
                      {isConfirmingTable ? (
                        <>
                          <RotateCcw className="w-4 h-4 animate-spin text-white" />
                          <span>Đang ghi nhận hoàn tất...</span>
                        </>
                      ) : missionPhase === "moving" ? (
                        <>
                          <RotateCcw className="w-4 h-4 animate-spin text-cyan-300" />
                          <span>
                            Robot đang di chuyển tới{" "}
                            {activeSequence.legs[activeSequence.currentLegIndex]?.tableNo}... (Chờ cập trạm để xác nhận)
                          </span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="w-4 h-4 text-white" />
                          <span>
                            {activeSequence.currentLegIndex >= activeSequence.legs.length - 1
                              ? "Xác Nhận Đã Lấy Món • Cho Xe Quay Về Bếp"
                              : `Xác Nhận Đã Lấy Món • Đi Tiếp Tới ${activeSequence.legs[activeSequence.currentLegIndex + 1]?.tableNo || "Bàn Tiếp Theo"}`}
                          </span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Operational Override & Obstacle Control */}
                  <div className="pt-2 border-t border-white/10 space-y-2">
                    {missionPhase === "moving" &&
                      activeSequence.currentLegIndex < activeSequence.legs.length - 1 &&
                      (() => {
                        const curLeg = activeSequence.legs[activeSequence.currentLegIndex];
                        const nextLeg = activeSequence.legs[activeSequence.currentLegIndex + 1];
                        return (
                          <button
                            type="button"
                            disabled={isDeferringStop}
                            onClick={handleDeferCurrentStop}
                            className="w-full py-2.5 px-3 rounded-xl text-xs font-bold border transition-all cursor-pointer flex items-center justify-center gap-2 bg-[#082f49] border-[#06b6d4] text-[#67e8f9] hover:bg-cyan-950/90 active:scale-98 disabled:opacity-60 disabled:cursor-not-allowed"
                            title={`Hoãn Khay ${curLeg?.cargoLevel ?? 1} (${curLeg?.tableNo}) xuống sau để giao Khay ${nextLeg?.cargoLevel ?? 2} (${nextLeg?.tableNo}) trước`}
                          >
                            {isDeferringStop ? (
                              <RotateCcw className="w-3.5 h-3.5 animate-spin text-[#67e8f9]" />
                            ) : (
                              <SkipForward className="w-3.5 h-3.5 text-[#67e8f9]" />
                            )}
                            <span>
                              Hoãn Khay {curLeg?.cargoLevel ?? 1} • Giao Khay {nextLeg?.cargoLevel ?? 2} Trước ({nextLeg?.tableNo})
                            </span>
                          </button>
                        );
                      })()}

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handleTogglePauseTask}
                        className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold border transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                          isTaskPaused
                            ? "bg-amber-500/20 text-amber-300 border-amber-400/50 hover:bg-amber-500/30"
                            : "bg-slate-800/90 text-slate-300 border-white/10 hover:bg-slate-700"
                        }`}
                      >
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                        <span>
                          {isTaskPaused
                            ? "Tiếp Tục Di Chuyển"
                            : "Tạm Dừng Tránh Vật Cản"}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={handleOpenAbortModal}
                        className="py-2 px-3 rounded-xl text-xs font-bold border transition-all cursor-pointer flex items-center justify-center gap-1.5 bg-rose-500/20 text-rose-300 border-rose-400/40 hover:bg-rose-500/30 active:scale-95"
                        title="Dừng khẩn cấp và hủy nhiệm vụ điều phối hiện tại"
                      >
                        <XCircle className="w-3.5 h-3.5 text-rose-400" />
                        <span>Hủy Lệnh / Dừng Xe</span>
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-3.5 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-xs text-emerald-300 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                    <span className="font-bold">
                      {missionPhase === "returning"
                        ? "Đã xác nhận trả món! Robot đang thực thi nhiệm vụ quay về Bếp tự động..."
                        : "Toàn bộ lượt giao đã phục vụ thành công! Xe đã quay về trạm bếp an toàn."}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setMissionPhase("idle");
                      setActiveSequence(null);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold border border-emerald-400/30 transition-all cursor-pointer shadow-xs shrink-0"
                  >
                    Tạo Lượt Mới
                  </button>
                </div>
              )}
            </div>
          )}
    </>
  );
};
