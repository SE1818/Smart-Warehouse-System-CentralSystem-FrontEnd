import React from 'react';
import { AlertTriangle, Play, Pause, Zap, Wrench, KeyRound, MapPin, Database, Radio, Layers, Sliders } from 'lucide-react';
import type { AdminTechnicalController } from '@/application/technical/useAdminTechnicalController';

export const TechnicalSettingsTab: React.FC<{ ctrl: AdminTechnicalController }> = ({ ctrl }) => {
  const {
    setActiveSubTab,
    isSimulationRunning,
    setIsSimulationRunning,
    emergencyStop,
    setEmergencyStop,
    showToast,
    currentUser,
    tenantSlug,
    tables,
    amrNodes,
    alerts,
    missions,
    operationalConfig,
    opConfigLoading,
    opConfigSaving,
    opConfigError,
    setOpConfigError,
    opBatteryInput,
    setOpBatteryInput,
    opMaxSpeedInput,
    setOpMaxSpeedInput,
    opEstopTimeoutInput,
    setOpEstopTimeoutInput,
    loadOperationalConfig,
    handleResetOperationalConfigDefaults,
    handleSaveOperationalConfig,
    handleOpenMaintenanceModal,
  } = ctrl;
  return (
    <>
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start">
                {/* Left Column (7 cols): Navigation Parameters + Operational Controls */}
                <div className="lg:col-span-7 space-y-3.5">
                  <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
                      <div>
                        <h3 className="text-sm sm:text-base font-extrabold text-slate-900 flex items-center gap-2">
                          <Sliders className="w-4 h-4 text-blue-600" />
                          <span>Cấu Hình Vận Hành Cảm Biến &amp; Điều Hướng</span>
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Bộ tham số tiêu chuẩn cho điều hướng tự hành, ngưỡng an toàn lối hẹp và cơ chế bàn giao.
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/90 flex flex-col justify-between gap-1.5">
                        <div>
                          <span className="font-bold text-slate-800 block">Tần Số Quét Cảm Biến</span>
                          <span className="text-xs text-slate-500">Tần số thu nhận dữ liệu quét 360 độ</span>
                        </div>
                        <span className="self-start font-mono font-bold text-blue-700 bg-white px-2 py-0.5 rounded-lg border border-slate-200">
                          20 Hz (Chuẩn)
                        </span>
                      </div>

                      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/90 flex flex-col justify-between gap-1.5">
                        <div>
                          <span className="font-bold text-slate-800 block">Khoảng Cách An Toàn Phanh Dừng</span>
                          <span className="text-xs text-slate-500">Vùng đệm giảm tốc &amp; dừng tự động</span>
                        </div>
                        <span className="self-start font-mono font-bold text-blue-700 bg-white px-2 py-0.5 rounded-lg border border-slate-200">
                          0.45 m
                        </span>
                      </div>

                      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/90 flex flex-col justify-between gap-1.5">
                        <div>
                          <span className="font-bold text-slate-800 block">Ngưỡng Lối Đi Hẹp (Trạm Trung Chuyển)</span>
                          <span className="text-xs text-slate-500">Bàn có lối đi hẹp hơn ngưỡng sẽ gán trạm dừng F-09</span>
                        </div>
                        <span className="self-start font-mono font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-lg border border-amber-200">
                          &lt; 0.80 m (F-09)
                        </span>
                      </div>

                      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/90 flex flex-col justify-between gap-1.5">
                        <div>
                          <span className="font-bold text-slate-800 block">Chốt An Toàn Khi Đã Tới Bàn Cũ</span>
                          <span className="text-xs text-slate-500">Khóa động cơ khi nhận lệnh chuyển bàn tại điểm dừng</span>
                        </div>
                        <span className="self-start font-mono font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-lg border border-emerald-200">
                          Đang Bật
                        </span>
                      </div>

                      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/90 flex flex-col justify-between gap-1.5">
                        <div>
                          <span className="font-bold text-slate-800 block flex items-center gap-1.5">
                            <Layers className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                            <span>Cấu Hình Khay Giao Món Phần Cứng</span>
                          </span>
                          <span className="text-xs text-slate-500">Số tầng khay mở tiêu chuẩn trên thân robot</span>
                        </div>
                        <span className="self-start font-mono font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-lg border border-indigo-200">
                          2 tầng khay mở (Khay 1 &amp; Khay 2)
                        </span>
                      </div>

                      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/90 flex flex-col justify-between gap-1.5">
                        <div>
                          <span className="font-bold text-slate-800 block flex items-center gap-1.5">
                            <KeyRound className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                            <span>Khóa Bảo Trì An Toàn (LOTO)</span>
                          </span>
                          <span className="text-xs text-slate-500">Xác thực mã PIN cá nhân của Kỹ thuật viên hoặc Quản trị viên</span>
                        </div>
                        <span className="self-start font-mono font-bold text-slate-700 bg-white px-2 py-0.5 rounded-lg border border-slate-200">
                          Định danh chủ khóa • Ghi đè Admin có lý do
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Operational Controls Card */}
                  <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-3">
                    <div className="pb-2 border-b border-slate-100">
                      <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                        <Zap className="w-4 h-4 text-amber-500" />
                        <span>Điều Khiển Chế Độ Vận Hành &amp; Thao Tác Nhanh</span>
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Can thiệp trực tiếp trạng thái mô phỏng, dừng khẩn cấp E-Stop hoặc chuyển nhanh sang quản lý bản đồ và đồng bộ dữ liệu quán.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                      <button
                        type="button"
                        onClick={() => {
                          setIsSimulationRunning((prev) => !prev);
                          showToast(
                            isSimulationRunning ? 'Đã tạm dừng mô phỏng chuyển động robot.' : 'Đã tiếp tục mô phỏng robot.',
                            'info'
                          );
                        }}
                        className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-2.5 ${
                          isSimulationRunning
                            ? 'bg-blue-50/70 border-blue-200 hover:bg-blue-100/70 text-blue-900'
                            : 'bg-amber-50 border-amber-300 hover:bg-amber-100 text-amber-900'
                        }`}
                      >
                        <div>
                          <div className="font-bold">Mô Phỏng Chuyển Động AMR</div>
                          <div className="text-xs opacity-80">
                            {isSimulationRunning ? 'Đang chạy — bấm để tạm dừng' : 'Đang tạm dừng — bấm để bật lại'}
                          </div>
                        </div>
                        {isSimulationRunning ? <Pause className="w-4 h-4 shrink-0" /> : <Play className="w-4 h-4 shrink-0" />}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setEmergencyStop((prev) => !prev);
                          showToast(
                            emergencyStop
                              ? 'Khôi phục vận hành đội xe bình thường!'
                              : 'CẢNH BÁO: ĐÃ KÍCH HOẠT DỪNG KHẨN CẤP TOÀN BỘ AMR!',
                            emergencyStop ? 'success' : 'warning'
                          );
                        }}
                        className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-2.5 ${
                          emergencyStop
                            ? 'bg-emerald-600 border-emerald-500 hover:bg-emerald-700 text-white'
                            : 'bg-rose-50 border-rose-200 hover:bg-rose-100 text-rose-800'
                        }`}
                      >
                        <div>
                          <div className="font-bold">
                            {emergencyStop ? 'Khôi Phục Từ Trạng Thái E-Stop' : 'Kích Hoạt Dừng Khẩn Cấp (E-Stop)'}
                          </div>
                          <div className="text-xs opacity-85">
                            {emergencyStop ? 'Toàn đội xe đang khóa phanh dừng' : 'Phanh dừng ngay lập tức toàn bộ AMR'}
                          </div>
                        </div>
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                      </button>

                      <button
                        type="button"
                        onClick={() => setActiveSubTab('map-stations')}
                        className="p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-left transition-all cursor-pointer flex items-center justify-between gap-2.5"
                      >
                        <div>
                          <div className="font-bold text-slate-800">Nạp Bản Đồ &amp; Điểm Dừng</div>
                          <div className="text-xs text-slate-500">Quản lý trạm bếp, bàn ăn &amp; Trạm Thay Pin</div>
                        </div>
                        <MapPin className="w-4 h-4 text-purple-600 shrink-0" />
                      </button>

                      <button
                        type="button"
                        onClick={() => setActiveSubTab('sqlite-sync')}
                        className="p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-left transition-all cursor-pointer flex items-center justify-between gap-2.5"
                      >
                        <div>
                          <div className="font-bold text-slate-800">Kiểm Tra Lưu Trữ &amp; Đồng Bộ Quán</div>
                          <div className="text-xs text-slate-500">Đối chiếu dữ liệu trạm quán và hệ thống trung tâm</div>
                        </div>
                        <Database className="w-4 h-4 text-cyan-600 shrink-0" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Right Column (5 cols): Live Infrastructure Diagnostics + Quick Maintenance Access */}
                <div className="lg:col-span-5 space-y-3.5">
                  <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-3">
                    <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                      <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                        <Radio className="w-4 h-4 text-emerald-600" />
                        <span>Trạng Thái Kết Nối &amp; Thiết Bị</span>
                      </h3>
                    </div>

                    <div className="space-y-2 text-xs">
                      <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                        <div>
                          <span className="font-bold text-slate-800 block">Mạng Điều Hướng Nội Bộ Tại Quán</span>
                          <span className="text-xs text-slate-500">Kênh truyền tín hiệu điều khiển đội robot</span>
                        </div>
                        <span className="font-mono font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                          Sẵn sàng
                        </span>
                      </div>

                      <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                        <div>
                          <span className="font-bold text-slate-800 block">Chi Nhánh Đang Giám Sát</span>
                          <span className="text-xs text-slate-500">Cách ly dữ liệu đa thuê bao</span>
                        </div>
                        <span className="font-mono font-bold text-slate-800 bg-white px-2 py-0.5 rounded border border-slate-200 truncate max-w-[160px]">
                          {currentUser?.tenantName || (tenantSlug ? tenantSlug.toUpperCase() : 'VORA Fleet')}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                        <span className="text-[11px] font-mono text-slate-500 uppercase font-bold">Robot AMR</span>
                        <div className="text-lg font-black font-mono text-slate-900 tabular-nums">{amrNodes.length}</div>
                      </div>
                      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                        <span className="text-[11px] font-mono text-slate-500 uppercase font-bold">Bàn Phục Vụ</span>
                        <div className="text-lg font-black font-mono text-slate-900 tabular-nums">{tables.length}</div>
                      </div>
                      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                        <span className="text-[11px] font-mono text-slate-500 uppercase font-bold">Hàng Đợi Lệnh</span>
                        <div className="text-lg font-black font-mono text-blue-700 tabular-nums">{missions.length}</div>
                      </div>
                      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                        <span className="text-[11px] font-mono text-slate-500 uppercase font-bold">Cảnh Báo Mở</span>
                        <div className="text-lg font-black font-mono text-amber-700 tabular-nums">{alerts.length}</div>
                      </div>
                    </div>
                  </div>

                  {/* Quick Maintenance Mode Access */}
                  <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-2.5">
                    <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                      <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                        <Wrench className="w-4 h-4 text-amber-600" />
                        <span>Truy Cập Nhanh Bảo Trì (Mở Phanh)</span>
                      </h3>
                      <button
                        type="button"
                        onClick={() => setActiveSubTab('robots')}
                        className="text-xs font-bold text-blue-600 hover:underline cursor-pointer"
                      >
                        Xem tất cả ({amrNodes.length})
                      </button>
                    </div>

                    {amrNodes.length === 0 ? (
                      <div className="py-5 text-center text-xs text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                        Chưa có AMR nào để kích hoạt chế độ bảo trì.
                      </div>
                    ) : (
                      <div className="space-y-2 max-h-36 overflow-y-auto pr-1">
                        {amrNodes.slice(0, 6).map((robot) => (
                          <div
                            key={robot.id}
                            className="p-2 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-2 text-xs"
                          >
                            <div className="min-w-0">
                              <div className="font-mono font-bold text-slate-900 truncate">
                                {robot.id} <span className="text-slate-500 font-sans font-normal">({robot.name})</span>
                              </div>
                              <div className="text-xs text-slate-500 font-mono">
                                Pin: {robot.battery}% • {robot.status === 'Maintenance' ? 'ĐANG BẢO TRÌ' : robot.status.toUpperCase()}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleOpenMaintenanceModal(robot)}
                              className={`px-2.5 py-1 rounded-lg text-xs font-bold border shrink-0 cursor-pointer transition-colors ${
                                robot.status === 'Maintenance'
                                  ? 'bg-amber-100 text-amber-800 border-amber-300 hover:bg-amber-200'
                                  : 'bg-white text-slate-700 border-slate-200 hover:bg-amber-50 hover:text-amber-700 hover:border-amber-200'
                              }`}
                            >
                              {robot.status === 'Maintenance' ? 'Quản Lý' : 'Bảo Trì'}
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Full-width Card: Tham Số Vận Hành & An Toàn AMR (Figma node 51:2) */}
                {(() => {
                  const minBattery = operationalConfig?.minBatteryThresholdPercent ?? 15;
                  const maxBattery = operationalConfig?.maxBatteryThresholdPercent ?? 50;
                  const minSpeed = operationalConfig?.minSpeedMetersPerSecond ?? 0.2;
                  const maxSpeed = operationalConfig?.maxSpeedCapMetersPerSecond ?? 1.2;
                  const minEstop = operationalConfig?.minEstopTimeoutSeconds ?? 5;
                  const maxEstop = operationalConfig?.maxEstopTimeoutSeconds ?? 300;
                  const formattedUpdatedAt = operationalConfig?.updatedAtUtc
                    ? new Date(operationalConfig.updatedAtUtc).toLocaleString('vi-VN', {
                        hour: '2-digit',
                        minute: '2-digit',
                        day: '2-digit',
                        month: '2-digit',
                        year: 'numeric',
                      })
                    : null;

                  return (
                    <div className="lg:col-span-12 bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-sm space-y-3">
                      <div className="space-y-1">
                        <h3 className="text-sm sm:text-base font-bold text-slate-900">
                          Tham Số Vận Hành &amp; An Toàn AMR
                        </h3>
                        <p className="text-xs text-slate-600">
                          Kỹ thuật viên điều chỉnh trong giới hạn an toàn của thiết bị. Thay đổi áp dụng cho toàn bộ robot của quán.
                        </p>
                      </div>

                      <div className="space-y-2.5">
                        <div className="bg-slate-50 rounded-xl px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="min-w-0">
                            <span className="font-bold text-xs text-slate-700 block">
                              Ngưỡng Pin Cảnh Báo Thay Pin
                            </span>
                            <span className="text-xs text-slate-500">
                              Giới hạn an toàn: {minBattery}% – {maxBattery}%. Robot dưới ngưỡng sẽ báo thay pin.
                            </span>
                          </div>
                          <div className="bg-white border border-[#0062ff] rounded-lg px-2.5 py-1.5 flex items-center gap-1.5 self-start sm:self-auto shrink-0">
                            <input
                              type="number"
                              step="1"
                              min={minBattery}
                              max={maxBattery}
                              aria-label="Ngưỡng Pin Cảnh Báo Thay Pin"
                              value={opBatteryInput}
                              onChange={(e) => {
                                setOpBatteryInput(e.target.value);
                                if (opConfigError) setOpConfigError(null);
                              }}
                              disabled={opConfigLoading || opConfigSaving}
                              className="w-14 bg-transparent font-mono font-bold text-xs text-slate-900 focus:outline-none text-right tabular-nums"
                            />
                            <span className="text-xs text-slate-500 font-medium">%</span>
                          </div>
                        </div>

                        <div className="bg-slate-50 rounded-xl px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="min-w-0">
                            <span className="font-bold text-xs text-slate-700 block">
                              Tốc Độ Di Chuyển Tối Đa
                            </span>
                            <span className="text-xs text-slate-500">
                              Giới hạn an toàn: {minSpeed} – {maxSpeed} m/s, tùy độ rộng lối đi.
                            </span>
                          </div>
                          <div className="bg-white border border-[#0062ff] rounded-lg px-2.5 py-1.5 flex items-center gap-1.5 self-start sm:self-auto shrink-0">
                            <input
                              type="number"
                              step="0.1"
                              min={minSpeed}
                              max={maxSpeed}
                              aria-label="Tốc Độ Di Chuyển Tối Đa"
                              value={opMaxSpeedInput}
                              onChange={(e) => {
                                setOpMaxSpeedInput(e.target.value);
                                if (opConfigError) setOpConfigError(null);
                              }}
                              disabled={opConfigLoading || opConfigSaving}
                              className="w-14 bg-transparent font-mono font-bold text-xs text-slate-900 focus:outline-none text-right tabular-nums"
                            />
                            <span className="text-xs text-slate-500 font-medium">m/s</span>
                          </div>
                        </div>

                        <div className="bg-slate-50 rounded-xl px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="min-w-0">
                            <span className="font-bold text-xs text-slate-700 block">
                              Thời Gian Giữ Phanh Khẩn Cấp
                            </span>
                            <span className="text-xs text-slate-500">
                              Giới hạn an toàn: {minEstop} – {maxEstop} giây trước khi cho phép mở khóa.
                            </span>
                          </div>
                          <div className="bg-white border border-[#0062ff] rounded-lg px-2.5 py-1.5 flex items-center gap-1.5 self-start sm:self-auto shrink-0">
                            <input
                              type="number"
                              step="1"
                              min={minEstop}
                              max={maxEstop}
                              aria-label="Thời Gian Giữ Phanh Khẩn Cấp"
                              value={opEstopTimeoutInput}
                              onChange={(e) => {
                                setOpEstopTimeoutInput(e.target.value);
                                if (opConfigError) setOpConfigError(null);
                              }}
                              disabled={opConfigLoading || opConfigSaving}
                              className="w-14 bg-transparent font-mono font-bold text-xs text-slate-900 focus:outline-none text-right tabular-nums"
                            />
                            <span className="text-xs text-slate-500 font-medium">giây</span>
                          </div>
                        </div>
                      </div>

                      {opConfigError && (
                        <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center justify-between gap-2">
                          <span>{opConfigError}</span>
                          {!operationalConfig && (
                            <button
                              type="button"
                              onClick={loadOperationalConfig}
                              disabled={opConfigLoading}
                              className="px-2.5 py-1 rounded-lg bg-white border border-rose-300 text-rose-700 font-bold hover:bg-rose-100 cursor-pointer shrink-0"
                            >
                              Thử lại
                            </button>
                          )}
                        </div>
                      )}

                      <div className="pt-2.5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100">
                        <p className="text-xs text-slate-500">
                          {opConfigLoading
                            ? 'Đang tải cấu hình...'
                            : operationalConfig && formattedUpdatedAt
                            ? `Cập nhật gần nhất: ${formattedUpdatedAt}${
                                operationalConfig.updatedBy ? `, bởi ${operationalConfig.updatedBy}` : ''
                              }`
                            : 'Chưa đồng bộ được cấu hình từ Robot Service'}
                        </p>
                        <div className="flex items-center gap-2.5">
                          <button
                            type="button"
                            onClick={handleResetOperationalConfigDefaults}
                            disabled={opConfigLoading || opConfigSaving}
                            className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs px-3.5 py-2 rounded-[10px] transition-colors cursor-pointer disabled:opacity-50"
                          >
                            Khôi Phục Mặc Định
                          </button>
                          <button
                            type="button"
                            onClick={handleSaveOperationalConfig}
                            disabled={opConfigLoading || opConfigSaving}
                            className="bg-[#0062ff] hover:bg-[#0052cc] text-white font-bold text-xs px-3.5 py-2 rounded-[10px] transition-colors cursor-pointer disabled:opacity-50"
                          >
                            {opConfigSaving ? 'Đang lưu...' : 'Lưu Cấu Hình'}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>
    </>
  );
};
