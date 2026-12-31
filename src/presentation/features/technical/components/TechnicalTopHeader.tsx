import React from 'react';
import { AlertTriangle, Play, RefreshCw, ShieldAlert, Menu } from 'lucide-react';
import type { AdminTechnicalController } from '@/application/technical/useAdminTechnicalController';

export const TechnicalTopHeader: React.FC<{ ctrl: AdminTechnicalController }> = ({ ctrl }) => {
  const {
    activeSubTab,
    setIsMobileMenuOpen,
    isSimulationRunning,
    setIsSimulationRunning,
    emergencyStop,
    eStopState,
    handleEmergencyStop,
    handleResetEmergencyStop,
    amrNodes,
    showToast,
    currentUser,
    tenantSlug,
    loadData,
  } = ctrl;

  const hasEmergencyStoppedRobot =
    emergencyStop ||
    eStopState?.phase === 'robot_acked' ||
    (Array.isArray(amrNodes) && amrNodes.some((n) => n.emergencyStopped || n.motionLocked));
  const isResetAction = eStopState?.action === 'reset';

  const tabLabels: Record<typeof activeSubTab, string> = {
    dashboard: 'Tổng quan kỹ thuật',
    'map-stations': 'Bản đồ & trạm dừng',
    robots: 'Đội xe robot AMR',
    missions: 'Hàng đợi nhiệm vụ',
    monitor: 'Giám sát & nhật ký AMR',
    'edge-logs': 'Nhật ký robot tại trạm',
    'sqlite-sync': 'SQLite & đồng bộ quán',
    analytics: 'Hiệu suất & báo cáo',
    settings: 'Cấu hình điều hướng',
  };

  const activeTechTabLabel = tabLabels[activeSubTab] || 'Tổng quan kỹ thuật';
  const tenantDisplay = currentUser?.tenantName || (tenantSlug ? tenantSlug.toUpperCase() : 'VORA Fleet');

  return (
    <>
      {/* Top Header */}
      <header className="shrink-0 z-20 h-14 bg-white border-b border-slate-200 flex items-center justify-between px-4 sm:px-5 gap-3">
        {/* Left: Mobile Trigger & Flat Breadcrumb */}
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(true)}
            className="lg:hidden p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
            aria-label="Mở menu điều hướng"
          >
            <Menu className="w-5 h-5" />
          </button>

          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs min-w-0">
            <span className="hidden sm:inline font-mono font-medium text-slate-500 truncate max-w-[180px]">
              {tenantDisplay}
            </span>
            <span className="hidden sm:inline text-slate-300 shrink-0">/</span>
            <span className="font-semibold text-[13px] text-slate-900 truncate">
              {activeTechTabLabel}
            </span>
          </nav>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              loadData();
              showToast('Đang làm mới dữ liệu từ máy chủ...', 'info');
            }}
            className="h-8 px-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors cursor-pointer inline-flex items-center gap-1.5"
            title="Làm mới toàn bộ dữ liệu"
          >
            <RefreshCw className="w-3.5 h-3.5 text-slate-500" />
            <span className="hidden md:inline">Làm mới</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setIsSimulationRunning((prev) => !prev);
              showToast(
                isSimulationRunning
                  ? 'Đã tạm dừng mô phỏng chuyển động robot.'
                  : 'Đã tiếp tục mô phỏng robot.',
                'info'
              );
            }}
            className={`hidden xl:inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
              isSimulationRunning
                ? 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                : 'bg-amber-50 border-amber-300 text-amber-800 hover:bg-amber-100'
            }`}
            title="Tạm dừng hoặc chạy tiếp mô phỏng chuyển động AMR"
          >
            <span
              className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                isSimulationRunning ? 'bg-[#0062FF]' : 'bg-amber-600'
              }`}
            />
            <span>{isSimulationRunning ? 'Mô phỏng: Bật' : 'Mô phỏng: Dừng'}</span>
          </button>

          {typeof handleResetEmergencyStop === 'function' && hasEmergencyStoppedRobot && (
            <button
              type="button"
              disabled={eStopState?.phase === 'sending'}
              data-testid="reset-estop-btn"
              onClick={() => {
                void handleResetEmergencyStop(true);
              }}
              className={`h-8 px-3 rounded-lg text-xs font-semibold text-white inline-flex items-center gap-1.5 transition-colors bg-emerald-600 hover:bg-emerald-700 ${
                eStopState?.phase === 'sending' ? 'opacity-60 cursor-wait' : 'cursor-pointer'
              }`}
              title="Gửi lệnh RESET_EMERGENCY_STOP (resumeMission=true) để robot kiểm tra an toàn và tiếp tục"
            >
              <Play className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">
                {eStopState?.phase === 'sending' && isResetAction ? 'Đang mở khóa...' : 'Mở khóa & Tiếp tục'}
              </span>
              <span className="sm:hidden">Tiếp tục</span>
            </button>
          )}

          <button
            type="button"
            disabled={eStopState?.phase === 'sending'}
            onClick={() => {
              void handleEmergencyStop();
            }}
            className={`h-8 px-3 rounded-lg text-xs font-semibold text-white inline-flex items-center gap-1.5 transition-colors bg-rose-600 hover:bg-rose-700 ${
              eStopState?.phase === 'sending' ? 'opacity-60 cursor-wait' : 'cursor-pointer'
            }`}
            title="Gửi lệnh EMERGENCY_STOP (chỉ dừng khẩn cấp, không mở khóa/khôi phục)"
          >
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">
              {eStopState?.phase === 'sending' && !isResetAction ? 'Đang gửi E-Stop...' : 'E-Stop'}
            </span>
            <span className="sm:hidden">{eStopState?.phase === 'sending' && !isResetAction ? '...' : 'E-Stop'}</span>
          </button>
        </div>
      </header>

      {/* Distinct 3-state E-Stop feedback banner (API error / Requested awaiting robot ACK / Robot Command ACK) */}
      {eStopState?.phase === 'api_error' && (
        <div
          role="alert"
          data-testid="estop-status-api-error"
          className="bg-rose-50 border-b border-rose-300 px-5 py-2 text-rose-900 text-xs font-medium flex flex-wrap items-center justify-between gap-2 shrink-0"
        >
          <div className="flex items-center gap-2 min-w-0">
            <ShieldAlert className="w-4 h-4 text-rose-700 shrink-0" />
            <span>
              <strong>Lỗi API E-Stop</strong>
              {eStopState.httpStatus ? ` (HTTP ${eStopState.httpStatus})` : ''}: {eStopState.errorMessage || 'Yêu cầu thất bại.'}
            </span>
          </div>
          <span className="text-[11px] font-mono text-rose-700 shrink-0">
            Chưa gửi được lệnh • {eStopState.requestedAtUtc || ''}
          </span>
        </div>
      )}

      {eStopState?.phase === 'requested' && (
        <div
          role="status"
          data-testid="estop-status-requested"
          className="bg-amber-50 border-b border-amber-300 px-5 py-2 text-amber-950 text-xs font-medium flex flex-col gap-0.5 shrink-0"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0" />
              <span>
                <strong>
                  {isResetAction
                    ? 'Đã gửi lệnh RESET_EMERGENCY_STOP — Chờ xác nhận từ robot'
                    : 'Đã gửi yêu cầu E-Stop — Chờ xác nhận từ robot'}
                </strong>
                {eStopState.httpStatus ? ` (HTTP ${eStopState.httpStatus})` : ''}
                {eStopState.commandId ? ` • commandId: ${eStopState.commandId}` : ''}
                {eStopState.sessionId ? ` • sessionId: ${eStopState.sessionId}` : ''}
                {typeof eStopState.mqttPublished === 'boolean'
                  ? ` • MQTT publish: ${eStopState.mqttPublished ? 'OK (PUBACK)' : `FAILED (${eStopState.mqttPublishReason || 'error'})`}`
                  : ''}
              </span>
            </div>
            <span className="text-[11px] font-mono text-amber-800 shrink-0">
              {eStopState.requestedAtUtc || ''}
            </span>
          </div>
          <div className="text-[11px] text-amber-800 pl-6">
            Lưu ý: HTTP thành công, PUBACK hay trạng thái EmergencyStopped có sẵn đều chưa chứng minh robot đã thực hiện lệnh mới (đang chờ command/ack khớp commandId).
          </div>
        </div>
      )}

      {eStopState?.phase === 'robot_acked' && (
        <div
          role="status"
          data-testid="estop-status-acked"
          className="bg-emerald-50 border-b border-emerald-300 px-5 py-2 text-emerald-950 text-xs font-medium flex flex-wrap items-center justify-between gap-2 shrink-0"
        >
          <div className="flex items-center gap-2 min-w-0">
            <ShieldAlert className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>
              <strong>
                {isResetAction
                  ? 'Robot đã xác nhận RESET_EMERGENCY_STOP (command/ack accepted=true)'
                  : 'Robot đã xác nhận E-Stop (command/ack accepted=true)'}
              </strong>
              {eStopState.commandId ? ` • commandId: ${eStopState.commandId}` : ''}
              {eStopState.ackSessionId ? ` • sessionId: ${eStopState.ackSessionId}` : ''}
              {eStopState.ackCode ? ` • code: ${eStopState.ackCode}` : ''}
            </span>
          </div>
          <span className="text-[11px] font-mono text-emerald-800 shrink-0">
            {eStopState.ackTimestamp || ''}
          </span>
        </div>
      )}

      {eStopState?.phase === 'robot_rejected' && (
        <div
          role="alert"
          data-testid="estop-status-rejected"
          className="bg-rose-50 border-b border-rose-300 px-5 py-2 text-rose-950 text-xs font-medium flex flex-wrap items-center justify-between gap-2 shrink-0"
        >
          <div className="flex items-center gap-2 min-w-0">
            <ShieldAlert className="w-4 h-4 text-rose-700 shrink-0" />
            <span>
              <strong>Robot từ chối lệnh E-Stop (command/ack accepted=false)</strong>
              {eStopState.commandId ? ` • commandId: ${eStopState.commandId}` : ''}
              {eStopState.ackCode ? ` • code: ${eStopState.ackCode}` : ''}
            </span>
          </div>
          <span className="text-[11px] font-mono text-rose-800 shrink-0">
            {eStopState.ackTimestamp || ''}
          </span>
        </div>
      )}

      {emergencyStop && (!eStopState || eStopState.phase === 'idle') && (
        <div className="bg-rose-50 border-b border-rose-200 px-5 py-2 text-rose-800 text-xs font-medium flex items-center gap-2 shrink-0">
          <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />
          <span className="truncate">
            Trạng thái E-Stop đang bật trên giao diện (chưa có xác nhận command/ack mới từ robot).
          </span>
        </div>
      )}
    </>
  );
};
