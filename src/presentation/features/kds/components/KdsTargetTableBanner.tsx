import React from "react";
import { UtensilsCrossed, Clock, MapPin, Target } from "lucide-react";
import { formatTableShortCode } from "@/domain/services/tableDomainService";
import type { StaffKdsController } from "@/application/kds/useStaffKdsController";

export const KdsTargetTableBanner: React.FC<{ ctrl: StaffKdsController }> = ({ ctrl }) => {
  const {
    isTray1Active,
    setIsTray1Active,
    isTray2Active,
    setIsTray2Active,
    tray1Table,
    setTray1Table,
    tray2Table,
    setTray2Table,
    setActiveTrayTarget,
    setIsAssignStationModalOpen,
    setAssignStationTableId,
    setAssignStationTargetStationId,
    pendingOrders,
    activeOrderId,
    showToast,
    highlightedPanel,
    pendingOrdersSectionRef,
    currentSelectedTable,
    handleSelectPendingOrder,
  } = ctrl;
  return (
    <>
          {/* Target Table Header Banner */}
          <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs flex flex-col gap-2.5 transition-all hover:border-slate-300">
            {/* Tier 1: Identity + Single Status Pill */}
            <div className="flex items-center justify-between gap-2 min-w-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className={`w-10 h-10 rounded-xl flex flex-col items-center justify-center font-mono font-black text-xs shadow-2xs shrink-0 border overflow-hidden ${
                    currentSelectedTable.id &&
                    currentSelectedTable.id !== "Chưa có"
                      ? "bg-gradient-to-br from-blue-50 to-blue-100 text-blue-700 border-blue-200"
                      : "bg-slate-50 text-slate-400 border-slate-200"
                  }`}
                >
                  {currentSelectedTable.id &&
                  currentSelectedTable.id !== "Chưa có" ? (
                    <>
                      <UtensilsCrossed className="w-3.5 h-3.5 text-blue-600 mb-0.5" />
                      <span className="text-[10px] font-extrabold tracking-tighter leading-none">
                        {formatTableShortCode(currentSelectedTable)}
                      </span>
                    </>
                  ) : (
                    <Target className="w-5 h-5 text-slate-400" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                    <span className="text-sm font-black text-slate-900 tracking-tight truncate">
                      {currentSelectedTable.name}
                    </span>
                    {currentSelectedTable.id &&
                      currentSelectedTable.id !== "Chưa có" && (
                        <span
                          className="text-[11px] font-mono font-bold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded-full border border-blue-200 whitespace-nowrap"
                          title={`Mã ID CSDL: ${currentSelectedTable.id}`}
                        >
                          #{formatTableShortCode(currentSelectedTable)}
                        </span>
                      )}
                    {currentSelectedTable.zone &&
                      currentSelectedTable.zone !== "Toàn quán" && (
                        <span className="text-[11px] font-medium text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded-full border border-slate-200 whitespace-nowrap">
                          {currentSelectedTable.zone}
                        </span>
                      )}
                  </div>
                  <p className="text-[11px] text-slate-500 truncate mt-0.5">
                    {currentSelectedTable.stationName ||
                    currentSelectedTable.stationId
                      ? "Bàn đã gán trạm dừng robot AMR"
                      : "Chưa gán trạm dừng robot"}
                  </p>
                </div>
              </div>
              <span
                className={`shrink-0 whitespace-nowrap inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold ${
                  currentSelectedTable.status === "waiting"
                    ? "bg-amber-100 text-amber-800 border border-amber-200"
                    : currentSelectedTable.status === "serving"
                      ? "bg-blue-100 text-blue-800 border border-blue-200 animate-pulse"
                      : currentSelectedTable.status === "served"
                        ? "bg-teal-50 text-teal-700 border border-teal-200"
                        : currentSelectedTable.status === "occupied"
                          ? "bg-emerald-100 text-emerald-800 border border-emerald-200"
                          : "bg-slate-100 text-slate-700 border border-slate-200"
                }`}
              >
                {currentSelectedTable.status === "waiting"
                  ? "Đang chờ món ăn"
                  : currentSelectedTable.status === "serving"
                    ? "Đang giao"
                    : currentSelectedTable.status === "served"
                      ? "Đã phục vụ"
                      : currentSelectedTable.status === "occupied"
                        ? "Khách đang dùng bữa"
                        : "Đang đón khách"}
              </span>
            </div>

            {/* Tier 2: Drop-off Station Strip (F-09) */}
            <div className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl bg-slate-50 border border-slate-200/90">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-[11px] font-semibold text-slate-500 whitespace-nowrap">
                  Trạm Robot
                </span>
                {currentSelectedTable.stationName ||
                currentSelectedTable.stationId ? (
                  <span className="font-mono font-bold text-[11px] text-purple-700 bg-purple-50 px-2 py-0.5 rounded-md border border-purple-200 inline-flex items-center gap-1 whitespace-nowrap truncate">
                    <MapPin className="w-3 h-3 text-purple-600 shrink-0" />
                    <span className="truncate">
                      {currentSelectedTable.stationName ||
                        currentSelectedTable.stationId}
                    </span>
                  </span>
                ) : (
                  <span className="text-amber-700 font-mono font-semibold text-[11px] bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200 whitespace-nowrap">
                    Chưa gán trạm
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  setAssignStationTableId(currentSelectedTable.id);
                  setAssignStationTargetStationId(
                    currentSelectedTable.stationId || "",
                  );
                  setIsAssignStationModalOpen(true);
                }}
                className="px-2.5 py-1 rounded-lg bg-white border border-slate-300 hover:border-blue-400 hover:bg-blue-50 text-[11px] font-bold text-blue-600 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {currentSelectedTable.stationName ||
                currentSelectedTable.stationId
                  ? "Đổi trạm"
                  : "Gán trạm"}
              </button>
            </div>

            {/* Tier 3: Quick Tray Assignment Bar (50/50 equal buttons) */}
            {currentSelectedTable.id !== "Chưa có" && (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (tray1Table === currentSelectedTable.name) {
                      setTray1Table("");
                      showToast(
                        `Đã bỏ ${currentSelectedTable.name} khỏi Khay 1 (Tầng Dưới)`,
                        "info",
                      );
                    } else {
                      setTray1Table(currentSelectedTable.name);
                      setIsTray1Active(true);
                      setActiveTrayTarget("tray1");
                      showToast(
                        `Đã chọn ${currentSelectedTable.name} cho Khay 1 (Tầng Dưới)`,
                        "info",
                      );
                    }
                  }}
                  className={`h-[34px] px-2.5 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
                    isTray1Active && tray1Table === currentSelectedTable.name
                      ? "bg-blue-600 text-white border-blue-600 shadow-2xs"
                      : "bg-white text-blue-700 border-blue-200 hover:bg-blue-50"
                  }`}
                  title="Chọn/bỏ bàn này cho Khay 1 (Tầng Dưới)"
                >
                  {isTray1Active && tray1Table === currentSelectedTable.name
                    ? "✓ Khay 1 · Tầng Dưới"
                    : "+ Khay 1 · Tầng Dưới"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (tray2Table === currentSelectedTable.name) {
                      setTray2Table("");
                      showToast(
                        `Đã bỏ ${currentSelectedTable.name} khỏi Khay 2 (Tầng Trên)`,
                        "info",
                      );
                    } else {
                      setTray2Table(currentSelectedTable.name);
                      setIsTray2Active(true);
                      setActiveTrayTarget("tray2");
                      showToast(
                        `Đã chọn ${currentSelectedTable.name} cho Khay 2 (Tầng Trên)`,
                        "info",
                      );
                    }
                  }}
                  className={`h-[34px] px-2.5 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
                    isTray2Active && tray2Table === currentSelectedTable.name
                      ? "bg-indigo-600 text-white border-indigo-600 shadow-2xs"
                      : "bg-white text-indigo-700 border-indigo-200 hover:bg-indigo-50"
                  }`}
                  title="Chọn/bỏ bàn này cho Khay 2 (Tầng Trên)"
                >
                  {isTray2Active && tray2Table === currentSelectedTable.name
                    ? "✓ Khay 2 · Tầng Trên"
                    : "+ Khay 2 · Tầng Trên"}
                </button>
              </div>
            )}
          </div>
          {/* Pending Orders Selector Bar & Dining Table Transfer */}
          <div
            ref={pendingOrdersSectionRef}
            className={`rounded-2xl transition-all duration-300 ${
              highlightedPanel === "orders"
                ? "ring-2 ring-blue-500 ring-offset-2"
                : ""
            }`}
          >
          {pendingOrders.length > 0 ? (
            <div className="p-3.5 bg-gradient-to-r from-amber-50/90 via-amber-50/60 to-orange-50/80 rounded-2xl border border-amber-200 space-y-2.5 shadow-2xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs">
                <span className="flex items-center gap-2 font-black text-amber-950">
                  <span className="w-2 h-2 rounded-full bg-amber-500" />
                  <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>Đơn Món Chờ Ra Bếp ({pendingOrders.length})</span>
                </span>
                <span className="text-xs font-medium text-amber-800">
                  Chọn đơn để nạp nhanh vào khay
                </span>
              </div>
              <div className="flex gap-2.5 overflow-x-auto pb-1 pt-0.5">
                {pendingOrders.map((ord) => (
                  <div
                    key={ord.id}
                    className={`inline-flex items-stretch shrink-0 rounded-xl overflow-hidden border shadow-2xs transition-all ${
                      activeOrderId === ord.id
                        ? "border-amber-500 ring-2 ring-amber-400/40 bg-white"
                        : "border-amber-200/90 bg-white hover:border-amber-300"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleSelectPendingOrder(ord)}
                      className={`px-3 py-2 text-xs font-semibold transition-all cursor-pointer flex items-center gap-2 ${
                        activeOrderId === ord.id
                          ? "bg-amber-600 text-white"
                          : "bg-white text-slate-800 hover:bg-amber-50/60"
                      }`}
                    >
                      <span className="font-mono font-black">
                        {ord.orderNumber}
                      </span>
                      <span
                        className={`text-xs ${activeOrderId === ord.id ? "text-amber-200" : "text-slate-400"}`}
                      >
                        •
                      </span>
                      <span className="font-bold">{ord.tableNo}</span>
                      <span
                        className={`text-xs font-normal ${activeOrderId === ord.id ? "text-amber-100" : "text-slate-500"}`}
                      >
                        ({ord.items.length} món)
                      </span>
                    </button>

                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="p-3.5 bg-slate-50/90 rounded-2xl border border-dashed border-slate-200 flex items-center justify-between text-xs text-slate-600 shadow-2xs">
              <span className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <Clock className="w-4 h-4 text-slate-400" />
                <span>Chưa có đơn mới chờ ra món</span>
              </span>
            </div>
          )}
          </div>
    </>
  );
};
