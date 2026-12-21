import React from "react";
import { Sparkles, BatteryCharging, RotateCcw, Store, Send, AlertTriangle, ArrowRight, Plus, X } from "lucide-react";
import type { StaffKdsController } from "@/application/kds/useStaffKdsController";

export const KdsTrayDispatchConsole: React.FC<{ ctrl: StaffKdsController }> = ({ ctrl }) => {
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
    highlightedPanel,
    dispatchRobotSectionRef,
    effectiveRobot,
    handleSmartDispatch,
  } = ctrl;
  return (
    <>
          {/* STAFF MOVE REQUEST FORM - UNIFIED 2-TRAY CONSOLE */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-3">
            <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
              <div className="flex items-center gap-2 min-w-0">
                <Send className="w-4 h-4 text-blue-600 shrink-0" />
                <h3 className="text-sm font-bold text-slate-900 tracking-tight font-heading truncate">
                  Điều Phối Giao Món Theo Khay
                </h3>
              </div>
              <span className="text-[11px] font-semibold text-slate-500 bg-slate-50 border border-slate-200 px-2 py-0.5 rounded-full whitespace-nowrap shrink-0">
                2 Khay AMR
              </span>
            </div>

            {/* UNIFIED 2-TRAY FORM WITH EXPLICIT CONFIRMATION TOGGLE PER TRAY */}
            <div className="space-y-3">
              {/* TRAY 1 (LEVEL 1 - TẦNG DƯỚI) */}
              <div
                className={`p-3 rounded-xl border transition-all ${
                  isTray1Active
                    ? "border-blue-300 bg-blue-50/45 shadow-2xs"
                    : "border-slate-200 bg-slate-50/70"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="w-5 h-5 rounded-md bg-blue-600 text-white flex items-center justify-center text-[11px] font-mono font-bold shrink-0">
                      1
                    </span>
                    <span className="text-xs font-bold text-slate-900 whitespace-nowrap truncate">
                      Khay 1 · Tầng Dưới
                    </span>
                    {isTray1Active && (
                      <span className="text-[10px] font-mono font-bold text-blue-700 bg-blue-100 px-1.5 py-0.5 rounded whitespace-nowrap shrink-0">
                        {isTray2Active && tray1Table !== tray2Table ? "Chặng 1" : "Đang dùng"}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {isTray1Active && (
                      <button
                        type="button"
                        onClick={() => setActiveTrayTarget("tray1")}
                        className={`h-7 px-2 rounded-lg text-[11px] font-semibold border transition-all cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 ${
                          activeTrayTarget === "tray1"
                            ? "bg-white text-blue-700 border-blue-300 shadow-2xs"
                            : "bg-white/70 text-slate-600 border-slate-200 hover:border-blue-300 hover:text-blue-700"
                        }`}
                      >
                        {activeTrayTarget === "tray1" && (
                          <span className="w-1.5 h-1.5 rounded-full bg-blue-600 shrink-0" />
                        )}
                        <span>{activeTrayTarget === "tray1" ? "Nhận bản đồ" : "Gán bản đồ"}</span>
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
                      className={`h-7 px-2.5 rounded-lg text-[11px] font-bold transition-all inline-flex items-center gap-1 cursor-pointer border whitespace-nowrap ${
                        isTray1Active
                          ? "bg-white/80 hover:bg-slate-100 text-slate-600 hover:text-slate-900 border-slate-300"
                          : "bg-white hover:bg-slate-100 text-slate-700 border-slate-300"
                      }`}
                    >
                      {isTray1Active ? (
                        <span>Tắt</span>
                      ) : (
                        <>
                          <Plus className="w-3.5 h-3.5 text-slate-500" />
                          <span>Bật Khay 1</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
                {isTray1Active ? (
                  <div className="space-y-2.5 mt-2.5 pt-2.5 border-t border-blue-100">
                    <div>
                      <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                        Bàn Đích Đến (Khay 1)
                      </label>
                      <div className="flex items-center gap-1.5">
                        <select
                          value={tray1Table}
                          onChange={(e) => setTray1Table(e.target.value)}
                          className="flex-1 min-w-0 h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-900 font-mono focus:ring-2 focus:ring-blue-600 focus:outline-none cursor-pointer"
                        >
                          <option value="">-- Chọn 1 bàn cho Khay 1 --</option>
                          {tables
                            .filter((t) => Boolean(t.stationId || t.stationName))
                            .map((t) => (
                              <option key={t.id} value={t.name}>
                                {t.name} {t.zone ? `[${t.zone}]` : ""} • Trạm: {t.stationName || t.stationId}
                              </option>
                            ))}
                          {tables.filter((t) => Boolean(t.stationId || t.stationName)).length === 0 && (
                            <option value="" disabled>-- Chưa có bàn nào được gán trạm --</option>
                          )}
                        </select>
                        {tray1Table && (
                          <button
                            type="button"
                            onClick={() => setTray1Table("")}
                            className="h-9 w-9 shrink-0 rounded-lg border border-slate-300 bg-white text-slate-400 hover:text-rose-600 hover:border-rose-300 hover:bg-rose-50 flex items-center justify-center cursor-pointer transition-colors"
                            title={`Bỏ ${tray1Table} khỏi Khay 1`}
                            aria-label={`Bỏ ${tray1Table} khỏi Khay 1`}
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                        Mã Đơn / Món
                      </label>
                      <input
                        type="text"
                        value={tray1OrderId}
                        onChange={(e) => setTray1OrderId(e.target.value)}
                        placeholder="Ví dụ: ORD-101..."
                        className="w-full h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-900 font-mono focus:ring-2 focus:ring-blue-600 focus:outline-none"
                      />
                      {pendingOrders.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1 pt-1.5">
                          <span className="text-[11px] text-slate-400 font-medium shrink-0">Gợi ý:</span>
                          {pendingOrders.slice(0, 4).map((order) => {
                            const chip = order.orderNumber || order.id;
                            return (
                              <button
                                key={chip}
                                type="button"
                                onClick={() => {
                                  setTray1OrderId(chip);
                                  if (order.tableNo) {
                                    setTray1Table(order.tableNo);
                                  }
                                }}
                                className={`px-1.5 py-0.5 rounded text-[11px] font-mono font-bold border cursor-pointer shrink-0 ${
                                  tray1OrderId === chip
                                    ? "bg-blue-600 text-white border-blue-600"
                                    : "bg-white text-slate-600 border-slate-200 hover:bg-slate-100"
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
                ) : (
                  <p className="text-[11px] text-slate-500 mt-1.5">
                    Chưa dùng khay tầng dưới. Bấm Bật Khay 1 để giao thêm món.
                  </p>
                )}
              </div>

              {/* TRAY 2 (LEVEL 2 - TẦNG TRÊN) */}
              <div
                className={`p-3 rounded-xl border transition-all ${
                  isTray2Active
                    ? "border-indigo-300 bg-indigo-50/45 shadow-2xs"
                    : "border-slate-200 bg-slate-50/70"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="w-5 h-5 rounded-md bg-indigo-600 text-white flex items-center justify-center text-[11px] font-mono font-bold shrink-0">
                      2
                    </span>
                    <span className="text-xs font-bold text-slate-900 whitespace-nowrap truncate">
                      Khay 2 · Tầng Trên
                    </span>
                    {isTray2Active && (
                      <span className="text-[10px] font-mono font-bold text-indigo-700 bg-indigo-100 px-1.5 py-0.5 rounded whitespace-nowrap shrink-0">
                        {isTray1Active && tray1Table !== tray2Table ? "Chặng 2" : "Đang dùng"}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {isTray2Active && (
                      <button
                        type="button"
                        onClick={() => setActiveTrayTarget("tray2")}
                        className={`h-7 px-2 rounded-lg text-[11px] font-semibold border transition-all cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 ${
                          activeTrayTarget === "tray2"
                            ? "bg-white text-indigo-700 border-indigo-300 shadow-2xs"
                            : "bg-white/70 text-slate-600 border-slate-200 hover:border-indigo-300 hover:text-indigo-700"
                        }`}
                      >
                        {activeTrayTarget === "tray2" && (
                          <span className="w-1.5 h-1.5 rounded-full bg-indigo-600 shrink-0" />
                        )}
                        <span>{activeTrayTarget === "tray2" ? "Nhận bản đồ" : "Gán bản đồ"}</span>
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
                      className={`h-7 px-2.5 rounded-lg text-[11px] font-bold transition-all inline-flex items-center gap-1 cursor-pointer border whitespace-nowrap ${
                        isTray2Active
                          ? "bg-white/80 hover:bg-slate-100 text-slate-600 hover:text-slate-900 border-slate-300"
                          : "bg-white hover:bg-slate-100 text-slate-700 border-slate-300"
                      }`}
                    >
                      {isTray2Active ? (
                        <span>Tắt</span>
                      ) : (
                        <>
                          <Plus className="w-3.5 h-3.5 text-slate-500" />
                          <span>Bật Khay 2</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
                {isTray2Active ? (
                  <div className="space-y-2.5 mt-2.5 pt-2.5 border-t border-indigo-100">
                    <div>
                      <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                        Bàn Đích Đến (Khay 2)
                      </label>
                      <div className="flex items-center gap-1.5">
                        <select
                          value={tray2Table}
                          onChange={(e) => setTray2Table(e.target.value)}
                          className="flex-1 min-w-0 h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-900 font-mono focus:ring-2 focus:ring-indigo-600 focus:outline-none cursor-pointer"
                        >
                          <option value="">-- Chọn 1 bàn cho Khay 2 --</option>
                          {tables
                            .filter((t) => Boolean(t.stationId || t.stationName))
                            .map((t) => (
                              <option key={t.id} value={t.name}>
                                {t.name} {t.zone ? `[${t.zone}]` : ""} • Trạm: {t.stationName || t.stationId}
                              </option>
                            ))}
                          {tables.filter((t) => Boolean(t.stationId || t.stationName)).length === 0 && (
                            <option value="" disabled>-- Chưa có bàn nào được gán trạm --</option>
                          )}
                        </select>
                        {tray2Table && (
                          <button
                            type="button"
                            onClick={() => setTray2Table("")}
                            className="h-9 w-9 shrink-0 rounded-lg border border-slate-300 bg-white text-slate-400 hover:text-rose-600 hover:border-rose-300 hover:bg-rose-50 flex items-center justify-center cursor-pointer transition-colors"
                            title={`Bỏ ${tray2Table} khỏi Khay 2`}
                            aria-label={`Bỏ ${tray2Table} khỏi Khay 2`}
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                        Mã Đơn / Món
                      </label>
                      <input
                        type="text"
                        value={tray2OrderId}
                        onChange={(e) => setTray2OrderId(e.target.value)}
                        placeholder="Ví dụ: ORD-102..."
                        className="w-full h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-900 font-mono focus:ring-2 focus:ring-indigo-600 focus:outline-none"
                      />
                      {pendingOrders.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1 pt-1.5">
                          <span className="text-[11px] text-slate-400 font-medium shrink-0">Gợi ý:</span>
                          {pendingOrders.slice(0, 4).map((order) => {
                            const chip = order.orderNumber || order.id;
                            return (
                              <button
                                key={chip}
                                type="button"
                                onClick={() => {
                                  setTray2OrderId(chip);
                                  if (order.tableNo) {
                                    setTray2Table(order.tableNo);
                                  }
                                }}
                                className={`px-1.5 py-0.5 rounded text-[11px] font-mono font-bold border cursor-pointer shrink-0 ${
                                  tray2OrderId === chip
                                    ? "bg-indigo-600 text-white border-indigo-600"
                                    : "bg-white text-slate-600 border-slate-200 hover:bg-slate-100"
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
                ) : (
                  <p className="text-[11px] text-slate-500 mt-1.5">
                    Chưa dùng khay tầng trên. Bấm Bật Khay 2 để giao thêm món.
                  </p>
                )}
              </div>

              {/* DYNAMIC ROUTE PREVIEW — 2 stacked rows, wrapping chips, no horizontal scrollbar */}
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700">
                  <Store className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  <span>
                    {!isTray1Active && !isTray2Active
                      ? "Chưa chọn khay giao món"
                      : (() => {
                          const total = (isTray1Active && tray1Table ? 1 : 0) + (isTray2Active && tray2Table ? 1 : 0);
                          if (total === 0) return "Chưa chọn bàn giao món";
                          if (total === 1) return "Lộ trình giao (1 bàn)";
                          return "Lộ trình giao 2 khay (2 chặng)";
                        })()}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px] font-bold">
                  <span className="px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-700 whitespace-nowrap">
                    Bếp
                  </span>
                  {isTray1Active && tray1Table && (() => {
                    const matched = tables.find((t) => t.name.toLowerCase() === tray1Table.toLowerCase());
                    const stLabel = matched?.stationName ? ` · ${matched.stationName}` : "";
                    return (
                      <>
                        <ArrowRight className="w-3 h-3 text-slate-400 shrink-0" />
                        <span className="px-2 py-0.5 rounded-md bg-blue-50 border border-blue-200 text-blue-700 whitespace-nowrap">
                          K1: {tray1Table}{stLabel}
                        </span>
                      </>
                    );
                  })()}
                  {isTray2Active && tray2Table && (() => {
                    const matched = tables.find((t) => t.name.toLowerCase() === tray2Table.toLowerCase());
                    const stLabel = matched?.stationName ? ` · ${matched.stationName}` : "";
                    return (
                      <>
                        <ArrowRight className="w-3 h-3 text-slate-400 shrink-0" />
                        <span className="px-2 py-0.5 rounded-md bg-indigo-50 border border-indigo-200 text-indigo-700 whitespace-nowrap">
                          K2: {tray2Table}{stLabel}
                        </span>
                      </>
                    );
                  })()}
                  <ArrowRight className="w-3 h-3 text-slate-400 shrink-0" />
                  <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-slate-600 whitespace-nowrap">
                    Về Bếp
                  </span>
                </div>
              </div>
            </div>
          </div>
          {/* SMART AUTO-SELECT ROBOT & DISPATCH BOX */}
          <div
            ref={dispatchRobotSectionRef}
            className={`bg-white rounded-2xl border-2 border-blue-500/80 p-4 shadow-lg space-y-3.5 transition-all duration-300 ${
              highlightedPanel === "dispatch"
                ? "ring-4 ring-blue-400/40"
                : ""
            }`}
          >
            {/* Mode Toggle Bar */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <Sparkles className="w-4 h-4 text-blue-600 shrink-0" />
                <span className="text-xs font-extrabold text-slate-900 whitespace-nowrap truncate">
                  Điều Phối Robot Giao Món
                </span>
              </div>
              {/* Toggle Auto vs Manual */}
              <div className="flex items-center bg-slate-100 p-0.5 rounded-xl border border-slate-200 text-[11px] font-bold shrink-0">
                <button
                  type="button"
                  onClick={() => setIsAutoSelectMode(true)}
                  className={`px-2.5 py-1 rounded-lg transition-all flex items-center gap-1 whitespace-nowrap cursor-pointer ${
                    isAutoSelectMode
                      ? "bg-blue-600 text-white shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <span>Tự Động</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsAutoSelectMode(false)}
                  className={`px-2.5 py-1 rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                    !isAutoSelectMode
                      ? "bg-blue-600 text-white shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <span>Thủ Công</span>
                </button>
              </div>
            </div>
            {/* Smart Robot Recommendation Card */}
            {isAutoSelectMode ? (
              effectiveRobot ? (
                <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200/90 text-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-blue-700 bg-blue-100/80 px-2 py-0.5 rounded">
                      Robot Đề Xuất Tự Động
                    </span>
                    <span className="flex items-center gap-1 text-emerald-700 font-mono font-bold">
                      <BatteryCharging className="w-3.5 h-3.5 text-emerald-600" />
                      {effectiveRobot.battery}% Pin
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-extrabold text-slate-900 text-xs block">
                        {effectiveRobot.code} ({effectiveRobot.name})
                      </span>
                      <span className="text-xs text-slate-600">
                        Vị trí hiện tại:{" "}
                        <strong>{effectiveRobot.currentZone}</strong>
                      </span>
                    </div>
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                  </div>
                  <div className="text-xs text-slate-500 pt-1 border-t border-blue-200/60 flex items-center justify-between">
                    <span>
                      Trạng thái: <strong>Sẵn sàng</strong> • Gần quầy ra món
                      nhất
                    </span>
                    <span className="text-blue-700 font-bold">Ưu tiên #1</span>
                  </div>
                  <div className="p-2 bg-blue-100/80 rounded-lg border border-blue-200 text-xs text-blue-900 font-medium flex items-center gap-1.5">
                    <span>Đầu bếp đặt đĩa lên khay của robot <strong className="font-extrabold">{effectiveRobot.code}</strong> trước khi bấm phát lệnh.</span>
                  </div>
                </div>
              ) : (
                <div className="p-3.5 rounded-xl bg-amber-50/90 border border-amber-200 text-xs text-amber-900 space-y-1.5 shadow-2xs">
                  <div className="flex items-center gap-2 font-bold text-amber-950">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>Hiện chưa có robot sẵn sàng</span>
                  </div>
                  <p className="text-xs text-amber-800 leading-relaxed">
                    Kiểm tra robot đang ở trạm bếp, còn từ 20% pin trở lên và đã bật kết nối.
                  </p>
                </div>
              )
            ) : (
              /* Manual Selection Dropdown */
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 block">
                  Chọn AMR cụ thể để giao món:
                </label>
                {robots.length === 0 ? (
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-500 text-center">
                    Chưa có robot nào được gán cho quán này.
                  </div>
                ) : (
                <div className="grid grid-cols-2 gap-2">
                  {robots.map((r) => {
                    const isSelected = manualSelectedRobot === r.code;
                    const isBusy = r.status !== "Idle";
                    return (
                      <button
                        key={r.code}
                        type="button"
                        onClick={() => setManualSelectedRobot(r.code)}
                        className={`p-2.5 rounded-xl border text-left text-xs transition-all flex flex-col justify-between ${
                          isSelected
                            ? "border-blue-600 bg-blue-50 text-blue-900 font-bold shadow-xs"
                            : isBusy
                              ? "border-slate-200 bg-slate-50 text-slate-400 opacity-60"
                              : "border-slate-200 bg-white hover:border-slate-300 text-slate-700"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono font-bold">{r.code}</span>
                          <span className="text-xs font-mono">
                            {r.battery}%
                          </span>
                        </div>
                        <span className="text-xs text-slate-500 truncate mt-1">
                          {r.status === "Idle" ? "Sẵn sàng" : "Bận"}
                        </span>
                      </button>
                    );
                  })}
                </div>
                )}
              </div>
            )}
            {/* DISPATCH ACTION BUTTON */}
            <button
              type="button"
              disabled={
                isDispatching ||
                !effectiveRobot ||
                (!isTray1Active && !isTray2Active) ||
                (isTray1Active && !tray1Table) ||
                (isTray2Active && !tray2Table)
              }
              onClick={handleSmartDispatch}
              className={`w-full py-2.5 px-3.5 min-h-[40px] rounded-xl text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 transition-all active:scale-[0.98] ${
                isDispatching
                  ? "bg-blue-400 text-white cursor-not-allowed"
                  : !effectiveRobot ||
                      (!isTray1Active && !isTray2Active) ||
                      (isTray1Active && !tray1Table) ||
                      (isTray2Active && !tray2Table)
                    ? "bg-slate-200 text-slate-400 border border-slate-300 shadow-none cursor-not-allowed opacity-75"
                    : "bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-500 hover:from-blue-700 hover:to-cyan-600 text-white shadow-lg shadow-blue-500/25 cursor-pointer"
              }`}
            >
              {isDispatching ? (
                <>
                  <RotateCcw className="w-4 h-4 animate-spin text-white" />
                  <span>ĐANG PHÁT LỆNH ĐIỀU PHỐI ROBOT...</span>
                </>
              ) : !effectiveRobot ? (
                <>
                  <AlertTriangle className="w-4 h-4 text-slate-400" />
                  <span>Chưa có robot sẵn sàng</span>
                </>
              ) : !isTray1Active && !isTray2Active ? (
                <>
                  <AlertTriangle className="w-4 h-4 text-slate-400" />
                  <span>VUI LÒNG BẬT ÍT NHẤT 1 KHAY ĐỂ GIAO</span>
                </>
              ) : isTray1Active && !tray1Table ? (
                <>
                  <Send className="w-4 h-4 text-slate-400" />
                  <span>VUI LÒNG CHỌN BÀN CHO KHAY 1</span>
                </>
              ) : isTray2Active && !tray2Table ? (
                <>
                  <Send className="w-4 h-4 text-slate-400" />
                  <span>VUI LÒNG CHỌN BÀN CHO KHAY 2</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4 text-white" />
                  <span>
                    PHÁT LỆNH GIAO{" "}
                    {(isTray1Active && tray1Table ? 1 : 0) + (isTray2Active && tray2Table ? 1 : 0)} CHẶNG BÀN (
                    {[
                      isTray1Active && tray1Table ? `Khay 1: ${tray1Table}` : null,
                      isTray2Active && tray2Table ? `Khay 2: ${tray2Table}` : null,
                    ]
                      .filter(Boolean)
                      .join(" • ")}
                    )
                  </span>
                </>
              )}
            </button>
            <div className="flex items-center justify-end text-xs text-slate-500 font-mono px-1">
              <span>Robot đảm nhận: {effectiveRobot?.code || "Chưa chọn"}</span>
            </div>
          </div>
    </>
  );
};
