import React from "react";
import { UtensilsCrossed, CheckCircle2, Map as MapIcon, LayoutGrid, MapPin, Bot } from "lucide-react";
import { Pagination } from "@/presentation/components/common/Pagination";
import { SlamFloorMapViewer } from "@/presentation/components/map/SlamFloorMapViewer";
import type { StaffKdsController } from "@/application/kds/useStaffKdsController";

export const KdsFloorMapSection: React.FC<{ ctrl: StaffKdsController }> = ({ ctrl }) => {
  const {
    selectedTableId,
    viewMode,
    setViewMode,
    isTray2Active,
    tray1Table,
    tray2Table,
    activeTrayTarget,
    setActiveTrayTarget,
    isChimeEnabled,
    handleToggleChime,
    activeSequence,
    stations,
    lastDispatchedMission,
    robots,
    tables,
    tableStatusFilter,
    setTableStatusFilter,
    filteredTables,
    tablePage,
    tablePageSize,
    tableTotalPages,
    tableTotalItems,
    paginatedTables,
    setTablePage,
    setTablePageSize,
    handleTableSelect,
    handleToggleTableOccupied,
    assignedStationCount,
    mapTables,
    mapRobots,
    mapArrivalAlert,
  } = ctrl;
  return (
    <>
        {/* LEFT / CENTER COLUMN: TABLE FLOOR MAP */}
        <div className="min-w-0 flex flex-col gap-3">
          {/* Interactive Table Section */}
          <div className="bg-white rounded-2xl border border-slate-200 p-3 sm:p-3.5 shadow-2xs flex-1 flex flex-col">
            {/* Table Area Header */}
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2 pb-2 border-b border-slate-100">
              <div className="flex flex-col gap-1.5 min-w-0">
                <h2 className="text-sm font-bold text-slate-900 tracking-wide truncate">
                  Sơ Đồ Bàn Ăn &amp; Vị Trí Robot
                </h2>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-mono font-bold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-200 shadow-2xs tabular-nums">
                    {tables.length} Bàn
                  </span>
                  <span
                    className={`text-[11px] font-mono font-semibold px-2.5 py-0.5 rounded-full border tabular-nums inline-flex items-center gap-1.5 ${
                      tables.length > 0 && assignedStationCount === tables.length
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                        : "bg-slate-50 text-slate-600 border-slate-200"
                    }`}
                  >
                    <MapPin className="w-3 h-3 shrink-0" />
                    <span>
                      {assignedStationCount}/{tables.length} Đã gán trạm
                    </span>
                  </span>
                </div>
              </div>

              {/* Touch-Friendly View Mode Switcher */}
              <div
                role="group"
                aria-label="Chế độ hiển thị sơ đồ bàn"
                className="inline-flex items-center p-1 rounded-xl bg-slate-100/95 border border-slate-200/90 shadow-inner gap-1 shrink-0"
              >
                <button
                  type="button"
                  onClick={() => setViewMode("slam-map")}
                  aria-pressed={viewMode === "slam-map"}
                  title="Chế độ Bản Đồ Mặt Bằng"
                  className={`min-h-[34px] px-2.5 sm:px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all duration-150 cursor-pointer ${
                    viewMode === "slam-map"
                      ? "bg-blue-600 text-white shadow-sm shadow-blue-600/25"
                      : "text-slate-600 hover:text-slate-900 hover:bg-white/80"
                  }`}
                >
                  <MapIcon className="w-3.5 h-3.5 shrink-0" />
                  <span>Bản Đồ Mặt Bằng</span>
                </button>

                <button
                  type="button"
                  onClick={() => setViewMode("grid")}
                  aria-pressed={viewMode === "grid"}
                  title="Chế độ Dạng Thẻ Bàn"
                  className={`min-h-[34px] px-2.5 sm:px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all duration-150 cursor-pointer ${
                    viewMode === "grid"
                      ? "bg-blue-600 text-white shadow-sm shadow-blue-600/25"
                      : "text-slate-600 hover:text-slate-900 hover:bg-white/80"
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
                  <span>Dạng Thẻ Bàn</span>
                  <span
                    className={`text-xs font-mono font-extrabold px-1.5 py-0.5 rounded-md tabular-nums ${
                      viewMode === "grid"
                        ? "bg-white/20 text-white border border-white/25"
                        : "bg-white text-slate-700 border border-slate-200"
                    }`}
                  >
                    {tables.length}
                  </span>
                </button>
              </div>
            </div>

            {/* Tray Target Selector */}
            <div className="flex flex-wrap items-center justify-between gap-2 p-2 bg-blue-50/70 border border-blue-200/80 rounded-xl mb-2 shadow-2xs">
              <div className="flex items-center gap-1.5 text-xs">
                <span className="text-slate-600 font-bold shrink-0">Gán bàn cho:</span>
                <button
                  type="button"
                  onClick={() => setActiveTrayTarget("tray1")}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer border ${
                    activeTrayTarget === "tray1"
                      ? "bg-blue-600 text-white border-blue-600 shadow-2xs ring-2 ring-blue-300"
                      : "bg-white text-blue-700 border-blue-200 hover:bg-blue-50"
                  }`}
                >
                  <span className="w-4 h-4 rounded-full bg-blue-500 text-white text-[11px] flex items-center justify-center font-mono font-bold">1</span>
                  <span>Khay 1: <strong className="font-mono">{tray1Table || "Chưa chọn"}</strong></span>
                </button>
                {isTray2Active && (
                  <button
                    type="button"
                    onClick={() => setActiveTrayTarget("tray2")}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer border ${
                      activeTrayTarget === "tray2"
                        ? "bg-indigo-600 text-white border-indigo-600 shadow-2xs ring-2 ring-indigo-300"
                        : "bg-white text-indigo-700 border-indigo-200 hover:bg-indigo-50"
                    }`}
                  >
                    <span className="w-4 h-4 rounded-full bg-indigo-500 text-white text-[11px] flex items-center justify-center font-mono font-bold">2</span>
                    <span>Khay 2: <strong className="font-mono">{tray2Table || "Chưa chọn"}</strong></span>
                  </button>
                )}
              </div>
              <span className="text-xs text-slate-600 hidden sm:inline">
                Chạm vào bàn trên sơ đồ để chọn giao món
              </span>
            </div>

            {/* View Mode 1: Floor Map Viewer (Staff Simplified Mode) */}
            {viewMode === "slam-map" ? (
              <SlamFloorMapViewer
                tables={mapTables}
                selectedTableId={selectedTableId}
                onSelectTable={(id) => handleTableSelect(id)}
                robots={mapRobots}
                stations={stations}
                mode="simplified"
                chimeEnabled={isChimeEnabled}
                onToggleChime={handleToggleChime}
                arrivalAlert={mapArrivalAlert}
                className="flex-1 min-h-[540px] lg:min-h-[620px]"
              />
            ) : tables.length === 0 ? (
              <div className="p-12 text-center bg-slate-50/60 rounded-2xl border border-dashed border-slate-200 space-y-2">
                <UtensilsCrossed className="w-8 h-8 text-slate-400 mx-auto" />
                <h4 className="text-sm font-bold text-slate-700">
                  Chưa có danh mục bàn ăn nào
                </h4>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  Danh sách bàn ăn được đồng bộ từ sơ đồ điểm dừng tại nhà hàng. Hiện chưa có dữ liệu điểm dừng bàn ăn được cấu hình.
                </p>
              </div>
            ) : (
              <>
                {tableStatusFilter === "waiting" && (
                  <div className="mb-3 px-3.5 py-2.5 rounded-xl bg-amber-50 border border-amber-300 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-amber-900">
                      Đang lọc: Chỉ bàn chờ món ({filteredTables.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setTableStatusFilter("all");
                        setTablePage(1);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-white hover:bg-amber-100 border border-amber-300 text-xs font-bold text-amber-900 transition-colors cursor-pointer"
                    >
                      Xem tất cả ×
                    </button>
                  </div>
                )}
                {/* Status Legend */}
                <div className="flex items-center gap-3 text-xs text-slate-600 mb-3">
                  <span className="flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />{" "}
                    Chờ món
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />{" "}
                    Đang phục vụ
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />{" "}
                    Có khách
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-slate-200" />{" "}
                    Bàn trống
                  </span>
                </div>
                {tableStatusFilter === "waiting" && filteredTables.length === 0 ? (
                  <div className="p-8 text-center bg-amber-50/40 rounded-2xl border border-dashed border-amber-200 space-y-2.5">
                    <p className="text-xs font-bold text-slate-700">
                      Hiện chưa có bàn nào đang chờ món
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setTableStatusFilter("all");
                        setTablePage(1);
                      }}
                      className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-xs font-bold text-slate-700 transition-colors cursor-pointer"
                    >
                      Xem tất cả bàn
                    </button>
                  </div>
                ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5 auto-rows-max content-start">
                  {paginatedTables.map((table) => {
                    const isSelected = table.id === selectedTableId;
                    const isDeliveringToTable =
                      robots.some(
                        (r) =>
                          r.status === "Delivering" &&
                          (r.currentZone?.toLowerCase().includes(table.name.toLowerCase()) ||
                            (table.tableNo &&
                              r.currentZone?.toLowerCase().includes(table.tableNo.toLowerCase()))),
                      ) ||
                      (activeSequence &&
                        activeSequence.legs.some(
                          (leg) => leg.tableNo === table.name || leg.tableNo === table.tableNo,
                        ));

                    const isServing = table.status === "serving" || Boolean(isDeliveringToTable);
                    const isWaiting =
                      !isServing &&
                      (table.status === "waiting" ||
                        (Boolean(table.currentOrders) && table.currentOrders!.length > 0));
                    const isServed = !isServing && !isWaiting && table.status === "served";
                    const isOccupied = !isServing && !isWaiting && !isServed && table.status === "occupied";
                    const isEmpty = !isServing && !isWaiting && !isServed && !isOccupied;

                    const hasStation = Boolean(table.stationId || table.stationName);

                    return (
                      <div
                        key={table.id}
                        onClick={() => handleTableSelect(table.id)}
                        className={`relative p-3.5 rounded-2xl text-left transition-all border-2 flex flex-col justify-between group h-[155px] cursor-pointer ${
                          isSelected
                            ? "border-blue-600 bg-blue-50/70 shadow-md ring-2 ring-blue-600/20"
                            : isServing
                              ? "border-blue-500 bg-blue-50/80 shadow-[0_0_12px_rgba(59,130,246,0.3)] ring-2 ring-blue-500/30"
                              : isWaiting
                                ? "border-amber-300 bg-amber-50/50 hover:border-amber-400"
                                : isServed
                                  ? "border-teal-200 bg-teal-50/40 hover:border-teal-300"
                                  : isOccupied
                                    ? "border-emerald-300 bg-emerald-50/30 hover:border-emerald-400"
                                    : "border-slate-200 bg-slate-50/50 hover:border-slate-300"
                        }`}
                      >
                        {/* Top Row: Name, Station & Status Badge */}
                        <div className="flex items-start justify-between gap-1">
                          <div className="flex flex-col min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="font-extrabold text-slate-900 text-xs font-mono tracking-tight truncate">
                                {table.name}
                              </span>
                              {table.isRestricted && (
                                <span
                                  className="text-xs text-amber-800 font-bold bg-amber-100 border border-amber-200 px-1 py-0.5 rounded shrink-0"
                                  title="Hành lang hẹp <0.8m"
                                >
                                  Lối hẹp
                                </span>
                              )}
                            </div>
                            <div className="mt-0.5">
                              {hasStation ? (
                                <span className="text-xs font-mono font-bold text-purple-700 bg-purple-50 px-1.5 py-0.5 rounded border border-purple-200 inline-flex items-center gap-0.5">
                                  <MapPin className="w-2.5 h-2.5 text-purple-600 shrink-0" />
                                  <span className="truncate max-w-[85px]">{table.stationName || table.stationId}</span>
                                </span>
                              ) : (
                                <span className="text-xs font-mono font-bold text-amber-700 bg-amber-50 px-1 py-0.5 rounded border border-amber-200">
                                  Chưa gán trạm
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <span
                              className={`px-1.5 py-0.5 rounded text-xs font-bold ${
                                isServing
                                  ? "bg-blue-600 text-white shadow-xs"
                                  : isWaiting
                                    ? "bg-amber-500 text-white"
                                    : isServed
                                      ? "bg-teal-50 text-teal-700 border border-teal-200"
                                      : isOccupied
                                        ? "bg-emerald-600 text-white"
                                        : "bg-slate-200 text-slate-600"
                              }`}
                            >
                              {isServing
                                ? "Đang giao"
                                : isWaiting
                                  ? "Chờ món"
                                  : isServed
                                    ? "Đã phục vụ"
                                    : isOccupied
                                      ? "Có khách"
                                      : "Bàn trống"}
                            </span>
                          </div>
                        </div>

                        {/* Middle Info: Orders & Robot */}
                        <div className="my-1.5 space-y-1">
                          <div className="text-xs font-mono flex items-center justify-between">
                            {isServing ? (
                              <span className="text-blue-700 font-bold bg-blue-100/80 px-1.5 py-0.5 rounded flex items-center gap-1">
                                <Bot className="w-3 h-3 text-blue-600" />
                                {table.assignedRobot || "Robot"} Đang Giao
                              </span>
                            ) : isWaiting ? (
                              <span className="text-amber-800 font-bold bg-amber-100 px-1.5 py-0.5 rounded">
                                Bếp Cần Ra Món
                              </span>
                            ) : isServed ? (
                              <span className="text-teal-700 font-medium">
                                Đã giao món • Chờ thanh toán
                              </span>
                            ) : isOccupied ? (
                              <span className="text-emerald-700 font-medium">
                                {table.guestsCount || 4} Khách đang ngồi
                              </span>
                            ) : (
                              <span className="text-slate-400">Chưa có khách</span>
                            )}
                          </div>
                        </div>

                        {/* Footer: Quick Occupancy Action Button & Selection Pill */}
                        <div className="pt-2 border-t border-slate-200/60 flex items-center justify-between text-xs">
                          {/* Quick Occupancy Toggle */}
                          <div className="flex items-center gap-1">
                            {isOccupied || isServed ? (
                              <button
                                type="button"
                                onClick={(e) => handleToggleTableOccupied(e, table)}
                                className="px-2 py-0.5 rounded-lg text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 transition-colors shadow-2xs"
                                title="Khách trả bàn / Dọn bàn thành trống"
                              >
                                Trả Bàn
                              </button>
                            ) : isEmpty ? (
                              <button
                                type="button"
                                onClick={(e) => handleToggleTableOccupied(e, table)}
                                className="px-2 py-0.5 rounded-lg text-xs font-bold bg-emerald-100 hover:bg-emerald-200 text-emerald-800 border border-emerald-300 transition-colors shadow-2xs"
                                title="Nhận khách ngồi vào bàn này"
                              >
                                Nhận Khách
                              </button>
                            ) : null}
                          </div>

                          <span
                            className={`text-xs font-bold ${
                              isSelected
                                ? "text-blue-700"
                                : "text-slate-400 group-hover:text-blue-600 transition-colors"
                            }`}
                          >
                            {isSelected ? "Đang chọn" : "Chọn bàn"}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
                )}
                <div className="mt-4 pt-3 border-t border-slate-100">
                  <Pagination
                    currentPage={tablePage}
                    totalPages={tableTotalPages}
                    totalItems={tableTotalItems}
                    pageSize={tablePageSize}
                    onPageChange={setTablePage}
                    onPageSizeChange={setTablePageSize}
                    pageSizeOptions={[8, 12, 16, 24]}
                    itemLabel="bàn"
                  />
                </div>
              </>
            )}
            {/* Quick Dispatch Log Notification if any */}
            {lastDispatchedMission && (
              <div className="mt-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>
                    Chuyến giao gần nhất:{" "}
                    <strong>{lastDispatchedMission.robot}</strong> đang giao tới{" "}
                    <strong>{lastDispatchedMission.table}</strong> (
                    {lastDispatchedMission.time})
                  </span>
                </div>
                <span className="font-mono text-xs font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded">
                  {lastDispatchedMission.missionId}
                </span>
              </div>
            )}
          </div>
        </div>
    </>
  );
};
