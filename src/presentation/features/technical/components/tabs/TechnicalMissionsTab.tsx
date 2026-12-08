import React from 'react';
import { Clock, CheckCircle2, RefreshCw, TrendingUp, Plus, Navigation, Search } from 'lucide-react';
import { CursorPagination } from '@/presentation/components/common/CursorPagination';
import type { AdminTechnicalController } from '@/application/technical/useAdminTechnicalController';

export const TechnicalMissionsTab: React.FC<{ ctrl: AdminTechnicalController }> = ({ ctrl }) => {
  const {
    setMissionToCancel,
    missions,
    missionStats,
    missionSearch,
    setMissionSearch,
    missionStatusFilter,
    setMissionStatusFilter,
    missionPageSize,
    setMissionPageSize,
    missionCursorPagination,
    setShowNewMissionModal,
    handlePrioritizeMission,
  } = ctrl;
  return (
    <>
              <div className="h-[calc(100vh-88px)] min-h-[480px] flex flex-col gap-3">
                <div className="shrink-0 grid grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="bg-white border border-slate-200 rounded-2xl p-3 shadow-sm flex items-center justify-between">
                    <div>
                      <span className="text-[11px] font-bold text-slate-500 uppercase font-mono">Tổng Lệnh Trong Hàng Đợi</span>
                      <div className="text-2xl font-black text-slate-900 font-mono tabular-nums mt-0.5">{missions.length}</div>
                      <span className="text-xs text-slate-500">Hôm nay: {missionStats?.totalToday ?? missions.length}</span>
                    </div>
                    <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 border border-blue-100 flex items-center justify-center shrink-0">
                      <Navigation className="w-5 h-5" />
                    </div>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-2xl p-3 shadow-sm flex items-center justify-between">
                    <div>
                      <span className="text-[11px] font-bold text-slate-500 uppercase font-mono">Đang Thực Thi</span>
                      <div className="text-2xl font-black text-cyan-600 font-mono tabular-nums mt-0.5">
                        {missions.filter((m) => m.status === 'running').length}
                      </div>
                      <span className="text-xs text-slate-500">Đang chờ: {missions.filter((m) => m.status === 'queued').length}</span>
                    </div>
                    <div className="w-10 h-10 rounded-xl bg-cyan-50 text-cyan-600 border border-cyan-100 flex items-center justify-center shrink-0">
                      <Clock className="w-5 h-5" />
                    </div>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-2xl p-3 shadow-sm flex items-center justify-between">
                    <div>
                      <span className="text-[11px] font-bold text-slate-500 uppercase font-mono">Ưu Tiên Cao</span>
                      <div className="text-2xl font-black text-rose-600 font-mono tabular-nums mt-0.5">
                        {missions.filter((m) => m.priority === 'Cao').length}
                      </div>
                      <span className="text-xs text-slate-500">Xử lý tuyến ưu tiên</span>
                    </div>
                    <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 border border-rose-100 flex items-center justify-center shrink-0">
                      <TrendingUp className="w-5 h-5" />
                    </div>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-2xl p-3 shadow-sm flex items-center justify-between">
                    <div>
                      <span className="text-[11px] font-bold text-slate-500 uppercase font-mono">Hoàn Thành / Hủy</span>
                      <div className="text-2xl font-black text-emerald-600 font-mono tabular-nums mt-0.5">
                        {missionStats?.completed ?? 0}
                      </div>
                      <span className="text-xs text-slate-500">Lỗi: {missionStats?.failed ?? 0} • Hủy: {missionStats?.cancelled ?? 0}</span>
                    </div>
                    <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100 flex items-center justify-center shrink-0">
                      <CheckCircle2 className="w-5 h-5" />
                    </div>
                  </div>
                </div>

              <div className="flex-1 min-h-0 bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex flex-col gap-3">
                <div className="shrink-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-2.5 border-b border-slate-200">
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900 tracking-tight">Quản Lý Toàn Bộ Nhiệm Vụ Điều Phối</h3>
                    <p className="text-xs text-slate-500">Giám sát các hành trình đang chạy và xếp thứ tự ưu tiên hàng đợi.</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={missionSearch}
                        onChange={(e) => setMissionSearch(e.target.value)}
                        placeholder="Tìm bàn, mã nhiệm vụ..."
                        className="pl-8 pr-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500 w-44"
                      />
                    </div>
                    <select
                      value={missionStatusFilter}
                      onChange={(e) => setMissionStatusFilter(e.target.value)}
                      className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:border-blue-500"
                    >
                      <option value="ALL">Tất cả trạng thái</option>
                      <option value="Pending">Chờ xử lý</option>
                      <option value="InProgress">Đang giao</option>
                      <option value="Arrived">Đã tới bàn</option>
                      <option value="Completed">Hoàn thành</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => setShowNewMissionModal(true)}
                      className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer shadow-xs"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Tạo Nhiệm Vụ Mới</span>
                    </button>
                  </div>
                </div>

                <div className="flex-1 min-h-0 overflow-y-auto space-y-2 pr-1">
                  {missionCursorPagination.isLoading ? (
                    <div className="text-center py-12 text-slate-400 text-xs flex items-center justify-center gap-2">
                      <RefreshCw className="w-4 h-4 animate-spin text-blue-600" />
                      <span>Đang tải danh sách nhiệm vụ...</span>
                    </div>
                  ) : missionCursorPagination.items.length === 0 ? (
                    <div className="text-center py-12 text-slate-400 text-xs">
                      Hiện tại chưa có nhiệm vụ nào phù hợp. Bấm &quot;Tạo Nhiệm Vụ Mới&quot; để phát lệnh điều phối.
                    </div>
                  ) : (
                    missionCursorPagination.items.map((m) => (
                      <div key={m.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-mono font-bold text-xs text-blue-700">{m.id}</span>
                            <span className={`text-[11px] font-bold px-2 py-0.2 rounded-full ${m.priority === 'Cao' ? 'bg-rose-100 text-rose-800' : 'bg-slate-200 text-slate-700'
                              }`}>
                              Ưu Tiên: {m.priority}
                            </span>
                            <span className="text-xs font-mono text-slate-500">Gán cho: <strong>{m.assignedTo}</strong></span>
                          </div>
                          <div className="font-bold text-slate-900 text-xs">{m.title}</div>
                          <div className="text-xs text-slate-500 mt-0.5">Đích đến: <strong>{m.destination}</strong> • ETA: <strong>{m.eta}</strong></div>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handlePrioritizeMission(m.id)}
                            className="px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 font-bold text-xs border border-blue-200 cursor-pointer"
                          >
                            Đẩy Lên Ưu Tiên
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setMissionToCancel({
                                id: m.id,
                                title: m.title,
                                destination: m.destination,
                                priority: m.priority,
                                eta: m.eta,
                              })
                            }
                            className="px-3 py-1.5 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100 font-bold text-xs border border-rose-200 cursor-pointer"
                          >
                            Hủy Lệnh
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <CursorPagination
                  pageNumber={missionCursorPagination.pageNumber}
                  itemCount={missionCursorPagination.items.length}
                  hasMore={missionCursorPagination.hasMore}
                  canGoPrev={missionCursorPagination.canGoPrev}
                  isLoading={missionCursorPagination.isLoading}
                  pageSize={missionPageSize}
                  pageSizeOptions={[4, 6, 12, 24]}
                  onPrev={missionCursorPagination.goPrev}
                  onNext={missionCursorPagination.goNext}
                  onFirst={missionCursorPagination.goFirst}
                  onPageSizeChange={setMissionPageSize}
                  itemLabel="nhiệm vụ"
                  className="shrink-0"
                />
              </div>
              </div>
    </>
  );
};
