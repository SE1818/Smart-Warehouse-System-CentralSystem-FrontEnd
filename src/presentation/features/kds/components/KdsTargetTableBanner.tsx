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
          <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 transition-all hover:border-slate-300">
            <div className="flex items-center gap-3.5 min-w-0">
              <div
                className={`w-11 h-11 rounded-xl flex flex-col items-center justify-center font-mono font-black text-xs shadow-2xs shrink-0 border overflow-hidden ${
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
                    <span className="text-xs font-extrabold tracking-tighter leading-none">
                      {formatTableShortCode(currentSelectedTable)}
                    </span>
                  </>
                ) : (
                  <Target className="w-5 h-5 text-slate-400" />
                )}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-slate-900 flex flex-wrap items-center gap-2">
                  <span className="text-xs font-black tracking-tight truncate">
                    {currentSelectedTable.name}
                  </span>
                  {currentSelectedTable.id &&
                    currentSelectedTable.id !== "Chưa có" && (
                      <span
                        className="text-[11px] font-mono font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200 shadow-2xs"
                        title={`Mã ID CSDL: ${currentSelectedTable.id}`}
                      >
                        #{formatTableShortCode(currentSelectedTable)}
                      </span>
                    )}
                  {currentSelectedTable.zone &&
                    currentSelectedTable.zone !== "Toàn quán" && (
                      <span className="text-[11px] font-mono font-normal text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200">
                        {currentSelectedTable.zone}
                      </span>
                    )}
                </div>
                <div className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5">
                  <span>Trạng thái:</span>
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.2 rounded-full text-[11px] font-bold ${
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
                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs">
                  <span className="text-slate-500 font-semibold whitespace-nowrap">
                    Trạm Robot:
                  </span>
                  {currentSelectedTable.stationName ||
                  currentSelectedTable.stationId ? (
                    <span className="font-mono font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded border border-purple-200 inline-flex items-center gap-1 shadow-2xs whitespace-nowrap">
                      <MapPin className="w-3 h-3 text-purple-600" />
                      <span>
                        {currentSelectedTable.stationName ||
                          currentSelectedTable.stationId}
                      </span>
                    </span>
                  ) : (
                    <span className="text-amber-700 font-mono text-[11px] bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200 whitespace-nowrap">
                      Chưa gán trạm
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setAssignStationTableId(currentSelectedTable.id);
                      setAssignStationTargetStationId(
                        currentSelectedTable.stationId || "",
                      );
                      setIsAssignStationModalOpen(true);
                    }}
                    className="text-xs text-blue-600 hover:text-blue-800 font-bold hover:underline cursor-pointer transition-colors whitespace-nowrap"
                  >
                    [Gán/Đổi Trạm]
                  </button>
                </div>
              </div>
            </div>
            {/* Quick Actions Bridging Map to Dispatch Trays & Table Transfer */}
            <div className="flex flex-wrap items-center gap-1.5 sm:self-center">
              {currentSelectedTable.id !== "Chưa có" && (
                  <>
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
                      className={`px-2 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer whitespace-nowrap ${
                        isTray1Active && tray1Table === currentSelectedTable.name
                          ? "bg-blue-600 text-white border-blue-600 shadow-2xs"
                          : "bg-white text-blue-700 border-blue-200 hover:bg-blue-50"
                      }`}
                      title="Chọn/bỏ bàn này cho Khay 1 (Tầng Dưới)"
                    >
                      {isTray1Active && tray1Table === currentSelectedTable.name ? "Đã chọn Khay 1" : "+ Khay 1"}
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
                      className={`px-2 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer whitespace-nowrap ${
                        isTray2Active && tray2Table === currentSelectedTable.name
                          ? "bg-indigo-600 text-white border-indigo-600 shadow-2xs"
                          : "bg-white text-indigo-700 border-indigo-200 hover:bg-indigo-50"
                      }`}
                      title="Chọn/bỏ bàn này cho Khay 2 (Tầng Trên)"
                    >
                      {isTray2Active && tray2Table === currentSelectedTable.name ? "Đã chọn Khay 2" : "+ Khay 2"}
                    </button>
                  </>
                )}
              <span className="inline-flex items-center gap-1 text-[11px] font-mono bg-blue-50 text-blue-700 font-bold px-2 py-1 rounded-lg border border-blue-200 shadow-2xs whitespace-nowrap">
                <Target className="w-3.5 h-3.5 text-blue-600" />
                <span>Đích Đến</span>
              </span>
            </div>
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
