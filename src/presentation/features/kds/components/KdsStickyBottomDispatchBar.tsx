import React from "react";
import { RotateCcw, Send } from "lucide-react";
import { matchesTableIdentifier, normalizeTableCode } from "@/domain/services/tableDomainService";
import type { StaffKdsController } from "@/application/kds/useStaffKdsController";

export const KdsStickyBottomDispatchBar: React.FC<{ ctrl: StaffKdsController }> = ({ ctrl }) => {
  const {
    isTray1Active,
    isTray2Active,
    tray1Table,
    tray2Table,
    tables,
    effectiveRobot,
    activeDeliveryTableNames = [],
    isDispatching,
    handleSmartDispatch,
  } = ctrl;

  const hasInvalidTable = [
    isTray1Active ? tray1Table : "",
    isTray2Active ? tray2Table : "",
  ]
    .filter(Boolean)
    .some((name) => {
      const matched = tables.find((t) => matchesTableIdentifier(t, name));
      const missingStation = Boolean(matched && !matched.stationId && !matched.stationName);
      const inDelivery = activeDeliveryTableNames.some(
        (n) => normalizeTableCode(n) === normalizeTableCode(name),
      );
      return missingStation || inDelivery;
    });
  const isRobotBusy = Boolean(
    effectiveRobot && effectiveRobot.status && effectiveRobot.status !== "Idle",
  );

  return (
    <>
      {/* STICKY BOTTOM DISPATCH BAR FOR MOBILE TABLETS & POS (Thumb-friendly Action Zone) */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 p-3 sm:p-4 shadow-[0_-8px_30px_rgba(0,0,0,0.12)] flex items-center justify-between gap-3 safe-area-pb">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-11 h-11 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center font-mono font-extrabold text-blue-700 text-xs shrink-0 shadow-2xs">
            {isTray1Active && isTray2Active ? "2K" : isTray1Active ? "K1" : isTray2Active ? "K2" : "--"}
          </div>
          <div className="truncate">
            <div className="text-xs font-extrabold text-slate-900 truncate">
              {isTray1Active && isTray2Active
                ? `${tray1Table || "K1"} -> ${tray2Table || "K2"}`
                : isTray1Active
                  ? `Khay 1: ${tray1Table || "Chưa chọn bàn"}`
                  : isTray2Active
                    ? `Khay 2: ${tray2Table || "Chưa chọn bàn"}`
                    : "Chưa bật khay"}
            </div>
            <div className="text-xs text-slate-500 font-mono truncate flex items-center gap-1.5 mt-0.5">
              <span>Robot:</span>
              <strong className="text-blue-600 font-bold">
                {effectiveRobot?.code || "Chưa có"}
              </strong>
              {effectiveRobot && (
                <span className="text-xs text-emerald-600 font-bold bg-emerald-50 px-1 rounded border border-emerald-200">
                  {effectiveRobot.battery}% Pin
                </span>
              )}
            </div>
          </div>
        </div>
        <button
          type="button"
          disabled={
            isDispatching ||
            !effectiveRobot ||
            isRobotBusy ||
            (!isTray1Active && !isTray2Active) ||
            (isTray1Active && !tray1Table) ||
            (isTray2Active && !tray2Table) ||
            hasInvalidTable
          }
          onClick={handleSmartDispatch}
          className={`px-5 py-3 rounded-xl font-black text-xs shadow-md transition-all active:scale-95 shrink-0 flex items-center gap-2 min-h-[46px] ${
            isDispatching
              ? "bg-blue-400 text-white cursor-not-allowed"
              : !effectiveRobot ||
                  isRobotBusy ||
                  (!isTray1Active && !isTray2Active) ||
                  (isTray1Active && !tray1Table) ||
                  (isTray2Active && !tray2Table) ||
                  hasInvalidTable
                ? "bg-slate-200 text-slate-400 border border-slate-300 cursor-not-allowed"
                : "bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-700 hover:to-cyan-600 text-white shadow-blue-500/25 cursor-pointer"
          }`}
        >
          {isDispatching ? (
            <>
              <RotateCcw className="w-4 h-4 animate-spin" />
              <span>Đang Lệnh...</span>
            </>
          ) : (
            <>
              <Send className="w-4 h-4" />
              <span>
                XUẤT LỆNH (
                {(isTray1Active && tray1Table ? 1 : 0) + (isTray2Active && tray2Table ? 1 : 0)} BÀN
                )
              </span>
            </>
          )}
        </button>
      </div>
    </>
  );
};
