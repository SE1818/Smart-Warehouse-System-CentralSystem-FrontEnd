import React from 'react';
import { Activity, Clock, RefreshCw, TrendingUp, BarChart3, MapPin, Bot, Navigation, Battery } from 'lucide-react';
import type { AdminTechnicalController } from '@/application/technical/useAdminTechnicalController';

export const TechnicalAnalyticsTab: React.FC<{ ctrl: AdminTechnicalController }> = ({ ctrl }) => {
  const {
    setActiveSubTab,
    showToast,
    amrNodes,
    alerts,
    missions,
    missionStats,
    hourlyPoints,
    curvePathD,
    curveAreaD,
    avgCompletionDuration,
    robotUtilizationList,
    avgFleetUtilization,
    fleetTelemetrySummary,
    zoneCoverageList,
    loadData,
  } = ctrl;
  return (
    <>
              <div className="lg:h-[calc(100vh-88px)] min-h-[480px] flex flex-col gap-3">
                {/* Row 1: 4 Real-Data KPI Cards */}
                <div className="shrink-0 grid grid-cols-2 xl:grid-cols-4 gap-3">
                  <div className="bg-white border border-slate-200 rounded-2xl p-3 shadow-sm flex items-start justify-between gap-2.5">
                    <div className="space-y-0.5 min-w-0">
                      <span className="text-[11px] font-bold text-slate-500 uppercase font-mono block truncate">Tổng Nhiệm Vụ Hôm Nay</span>
                      <div className="text-xl sm:text-2xl font-black font-mono text-slate-900 tabular-nums">
                        {missionStats?.totalToday ?? missions.length}
                      </div>
                      <p className="text-xs text-slate-600 font-medium tabular-nums truncate">
                        Hoàn tất: <strong className="text-emerald-600">{missionStats?.completed ?? 0}</strong> • Chạy: <strong className="text-blue-600">{missionStats?.active ?? missions.filter((m) => m.status === 'running').length}</strong>
                      </p>
                    </div>
                    <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 border border-blue-100 flex items-center justify-center shrink-0">
                      <Navigation className="w-4 h-4" />
                    </div>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-2xl p-3 shadow-sm flex items-start justify-between gap-2.5">
                    <div className="space-y-0.5 min-w-0">
                      <span className="text-[11px] font-bold text-slate-500 uppercase font-mono block truncate">Thời Gian Hoàn Thành TB</span>
                      <div className="text-xl sm:text-2xl font-black font-mono text-cyan-700 tabular-nums">
                        {avgCompletionDuration}
                      </div>
                      <p className="text-xs text-slate-600 font-medium tabular-nums truncate">
                        Lỗi: <strong className="text-rose-600">{missionStats?.failed ?? 0}</strong> • Hủy: <strong>{missionStats?.cancelled ?? 0}</strong>
                      </p>
                    </div>
                    <div className="w-9 h-9 rounded-xl bg-cyan-50 text-cyan-600 border border-cyan-100 flex items-center justify-center shrink-0">
                      <Clock className="w-4 h-4" />
                    </div>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-2xl p-3 shadow-sm flex items-start justify-between gap-2.5">
                    <div className="space-y-0.5 min-w-0">
                      <span className="text-[11px] font-bold text-slate-500 uppercase font-mono block truncate">Hiệu Suất Khai Thác TB</span>
                      <div className="text-xl sm:text-2xl font-black font-mono text-blue-700 tabular-nums">
                        {amrNodes.length > 0 ? `${avgFleetUtilization}%` : '0%'}
                      </div>
                      <p className="text-xs text-slate-600 font-medium tabular-nums truncate">
                        <strong className="text-blue-700">{fleetTelemetrySummary.movingOrActive}</strong>/{fleetTelemetrySummary.total} AMR hoạt động
                      </p>
                    </div>
                    <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100 flex items-center justify-center shrink-0">
                      <BarChart3 className="w-4 h-4" />
                    </div>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-2xl p-3 shadow-sm flex items-start justify-between gap-2.5">
                    <div className="space-y-0.5 min-w-0">
                      <span className="text-[11px] font-bold text-slate-500 uppercase font-mono block truncate">Pin Li-ion 18650 4S Trung Bình</span>
                      <div className={`text-xl sm:text-2xl font-black font-mono tabular-nums ${fleetTelemetrySummary.avgBattery !== null && fleetTelemetrySummary.avgBattery < 30 ? 'text-rose-600' : fleetTelemetrySummary.avgBattery !== null ? 'text-emerald-600' : 'text-slate-400'}`}>
                        {fleetTelemetrySummary.avgBattery !== null ? `${fleetTelemetrySummary.avgBattery}%` : '—'}
                      </div>
                      <p className="text-xs text-slate-600 font-medium tabular-nums truncate">
                        Pin &lt;30%: <strong className={fleetTelemetrySummary.lowBattery > 0 ? 'text-rose-600' : 'text-slate-800'}>{fleetTelemetrySummary.lowBattery}</strong> • Cảnh báo: <strong>{alerts.length}</strong>
                      </p>
                    </div>
                    <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100 flex items-center justify-center shrink-0">
                      <Battery className="w-4 h-4" />
                    </div>
                  </div>
                </div>

                {/* Row 2: Compact 2-Col Bento Grid */}
                <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3.5">
                  {/* Left 7 cols: 24h Chart + AMR Utilization Table */}
                  <div className="lg:col-span-7 flex flex-col gap-3 min-h-0">
                    <div className="shrink-0 bg-white border border-slate-200 rounded-2xl p-3.5 shadow-sm flex flex-col gap-2">
                      <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                        <div>
                          <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                            <TrendingUp className="w-4 h-4 text-blue-600" />
                            <span>Nhịp Độ Hoàn Thành Nhiệm Vụ (24 Giờ)</span>
                          </h3>
                          <p className="text-xs text-slate-500">Tổng hợp thống kê nhiệm vụ theo ca phục vụ.</p>
                        </div>
                        <span className="text-xs font-mono font-bold text-cyan-700 bg-cyan-50 px-2.5 py-0.5 rounded-lg border border-cyan-200">
                          {avgCompletionDuration}
                        </span>
                      </div>

                      <div className="h-28 w-full flex items-center justify-center">
                        <svg className="w-full h-full" viewBox="0 0 500 140" fill="none">
                          <defs>
                            <linearGradient id="analyticsTimeGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor="#0062FF" stopOpacity="0.28" />
                              <stop offset="100%" stopColor="#0062FF" stopOpacity="0" />
                            </linearGradient>
                          </defs>
                          <line x1="40" y1="25" x2="480" y2="25" stroke="#E2E8F0" strokeDasharray="3,3" />
                          <line x1="40" y1="65" x2="480" y2="65" stroke="#E2E8F0" strokeDasharray="3,3" />
                          <line x1="40" y1="105" x2="480" y2="105" stroke="#E2E8F0" strokeDasharray="3,3" />
                          <text x="10" y="29" fill="#94A3B8" fontSize="9" fontFamily="monospace">
                            {Math.max(1, missionStats?.completed ?? 1)} đơn
                          </text>
                          <text x="10" y="69" fill="#94A3B8" fontSize="9" fontFamily="monospace">
                            {Math.max(1, Math.round((missionStats?.completed ?? 1) / 2))} đơn
                          </text>
                          <text x="10" y="109" fill="#94A3B8" fontSize="9" fontFamily="monospace">0</text>
                          {curveAreaD && <path d={curveAreaD} fill="url(#analyticsTimeGrad)" />}
                          {curvePathD && <path d={curvePathD} fill="none" stroke="#0062FF" strokeWidth="2.5" />}
                          {hourlyPoints.map((pt, i) => (
                            <g
                              key={pt.label}
                              className="cursor-pointer"
                              onClick={() => showToast(`Khung giờ ${pt.label}: ${pt.count} đơn hoàn tất`, 'info')}
                            >
                              <circle
                                cx={pt.x}
                                cy={pt.y}
                                r={i % 2 === 0 ? 4.5 : 3.5}
                                fill="#0062FF"
                                stroke="#FFFFFF"
                                strokeWidth={2}
                              />
                            </g>
                          ))}
                          {hourlyPoints.map((pt) => (
                            <text key={pt.label} x={pt.x} y="134" fill="#64748B" fontSize="9" textAnchor="middle" fontFamily="monospace">
                              {pt.label}
                            </text>
                          ))}
                        </svg>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1.5 border-t border-slate-100 text-xs">
                        <div className="px-2.5 py-1.5 rounded-xl bg-emerald-50/70 border border-emerald-200/70 flex items-center justify-between">
                          <span className="text-[11px] font-bold text-emerald-700 uppercase font-mono">Hoàn thành</span>
                          <div className="text-xs font-black text-emerald-800 font-mono tabular-nums">{missionStats?.completed ?? 0}</div>
                        </div>
                        <div className="px-2.5 py-1.5 rounded-xl bg-blue-50/70 border border-blue-200/70 flex items-center justify-between">
                          <span className="text-[11px] font-bold text-blue-700 uppercase font-mono">Đang chạy</span>
                          <div className="text-xs font-black text-blue-800 font-mono tabular-nums">{missionStats?.active ?? missions.filter((m) => m.status === 'running').length}</div>
                        </div>
                        <div className="px-2.5 py-1.5 rounded-xl bg-amber-50/70 border border-amber-200/70 flex items-center justify-between">
                          <span className="text-[11px] font-bold text-amber-700 uppercase font-mono">Hàng đợi</span>
                          <div className="text-xs font-black text-amber-800 font-mono tabular-nums">{missions.filter((m) => m.status === 'queued').length}</div>
                        </div>
                        <div className="px-2.5 py-1.5 rounded-xl bg-rose-50/70 border border-rose-200/70 flex items-center justify-between">
                          <span className="text-[11px] font-bold text-rose-700 uppercase font-mono">Lỗi / Hủy</span>
                          <div className="text-xs font-black text-rose-800 font-mono tabular-nums">{(missionStats?.failed ?? 0) + (missionStats?.cancelled ?? 0)}</div>
                        </div>
                      </div>
                    </div>

                    <div className="flex-1 min-h-0 bg-white border border-slate-200 rounded-2xl p-3.5 shadow-sm flex flex-col gap-2">
                      <div className="shrink-0 flex items-center justify-between pb-2 border-b border-slate-100">
                        <div>
                          <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                            <Bot className="w-4 h-4 text-blue-600" />
                            <span>Chi Tiết Hiệu Suất &amp; Tải Nhiệm Vụ Từng AMR</span>
                          </h3>
                          <p className="text-xs text-slate-500">Hiệu suất vận hành ước tính theo số nhiệm vụ và trạng thái telemetry thực tế.</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            loadData();
                            showToast('Đang làm mới số liệu hiệu suất đội AMR...', 'info');
                          }}
                          className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1 cursor-pointer shrink-0"
                        >
                          <RefreshCw className="w-3 h-3" />
                          <span>Làm mới</span>
                        </button>
                      </div>

                      {robotUtilizationList.length === 0 ? (
                        <div className="flex-1 flex items-center justify-center py-6 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl bg-slate-50/50">
                          Chưa có dữ liệu hiệu suất từng robot AMR.
                        </div>
                      ) : (
                        <div className="flex-1 min-h-0 overflow-auto">
                          <table className="w-full text-left text-xs">
                            <thead className="sticky top-0 bg-white z-10">
                              <tr className="border-b border-slate-200 text-slate-400 font-mono uppercase text-[11px]">
                                <th className="py-1.5 px-2">Robot AMR</th>
                                <th className="py-1.5 px-2">Trạng thái</th>
                                <th className="py-1.5 px-2">Pin</th>
                                <th className="py-1.5 px-2">Hiệu suất</th>
                                <th className="py-1.5 px-2">Nhiệm vụ / Tốc độ</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {robotUtilizationList.map((r) => (
                                <tr key={r.id} className="hover:bg-slate-50/80 transition-colors">
                                  <td className="py-1.5 px-2 font-mono font-bold text-blue-700 whitespace-nowrap">
                                    {r.id} <span className="text-slate-500 font-sans font-medium">({r.name})</span>
                                  </td>
                                  <td className="py-1.5 px-2 whitespace-nowrap">
                                    <span className={`px-2 py-0.5 rounded-full font-mono text-[11px] font-bold ${
                                      r.status === 'Moving' || r.status === 'Active'
                                        ? 'bg-blue-100 text-blue-800'
                                        : r.status === 'SwappingBattery'
                                        ? 'bg-indigo-100 text-indigo-800'
                                        : r.status === 'Maintenance'
                                        ? 'bg-amber-100 text-amber-800'
                                        : 'bg-slate-100 text-slate-700'
                                    }`}>
                                      {r.status}
                                    </span>
                                  </td>
                                  <td className="py-1.5 px-2 font-mono font-bold tabular-nums whitespace-nowrap">
                                    <span className={r.battery < 20 ? 'text-rose-600' : 'text-emerald-600'}>{r.battery}%</span>
                                  </td>
                                  <td className="py-1.5 px-2 whitespace-nowrap">
                                    <div className="flex items-center gap-2">
                                      <div className="w-16 h-1.5 rounded-full bg-slate-200 overflow-hidden">
                                        <div className="h-full rounded-full bg-blue-600" style={{ width: `${r.utilization}%` }} />
                                      </div>
                                      <span className="font-mono font-bold text-slate-700 tabular-nums">{r.utilization}%</span>
                                    </div>
                                  </td>
                                  <td className="py-1.5 px-2 text-slate-600 max-w-[180px] truncate" title={r.mission}>
                                    {r.mission} <span className="font-mono text-xs text-slate-400">• {r.speed}</span>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Right 5 cols: Fleet Status & Battery + Zone Station Coverage */}
                  <div className="lg:col-span-5 flex flex-col gap-3 min-h-0">
                    <div className="shrink-0 bg-white border border-slate-200 rounded-2xl p-3.5 shadow-sm flex flex-col gap-2.5">
                      <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                        <div>
                          <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                            <Activity className="w-4 h-4 text-emerald-600" />
                            <span>Phân Bổ Trạng Thái &amp; Pin Đội Xe</span>
                          </h3>
                          <p className="text-xs text-slate-500">Tình trạng vận hành và dung lượng pin Li-ion 18650 4S hiện thời.</p>
                        </div>
                        <span className="text-xs font-mono font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-lg border border-slate-200 tabular-nums shrink-0">
                          {fleetTelemetrySummary.total} Robot
                        </span>
                      </div>

                      <div className="space-y-1.5 text-xs">
                        {[
                          { label: 'Đang chạy / Giao món', count: fleetTelemetrySummary.movingOrActive, bar: 'bg-blue-600', text: 'text-blue-700' },
                          { label: 'Sẵn sàng tại bếp (Idle)', count: fleetTelemetrySummary.idle, bar: 'bg-emerald-500', text: 'text-emerald-700' },
                          { label: 'Đang thay pin (ST_BATTERY_RACK)', count: fleetTelemetrySummary.swapping, bar: 'bg-indigo-500', text: 'text-indigo-700' },
                          { label: 'Bảo trì kỹ thuật (Mở phanh)', count: fleetTelemetrySummary.maintenance, bar: 'bg-amber-500', text: 'text-amber-700' },
                          { label: 'Cảnh báo / Lỗi', count: fleetTelemetrySummary.alertState, bar: 'bg-rose-500', text: 'text-rose-700' },
                        ].map((row) => {
                          const pct = fleetTelemetrySummary.total > 0 ? Math.round((row.count / fleetTelemetrySummary.total) * 100) : 0;
                          return (
                            <div key={row.label} className="space-y-0.5">
                              <div className="flex items-center justify-between">
                                <span className="font-semibold text-slate-700 truncate">{row.label}</span>
                                <span className={`font-mono font-bold tabular-nums shrink-0 ${row.text}`}>
                                  {row.count} ({pct}%)
                                </span>
                              </div>
                              <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                                <div className={`h-full rounded-full ${row.bar} transition-all duration-300`} style={{ width: `${pct}%` }} />
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <div className="pt-2 border-t border-slate-100 space-y-1.5">
                        <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-400">
                          Phân Tầng Mức Pin Li-ion 18650 4S
                        </span>
                        <div className="grid grid-cols-3 gap-2 text-xs">
                          <div className="p-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-center">
                            <div className="text-xs font-black text-emerald-700 font-mono tabular-nums">{fleetTelemetrySummary.highBattery}</div>
                            <div className="text-xs text-emerald-700 font-semibold">&ge; 50% Pin</div>
                          </div>
                          <div className="p-1.5 rounded-xl bg-amber-50 border border-amber-200 text-center">
                            <div className="text-xs font-black text-amber-700 font-mono tabular-nums">{fleetTelemetrySummary.midBattery}</div>
                            <div className="text-xs text-amber-700 font-semibold">20% – 49%</div>
                          </div>
                          <div className="p-1.5 rounded-xl bg-rose-50 border border-rose-200 text-center">
                            <div className="text-xs font-black text-rose-700 font-mono tabular-nums">{fleetTelemetrySummary.lowBattery}</div>
                            <div className="text-xs text-rose-700 font-semibold">&lt; 20% Cần Đổi</div>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex-1 min-h-0 bg-white border border-slate-200 rounded-2xl p-3.5 shadow-sm flex flex-col gap-2">
                      <div className="shrink-0 flex items-center justify-between pb-2 border-b border-slate-100">
                        <div>
                          <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                            <MapPin className="w-4 h-4 text-purple-600" />
                            <span>Độ Phủ Trạm Drop-off Theo Khu Vực</span>
                          </h3>
                          <p className="text-xs text-slate-500">Thống kê bàn ăn đã gán trạm dừng robot (F-09) theo khu vực.</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveSubTab('map-stations')}
                          className="px-2.5 py-1 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 text-xs font-bold cursor-pointer shrink-0"
                        >
                          Quản Lý Trạm
                        </button>
                      </div>

                      {zoneCoverageList.length === 0 ? (
                        <div className="flex-1 flex flex-col items-center justify-center py-6 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl bg-slate-50/50 space-y-2">
                          <p>Chưa có dữ liệu bàn ăn để thống kê độ phủ trạm.</p>
                          <button
                            type="button"
                            onClick={() => setActiveSubTab('map-stations')}
                            className="px-3 py-1.5 rounded-lg bg-blue-600 text-white font-bold text-xs cursor-pointer"
                          >
                            Mở Bản Đồ &amp; Trạm Dừng
                          </button>
                        </div>
                      ) : (
                        <div className="flex-1 min-h-0 overflow-y-auto space-y-2 pr-1">
                          {zoneCoverageList.map((z) => {
                            const stationPct = z.total > 0 ? Math.round((z.withStation / z.total) * 100) : 0;
                            return (
                              <div key={z.zone} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1 text-xs">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="font-bold text-slate-800 truncate">{z.zone}</span>
                                  <span className="font-mono text-xs font-bold text-purple-700 tabular-nums shrink-0">
                                    {z.withStation}/{z.total} Đã gán trạm ({stationPct}%)
                                  </span>
                                </div>
                                <div className="w-full h-1.5 rounded-full bg-slate-200 overflow-hidden">
                                  <div className="h-full rounded-full bg-purple-600 transition-all duration-300" style={{ width: `${stationPct}%` }} />
                                </div>
                                <div className="flex items-center justify-between text-xs text-slate-500">
                                  <span>Tổng số bàn: <strong className="text-slate-700">{z.total}</strong></span>
                                  <span>Đang phục vụ / có khách: <strong className="text-blue-600">{z.busy}</strong></span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
    </>
  );
};
