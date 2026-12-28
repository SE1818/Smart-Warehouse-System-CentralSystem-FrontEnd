import React from "react";
import { CheckCircle2, RotateCcw, AlertTriangle, ArrowRight, ArrowRightLeft, Navigation, X } from "lucide-react";
import { formatTransferStatusLabel } from "@/domain/services/transferFormattingService";
import type { StaffKdsController } from "@/application/kds/useStaffKdsController";

export const KdsRerouteTableModal: React.FC<{ ctrl: StaffKdsController }> = ({ ctrl }) => {
  const {
    tray1Table,
    tray2Table,
    activeSequence,
    liveRobotStatus,
    currentWorkflowStep,
    isRobotInTransit,
    isRerouteModalOpen,
    setIsRerouteModalOpen,
    rerouteLegIndex,
    setRerouteLegIndex,
    rerouteNewTable,
    setRerouteNewTable,
    rerouteReason,
    setRerouteReason,
    isSubmittingReroute,
    tables,
    handleConfirmReroute,
  } = ctrl;
  return (
    <>
      {/* MODAL ĐỔI BÀN & CHUYỂN HƯỚNG GIAO MÓN (HIỂN THỊ TIẾN TRÌNH QUY TRÌNH REALTIME & XỬ LÝ THEO TÌNH HUỐNG) */}
      {isRerouteModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full p-5 space-y-4 text-slate-800 max-h-[92vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="border-b border-slate-100 pb-3 flex items-start justify-between">
              <div>
                <h3 className="text-sm font-black text-slate-900 font-heading flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-center">
                    <ArrowRightLeft className="w-4 h-4 text-amber-600" />
                  </div>
                  <span>Đổi Bàn &amp; Chuyển Hướng Giao Món</span>
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  {activeSequence ? (
                    <>
                      Lượt giao <strong className="font-mono text-slate-800">{activeSequence.sequenceId}</strong> • Robot <strong className="font-mono text-slate-800">{activeSequence.robotCode}</strong> ({activeSequence.robotName})
                    </>
                  ) : (
                    "Điều phối giao món tại Quầy Bếp (Chưa xuất lệnh robot)"
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsRerouteModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Robot Status Indicator Bar */}
            <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-700">
                  {activeSequence ? `Robot ${activeSequence.robotCode}:` : "Bộ điều phối:"}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-mono font-bold border ${
                    !activeSequence
                      ? "bg-slate-100 text-slate-700 border-slate-300"
                      : isRobotInTransit
                        ? "bg-blue-100 text-blue-800 border-blue-300"
                        : liveRobotStatus === "arrived"
                          ? "bg-amber-100 text-amber-800 border-amber-300"
                          : "bg-emerald-100 text-emerald-800 border-emerald-300"
                  }`}
                >
                  {!activeSequence
                    ? "Sẵn Sàng (Tại Bếp)"
                    : isRobotInTransit
                      ? "Đang di chuyển (Giao món)"
                      : liveRobotStatus === "arrived"
                        ? "Đã đến bàn (Chờ lấy món)"
                        : formatTransferStatusLabel(liveRobotStatus)}
                </span>
              </div>
            </div>

            {/* THÔNG TIN TIẾN TRÌNH: QUY TRÌNH GIAO ĐANG TỚI ĐÂU */}
            <div className="p-3 rounded-xl bg-slate-50/90 border border-slate-200 space-y-2.5 shadow-2xs">
              <div className="flex items-center justify-between text-xs">
                <span className="font-extrabold text-slate-900 flex items-center gap-1.5 font-heading">
                  <Navigation className="w-4 h-4 text-blue-600" />
                  <span>Quy Trình Giao Đang Tới Đâu:</span>
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold border ${
                    !activeSequence
                      ? "bg-slate-100 text-slate-700 border-slate-300"
                      : currentWorkflowStep === 1
                        ? "bg-emerald-100 text-emerald-800 border-emerald-300"
                        : currentWorkflowStep === 2
                          ? "bg-blue-100 text-blue-800 border-blue-300"
                          : currentWorkflowStep === 3
                            ? "bg-amber-100 text-amber-800 border-amber-300"
                            : "bg-indigo-100 text-indigo-800 border-indigo-300"
                  }`}
                >
                  {!activeSequence
                    ? "Tại Bếp (Soạn Khay)"
                    : currentWorkflowStep === 1
                      ? "Bước 1/4: Xuất Bếp"
                      : currentWorkflowStep === 2
                        ? "Bước 2/4: Đến Bàn (Đang Di Chuyển)"
                        : currentWorkflowStep === 3
                          ? "Bước 3/4: Trả Món (Tại Bàn)"
                          : "Bước 4/4: Về Bếp"}
                </span>
              </div>

              {/* 4-Step Mini Pipeline Stepper */}
              <div className="grid grid-cols-4 gap-1.5 text-center">
                {/* Step 1: Xuất Bếp */}
                <div
                  className={`p-2 rounded-xl border text-center transition-all ${
                    !activeSequence || currentWorkflowStep === 1
                      ? "bg-emerald-50 border-emerald-400 text-emerald-950 ring-2 ring-emerald-400/40 font-bold shadow-xs"
                      : currentWorkflowStep > 1
                        ? "bg-emerald-50/70 border-emerald-200 text-emerald-800"
                        : "bg-white border-slate-200 text-slate-400 opacity-60"
                  }`}
                >
                  <div className="text-[11px] uppercase font-mono font-bold">1. Xuất Bếp</div>
                  <div className="text-xs font-extrabold mt-0.5 truncate">Quầy Bếp</div>
                  <div className="text-[8.5px] font-mono mt-0.5 font-bold">
                    {!activeSequence
                      ? "Soạn khay"
                      : currentWorkflowStep === 1
                        ? "Đang nạp món"
                        : "Đã xong"}
                  </div>
                </div>

                {/* Step 2: Đến Bàn */}
                <div
                  className={`p-2 rounded-xl border text-center transition-all ${
                    activeSequence && currentWorkflowStep === 2
                      ? "bg-blue-50 border-blue-500 text-blue-950 ring-2 ring-blue-500/40 font-bold shadow-md shadow-blue-500/10"
                      : activeSequence && currentWorkflowStep > 2
                        ? "bg-emerald-50/70 border-emerald-200 text-emerald-800"
                        : "bg-white border-slate-200 text-slate-400 opacity-60"
                  }`}
                >
                  <div className="text-[11px] uppercase font-mono font-bold">2. Đến Bàn</div>
                  <div className="text-xs font-extrabold mt-0.5 truncate">Đang Giao</div>
                  <div className="text-[8.5px] font-mono mt-0.5 font-bold">
                    {activeSequence && currentWorkflowStep === 2
                      ? "Đang chạy tới bàn"
                      : activeSequence && currentWorkflowStep > 2
                        ? "Đã tới bàn"
                        : "Chưa tới"}
                  </div>
                </div>

                {/* Step 3: Trả Món */}
                <div
                  className={`p-2 rounded-xl border text-center transition-all ${
                    activeSequence && currentWorkflowStep === 3
                      ? "bg-amber-50 border-amber-500 text-amber-950 ring-2 ring-amber-500/40 font-bold shadow-md shadow-amber-500/10"
                      : activeSequence && currentWorkflowStep > 3
                        ? "bg-emerald-50/70 border-emerald-200 text-emerald-800"
                        : "bg-white border-slate-200 text-slate-400 opacity-60"
                  }`}
                >
                  <div className="text-[11px] uppercase font-mono font-bold">3. Trả Món</div>
                  <div className="text-xs font-extrabold mt-0.5 truncate">Tại Bàn</div>
                  <div className="text-[8.5px] font-mono mt-0.5 font-bold">
                    {activeSequence && currentWorkflowStep === 3
                      ? "Khách nhận món"
                      : activeSequence && currentWorkflowStep > 3
                        ? "Đã trả xong"
                        : "Chờ đến"}
                  </div>
                </div>

                {/* Step 4: Về Bếp */}
                <div
                  className={`p-2 rounded-xl border text-center transition-all ${
                    activeSequence && currentWorkflowStep === 4
                      ? "bg-indigo-50 border-indigo-500 text-indigo-950 ring-2 ring-indigo-500/40 font-bold shadow-xs"
                      : "bg-white border-slate-200 text-slate-400 opacity-60"
                  }`}
                >
                  <div className="text-[11px] uppercase font-mono font-bold">4. Về Bếp</div>
                  <div className="text-xs font-extrabold mt-0.5 truncate">Quay Về</div>
                  <div className="text-[8.5px] font-mono mt-0.5 font-bold">
                    {activeSequence && currentWorkflowStep === 4 ? "Đang quay về" : "Tự động"}
                  </div>
                </div>
              </div>

              {/* Tình Huống Cụ Thể (Situational Context & Action Guidance) */}
              <div
                className={`p-2.5 rounded-xl border text-xs leading-relaxed transition-all shadow-2xs ${
                  !activeSequence || currentWorkflowStep === 1
                    ? "bg-emerald-50/90 border-emerald-200/90 text-emerald-950"
                    : currentWorkflowStep === 2
                      ? "bg-blue-50/90 border-blue-200/90 text-blue-950"
                      : currentWorkflowStep === 3
                        ? "bg-amber-50/90 border-amber-200/90 text-amber-950"
                        : "bg-indigo-50/90 border-indigo-200/90 text-indigo-950"
                }`}
              >
                <div className="font-extrabold flex items-center gap-1.5 mb-1 text-xs">
                  {!activeSequence || currentWorkflowStep === 1 ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>Tình huống: Đổi bàn khi món còn ở Bếp (Xuất Bếp)</span>
                    </>
                  ) : currentWorkflowStep === 2 ? (
                    <>
                      <Navigation className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                      <span>Tình huống: Khách đổi chỗ khi Robot đang trên đường đi</span>
                    </>
                  ) : currentWorkflowStep === 3 ? (
                    <>
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                      <span>Tình huống: Robot đã tới bàn cũ nhưng khách đã sang bàn mới (Trả Món)</span>
                    </>
                  ) : (
                    <>
                      <RotateCcw className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                      <span>Tình huống: Robot đang trên đường quay về Bếp</span>
                    </>
                  )}
                </div>
                <p className="text-xs text-slate-700 leading-snug">
                  {!activeSequence
                    ? "Robot chưa phát lệnh xuất bến. Thao tác đổi bàn sẽ cập nhật ngay bàn đích mới trên khay soạn của bộ điều phối."
                    : currentWorkflowStep === 1
                      ? `Món ăn đang ở quầy bếp. Đổi bàn lúc này sẽ cập nhật ngay bàn đích xuất phát cho Khay ${rerouteLegIndex + 1}, robot sẽ xuất bến đi thẳng tới bàn mới.`
                      : currentWorkflowStep === 2
                        ? `Robot đang chạy tới ${activeSequence.legs[rerouteLegIndex]?.tableNo || "Bàn cũ"}. Hệ thống sẽ gửi lệnh chuyển hướng lập tức để robot đổi lộ trình trong thời gian thực sang bàn mới mà không cần quay về bếp.`
                        : currentWorkflowStep === 3
                          ? `Robot đã dừng tại ${activeSequence.legs[rerouteLegIndex]?.tableNo || "Bàn cũ"}. Bạn có thể chọn bàn mới để robot di chuyển tiếp, hoặc nhân viên tại sảnh hỗ trợ chuyển món từ khay tới bàn của khách.`
                          : "Robot đã hoàn tất trả món và đang trở về trạm bếp. Chọn bàn mới nếu cần điều hướng robot phục vụ tiếp."}
                </p>
              </div>
            </div>

            <div className="space-y-3.5">
              {/* Tray Selector */}
              {activeSequence && activeSequence.legs.length > 1 ? (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Chọn Khay Cần Đổi Bàn:
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {activeSequence.legs.map((leg, idx) => {
                      const isLegDone = leg.status === "completed";
                      const isSelected = rerouteLegIndex === idx;
                      return (
                        <button
                          key={idx}
                          type="button"
                          disabled={isLegDone}
                          onClick={() => {
                            setRerouteLegIndex(idx);
                            const other = activeSequence.legs.find((_, i) => i !== idx)?.tableNo;
                            const avail = tables.find(
                              (t) =>
                                t.name !== leg.tableNo &&
                                t.name !== other &&
                                t.status !== "occupied" &&
                                t.status !== "serving" &&
                                t.status !== "served" &&
                                t.status !== "waiting",
                            );
                            setRerouteNewTable(avail?.name || "");
                          }}
                          className={`p-2.5 rounded-xl border text-left transition-all ${
                            isSelected
                              ? "border-blue-600 bg-blue-50/80 ring-2 ring-blue-500/20 shadow-xs"
                              : isLegDone
                                ? "border-slate-200 bg-slate-100 opacity-60 cursor-not-allowed"
                                : "border-slate-200 bg-white hover:border-slate-300 cursor-pointer"
                          }`}
                        >
                          <div className="flex items-center justify-between text-xs font-mono font-bold">
                            <span className={isSelected ? "text-blue-700" : "text-slate-500"}>
                              Khay {leg.cargoLevel} (Tầng {leg.cargoLevel})
                            </span>
                            {isLegDone && <span className="text-emerald-600">Đã xong</span>}
                          </div>
                          <div className="text-xs font-black text-slate-900 mt-0.5">
                            Bàn: {leg.tableNo}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : !activeSequence ? (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Chọn Khay Cần Đổi Bàn:
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setRerouteLegIndex(0);
                        const avail = tables.find(
                          (t) =>
                            t.name !== tray1Table &&
                            t.name !== tray2Table &&
                            t.status !== "occupied" &&
                            t.status !== "serving" &&
                            t.status !== "served" &&
                            t.status !== "waiting" &&
                            Boolean(t.stationId || t.stationName),
                        );
                        setRerouteNewTable(avail?.name || "");
                      }}
                      className={`p-2.5 rounded-xl border text-left transition-all ${
                        rerouteLegIndex === 0
                          ? "border-blue-600 bg-blue-50/80 ring-2 ring-blue-500/20 shadow-xs"
                          : "border-slate-200 bg-white hover:border-slate-300 cursor-pointer"
                      }`}
                    >
                      <div className="text-xs font-mono font-bold text-blue-700">
                        Khay 1 (Tầng Dưới)
                      </div>
                      <div className="text-xs font-black text-slate-900 mt-0.5">
                        {tray1Table || "Chưa chọn bàn"}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRerouteLegIndex(1);
                        const avail = tables.find(
                          (t) =>
                            t.name !== tray2Table &&
                            t.name !== tray1Table &&
                            t.status !== "occupied" &&
                            t.status !== "serving" &&
                            t.status !== "served" &&
                            t.status !== "waiting" &&
                            Boolean(t.stationId || t.stationName),
                        );
                        setRerouteNewTable(avail?.name || "");
                      }}
                      className={`p-2.5 rounded-xl border text-left transition-all ${
                        rerouteLegIndex === 1
                          ? "border-blue-600 bg-blue-50/80 ring-2 ring-blue-500/20 shadow-xs"
                          : "border-slate-200 bg-white hover:border-slate-300 cursor-pointer"
                      }`}
                    >
                      <div className="text-xs font-mono font-bold text-blue-700">
                        Khay 2 (Tầng Trên)
                      </div>
                      <div className="text-xs font-black text-slate-900 mt-0.5">
                        {tray2Table || "Chưa chọn bàn"}
                      </div>
                    </button>
                  </div>
                </div>
              ) : null}

              {/* From-To Visual Indicator */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs shadow-2xs">
                <div>
                  <div className="text-[11px] font-mono text-slate-500 font-semibold uppercase">
                    Khay {rerouteLegIndex + 1} Hiện Tại
                  </div>
                  <div className="font-extrabold text-slate-900 text-xs mt-0.5">
                    {activeSequence
                      ? activeSequence.legs[rerouteLegIndex]?.tableNo
                      : rerouteLegIndex === 0
                        ? tray1Table || "Chưa chọn"
                        : tray2Table || "Chưa chọn"}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-100/90 border border-amber-200 text-amber-900 font-mono text-[11px] font-bold">
                  <span>Đổi Sang</span>
                  <ArrowRight className="w-3.5 h-3.5 text-amber-700" />
                </div>
                <div className="text-right">
                  <div className="text-[11px] font-mono text-blue-600 font-semibold uppercase">
                    Đích Đến Mới
                  </div>
                  <div className="font-extrabold text-blue-700 text-xs mt-0.5">
                    {rerouteNewTable || "Chưa chọn"}
                  </div>
                </div>
              </div>

              {/* Target Table Dropdown - Filtered Valid Tables */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Chọn bàn đích mới (đang trống):
                </label>
                <select
                  value={rerouteNewTable}
                  onChange={(e) => setRerouteNewTable(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 shadow-2xs cursor-pointer"
                >
                  <option value="">-- Chọn bàn đích chuyển hướng --</option>
                  {tables
                    .filter((t) => {
                      const excluded = activeSequence
                        ? activeSequence.legs.map((l) => l.tableNo)
                        : [tray1Table, tray2Table].filter(Boolean);
                      return (
                        !excluded.includes(t.name) &&
                        t.status !== "occupied" &&
                        t.status !== "serving" &&
                        t.status !== "served" &&
                        t.status !== "waiting" &&
                        Boolean(t.stationId || t.stationName)
                      );
                    })
                    .map((t) => (
                      <option key={t.id} value={t.name}>
                        {t.name} ({t.zone || "Khu Bàn Ăn"}) {t.stationName ? `• Trạm: ${t.stationName}` : ""}
                      </option>
                    ))}
                </select>
                <span className="text-xs text-slate-500 mt-1 block">
                  * Hệ thống chỉ hiển thị bàn trống/sẵn sàng, loại trừ bàn hiện tại và bàn đang có khách dùng bữa.
                </span>
              </div>

              {/* Reason Input */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Lý do chuyển bàn (Tùy chọn):
                </label>
                <input
                  type="text"
                  value={rerouteReason}
                  onChange={(e) => setRerouteReason(e.target.value)}
                  placeholder="Ví dụ: Khách đổi sang bàn phòng lạnh, chuyển chỗ..."
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 shadow-2xs"
                />
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                disabled={isSubmittingReroute}
                onClick={() => setIsRerouteModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 border border-slate-200 transition-all cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={isSubmittingReroute || !rerouteNewTable}
                onClick={handleConfirmReroute}
                className={`px-4 py-2 rounded-xl text-xs font-extrabold text-white shadow-md transition-all flex items-center gap-1.5 ${
                  !isSubmittingReroute && rerouteNewTable
                    ? "bg-blue-600 hover:bg-blue-700 active:scale-95 shadow-blue-500/15 cursor-pointer"
                    : "bg-slate-400 cursor-not-allowed opacity-60"
                }`}
              >
                <ArrowRightLeft className="w-3.5 h-3.5" />
                <span>
                  {isSubmittingReroute
                    ? "Đang Xử Lý Đổi Bàn..."
                    : !activeSequence
                      ? "Xác Nhận Đổi Bàn (Khay Bếp)"
                      : currentWorkflowStep === 2
                        ? "Xác Nhận Đổi Bàn Giao Món"
                        : "Xác Nhận Đổi Bàn"}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
