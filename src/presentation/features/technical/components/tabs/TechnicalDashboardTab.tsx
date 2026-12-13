import React from 'react';
import { Activity, AlertTriangle, BatteryCharging, Clock, TrendingUp, ShieldAlert, BarChart3, X, Plus, Power, Wrench, ChevronLeft, ChevronRight } from 'lucide-react';
import { SlamFloorMapViewer } from '@/presentation/components/map/SlamFloorMapViewer';
import type { AdminTechnicalController } from '@/application/technical/useAdminTechnicalController';

export const TechnicalDashboardTab: React.FC<{ ctrl: AdminTechnicalController }> = ({ ctrl }) => {
  const {
    selectedAmr,
    setSelectedAmr,
    setMissionToCancel,
    showToast,
    tables,
    selectedTableId,
    setSelectedTableId,
    amrNodes,
    alerts,
    missions,
    missionStats,
    alertPagination,
    dashboardMissionPagination,
    fleetBatteries,
    hourlyPoints,
    curvePathD,
    curveAreaD,
    avgCompletionDuration,
    robotUtilizationList,
    avgFleetUtilization,
    setShowNewMissionModal,
    handleOpenMaintenanceModal,
    mapTables,
    mapRobots,
    handleResolveAlert,
    handleSendToDock,
    handlePauseAmr,
    handlePrioritizeMission,
  } = ctrl;
  return (
    <>
              <div className="space-y-3.5">
                {/* TOP ROW: 2D Floor Map & Recent Alerts / Mission Queue */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start">
                  {/* 2D Real-Time AMR Locations Floorplan Map (8 COLS) */}
                  <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col shadow-xs relative">
                    {/* Header Bar */}
                    <div className="px-3 sm:px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs">
                      <span className="font-extrabold text-slate-800 flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-blue-600" />
                        <span>Sơ Đồ Mặt Bằng 2D & Đội Xe</span>
                      </span>
                    </div>
                    {/* Floor Map Viewer in Technical Mode */}
                    <div className="relative flex-1 min-h-[340px] sm:min-h-[400px] flex flex-col">
                      <SlamFloorMapViewer
                        tables={mapTables}
                        robots={mapRobots}
                        selectedTableId={selectedTableId || undefined}
                        onSelectTable={(tableId) => {
                          setSelectedTableId(tableId);
                          const t = tables.find((x) => x.id === tableId || x.tableNo === tableId);
                          showToast(`Đã chọn ${t ? `Bàn ${t.tableNo || t.id}` : tableId} trên bản đồ kỹ thuật`, 'info');
                        }}
                        selectedRobotId={selectedAmr?.id}
                        onSelectRobot={(robotId) => {
                          const foundNode = amrNodes.find((n) => n.id === robotId || n.name === robotId);
                          if (foundNode) {
                            setSelectedAmr(foundNode);
                            showToast(`Đã chọn AMR ${foundNode.name} (${foundNode.battery}%)`, 'info');
                          }
                        }}
                        mode="technical"
                        className="w-full flex-1"
                      />

                      {/* Interactive Selected AMR Telemetry Popover Modal */}
                      {selectedAmr && (
                        <div className="absolute top-14 sm:top-16 right-2 sm:right-4 bg-slate-900/95 text-white border border-cyan-500/80 rounded-2xl p-3.5 sm:p-4 shadow-2xl backdrop-blur-md w-72 max-w-[calc(100%-1rem)] space-y-3 text-xs z-30 animate-in zoom-in-95 duration-150">
                          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                            <div className="flex items-center gap-2">
                              <span className="font-black text-cyan-400 font-mono text-xs">{selectedAmr.id}</span>
                              <span className={`text-xs font-bold px-1.5 py-0.2 rounded font-mono ${selectedAmr.battery < 20 ? 'bg-rose-950 text-rose-300 border border-rose-800' : 'bg-emerald-950 text-emerald-300 border border-emerald-800'}`}>
                                {selectedAmr.battery}% Pin
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => setSelectedAmr(null)}
                              className="text-slate-400 hover:text-white p-1 cursor-pointer font-bold"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>

                          <div className="space-y-1.5 text-xs text-slate-300">
                            <div className="flex justify-between">
                              <span className="text-slate-400">Nhiệm vụ:</span>
                              <span className="font-semibold text-white truncate max-w-[150px]">{selectedAmr.mission}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-400">Tốc độ:</span>
                              <span className="font-mono text-cyan-400 font-bold">{selectedAmr.speed}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-400">Tải trọng:</span>
                              <span className="font-mono text-slate-200">{selectedAmr.payload}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-400">Tọa độ (m):</span>
                              <span className="font-mono text-cyan-300">X:{selectedAmr.x.toFixed(2)}, Y:{selectedAmr.y.toFixed(2)}</span>
                            </div>
                          </div>

                          {/* Working Action Buttons for Selected AMR */}
                          <div className="pt-2 border-t border-slate-800 flex flex-col gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleOpenMaintenanceModal(selectedAmr)}
                              className={`w-full py-1.5 px-3 rounded-lg font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${selectedAmr.status === 'Maintenance'
                                  ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold shadow-sm'
                                  : 'bg-amber-600/90 hover:bg-amber-500 text-white'
                                }`}
                            >
                              <Wrench className="w-3.5 h-3.5" />
                              <span>{selectedAmr.status === 'Maintenance' ? 'Đang Bảo Trì (Quản Lý)' : 'Bảo Trì Kỹ Thuật (Mở Phanh)'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSendToDock(selectedAmr.id)}
                              className="w-full py-1.5 px-3 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                            >
                              <BatteryCharging className="w-3.5 h-3.5" />
                              <span>Điều Về Trạm Thay Pin</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handlePauseAmr(selectedAmr.id)}
                              className="w-full py-1.5 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                            >
                              <Power className="w-3.5 h-3.5" />
                              <span>{selectedAmr.status === 'Idle' ? 'Kích Hoạt AMR' : 'Tạm Dừng AMR'}</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Map Footer Status Bar */}
                    <div className="px-3 sm:px-4 py-2 sm:py-2.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600 font-mono">
                      <div className="flex items-center gap-3 sm:gap-4 overflow-x-auto no-scrollbar py-0.5">
                        <span className="flex items-center gap-1.5 shrink-0">
                          <span className="w-2.5 h-2.5 rounded-full bg-blue-600" /> Hoạt động ({amrNodes.filter(n => n.status === 'Active').length})
                        </span>
                        <span className="flex items-center gap-1.5 shrink-0">
                          <span className="w-2.5 h-2.5 rounded-full bg-cyan-500" /> Đang di chuyển ({amrNodes.filter(n => n.status === 'Moving').length})
                        </span>
                        <span className="flex items-center gap-1.5 shrink-0">
                          <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Sẵn sàng ({amrNodes.filter(n => n.status === 'Idle').length})
                        </span>
                        <span className="flex items-center gap-1.5 shrink-0">
                          <span className="w-2.5 h-2.5 rounded-full bg-indigo-500" /> Thay pin ({amrNodes.filter(n => n.status === 'SwappingBattery').length})
                        </span>
                      </div>
                      <span className="hidden md:inline text-slate-500 shrink-0">Tần số quét cảm biến: 20 Hz</span>
                    </div>
                  </div>

                  {/* RIGHT COLUMN: Recent Alerts & Mission Queue (4 COLS) */}
                  <div className="lg:col-span-4 flex flex-col gap-4">
                    {/* Recent Alerts (Paginated) */}
                    <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col shadow-xs">
                      <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
                        <div className="flex items-center gap-2">
                          <ShieldAlert className="w-4 h-4 text-amber-500" />
                          <h3 className="text-sm font-extrabold text-slate-900 tracking-tight">Cảnh Báo Gần Đây</h3>
                        </div>
                        <span className="text-[11px] font-mono text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200 font-bold">
                          {alerts.length} Sự cố
                        </span>
                      </div>

                      <div className="space-y-2.5">
                        {alerts.length === 0 ? (
                          <div className="text-xs text-slate-400 text-center py-4">Không có cảnh báo mới</div>
                        ) : (
                          alertPagination.paginatedItems.map((alt) => (
                            <div
                              key={alt.id}
                              className={`p-3 rounded-xl border text-xs flex items-start justify-between gap-2 transition-all ${alt.type === 'critical'
                                ? 'bg-rose-50 border-rose-200 text-rose-900'
                                : alt.type === 'warning'
                                  ? 'bg-amber-50 border-amber-200 text-amber-900'
                                  : 'bg-blue-50 border-blue-200 text-blue-900'
                                }`}
                            >
                              <div className="flex items-start gap-2 min-w-0 flex-1">
                                <AlertTriangle
                                  className={`w-4 h-4 shrink-0 mt-0.5 ${alt.type === 'critical'
                                    ? 'text-rose-600'
                                    : alt.type === 'warning'
                                      ? 'text-amber-600'
                                      : 'text-blue-600'
                                    }`}
                                />
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center justify-between mb-0.5">
                                    <span className="font-mono font-bold text-xs">{alt.robot}</span>
                                    <span className="text-xs opacity-75 font-mono">{alt.time}</span>
                                  </div>
                                  <p className="text-xs leading-snug line-clamp-2">{alt.message}</p>
                                </div>
                              </div>

                              {/* Action Button: Xử Lý / Dismiss */}
                              <button
                                type="button"
                                onClick={() => handleResolveAlert(alt.id, alt.robot)}
                                className="px-2 py-1 bg-white hover:bg-slate-100 rounded-lg border border-slate-200 text-xs font-bold text-slate-700 shrink-0 cursor-pointer shadow-2xs"
                                title="Xác nhận & giải quyết cảnh báo"
                              >
                                Xử Lý
                              </button>
                            </div>
                          ))
                        )}
                      </div>

                      {alertPagination.totalPages > 1 && (
                        <div className="flex items-center justify-between pt-2.5 mt-2.5 border-t border-slate-100 text-xs text-slate-500">
                          <span className="font-mono">
                            Trang {alertPagination.currentPage}/{alertPagination.totalPages}
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={alertPagination.currentPage <= 1}
                              onClick={() => alertPagination.setPage(alertPagination.currentPage - 1)}
                              className="p-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
                              title="Trang trước"
                            >
                              <ChevronLeft className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={alertPagination.currentPage >= alertPagination.totalPages}
                              onClick={() => alertPagination.setPage(alertPagination.currentPage + 1)}
                              className="p-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
                              title="Trang kế tiếp"
                            >
                              <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Mission Queue (Paginated) */}
                    <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col shadow-xs">
                      <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3 shrink-0">
                        <div className="flex items-center gap-2">
                          <Clock className="w-4 h-4 text-blue-600" />
                          <h3 className="text-sm font-extrabold text-slate-900 tracking-tight">Hàng Đợi Nhiệm Vụ</h3>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setShowNewMissionModal(true)}
                            className="px-2 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold text-xs rounded-lg border border-blue-200 flex items-center gap-1 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                            <span>Tạo Lệnh</span>
                          </button>
                          <span className="text-[11px] font-mono text-cyan-800 bg-cyan-50 px-2 py-0.5 rounded-full border border-cyan-200 font-bold">
                            {missions.filter((m) => m.status === 'running').length} Đang chạy
                          </span>
                        </div>
                      </div>

                      <div className="space-y-2">
                        {missions.length === 0 ? (
                          <div className="text-xs text-slate-400 text-center py-8">
                            Chưa có lệnh điều phối trong hàng đợi. Bấm &quot;Tạo Lệnh&quot; để phát lệnh mới.
                          </div>
                        ) : (
                          dashboardMissionPagination.paginatedItems.map((mission) => (
                            <div
                              key={mission.id}
                              className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 hover:border-slate-300 text-xs flex items-center justify-between gap-3 group transition-all"
                            >
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2 mb-0.5">
                                  <span className="font-mono font-bold text-xs text-blue-700">{mission.id}</span>
                                  <span
                                    className={`text-xs px-1.5 py-0.2 rounded font-semibold ${mission.priority === 'Cao'
                                      ? 'bg-rose-100 text-rose-800'
                                      : 'bg-slate-200 text-slate-700'
                                      }`}
                                  >
                                    {mission.priority}
                                  </span>
                                </div>
                                <div className="text-xs font-semibold text-slate-800 truncate">{mission.title}</div>
                                <div className="text-xs text-slate-500 flex items-center gap-2 mt-0.5 font-mono">
                                  <span>AMR: {mission.assignedTo}</span>
                                  <span>•</span>
                                  <span>Đích: {mission.destination}</span>
                                </div>
                              </div>

                              {/* Working Actions for Queue */}
                              <div className="flex items-center gap-1 shrink-0">
                                {mission.priority !== 'Cao' && (
                                  <button
                                    type="button"
                                    onClick={() => handlePrioritizeMission(mission.id)}
                                    className="p-1 rounded text-slate-400 hover:text-blue-600 hover:bg-white text-xs cursor-pointer"
                                    title="Đẩy lên ưu tiên cao nhất"
                                  >
                                    <TrendingUp className="w-3.5 h-3.5" />
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() =>
                                    setMissionToCancel({
                                      id: mission.id,
                                      title: mission.title,
                                      destination: mission.destination,
                                      priority: mission.priority,
                                      eta: mission.eta,
                                    })
                                  }
                                  className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-white text-xs cursor-pointer"
                                  title="Hủy lệnh này"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                                <div className="text-right pl-1">
                                  <span className="text-xs font-mono text-emerald-700 font-bold block">{mission.eta}</span>
                                </div>
                              </div>
                            </div>
                          ))
                        )}
                      </div>

                      {dashboardMissionPagination.totalPages > 1 && (
                        <div className="flex items-center justify-between pt-3 mt-3 border-t border-slate-100 text-xs text-slate-500">
                          <span className="text-xs font-medium font-mono">
                            Trang {dashboardMissionPagination.currentPage}/{dashboardMissionPagination.totalPages} ({missions.length} lệnh)
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={dashboardMissionPagination.currentPage <= 1}
                              onClick={() => dashboardMissionPagination.setPage(dashboardMissionPagination.currentPage - 1)}
                              className="px-2.5 py-1 rounded-lg text-xs font-bold border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 disabled:opacity-30 disabled:pointer-events-none transition-all cursor-pointer shadow-2xs flex items-center gap-1"
                            >
                              <ChevronLeft className="w-3.5 h-3.5" />
                              <span>Trước</span>
                            </button>
                            <button
                              type="button"
                              disabled={dashboardMissionPagination.currentPage >= dashboardMissionPagination.totalPages}
                              onClick={() => dashboardMissionPagination.setPage(dashboardMissionPagination.currentPage + 1)}
                              className="px-2.5 py-1 rounded-lg text-xs font-bold border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 disabled:opacity-30 disabled:pointer-events-none transition-all cursor-pointer shadow-2xs flex items-center gap-1"
                            >
                              <span>Sau</span>
                              <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* MIDDLE ROW: Fleet Status Summary & Battery Levels */}
                <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs">
                  <div className="mb-4 flex items-center justify-between">
                    <h3 className="text-sm font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
                      <Activity className="w-4 h-4 text-emerald-600" />
                      <span>Tổng Quan Trạng Thái Đội Xe</span>
                    </h3>
                    <span className="text-xs font-mono text-slate-500">{amrNodes.length} Thiết Bị AMR</span>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {/* Active AMRs Card */}
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col justify-between">
                      <span className="text-xs text-slate-500 font-bold">AMR Hoạt Động:</span>
                      <div className="mt-2 flex items-baseline gap-2">
                        <span className="text-xl sm:text-2xl font-black text-slate-900 font-mono">
                          {amrNodes.filter((n) => n.status === 'Active' || n.status === 'Moving').length}
                        </span>
                        <span className="text-xs font-bold text-slate-400 font-mono">/ {amrNodes.length}</span>
                      </div>
                      <div className="mt-2 w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                        <div
                          className="bg-blue-600 h-full rounded-full transition-all duration-300"
                          style={{
                            width:
                              amrNodes.length > 0
                                ? `${Math.round(
                                  (amrNodes.filter((n) => n.status === 'Active' || n.status === 'Moving').length /
                                    amrNodes.length) *
                                  100
                                )}%`
                                : '0%',
                          }}
                        />
                      </div>
                    </div>

                    {/* Active Missions Card */}
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col justify-between">
                      <span className="text-xs text-slate-500 font-bold">Nhiệm Vụ Đang Chạy:</span>
                      <div className="mt-2 flex items-baseline gap-2">
                        <span className="text-xl sm:text-2xl font-black text-cyan-600 font-mono">
                          {missionStats?.active ?? missions.filter((m) => m.status === 'running').length}
                        </span>
                        <span className="text-xs text-slate-500 font-medium">đang điều phối</span>
                      </div>
                      <div className="mt-2 w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                        <div
                          className="bg-cyan-500 h-full rounded-full transition-all duration-300"
                          style={{
                            width:
                              (missionStats?.totalToday ?? missions.length) > 0
                                ? `${Math.round(
                                  ((missionStats?.active ?? missions.filter((m) => m.status === 'running').length) /
                                    Math.max(1, missionStats?.totalToday ?? missions.length)) * 100
                                )}%`
                                : '0%',
                          }}
                        />
                      </div>
                    </div>

                    {/* Fleet Health Card */}
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col justify-between">
                      <span className="text-xs text-slate-500 font-bold">Sức Khỏe Đội Xe:</span>
                      <div className="mt-2 flex items-baseline gap-2">
                        <span className="text-xl sm:text-2xl font-black text-emerald-600 font-mono">
                          {amrNodes.length > 0
                            ? Math.round(
                              (amrNodes.filter((n) => n.status !== 'Alert').length / amrNodes.length) * 100
                            )
                            : 100}
                          %
                        </span>
                        <span className="text-xs text-emerald-700 font-bold">Tốt</span>
                      </div>
                      <div className="mt-2 w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                        <div
                          className="bg-emerald-500 h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${amrNodes.length > 0
                              ? Math.round(
                                (amrNodes.filter((n) => n.status !== 'Alert').length / amrNodes.length) * 100
                              )
                              : 100
                              }%`,
                          }}
                        />
                      </div>
                    </div>

                    {/* Battery Levels Chart Card */}
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col justify-between">
                      <div className="flex items-center justify-between text-xs text-slate-600 font-bold">
                        <span>Mức Pin Đội Xe</span>
                        <span className="text-xs font-mono text-slate-400">
                          {fleetBatteries.length > 0
                            ? `${fleetBatteries[0].code.split(' ')[0]} - ${fleetBatteries[fleetBatteries.length - 1].code.split(' ')[0]}`
                            : 'N/A'}
                        </span>
                      </div>

                      {/* Dynamic Battery Bars */}
                      <div className="mt-2 h-10 flex items-end gap-1 sm:gap-1.5 w-full">
                        {fleetBatteries.length === 0 ? (
                          <div className="w-full text-center text-xs text-slate-400 py-2">Chưa có kết nối pin</div>
                        ) : (
                          fleetBatteries.map((b) => (
                            <div
                              key={b.code}
                              onClick={() => showToast(`Pin ${b.code}: ${b.val}%`, 'info')}
                              className="flex-1 flex flex-col items-center group relative cursor-pointer"
                            >
                              <div
                                className={`w-full rounded-t transition-all ${b.status === 'critical'
                                  ? 'bg-rose-500'
                                  : b.status === 'warning'
                                    ? 'bg-amber-500'
                                    : 'bg-blue-600 group-hover:bg-cyan-500'
                                  }`}
                                style={{ height: `${b.val}%` }}
                              />
                              {/* Tooltip on hover */}
                              <div className="absolute -top-7 hidden group-hover:block bg-slate-900 text-xs font-mono text-white px-1.5 py-0.5 rounded shadow z-10 whitespace-nowrap">
                                {b.code}: {b.val}%
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                      <div className="mt-1 flex justify-between text-xs font-mono text-slate-400">
                        <span className="truncate max-w-[70px]">{fleetBatteries[0]?.code.split(' ')[0] || '—'}</span>
                        <span className="truncate max-w-[70px]">{fleetBatteries[Math.floor(fleetBatteries.length / 2)]?.code.split(' ')[0] || '—'}</span>
                        <span className="truncate max-w-[70px]">{fleetBatteries[fleetBatteries.length - 1]?.code.split(' ')[0] || '—'}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* BOTTOM ROW: Telemetry Charts */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
                  {/* Average Mission Completion Time (Last 24h) */}
                  <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
                      <h4 className="text-sm font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
                        <TrendingUp className="w-4 h-4 text-cyan-600" />
                        <span>Thời Gian Hoàn Thành Chuyến Trung Bình (24 Giờ)</span>
                      </h4>
                      <span className="text-xs font-mono font-bold text-cyan-700 bg-cyan-50 px-2 py-0.5 rounded border border-cyan-200">
                        {avgCompletionDuration}
                      </span>
                    </div>

                    {/* Dynamic SVG Line Chart */}
                    <div className="h-44 w-full pt-2 flex items-center justify-center">
                      <svg className="w-full h-full" viewBox="0 0 500 140" fill="none">
                        <defs>
                          <linearGradient id="lightTimeGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#0062FF" stopOpacity="0.25" />
                            <stop offset="100%" stopColor="#0062FF" stopOpacity="0" />
                          </linearGradient>
                        </defs>

                        {/* Horizontal reference lines */}
                        <line x1="40" y1="25" x2="480" y2="25" stroke="#E2E8F0" strokeDasharray="3,3" />
                        <line x1="40" y1="65" x2="480" y2="65" stroke="#E2E8F0" strokeDasharray="3,3" />
                        <line x1="40" y1="105" x2="480" y2="105" stroke="#E2E8F0" strokeDasharray="3,3" />

                        {/* Y-axis labels */}
                        <text x="12" y="29" fill="#94A3B8" fontSize="9" fontFamily="monospace">
                          {Math.max(1, missionStats?.completed ?? 1)} đơn
                        </text>
                        <text x="12" y="69" fill="#94A3B8" fontSize="9" fontFamily="monospace">
                          {Math.max(1, Math.round((missionStats?.completed ?? 1) / 2))} đơn
                        </text>
                        <text x="12" y="109" fill="#94A3B8" fontSize="9" fontFamily="monospace">0</text>

                        {/* Chart Area Fill */}
                        {curveAreaD && (
                          <path d={curveAreaD} fill="url(#lightTimeGrad)" />
                        )}

                        {/* Chart Stroke Curve */}
                        {curvePathD && (
                          <path
                            d={curvePathD}
                            fill="none"
                            stroke="#0062FF"
                            strokeWidth="2.5"
                          />
                        )}

                        {/* Dynamic Data Points */}
                        {hourlyPoints.map((pt, i) => (
                          <g key={pt.label} className="cursor-pointer" onClick={() => showToast(`Khung giờ ${pt.label}: ${pt.count} đơn hoàn tất`, 'info')}>
                            <circle
                              cx={pt.x}
                              cy={pt.y}
                              r={i % 2 === 0 ? 4 : 3.5}
                              fill="#0062FF"
                              stroke="#FFFFFF"
                              strokeWidth={i % 2 === 0 ? 2 : 1}
                            />
                          </g>
                        ))}

                        {/* X-axis time marks */}
                        {hourlyPoints.map((pt) => (
                          <text key={pt.label} x={pt.x} y="134" fill="#94A3B8" fontSize="9" textAnchor="middle" fontFamily="monospace">
                            {pt.label}
                          </text>
                        ))}
                      </svg>
                    </div>
                  </div>

                  {/* Robot Utilization (%) */}
                  <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
                      <h4 className="text-sm font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
                        <BarChart3 className="w-4 h-4 text-blue-600" />
                        <span>Hiệu Suất Khai Thác Robot (%)</span>
                      </h4>
                      <span className="text-xs font-mono font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                        {robotUtilizationList.length > 0
                          ? `${avgFleetUtilization}% Trung Bình`
                          : '0% (Chưa có AMR)'}
                      </span>
                    </div>

                    {/* Dynamic Utilization Bar Chart */}
                    <div className="h-44 w-full pt-2 flex items-end justify-between gap-2 px-2">
                      {robotUtilizationList.length > 0 ? (
                        robotUtilizationList.map((item) => {
                          const utilPercent = item.utilization;
                          return (
                            <div
                              key={item.id}
                              onClick={() => showToast(`Hiệu suất ${item.name}: ${utilPercent}%`, 'info')}
                              className="flex-1 flex flex-col items-center gap-1.5 group cursor-pointer"
                            >
                              <span className="text-xs font-mono text-slate-500 opacity-0 group-hover:opacity-100 transition-opacity">
                                {utilPercent}%
                              </span>
                              <div className="w-full bg-slate-100 rounded-t h-28 flex items-end">
                                <div
                                  className="w-full bg-blue-600 group-hover:bg-cyan-500 rounded-t transition-all duration-300"
                                  style={{ height: `${utilPercent}%` }}
                                />
                              </div>
                              <span className="text-xs font-mono text-slate-600 font-bold truncate max-w-[42px]" title={item.name}>
                                {item.name.split(' ')[0]}
                              </span>
                            </div>
                          );
                        })
                      ) : (
                        <div className="w-full text-center py-10 text-xs text-slate-400">
                          Chưa có dữ liệu hiệu suất vận hành AMR
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
    </>
  );
};
