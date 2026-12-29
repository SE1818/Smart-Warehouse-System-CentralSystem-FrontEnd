import React from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  BarChart3,
  X,
  LogOut,
  ChevronRight,
  PanelLeftClose,
  PanelLeftOpen,
  MapPin,
  Database,
  Bot,
  Navigation,
  Terminal,
  Settings,
  LayoutGrid,
  FileText,
} from 'lucide-react';
import type { AdminTechnicalController } from '@/application/technical/useAdminTechnicalController';
import { useRobotStore } from '@/application/robot/robotStore';

export const TechnicalSidebar: React.FC<{ ctrl: AdminTechnicalController }> = ({ ctrl }) => {
  const signalrStatus = useRobotStore((s) => s.status);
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
    items: {
      id: TechSubTab;
      label: string;
      icon: React.ComponentType<{ className?: string }>;
      badge?: string;
    }[];
  }[] = [
    {
      groupTitle: 'Điều phối & bản đồ',
      items: [
        { id: 'dashboard', label: 'Tổng quan', icon: LayoutGrid },
        { id: 'map-stations', label: 'Bản đồ & trạm dừng', icon: MapPin },
        { id: 'robots', label: 'Đội xe robot AMR', icon: Bot, badge: String(amrNodes.length) },
        { id: 'missions', label: 'Hàng đợi nhiệm vụ', icon: Navigation, badge: String(missions.length) },
      ],
    },
    {
      groupTitle: 'Hạ tầng & telemetry',
      items: [
        { id: 'monitor', label: 'Giám sát & nhật ký AMR', icon: Terminal },
        { id: 'edge-logs', label: 'Nhật ký robot tại trạm', icon: FileText },
        { id: 'sqlite-sync', label: 'SQLite & đồng bộ quán', icon: Database },
        { id: 'analytics', label: 'Hiệu suất & báo cáo', icon: BarChart3 },
        { id: 'settings', label: 'Cấu hình điều hướng', icon: Settings },
      ],
    },
  ];

  const renderTechSidebarContent = (collapsed: boolean) => (
    <div className="flex flex-col h-full bg-white text-slate-700 select-none overflow-hidden">
      {/* Brand Header */}
      <div
        className={`${
          collapsed
            ? 'py-2.5 px-2 flex flex-col items-center justify-center gap-2'
            : 'h-14 px-3.5 flex items-center justify-between gap-2'
        } border-b border-slate-200 shrink-0`}
      >
        <Link
          to="/technical"
          onClick={() => setIsMobileMenuOpen(false)}
          className={`flex items-center gap-2.5 min-w-0 ${collapsed ? 'justify-center' : ''}`}
          title="Trang điều phối kỹ thuật AMR"
        >
          <div className="w-8 h-8 rounded-lg bg-white border border-slate-200 p-1 flex items-center justify-center shrink-0">
            <img src="/brand/vora-icon.png" alt="VORA Emblem" className="w-full h-full object-contain" />
          </div>
          {!collapsed && (
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-sm font-semibold tracking-tight text-slate-900 truncate">
                VORA FMS
              </span>
              <span className="text-[10px] uppercase px-1.5 py-0.5 rounded-md font-mono font-medium bg-slate-100 text-slate-600 shrink-0">
                TECH
              </span>
            </div>
          )}
        </Link>

        <button
          type="button"
          onClick={toggleSidebarCollapse}
          className="hidden lg:inline-flex items-center justify-center w-7 h-7 rounded-lg border bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900 hover:border-slate-300 transition-colors cursor-pointer shrink-0"
          title={collapsed ? 'Mở rộng thanh điều hướng' : 'Thu gọn thanh điều hướng'}
          aria-label={collapsed ? 'Mở rộng thanh điều hướng' : 'Thu gọn thanh điều hướng'}
        >
          {collapsed ? <PanelLeftOpen className="w-3.5 h-3.5" /> : <PanelLeftClose className="w-3.5 h-3.5" />}
        </button>

        {!collapsed && (
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(false)}
            className="lg:hidden p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 cursor-pointer shrink-0"
            aria-label="Đóng thanh điều hướng"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Tenant Context Card */}
      {!collapsed && (
        <div className="px-3 py-2 mx-3 mt-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5 shrink-0">
          <div className="min-w-0">
            <span
              className="text-xs font-mono font-bold text-slate-900 block truncate"
              title={currentUser?.tenantName || tenantSlug || 'VORA Fleet'}
            >
              {currentUser?.tenantName || (tenantSlug ? tenantSlug.toUpperCase() : 'VORA Fleet')}
            </span>
            <div className="flex items-center gap-1.5 text-[11px] text-slate-500 font-medium mt-0.5">
              <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${signalrStatus === 'connected' ? 'bg-emerald-600' : signalrStatus === 'connecting' ? 'bg-amber-500' : 'bg-slate-400'}`} />
              <span className="truncate">
                {signalrStatus === 'connected' ? 'SignalR trực tuyến' : signalrStatus === 'connecting' ? 'SignalR đang kết nối...' : 'SignalR ngoại tuyến'}
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-slate-500 font-medium mt-0.5">
              <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${amrNodes.some((n) => n.isOnline) ? 'bg-emerald-600' : 'bg-slate-400'}`} />
              <span className="truncate">
                Robot MQTT: {amrNodes.some((n) => n.isOnline) ? `Online (${amrNodes.filter((n) => n.isOnline).length}/${amrNodes.length})` : `Offline (0/${amrNodes.length})`}
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] font-medium mt-0.5">
              <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${emergencyStop || amrNodes.some((n) => n.emergencyStopped || n.motionLocked) ? 'bg-rose-600' : 'bg-emerald-600'}`} />
              <span className={`truncate ${emergencyStop || amrNodes.some((n) => n.emergencyStopped || n.motionLocked) ? 'text-rose-700 font-semibold' : 'text-slate-500'}`}>
                An toàn: {emergencyStop || amrNodes.some((n) => n.emergencyStopped || n.motionLocked) ? 'Đang khóa E-Stop' : 'Mở khóa'}
              </span>
            </div>
          </div>

          {emergencyStop && (
            <div className="px-2 py-1 rounded-md bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-semibold flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
              <span className="truncate">Đang dừng khẩn cấp E-Stop</span>
            </div>
          )}
        </div>
      )}

      {/* Navigation Groups */}
      <div className="flex-1 overflow-y-auto py-3 px-3 space-y-3.5">
        {techNavGroups.map((group) => (
          <div key={group.groupTitle} className="space-y-0.5">
            {!collapsed && (
              <div className="px-2.5 pb-1 text-[11px] font-medium text-slate-500">
                {group.groupTitle}
              </div>
            )}
            <div className="space-y-0.5">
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
                    className={`w-full flex items-center gap-2.5 px-2.5 h-[34px] rounded-lg text-xs transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-slate-100 text-slate-900 font-semibold'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80 font-medium'
                    } ${collapsed ? 'justify-center px-0' : ''}`}
                    title={collapsed ? item.label : undefined}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? 'text-[#0062FF]' : 'text-slate-500'
                      }`}
                    />
                    {!collapsed && (
                      <div className="flex-1 flex items-center justify-between overflow-hidden gap-1.5">
                        <span className="truncate">{item.label}</span>
                        {item.badge !== undefined && (
                          <span className="text-[11px] font-mono text-slate-500 tabular-nums shrink-0">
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

      {/* Quick Switch to KDS */}
      {!collapsed && (
        <div className="px-3 pb-2.5 shrink-0">
          <Link
            to="/staff"
            onClick={() => setIsMobileMenuOpen(false)}
            className="w-full h-[34px] flex items-center justify-between px-3 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-800 border border-slate-200 text-xs font-medium transition-colors"
            title="Chuyển sang giao diện KDS bếp"
          >
            <span className="truncate">Mở giao diện KDS bếp</span>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          </Link>
        </div>
      )}

      {/* User Footer */}
      <div className="px-3 py-2.5 border-t border-slate-200 bg-white flex items-center justify-between gap-2 shrink-0">
        <div className={`flex items-center gap-2.5 overflow-hidden ${collapsed ? 'justify-center w-full' : ''}`}>
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center font-semibold text-xs shrink-0 bg-slate-200 text-slate-700"
            title={cleanTechName}
          >
            {techInitials}
          </div>
          {!collapsed && (
            <div className="truncate">
              <div className="text-xs font-semibold text-slate-900 truncate" title={cleanTechName}>
                {cleanTechName}
              </div>
              <div className="text-[11px] text-slate-500 truncate" title={cleanTechEmail}>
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
    </div>
  );

  return (
    <>
      <aside
        className={`hidden lg:flex flex-col shrink-0 h-full transition-all duration-200 border-r border-slate-200 bg-white z-30 ${
          isSidebarCollapsed ? 'w-20' : 'w-[248px]'
        }`}
      >
        {renderTechSidebarContent(isSidebarCollapsed)}
      </aside>

      {isMobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-slate-900/40 transition-opacity"
            onClick={() => setIsMobileMenuOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] h-full shadow-lg z-10 bg-white">
            {renderTechSidebarContent(false)}
          </div>
        </div>
      )}
    </>
  );
};
