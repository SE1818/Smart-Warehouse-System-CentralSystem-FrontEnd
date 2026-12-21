import React from "react";
import { Check, Plus, Target } from "lucide-react";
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

  const hasSelectedTable =
    Boolean(currentSelectedTable.id) && currentSelectedTable.id !== "Chưa có";
  const hasStation = Boolean(
    currentSelectedTable.stationName || currentSelectedTable.stationId,
  );
  const statusDotColor =
    currentSelectedTable.status === "waiting"
      ? "bg-amber-600"
      : currentSelectedTable.status === "serving"
        ? "bg-[#0062FF]"
        : currentSelectedTable.status === "served"
          ? "bg-teal-600"
          : currentSelectedTable.status === "occupied"
            ? "bg-emerald-600"
            : "bg-slate-400";
  const statusLabel =
    currentSelectedTable.status === "waiting"
      ? "Đang chờ món"
      : currentSelectedTable.status === "serving"
        ? "Đang giao"
        : currentSelectedTable.status === "served"
          ? "Đã phục vụ"
          : currentSelectedTable.status === "occupied"
            ? "Đang dùng bữa"
            : "Đang đón khách";

  return (
    <>
      {/* Target Table Card */}
      <div className="bg-white p-3.5 rounded-[10px] border border-slate-200 flex flex-col gap-2.5">
        {/* Tier 1: Identity + Inline Status */}
        <div className="flex items-center justify-between gap-2 min-w-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-lg flex items-center justify-center font-mono font-bold text-[11px] shrink-0 bg-slate-100 text-slate-900 border border-slate-200">
              {hasSelectedTable ? (
                <span>{formatTableShortCode(currentSelectedTable)}</span>
              ) : (
                <Target className="w-4 h-4 text-slate-400" />
              )}
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold text-slate-900 truncate leading-tight">
                {currentSelectedTable.name}
              </div>
              <div
                className="text-[11px] font-mono text-slate-500 truncate mt-0.5"
                title={hasSelectedTable ? `Mã ID CSDL: ${currentSelectedTable.id}` : undefined}
              >
                {hasSelectedTable ? `#${formatTableShortCode(currentSelectedTable)}` : "Chưa chọn bàn"}
                {currentSelectedTable.zone && currentSelectedTable.zone !== "Toàn quán"
                  ? ` · ${currentSelectedTable.zone}`
                  : ""}
              </div>
            </div>
          </div>
          <span className="shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-700">
            <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${statusDotColor}`} />
            <span>{statusLabel}</span>
          </span>
        </div>

        {/* Tier 2: Drop-off Station Strip (F-09) */}
        <div className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg bg-slate-50 border border-slate-200">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-[11px] font-medium text-slate-500 whitespace-nowrap">
              Trạm dừng
            </span>
            {hasStation ? (
              <span className="font-mono font-bold text-[11px] text-slate-900 truncate">
                {currentSelectedTable.stationName || currentSelectedTable.stationId}
              </span>
            ) : (
              <span className="font-mono font-medium text-[11px] text-amber-700 whitespace-nowrap">
                Chưa gán trạm
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              setAssignStationTableId(currentSelectedTable.id);
              setAssignStationTargetStationId(currentSelectedTable.stationId || "");
              setIsAssignStationModalOpen(true);
            }}
            className="text-[11px] font-semibold text-[#0062FF] hover:underline cursor-pointer whitespace-nowrap shrink-0"
          >
            {hasStation ? "Đổi trạm" : "Gán trạm"}
          </button>
        </div>

        {/* Tier 3: Quick Tray Assignment Bar */}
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
              className={`h-8 px-2.5 rounded-lg text-xs font-semibold border transition-colors flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
                isTray1Active && tray1Table === currentSelectedTable.name
                  ? "bg-[#0062FF] hover:bg-[#0052CC] text-white border-[#0062FF]"
                  : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
              }`}
              title="Chọn/bỏ bàn này cho Khay 1 (Tầng Dưới)"
            >
              {isTray1Active && tray1Table === currentSelectedTable.name ? (
                <Check className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <Plus className="w-3.5 h-3.5 shrink-0 text-slate-500" />
              )}
              <span>Khay 1 · Tầng dưới</span>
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
              className={`h-8 px-2.5 rounded-lg text-xs font-semibold border transition-colors flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
                isTray2Active && tray2Table === currentSelectedTable.name
                  ? "bg-[#0062FF] hover:bg-[#0052CC] text-white border-[#0062FF]"
                  : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
              }`}
              title="Chọn/bỏ bàn này cho Khay 2 (Tầng Trên)"
            >
              {isTray2Active && tray2Table === currentSelectedTable.name ? (
                <Check className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <Plus className="w-3.5 h-3.5 shrink-0 text-slate-500" />
              )}
              <span>Khay 2 · Tầng trên</span>
            </button>
          </div>
        )}
      </div>

      {/* Pending Orders Card */}
      <div
        ref={pendingOrdersSectionRef}
        className={`rounded-[10px] transition-all duration-200 ${
          highlightedPanel === "orders" ? "ring-2 ring-[#0062FF] ring-offset-2" : ""
        }`}
      >
        {pendingOrders.length > 0 ? (
          <div className="p-3 bg-white rounded-[10px] border border-slate-200 space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-600 shrink-0" />
                <span>Đơn chờ ra bếp ({pendingOrders.length})</span>
              </span>
              <span className="text-[11px] text-slate-500">
                Chọn để nạp vào khay
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {pendingOrders.map((ord) => (
                <button
                  key={ord.id}
                  type="button"
                  onClick={() => handleSelectPendingOrder(ord)}
                  className={`px-2.5 py-1.5 text-[11px] rounded-md border transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap ${
                    activeOrderId === ord.id
                      ? "bg-[#0062FF] text-white border-[#0062FF]"
                      : "bg-slate-50 text-slate-800 border-slate-200 hover:border-slate-300 hover:bg-slate-100"
                  }`}
                >
                  <span className="font-mono font-bold">{ord.orderNumber}</span>
                  <span className={activeOrderId === ord.id ? "text-blue-100" : "text-slate-500"}>
                    · {ord.tableNo} ({ord.items.length} món)
                  </span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="px-3 py-2.5 bg-white rounded-[10px] border border-slate-200 flex items-center gap-2 text-xs text-slate-500">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 shrink-0" />
            <span>Chưa có đơn mới chờ ra món</span>
          </div>
        )}
      </div>
    </>
  );
};
