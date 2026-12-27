import React from 'react';
import { Activity, BatteryCharging, RefreshCw, Wrench, Bot } from 'lucide-react';
import { Pagination } from '@/presentation/components/common/Pagination';
import type { AdminTechnicalController } from '@/application/technical/useAdminTechnicalController';

export const TechnicalRobotsTab: React.FC<{ ctrl: AdminTechnicalController }> = ({ ctrl }) => {
  const {
    showToast,
    amrNodes,
    amrPagination,
    fleetTelemetrySummary,
    handleOpenMaintenanceModal,
    loadData,
    handlePauseAmr,
  } = ctrl;
  return (
    <>
              <div className="h-[calc(100vh-88px)] min-h-[480px] flex flex-col gap-3">
                <div className="shrink-0 grid grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="bg-white border border-slate-200 rounded-2xl p-3 shadow-sm flex items-center justify-between">
                    <div>
                      <span className="text-[11px] font-bold text-slate-500 uppercase font-mono">Tổng Thiết Bị AMR</span>
                      <div className="text-2xl font-black text-slate-900 font-mono tabular-nums mt-0.5">{fleetTelemetrySummary.total}</div>
                      <span className="text-xs text-slate-500">Sẵn sàng: {fleetTelemetrySummary.idle}</span>
                    </div>
                    <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 border border-blue-100 flex items-center justify-center shrink-0">
                      <Bot className="w-5 h-5" />
                    </div>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-2xl p-3 shadow-sm flex items-center justify-between">
                    <div>
                      <span className="text-[11px] font-bold text-slate-500 uppercase font-mono">Đang Vận Hành</span>
                      <div className="text-2xl font-black text-cyan-600 font-mono tabular-nums mt-0.5">{fleetTelemetrySummary.movingOrActive}</div>
                      <span className="text-xs text-slate-500">Đổi pin: {fleetTelemetrySummary.swapping}</span>
                    </div>
                    <div className="w-10 h-10 rounded-xl bg-cyan-50 text-cyan-600 border border-cyan-100 flex items-center justify-center shrink-0">
                      <Activity className="w-5 h-5" />
                    </div>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-2xl p-3 shadow-sm flex items-center justify-between">
                    <div>
                      <span className="text-[11px] font-bold text-slate-500 uppercase font-mono">Chế Độ Bảo Trì</span>
                      <div className="text-2xl font-black text-amber-600 font-mono tabular-nums mt-0.5">{fleetTelemetrySummary.maintenance}</div>
                      <span className="text-xs text-slate-500">Cảnh báo: {fleetTelemetrySummary.alertState}</span>
                    </div>
                    <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 border border-amber-100 flex items-center justify-center shrink-0">
                      <Wrench className="w-5 h-5" />
                    </div>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-2xl p-3 shadow-sm flex items-center justify-between">
                    <div>
                      <span className="text-[11px] font-bold text-slate-500 uppercase font-mono">Pin TB Đội Xe</span>
                      <div className="text-2xl font-black text-emerald-600 font-mono tabular-nums mt-0.5">
                        {fleetTelemetrySummary.avgBattery !== null ? `${fleetTelemetrySummary.avgBattery}%` : '—'}
                      </div>
                      <span className="text-xs text-slate-500">Pin yếu &lt;30%: {fleetTelemetrySummary.lowBattery}</span>
                    </div>
                    <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100 flex items-center justify-center shrink-0">
                      <BatteryCharging className="w-5 h-5" />
                    </div>
                  </div>
                </div>

              <div className="flex-1 min-h-0 bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex flex-col gap-3">
                <div className="shrink-0 flex items-center justify-between pb-2.5 border-b border-slate-200">
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900 tracking-tight">
                      Danh Sách Thiết Bị AMR Trong Đội Xe ({amrNodes.length})
                    </h3>
                    <p className="text-xs text-slate-500">Giám sát trạng thái hoạt động, phần mềm thiết bị, mức pin và gửi lệnh trực tiếp.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      loadData();
                      showToast('Đang làm mới trạng thái kết nối toàn bộ đội robot...', 'info');
                    }}
                    className="px-3 py-1.5 bg-blue-50 text-blue-700 font-bold text-xs rounded-xl border border-blue-200 flex items-center gap-1.5 hover:bg-blue-100 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Quét Toàn Bộ Đội Xe</span>
                  </button>
                </div>

                <div className="flex-1 min-h-0 overflow-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-400 font-mono uppercase text-[11px]">
                        <th className="py-2.5 px-3">Mã AMR</th>
                        <th className="py-2.5 px-3">Trạng Thái</th>
                        <th className="py-2.5 px-3">Pin Li-ion 18650 4S</th>
                        <th className="py-2.5 px-3">Tốc Độ</th>
                        <th className="py-2.5 px-3">Nhiệm Vụ Hiện Tại</th>
                        <th className="py-2.5 px-3 text-right">Thao Tác Kỹ Thuật</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {amrNodes.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-8 text-center text-xs text-slate-400">
                            Chưa có thiết bị AMR nào kết nối trong hệ thống.
                          </td>
                        </tr>
                      ) : (
                        amrPagination.paginatedItems.map((robot) => (
                          <tr key={robot.id} className="hover:bg-slate-50 transition-colors">
                            <td className="py-3 px-3 font-mono font-bold text-blue-700">{robot.id} ({robot.name})</td>
                            <td className="py-3 px-3">
                              <span className={`px-2 py-0.5 rounded-full font-mono text-[11px] font-bold ${robot.emergencyStopped || robot.status === 'Alert' ? 'bg-rose-100 text-rose-800 border border-rose-300' :
                                  robot.status === 'Active' ? 'bg-blue-100 text-blue-800' :
                                  robot.status === 'Moving' ? 'bg-cyan-100 text-cyan-800' :
                                    robot.status === 'SwappingBattery' ? 'bg-indigo-100 text-indigo-800' :
                                      robot.status === 'Maintenance' ? 'bg-amber-100 text-amber-800 border border-amber-300' :
                                        'bg-slate-100 text-slate-700'
                                }`}>
                                {robot.emergencyStopped || robot.status === 'Alert'
                                  ? 'Dừng khẩn cấp – Đang khóa an toàn'
                                  : robot.status === 'Maintenance'
                                  ? 'BẢO TRÌ / KHÓA'
                                  : robot.status === 'Offline'
                                  ? 'OFFLINE'
                                  : robot.status.toUpperCase()}
                              </span>
                              <div className="mt-1 flex flex-wrap gap-1 text-[10px] font-bold">
                                <span className={`px-1.5 py-0.5 rounded border ${robot.isOnline ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-100 text-slate-500 border-slate-200'}`}>
                                  Kết nối: {robot.isOnline ? 'Online' : 'Offline'}
                                </span>
                                <span className={`px-1.5 py-0.5 rounded border ${robot.dispatchReady ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'}`}>
                                  Điều phối: {robot.dispatchReady ? 'Sẵn sàng' : 'Chưa sẵn sàng'}
                                </span>
                                <span className="px-1.5 py-0.5 rounded border bg-slate-50 text-slate-500 border-slate-200">
                                  Vị trí: {robot.poseValid ? 'hợp lệ' : 'chưa có'}
                                </span>
                              </div>
                            </td>
                            <td className="py-3 px-3">
                              {robot.socValid ? (
                                <div className="flex items-center gap-2">
                                  <span className={`font-mono font-bold ${robot.battery < 30 ? 'text-rose-600' : 'text-emerald-600'}`}>
                                    {robot.battery}%
                                  </span>
                                  <div className="w-16 bg-slate-200 h-1.5 rounded-full overflow-hidden">
                                    <div className={`h-full rounded-full ${robot.battery < 30 ? 'bg-rose-500' : 'bg-emerald-500'}`} style={{ width: `${robot.battery}%` }} />
                                  </div>
                                </div>
                              ) : (
                                <span className="font-mono text-[11px] text-slate-500">
                                  {robot.voltageValid && typeof robot.voltage === 'number'
                                    ? `${robot.voltage.toFixed(1)}V (Chưa có % pin)`
                                    : 'Chưa có % pin'}
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-3 font-mono text-slate-600">{robot.speed}</td>
                            <td className="py-3 px-3 font-medium text-slate-800">{robot.mission}</td>
                            <td className="py-3 px-3 text-right space-x-1.5 whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => handleOpenMaintenanceModal(robot)}
                                className={`px-2.5 py-1 rounded-lg font-bold border cursor-pointer text-xs inline-flex items-center gap-1 transition-colors ${robot.status === 'Maintenance'
                                    ? 'bg-amber-100 hover:bg-amber-200 text-amber-800 border-amber-300'
                                    : 'bg-amber-50 hover:bg-amber-100 text-amber-700 border-amber-200'
                                  }`}
                                title="Chế độ bảo trì kỹ thuật viên (Phanh điện từ)"
                              >
                                <Wrench className="w-3 h-3" />
                                <span>{robot.status === 'Maintenance' ? 'Đang Bảo Trì' : 'Bảo Trì'}</span>
                              </button>
                              <button
                                type="button"
                                disabled
                                title="Robot chưa hỗ trợ trạm thay pin"
                                className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-400 font-bold border border-slate-200 cursor-not-allowed text-xs opacity-60"
                              >
                                Về Trạm Thay Pin
                              </button>
                              <button
                                type="button"
                                disabled={robot.motionLocked === true || robot.emergencyStopped === true || !robot.dispatchReady || robot.status === 'Alert' || robot.status === 'Offline'}
                                onClick={() => handlePauseAmr(robot.id)}
                                title={robot.motionLocked || robot.emergencyStopped || !robot.dispatchReady ? 'Đang khóa chuyển động / Chưa sẵn sàng vận hành' : 'Điều khiển chuyển động'}
                                className={`px-2.5 py-1 rounded-lg font-bold text-xs ${robot.motionLocked || robot.emergencyStopped || !robot.dispatchReady || robot.status === 'Alert' || robot.status === 'Offline'
                                  ? 'bg-slate-100 text-slate-400 cursor-not-allowed opacity-60'
                                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer'
                                }`}
                              >
                                {robot.status === 'Idle' ? 'Chạy' : 'Dừng'}
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                <Pagination
                  currentPage={amrPagination.currentPage}
                  totalPages={amrPagination.totalPages}
                  totalItems={amrPagination.totalItems}
                  pageSize={amrPagination.pageSize}
                  pageSizeOptions={[4, 6, 12, 24]}
                  onPageChange={amrPagination.setPage}
                  onPageSizeChange={amrPagination.setPageSize}
                  itemLabel="thiết bị AMR"
                  className="shrink-0"
                />
              </div>
              </div>
    </>
  );
};
