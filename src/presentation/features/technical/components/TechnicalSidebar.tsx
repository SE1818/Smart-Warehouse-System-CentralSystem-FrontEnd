import React from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Zap, BarChart3, X, LogOut, Store, ChevronLeft, ChevronRight, MapPin, Database, Bot, Navigation, Terminal, Settings, LayoutGrid, FileText } from 'lucide-react';
import type { AdminTechnicalController } from '@/application/technical/useAdminTechnicalController';

export const TechnicalSidebar: React.FC<{ ctrl: AdminTechnicalController }> = ({ ctrl }) => {
  const {
    activeSubTab,
    setActiveSubTab,
    isSidebarCollapsed,
    toggleSidebarCollapse,
    isMobileMenuOpen,
    setIsMobileMenuOpen,
    emergencyStop,
    currentUser,
    tenantSlug,
    amrNodes,
    missions,
    cleanTechName,
    cleanTechEmail,
    techInitials,
    handleTechLogout,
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



  const renderTechSidebarContent = (collapsed: boolean) => (
    <div className="flex flex-col h-full bg-white text-slate-700 select-none overflow-hidden">
      {/* Brand Header */}
      <div className="h-14 px-3.5 flex items-center justify-between border-b border-slate-200/80 bg-gradient-to-r from-slate-50/80 via-white to-slate-50/40 shrink-0">
        <Link
          to="/technical"
          onClick={() => setIsMobileMenuOpen(false)}
          className={`flex items-center gap-3 transition-opacity ${collapsed ? 'justify-center w-full' : ''}`}
          title="Trang Điều Phối Kỹ Thuật AMR"
        >
          <div className="w-10 h-10 rounded-xl bg-white border border-slate-200/90 shadow-2xs p-1 flex items-center justify-center shrink-0">
            <img src="/brand/vora-icon.png" alt="VORA Emblem" className="w-full h-full object-contain" />
          </div>
          {!collapsed && (
            <div className="overflow-hidden">
              <div className="text-xs font-extrabold tracking-tight text-slate-900 flex items-center gap-1.5">
                <span className="font-display">VORA FMS</span>
              </div>
              <div className="text-xs text-slate-500 truncate mt-0.5 font-medium">
                Điều Phối Kỹ Thuật AMR
              </div>
            </div>
          )}
        </Link>

        <button
          type="button"
          onClick={() => setIsMobileMenuOpen(false)}
          className="lg:hidden p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 cursor-pointer"
          aria-label="Đóng thanh điều hướng"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Tenant & Telemetry Context Banner */}
      {!collapsed && (
        <div className="px-2.5 py-1.5 mx-2.5 mt-2 rounded-xl bg-slate-50/90 border border-slate-200/80 space-y-1.5 shrink-0 shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 overflow-hidden">
              <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center shrink-0 border border-blue-200/90 shadow-2xs">
                <Store className="w-4 h-4 text-blue-600" />
              </div>
              <div className="truncate">
                <span
                  className="text-xs font-extrabold text-slate-900 block truncate tracking-tight"
                  title={currentUser?.tenantName || tenantSlug || 'VORA Fleet'}
                >
                  {currentUser?.tenantName || (tenantSlug ? tenantSlug.toUpperCase() : 'VORA Fleet')}
                </span>
                <span className="text-xs text-slate-500 block truncate font-mono">
                  Quản Trị Kỹ Thuật
                </span>
              </div>
            </div>
          </div>

          {emergencyStop && (
            <div className="px-2.5 py-1.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
              <span className="truncate">CẢNH BÁO: ĐANG E-STOP</span>
            </div>
          )}
        </div>
      )}

      {/* Navigation Groups */}
      <div className="flex-1 overflow-y-auto py-2 px-2.5 space-y-2">
        {techNavGroups.map((group) => (
          <div key={group.groupTitle} className="space-y-0.5">
            {!collapsed && (
              <div className="px-2.5 pb-0.5 text-[11px] font-extrabold tracking-widest uppercase text-slate-400 font-mono">
                {group.groupTitle}
              </div>
            )}
            <div className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = activeSubTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveSubTab(item.id);
                      setIsMobileMenuOpen(false);
                    }}
                    className={`relative w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs font-medium transition-all duration-150 group cursor-pointer ${isActive
                        ? 'bg-gradient-to-r from-blue-50 via-blue-50/80 to-indigo-50/40 text-blue-700 font-bold border border-blue-200/80 shadow-2xs before:absolute before:left-0 before:top-1.5 before:bottom-1.5 before:w-1 before:rounded-r-full before:bg-blue-600'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80 border border-transparent'
                      } ${collapsed ? 'justify-center px-0' : ''}`}
                    title={collapsed ? item.label : undefined}
                  >
                    <div
                      className={`w-5 h-5 rounded-lg flex items-center justify-center shrink-0 transition-colors ${isActive
                          ? 'bg-blue-600 text-white shadow-2xs'
                          : 'bg-slate-100/80 text-slate-500 group-hover:bg-slate-200/70 group-hover:text-slate-700'
                        }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                    </div>
                    {!collapsed && (
                      <div className="flex-1 flex items-center justify-between overflow-hidden gap-1.5">
                        <span className="truncate">{item.label}</span>
                        {item.badge !== undefined && (
                          <span
                            className={`text-[11px] font-bold px-2 py-0.5 rounded-full border font-mono tabular-nums ${isActive
                                ? 'bg-blue-100 text-blue-700 border-blue-200'
                                : 'bg-slate-100 text-slate-600 border-slate-200'
                              }`}
                          >
                            {item.badge}
                          </span>
                        )}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Telemetry Card & Quick Switch */}
      {!collapsed && (
        <div className="p-2 mx-2.5 mb-2 rounded-xl bg-slate-50/90 border border-slate-200/90 text-xs text-slate-700 space-y-1.5 shrink-0 shadow-2xs">
          <div className="flex items-center justify-between font-bold text-slate-900">
            <span className="flex items-center gap-1.5 text-xs font-extrabold tracking-tight">
              <Zap className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <span>Tổng Quan Đội Xe</span>
            </span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <div className="px-2 py-1.5 rounded-lg bg-white border border-slate-200/80">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 font-mono">
                ĐỘI XE AMR
              </div>
              <div className="text-xs font-mono font-bold text-slate-800 truncate tabular-nums mt-0.5">
                {amrNodes.length} Robot
              </div>
            </div>
            <div className="px-2 py-1.5 rounded-lg bg-white border border-slate-200/80">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 font-mono">
                NHIỆM VỤ
              </div>
              <div className="text-xs font-mono font-bold text-blue-600 truncate tabular-nums mt-0.5">
                {missions.length} Lệnh
              </div>
            </div>
          </div>
          <Link
            to="/staff"
            onClick={() => setIsMobileMenuOpen(false)}
            className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200/80 text-xs font-bold transition-colors"
            title="Chuyển sang Giao diện Phục Vụ / KDS Bếp"
          >
            <span className="flex items-center gap-1.5">
              <Store className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Mở Giao Diện KDS Bếp</span>
            </span>
            <ChevronRight className="w-3.5 h-3.5 text-emerald-500" />
          </Link>
        </div>
      )}

      {/* User Footer */}
      <div className="px-2.5 py-2 border-t border-slate-200/80 bg-slate-50/60 flex items-center justify-between gap-2 shrink-0">
        <div className={`flex items-center gap-2.5 overflow-hidden ${collapsed ? 'justify-center w-full' : ''}`}>
          <div
            className="w-8 h-8 rounded-xl flex items-center justify-center font-extrabold text-xs shrink-0 shadow-2xs bg-gradient-to-br from-blue-50 to-indigo-100 border border-blue-200/90 text-blue-700 font-mono"
            title={cleanTechName}
          >
            {techInitials}
          </div>
          {!collapsed && (
            <div className="truncate">
              <div className="text-xs font-extrabold text-slate-900 truncate" title={cleanTechName}>
                {cleanTechName}
              </div>
              <div className="text-xs text-slate-500 truncate font-mono" title={cleanTechEmail}>
                {cleanTechEmail}
              </div>
            </div>
          )}
        </div>

        {!collapsed && (
          <Link
            to="/login"
            onClick={handleTechLogout}
            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer shrink-0"
            title="Đăng xuất khỏi hệ thống"
          >
            <LogOut className="w-4 h-4" />
          </Link>
        )}
      </div>

      {/* Desktop Collapse / Expand Rail Button */}
      <div className="hidden lg:block px-2.5 py-1 border-t border-slate-200/80 bg-slate-50/30 shrink-0">
        <button
          type="button"
          onClick={toggleSidebarCollapse}
          className="w-full flex items-center justify-center gap-1.5 py-1 text-xs text-slate-500 hover:text-slate-800 rounded-lg hover:bg-slate-100 transition-colors font-semibold cursor-pointer"
          title={collapsed ? 'Mở rộng thanh điều hướng' : 'Thu gọn thanh điều hướng'}
        >
          {collapsed ? (
            <ChevronRight className="w-4 h-4" />
          ) : (
            <>
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Thu gọn menu</span>
            </>
          )}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed App Shell Sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 h-full transition-all duration-200 border-r border-slate-200/80 bg-white z-30 ${isSidebarCollapsed ? 'w-20' : 'w-[248px]'
          }`}
      >
        {renderTechSidebarContent(isSidebarCollapsed)}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {isMobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity"
            onClick={() => setIsMobileMenuOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] h-full shadow-2xl z-10 bg-white">
            {renderTechSidebarContent(false)}
          </div>
        </div>
      )}
    </>
  );
};
