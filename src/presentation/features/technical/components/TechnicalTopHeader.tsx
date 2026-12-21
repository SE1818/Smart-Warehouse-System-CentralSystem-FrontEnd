import React from 'react';
import { AlertTriangle, RefreshCw, ShieldAlert, Menu } from 'lucide-react';
import type { AdminTechnicalController } from '@/application/technical/useAdminTechnicalController';

export const TechnicalTopHeader: React.FC<{ ctrl: AdminTechnicalController }> = ({ ctrl }) => {
  const {
    activeSubTab,
    setIsMobileMenuOpen,
    isSimulationRunning,
    setIsSimulationRunning,
    emergencyStop,
    setEmergencyStop,
    showToast,
    currentUser,
    tenantSlug,
    loadData,
  } = ctrl;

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
            className={`h-8 px-3 rounded-lg text-xs font-semibold text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              emergencyStop
                ? 'bg-emerald-600 hover:bg-emerald-700'
                : 'bg-rose-600 hover:bg-rose-700'
            }`}
            title={emergencyStop ? 'Khôi phục vận hành' : 'Dừng khẩn cấp toàn bộ AMR'}
          >
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">
              {emergencyStop ? 'Khôi phục vận hành' : 'E-Stop'}
            </span>
            <span className="sm:hidden">{emergencyStop ? 'Khôi phục' : 'E-Stop'}</span>
          </button>
        </div>
      </header>

      {/* Emergency Stop Top Banner */}
      {emergencyStop && (
        <div className="bg-rose-50 border-b border-rose-200 px-5 py-2 text-rose-800 text-xs font-medium flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />
            <span className="truncate">
              Đang dừng khẩn cấp (E-Stop). Mọi robot AMR đã phanh dừng tại chỗ.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setEmergencyStop(false)}
            className="px-2.5 py-1 rounded-md bg-rose-600 text-white hover:bg-rose-700 text-xs cursor-pointer font-semibold shrink-0"
          >
            Khôi phục ngay
          </button>
        </div>
      )}
    </>
  );
};
