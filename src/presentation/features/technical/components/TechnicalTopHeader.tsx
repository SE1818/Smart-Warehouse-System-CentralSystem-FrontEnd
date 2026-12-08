import React from 'react';
import { AlertTriangle, RefreshCw, Play, Pause, ShieldAlert, BarChart3, ChevronRight, Menu, MapPin, Database, Bot, Navigation, Terminal, Settings, LayoutGrid, FileText } from 'lucide-react';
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
    amrNodes,
    missions,
    loadData,
  } = ctrl;
  type TechSubTab = typeof activeSubTab;
  const techNavGroups: {
    groupTitle: string;
    items: { id: TechSubTab; label: string; icon: React.ComponentType<{ className?: string }>; badge?: string }[];
  }[] = [
      {
        groupTitle: 'ĐIỀU PHỐI & BẢN ĐỒ',
        items: [
          { id: 'dashboard', label: 'Bảng Điều Khiển Tổng Quan', icon: LayoutGrid },
          { id: 'map-stations', label: 'Bản Đồ & Trạm Dừng', icon: MapPin },
          { id: 'robots', label: 'Đội Xe Robot AMR', icon: Bot, badge: String(amrNodes.length) },
          { id: 'missions', label: 'Hàng Đợi Nhiệm Vụ', icon: Navigation, badge: String(missions.length) },
        ],
      },
      {
        groupTitle: 'HẠ TẦNG & VẬN HÀNH',
        items: [
          { id: 'monitor', label: 'Giám Sát & Nhật Ký AMR', icon: Terminal },
          { id: 'edge-logs', label: 'Nhật Ký Robot Tại Trạm', icon: FileText },
          { id: 'sqlite-sync', label: 'Lưu Trữ & Đồng Bộ Quán', icon: Database },
          { id: 'analytics', label: 'Thống Kê Hiệu Suất', icon: BarChart3 },
          { id: 'settings', label: 'Cấu Hình Điều Hướng', icon: Settings },
        ],
      },
    ];

  const activeTechTabLabel =
    techNavGroups.flatMap((g) => g.items).find((i) => i.id === activeSubTab)?.label || 'Bảng Điều Khiển Tổng Quan';
  return (
    <>
        {/* Top Header */}
        <header className="shrink-0 z-20 h-14 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-2xs flex items-center justify-between px-4 sm:px-6 gap-3">
          {/* Left: Mobile Trigger & Breadcrumb */}
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
              aria-label="Mở menu điều hướng"
            >
              <Menu className="w-5 h-5" />
            </button>

            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 sm:gap-2 text-xs min-w-0">
              <span className="font-bold text-slate-800 hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200/70">
                <span className="w-2 h-2 rounded-full bg-blue-600 shrink-0" />
                <span>Điều Phối Đội Xe</span>
              </span>
              {tenantSlug && (
                <>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400 hidden md:inline shrink-0" />
                  <span className="hidden md:inline-flex text-xs font-mono font-bold px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200/80 truncate max-w-[160px]">
                    {currentUser?.tenantName || tenantSlug.toUpperCase()}
                  </span>
                </>
              )}
              <ChevronRight className="w-3.5 h-3.5 text-slate-400 hidden sm:inline shrink-0" />
              <span className="font-extrabold text-blue-700 bg-gradient-to-r from-blue-50 to-indigo-50/60 px-3 py-1 rounded-lg border border-blue-200/80 shadow-2xs truncate">
                {activeTechTabLabel}
              </span>
            </nav>
          </div>

          {/* Right Actions */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {/* Manual Refresh Button */}
            <button
              type="button"
              onClick={() => {
                loadData();
                showToast('Đang làm mới dữ liệu từ máy chủ...', 'info');
              }}
              className="p-2 sm:px-3 sm:py-2 rounded-xl border border-slate-200/90 bg-slate-50 hover:bg-blue-50 text-xs font-bold text-slate-700 hover:text-blue-700 hover:border-blue-200 transition-all shadow-2xs cursor-pointer flex items-center gap-1.5"
              title="Làm mới toàn bộ dữ liệu"
            >
              <RefreshCw className="w-3.5 h-3.5 text-blue-600" />
              <span className="hidden md:inline">Làm Mới</span>
            </button>

            {/* Simulation Toggle Button */}
            <button
              type="button"
              onClick={() => {
                setIsSimulationRunning((prev) => !prev);
                showToast(isSimulationRunning ? 'Đã tạm dừng mô phỏng chuyển động robot.' : 'Đã tiếp tục mô phỏng robot.', 'info');
              }}
              className={`hidden xl:flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer shadow-2xs ${isSimulationRunning
                  ? 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  : 'bg-amber-50 border-amber-300 text-amber-800'
                }`}
              title="Tạm dừng hoặc chạy tiếp mô phỏng chuyển động AMR"
            >
              {isSimulationRunning ? (
                <>
                  <Pause className="w-3.5 h-3.5 text-blue-600" />
                  <span>Mô Phỏng: Bật</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 text-amber-600" />
                  <span>Mô Phỏng: Dừng</span>
                </>
              )}
            </button>

            {/* Global E-Stop Button */}
            <button
              type="button"
              onClick={() => {
                setEmergencyStop((prev) => !prev);
                showToast(emergencyStop ? 'Khôi phục vận hành đội xe bình thường!' : 'CẢNH BÁO: ĐÃ KÍCH HOẠT DỪNG KHẨN CẤP TOÀN BỘ AMR!', emergencyStop ? 'success' : 'warning');
              }}
              className={`px-3 sm:px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition-all active:scale-[0.97] cursor-pointer ${emergencyStop
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm shadow-emerald-600/25'
                  : 'bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-700 hover:to-red-700 text-white shadow-sm shadow-rose-600/20 border border-rose-500/30'
                }`}
              title={emergencyStop ? 'Khôi phục vận hành' : 'Dừng khẩn cấp toàn bộ AMR'}
            >
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">
                {emergencyStop ? 'Khôi Phục Vận Hành' : 'Dừng Khẩn Cấp (E-Stop)'}
              </span>
              <span className="sm:hidden">{emergencyStop ? 'Khôi Phục' : 'E-Stop'}</span>
            </button>
          </div>
        </header>

        {/* EMERGENCY STOP TOP BANNER */}
        {emergencyStop && (
          <div className="bg-rose-50 border-b border-rose-300 px-6 py-2.5 text-rose-800 text-xs font-bold flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />
              <span>HỆ THỐNG ĐANG Ở TRẠNG THÁI DỪNG KHẨN CẤP (E-STOP). MỌI AMR ĐÃ PHANH DỪNG TẠI CHỖ.</span>
            </div>
            <button
              type="button"
              onClick={() => setEmergencyStop(false)}
              className="px-3 py-1 rounded bg-rose-600 text-white hover:bg-rose-700 text-xs cursor-pointer font-semibold"
            >
              Khôi Phục Ngay
            </button>
          </div>
        )}
    </>
  );
};
