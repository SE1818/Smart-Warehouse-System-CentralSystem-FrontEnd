import React from "react";
import { RotateCcw, Send, AlertTriangle, Plus, X } from "lucide-react";
import { matchesTableIdentifier, normalizeTableCode } from "@/domain/services/tableDomainService";
import type { StaffKdsController } from "@/application/kds/useStaffKdsController";

export const KdsTrayDispatchConsole: React.FC<{ ctrl: StaffKdsController }> = ({
  ctrl,
}) => {
  const {
    isTray1Active,
    setIsTray1Active,
    isTray2Active,
    setIsTray2Active,
    tray1Table,
    setTray1Table,
    tray2Table,
    setTray2Table,
    tray1OrderId,
    setTray1OrderId,
    tray2OrderId,
    setTray2OrderId,
    activeTrayTarget,
    setActiveTrayTarget,
    pendingOrders,
    isAutoSelectMode,
    setIsAutoSelectMode,
    manualSelectedRobot,
    setManualSelectedRobot,
    isDispatching,
    robots,
    tables,
    activeSequence,
    highlightedPanel,
    dispatchRobotSectionRef,
    effectiveRobot,
    activeDeliveryTableNames = [],
    handleSmartDispatch,
  } = ctrl;

  const readyTables = tables.filter((t) => Boolean(t.stationId || t.stationName));
  const isTableInDelivery = (tableName: string): boolean => {
    if (!tableName) return false;
    const norm = normalizeTableCode(tableName);
    return activeDeliveryTableNames.some(
      (n) => normalizeTableCode(n) === norm,
    );
  };
  const isTableMissingStation = (tableName: string): boolean => {
    if (!tableName) return false;
    const matched = tables.find((t) => matchesTableIdentifier(t, tableName));
    return Boolean(matched && !matched.stationId && !matched.stationName);
  };
  const tray1MissingStation = isTray1Active && isTableMissingStation(tray1Table);
  const tray2MissingStation = isTray2Active && isTableMissingStation(tray2Table);
  const hasUnassignedStation = tray1MissingStation || tray2MissingStation;
  const tray1InDelivery = isTray1Active && isTableInDelivery(tray1Table);
  const tray2InDelivery = isTray2Active && isTableInDelivery(tray2Table);
  const hasDeliveringTable = tray1InDelivery || tray2InDelivery;
  const isEffectiveRobotBusy = Boolean(
    effectiveRobot && effectiveRobot.status && effectiveRobot.status !== "Idle",
  );
  const selectedStopsCount =
    (isTray1Active && tray1Table ? 1 : 0) +
    (isTray2Active && tray2Table ? 1 : 0);

  const routeParts: string[] = ["Bếp"];
  if (isTray1Active && tray1Table) {
    const m = tables.find((t) => t.name.toLowerCase() === tray1Table.toLowerCase());
    routeParts.push(m?.stationName ? `${tray1Table} (${m.stationName})` : tray1Table);
  }
  if (isTray2Active && tray2Table) {
    const m = tables.find((t) => t.name.toLowerCase() === tray2Table.toLowerCase());
    routeParts.push(m?.stationName ? `${tray2Table} (${m.stationName})` : tray2Table);
  }
  routeParts.push("Về bếp");

  return (
    <>
      {/* Card 4: Tray Dispatch Console */}
      <div className="bg-white rounded-[10px] border border-slate-200 p-3.5 space-y-2.5">
        <h3 className="text-sm font-bold text-slate-900">
          Chọn bàn cho từng khay
        </h3>

        {/* Tray 1 */}
        <div
          className={`p-3 rounded-lg border transition-colors ${
            isTray1Active
              ? "border-blue-300 bg-white"
              : "border-slate-200 bg-slate-50"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className={`w-[18px] h-[18px] rounded-[5px] flex items-center justify-center text-[10px] font-mono font-bold shrink-0 ${
                  isTray1Active
                    ? "bg-[#0062FF] text-white"
                    : "bg-slate-200 text-slate-600"
                }`}
              >
                1
              </span>
              <span
                className={`text-[13px] truncate ${
                  isTray1Active
                    ? "font-semibold text-slate-900"
                    : "font-medium text-slate-600"
                }`}
              >
                Khay 1 · Khay dưới
              </span>
              {isTray1Active && isTray2Active && tray1Table !== tray2Table && (
                <span className="text-[10px] font-mono font-medium text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded shrink-0">
                  Chặng 1
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {isTray1Active && (
                <button
                  type="button"
                  onClick={() => setActiveTrayTarget("tray1")}
                  className={`h-6 px-2 rounded-md text-[11px] font-medium border transition-colors cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 ${
                    activeTrayTarget === "tray1"
                      ? "bg-slate-50 text-[#0062FF] border-slate-300"
                      : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
                  }`}
                >
                  {activeTrayTarget === "tray1" && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#0062FF] shrink-0" />
                  )}
                  <span>{activeTrayTarget === "tray1" ? "Chọn từ bản đồ" : "Dùng bản đồ"}</span>
                </button>
              )}
              <button
                type="button"
                aria-label={isTray1Active ? "Tắt Khay 1" : "Bật Khay 1"}
                onClick={() => {
                  const next = !isTray1Active;
                  setIsTray1Active(next);
                  if (next) setActiveTrayTarget("tray1");
                }}
                className={`h-6 px-2 rounded-md text-[11px] font-medium transition-colors inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                  isTray1Active
                    ? "text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                    : "bg-white border border-slate-300 text-slate-700 hover:bg-slate-100"
                }`}
              >
                {isTray1Active ? (
                  <span>Tắt</span>
                ) : (
                  <>
                    <Plus className="w-3 h-3 text-slate-500" />
                    <span>Bật Khay 1</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {isTray1Active && (
            <div className="space-y-2.5 mt-2.5 pt-2.5 border-t border-slate-100">
              <div>
                <label className="text-[11px] font-medium text-slate-600 block mb-1">
                  Bàn đích đến (Khay 1)
                </label>
                <div className="flex items-center gap-1.5">
                  <select
                    value={tray1Table}
                    onChange={(e) => setTray1Table(e.target.value)}
                    className="flex-1 min-w-0 h-[34px] px-2.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-900 font-mono focus:ring-1 focus:ring-[#0062FF] focus:border-[#0062FF] focus:outline-none cursor-pointer"
                  >
                    <option value="">-- Chọn 1 bàn cho Khay 1 --</option>
                    {readyTables.map((t) => {
                      const delivering = isTableInDelivery(t.name);
                      return (
                        <option key={t.id} value={t.name} disabled={delivering}>
                          {t.name} {t.zone ? `· ${t.zone}` : ""} · {t.stationName || t.stationId}
                          {delivering ? " · Đang được giao" : ""}
                        </option>
                      );
                    })}
                    {readyTables.length === 0 && (
                      <option value="" disabled>
                        -- Chưa có bàn nào được gán trạm --
                      </option>
                    )}
                  </select>
                  {tray1Table && (
                    <button
                      type="button"
                      onClick={() => setTray1Table("")}
                      className="h-[34px] w-[34px] shrink-0 rounded-lg border border-slate-300 bg-white text-slate-400 hover:text-rose-600 hover:border-rose-300 hover:bg-rose-50 flex items-center justify-center cursor-pointer transition-colors"
                      title={`Bỏ ${tray1Table} khỏi Khay 1`}
                      aria-label={`Bỏ ${tray1Table} khỏi Khay 1`}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <div>
                <label className="text-[11px] font-medium text-slate-600 block mb-1">
                  Mã đơn / món
                </label>
                <input
                  type="text"
                  value={tray1OrderId}
                  onChange={(e) => setTray1OrderId(e.target.value)}
                  placeholder="Ví dụ: ORD-101"
                  className="w-full h-[34px] px-2.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-900 font-mono placeholder:text-slate-400 focus:ring-1 focus:ring-[#0062FF] focus:border-[#0062FF] focus:outline-none"
                />
                {pendingOrders.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1 pt-1.5">
                    <span className="text-[11px] text-slate-400 shrink-0">Gợi ý:</span>
                    {pendingOrders.slice(0, 4).map((order) => {
                      const chip = order.orderNumber || order.id;
                      return (
                        <button
                          key={chip}
                          type="button"
                          onClick={() => {
                            setTray1OrderId(chip);
                            if (order.tableNo) setTray1Table(order.tableNo);
                          }}
                          className={`px-1.5 py-0.5 rounded text-[11px] font-mono font-medium border cursor-pointer shrink-0 ${
                            tray1OrderId === chip
                              ? "bg-[#0062FF] text-white border-[#0062FF]"
                              : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                          }`}
                        >
                          {chip}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Tray 2 */}
        <div
          className={`p-3 rounded-lg border transition-colors ${
            isTray2Active
              ? "border-blue-300 bg-white"
              : "border-slate-200 bg-slate-50"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className={`w-[18px] h-[18px] rounded-[5px] flex items-center justify-center text-[10px] font-mono font-bold shrink-0 ${
                  isTray2Active
                    ? "bg-[#0062FF] text-white"
                    : "bg-slate-200 text-slate-600"
                }`}
              >
                2
              </span>
              <span
                className={`text-[13px] truncate ${
                  isTray2Active
                    ? "font-semibold text-slate-900"
                    : "font-medium text-slate-600"
                }`}
              >
                {isTray2Active ? "Khay 2 · Khay trên" : "Khay 2 · Không dùng"}
              </span>
              {isTray2Active && isTray1Active && tray1Table !== tray2Table && (
                <span className="text-[10px] font-mono font-medium text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded shrink-0">
                  Chặng 2
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {isTray2Active && (
                <button
                  type="button"
                  onClick={() => setActiveTrayTarget("tray2")}
                  className={`h-6 px-2 rounded-md text-[11px] font-medium border transition-colors cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 ${
                    activeTrayTarget === "tray2"
                      ? "bg-slate-50 text-[#0062FF] border-slate-300"
                      : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
                  }`}
                >
                  {activeTrayTarget === "tray2" && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#0062FF] shrink-0" />
                  )}
                  <span>{activeTrayTarget === "tray2" ? "Chọn từ bản đồ" : "Dùng bản đồ"}</span>
                </button>
              )}
              <button
                type="button"
                aria-label={isTray2Active ? "Tắt Khay 2" : "Bật Khay 2"}
                onClick={() => {
                  const next = !isTray2Active;
                  setIsTray2Active(next);
                  if (next) setActiveTrayTarget("tray2");
                }}
                className={`h-6 px-2 rounded-md text-[11px] font-medium transition-colors inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                  isTray2Active
                    ? "text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                    : "bg-white border border-slate-300 text-slate-700 hover:bg-slate-100"
                }`}
              >
                {isTray2Active ? (
                  <span>Tắt</span>
                ) : (
                  <>
                    <Plus className="w-3 h-3 text-slate-500" />
                    <span>Bật Khay 2</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {isTray2Active && (
            <div className="space-y-2.5 mt-2.5 pt-2.5 border-t border-slate-100">
              <div>
                <label className="text-[11px] font-medium text-slate-600 block mb-1">
                  Bàn đích đến (Khay 2)
                </label>
                <div className="flex items-center gap-1.5">
                  <select
                    value={tray2Table}
                    onChange={(e) => setTray2Table(e.target.value)}
                    className="flex-1 min-w-0 h-[34px] px-2.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-900 font-mono focus:ring-1 focus:ring-[#0062FF] focus:border-[#0062FF] focus:outline-none cursor-pointer"
                  >
                    <option value="">-- Chọn 1 bàn cho Khay 2 --</option>
                    {readyTables.map((t) => {
                      const delivering = isTableInDelivery(t.name);
                      return (
                        <option key={t.id} value={t.name} disabled={delivering}>
                          {t.name} {t.zone ? `· ${t.zone}` : ""} · {t.stationName || t.stationId}
                          {delivering ? " · Đang được giao" : ""}
                        </option>
                      );
                    })}
                    {readyTables.length === 0 && (
                      <option value="" disabled>
                        -- Chưa có bàn nào được gán trạm --
                      </option>
                    )}
                  </select>
                  {tray2Table && (
                    <button
                      type="button"
                      onClick={() => setTray2Table("")}
                      className="h-[34px] w-[34px] shrink-0 rounded-lg border border-slate-300 bg-white text-slate-400 hover:text-rose-600 hover:border-rose-300 hover:bg-rose-50 flex items-center justify-center cursor-pointer transition-colors"
                      title={`Bỏ ${tray2Table} khỏi Khay 2`}
                      aria-label={`Bỏ ${tray2Table} khỏi Khay 2`}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <div>
                <label className="text-[11px] font-medium text-slate-600 block mb-1">
                  Mã đơn / món
                </label>
                <input
                  type="text"
                  value={tray2OrderId}
                  onChange={(e) => setTray2OrderId(e.target.value)}
                  placeholder="Ví dụ: ORD-102"
                  className="w-full h-[34px] px-2.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-900 font-mono placeholder:text-slate-400 focus:ring-1 focus:ring-[#0062FF] focus:border-[#0062FF] focus:outline-none"
                />
                {pendingOrders.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1 pt-1.5">
                    <span className="text-[11px] text-slate-400 shrink-0">Gợi ý:</span>
                    {pendingOrders.slice(0, 4).map((order) => {
                      const chip = order.orderNumber || order.id;
                      return (
                        <button
                          key={chip}
                          type="button"
                          onClick={() => {
                            setTray2OrderId(chip);
                            if (order.tableNo) setTray2Table(order.tableNo);
                          }}
                          className={`px-1.5 py-0.5 rounded text-[11px] font-mono font-medium border cursor-pointer shrink-0 ${
                            tray2OrderId === chip
                              ? "bg-[#0062FF] text-white border-[#0062FF]"
                              : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                          }`}
                        >
                          {chip}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Clean Text Route Line */}
        <div className="px-2.5 py-2 rounded-lg bg-slate-50 border border-slate-200 flex flex-wrap items-center gap-1.5 text-[11px]">
          <span className="text-slate-500 font-medium shrink-0">Lộ trình:</span>
          <span className="font-mono font-medium text-slate-800 break-words">
            {routeParts.join(" → ")}
          </span>
        </div>
      </div>

      {/* Card 5: Robot Dispatch Box */}
      <div
        ref={dispatchRobotSectionRef}
        className={`bg-white rounded-[10px] border border-slate-200 p-3.5 space-y-2.5 transition-all duration-200 ${
          highlightedPanel === "dispatch" ? "ring-2 ring-[#0062FF] ring-offset-2" : ""
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-900 truncate">
            Robot giao món
          </h3>
          <div className="flex items-center bg-slate-100 p-0.5 rounded-lg text-[11px] shrink-0">
            <button
              type="button"
              onClick={() => setIsAutoSelectMode(true)}
              className={`px-2.5 py-1 rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                isAutoSelectMode
                  ? "bg-white text-slate-900 border border-slate-200 font-semibold"
                  : "text-slate-500 hover:text-slate-800 font-medium"
              }`}
            >
              Tự động
            </button>
            <button
              type="button"
              onClick={() => setIsAutoSelectMode(false)}
              className={`px-2.5 py-1 rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                !isAutoSelectMode
                  ? "bg-white text-slate-900 border border-slate-200 font-semibold"
                  : "text-slate-500 hover:text-slate-800 font-medium"
              }`}
            >
              Thủ công
            </button>
          </div>
        </div>

        {isAutoSelectMode ? (
          effectiveRobot ? (
            <div className="px-3 py-2.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="font-mono font-bold text-[13px] text-slate-900 truncate">
                  Tự động ({effectiveRobot.code})
                </div>
                <div className="text-xs text-slate-500 truncate mt-0.5">
                  {effectiveRobot.currentZone} ·{" "}
                  {effectiveRobot.status === "Idle" || !effectiveRobot.status
                    ? "Sẵn sàng"
                    : "Đang bận"}
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium text-emerald-700 shrink-0 whitespace-nowrap">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 shrink-0" />
                <span>{effectiveRobot.battery}% pin</span>
              </span>
            </div>
          ) : (
            <div className="px-3 py-2.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1">
              <div className="flex items-center gap-1.5 font-semibold">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span>Hiện chưa có robot sẵn sàng</span>
              </div>
              <p className="text-[11px] text-amber-800 leading-relaxed">
                Kiểm tra robot ở trạm bếp, còn từ 20% pin trở lên và đã kết nối.
              </p>
            </div>
          )
        ) : (
          <div className="space-y-1.5">
            {robots.length === 0 ? (
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-500 text-center">
                Chưa có robot nào được gán cho quán này.
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                {robots.map((r) => {
                  const isSelected = manualSelectedRobot === r.code;
                  const isRunningActiveSeq = Boolean(
                    activeSequence &&
                      activeSequence.status === "in_progress" &&
                      activeDeliveryTableNames.length > 0 &&
                      (r.code === activeSequence.robotCode || r.id === activeSequence.robotId),
                  );
                  const isBusy = r.status !== "Idle" || isRunningActiveSeq;
                  return (
                    <button
                      key={r.code}
                      type="button"
                      disabled={isBusy}
                      onClick={() => setManualSelectedRobot(r.code)}
                      className={`p-2 rounded-lg border text-left text-xs transition-colors ${
                        isBusy
                          ? "border-slate-200 bg-slate-50 text-slate-400 opacity-70 cursor-not-allowed"
                          : isSelected
                            ? "border-[#0062FF] bg-[#F5F9FF] text-slate-900 font-semibold cursor-pointer"
                            : "border-slate-200 bg-white hover:border-slate-300 text-slate-700 cursor-pointer"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-bold">{r.code}</span>
                        <span className="text-[11px] font-mono">{r.battery}%</span>
                      </div>
                      <span className="text-[11px] text-slate-500 block truncate mt-0.5">
                        {isBusy ? "Đang giao" : "Sẵn sàng"}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Primary Flat CTA */}
        <button
          type="button"
          disabled={
            isDispatching ||
            !effectiveRobot ||
            isEffectiveRobotBusy ||
            (!isTray1Active && !isTray2Active) ||
            (isTray1Active && !tray1Table) ||
            (isTray2Active && !tray2Table) ||
            hasUnassignedStation ||
            hasDeliveringTable
          }
          onClick={handleSmartDispatch}
          className={`w-full min-h-[42px] py-2.5 px-3.5 rounded-lg text-sm font-bold flex items-center justify-center gap-2 transition-colors ${
            isDispatching
              ? "bg-[#0062FF]/70 text-white cursor-not-allowed"
              : !effectiveRobot ||
                  isEffectiveRobotBusy ||
                  (!isTray1Active && !isTray2Active) ||
                  (isTray1Active && !tray1Table) ||
                  (isTray2Active && !tray2Table) ||
                  hasUnassignedStation ||
                  hasDeliveringTable
                ? "bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed"
                : "bg-[#0062FF] hover:bg-[#0052CC] text-white cursor-pointer"
          }`}
        >
          {isDispatching ? (
            <>
              <RotateCcw className="w-4 h-4 animate-spin text-white" />
              <span>Đang gửi lệnh cho robot...</span>
            </>
          ) : !effectiveRobot || isEffectiveRobotBusy ? (
            <>
              <AlertTriangle className="w-4 h-4 text-slate-400" />
              <span>Chưa có robot sẵn sàng</span>
            </>
          ) : !isTray1Active && !isTray2Active ? (
            <span>Vui lòng bật ít nhất 1 khay để giao</span>
          ) : isTray1Active && !tray1Table ? (
            <span>Chạm vào một bàn trên sơ đồ để gửi robot</span>
          ) : isTray2Active && !tray2Table ? (
            <span>Vui lòng chọn bàn cho Khay 2</span>
          ) : hasUnassignedStation ? (
            <>
              <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
              <span>Bàn này chưa có điểm dừng. Gán trạm trước.</span>
            </>
          ) : hasDeliveringTable ? (
            <>
              <AlertTriangle className="w-4 h-4 text-slate-400 shrink-0" />
              <span>Bàn đang có robot giao món</span>
            </>
          ) : (
            <>
              <Send className="w-4 h-4 text-white shrink-0" />
              <span>
                Gửi robot đến{" "}
                {[
                  isTray1Active && tray1Table ? tray1Table : null,
                  isTray2Active && tray2Table ? tray2Table : null,
                ]
                  .filter(Boolean)
                  .join(" & ")}
              </span>
            </>
          )}
        </button>

        <div className="flex items-center justify-between text-xs text-slate-500">
          <span className="font-mono">
            Robot đảm nhận: {effectiveRobot?.code || "Chưa chọn"}
          </span>
          {selectedStopsCount > 0 && (
            <button
              type="button"
              onClick={() => {
                setTray1Table("");
                setTray2Table("");
                setTray1OrderId("");
                setTray2OrderId("");
              }}
              className="text-xs font-medium text-slate-500 hover:text-slate-900 cursor-pointer"
            >
              Bỏ chọn bàn
            </button>
          )}
        </div>
      </div>
    </>
  );
};
