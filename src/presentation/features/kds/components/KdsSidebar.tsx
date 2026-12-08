import React from "react";
import { Link } from "react-router-dom";
import { Store, LogOut, MapPin, ArrowRightLeft, Cpu, Plus, FileSpreadsheet, X, ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";
import type { StaffKdsController } from "@/application/kds/useStaffKdsController";

export const KdsSidebar: React.FC<{ ctrl: StaffKdsController }> = ({ ctrl }) => {
  const {
    storeName,
    viewMode,
    isSidebarCollapsed,
    toggleSidebarCollapse,
    isMobileMenuOpen,
    setIsMobileMenuOpen,
    setIsImportCsvModalOpen,
    setImportCsvFile,
    setImportResult,
    pendingOrders,
    isRefreshingKds,
    tableStatusFilter,
    handleOpenWorkflowRerouteModal,
    cleanKdsUserName,
    cleanKdsUserEmail,
    kdsUserInitials,
    handleKdsLogout,
    handleOpenQuickCreateTable,
    handleOpenQuickAssignStation,
    readyRobotsCount,
    waitingTablesCount,
    handleQuickRefreshKds,
    handleQuickFocusRobots,
    handleQuickFilterWaitingTables,
    handleQuickFocusPendingOrders,
  } = ctrl;
  const renderKdsSidebarContent = (collapsed: boolean) => (
    <div className="flex flex-col h-full bg-white text-slate-700 select-none overflow-hidden">
      {/* Brand Header */}
      <div className="h-16 px-4 flex items-center justify-between border-b border-slate-200/80 bg-gradient-to-r from-slate-50/80 via-white to-slate-50/40 shrink-0">
        <Link
          to="/staff"
          onClick={() => setIsMobileMenuOpen(false)}
          className={`flex items-center gap-3 transition-opacity ${
            collapsed ? "justify-center w-full" : ""
          }`}
          title="VORA Staff KDS"
        >
          <div className="w-10 h-10 rounded-xl bg-white border border-slate-200/90 shadow-2xs p-1 flex items-center justify-center shrink-0">
            <img
              src="/brand/vora-icon.png"
              alt="VORA Emblem"
              className="w-full h-full object-contain"
            />
          </div>
          {!collapsed && (
            <div className="overflow-hidden">
              <div className="text-xs font-extrabold tracking-tight text-slate-900 flex items-center gap-1.5">
                <span className="font-display">VORA KDS</span>
                <span className="text-[11px] uppercase px-1.5 py-0.5 rounded-md font-mono font-extrabold bg-blue-50 text-blue-700 border border-blue-200/90 tracking-wider">
                  STAFF WEB
                </span>
              </div>
              <div className="text-xs text-slate-500 truncate mt-0.5 font-medium">
                Hệ Thống Điều Phối Bếp &amp; AMR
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

      {/* Store Identity Card */}
      {!collapsed && (
        <div className="px-3 py-2.5 mx-3 mt-3 rounded-xl bg-slate-50/90 border border-slate-200/80 space-y-1.5 shrink-0 shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 overflow-hidden">
              <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center shrink-0 border border-emerald-200/90 shadow-2xs">
                <Store className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="truncate">
                <span
                  className="text-xs font-extrabold text-slate-900 block truncate tracking-tight"
                  title={storeName}
                >
                  {storeName}
                </span>
                <span className="text-xs text-slate-500 block truncate font-mono">
                  Bếp Trung Tâm
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Navigation Groups */}
      <div className="flex-1 overflow-y-auto py-3.5 px-3 space-y-4">
        {/* Group 1: Quick Table & Station Operations */}
        <div className="space-y-1">
          {!collapsed && (
            <div className="px-2.5 pb-1 text-[11px] font-extrabold tracking-widest uppercase text-slate-400 font-mono">
              THAO TÁC BÀN &amp; TRẠM NHANH
            </div>
          )}
          <div className="space-y-1">
            <button
              type="button"
              onClick={handleOpenQuickCreateTable}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-600 hover:text-blue-700 hover:bg-blue-50/70 border border-transparent hover:border-blue-200/70 transition-all group cursor-pointer ${
                collapsed ? "justify-center px-0" : ""
              }`}
              title="Thêm Bàn Ăn Mới"
            >
              <div className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0 bg-blue-50 text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                <Plus className="w-3.5 h-3.5 shrink-0" />
              </div>
              {!collapsed && <span className="truncate">Thêm Bàn Ăn Mới</span>}
            </button>

            <button
              type="button"
              onClick={handleOpenQuickAssignStation}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-600 hover:text-purple-700 hover:bg-purple-50/70 border border-transparent hover:border-purple-200/70 transition-all group cursor-pointer ${
                collapsed ? "justify-center px-0" : ""
              }`}
              title="Gán Trạm Dừng Robot"
            >
              <div className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0 bg-purple-50 text-purple-600 group-hover:bg-purple-600 group-hover:text-white transition-colors">
                <MapPin className="w-3.5 h-3.5 shrink-0" />
              </div>
              {!collapsed && <span className="truncate">Gán Trạm Dừng Robot</span>}
            </button>

            <button
              type="button"
              onClick={() => {
                handleOpenWorkflowRerouteModal();
                setIsMobileMenuOpen(false);
              }}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-600 hover:text-amber-700 hover:bg-amber-50/70 border border-transparent hover:border-amber-200/70 transition-all group cursor-pointer ${
                collapsed ? "justify-center px-0" : ""
              }`}
              title="Đổi Bàn Giao Món"
            >
              <div className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0 bg-amber-50 text-amber-600 group-hover:bg-amber-500 group-hover:text-white transition-colors">
                <ArrowRightLeft className="w-3.5 h-3.5 shrink-0" />
              </div>
              {!collapsed && <span className="truncate">Đổi Bàn Giao Món</span>}
            </button>

            <button
              type="button"
              onClick={() => {
                setImportResult(null);
                setImportCsvFile(null);
                setIsImportCsvModalOpen(true);
                setIsMobileMenuOpen(false);
              }}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-600 hover:text-emerald-700 hover:bg-emerald-50/70 border border-transparent hover:border-emerald-200/70 transition-all group cursor-pointer ${
                collapsed ? "justify-center px-0" : ""
              }`}
              title="Nhập Bàn Excel / CSV"
            >
              <div className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0 bg-emerald-50 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                <FileSpreadsheet className="w-3.5 h-3.5 shrink-0" />
              </div>
              {!collapsed && <span className="truncate">Nhập Bàn Excel / CSV</span>}
            </button>
          </div>
        </div>

        {/* Group 3: Switch Interface */}
        <div className="space-y-1">
          {!collapsed && (
            <div className="px-2.5 pb-1 text-[11px] font-extrabold tracking-widest uppercase text-slate-400 font-mono">
              CHUYỂN GIAO DIỆN
            </div>
          )}
          <Link
            to="/technical"
            onClick={() => setIsMobileMenuOpen(false)}
            className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-slate-600 hover:text-blue-700 hover:bg-blue-50/80 border border-transparent hover:border-blue-200/80 transition-all group ${
              collapsed ? "justify-center px-0" : ""
            }`}
            title="Quản Trị Kỹ Thuật AMR"
          >
            <div className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0 bg-slate-100 text-slate-600 group-hover:bg-blue-600 group-hover:text-white transition-colors">
              <Cpu className="w-3.5 h-3.5 shrink-0" />
            </div>
            {!collapsed && <span className="truncate">Quản Trị Kỹ Thuật AMR</span>}
          </Link>
        </div>
      </div>

      {/* Telemetry Status Card */}
      {!collapsed && (
        <div className="p-2.5 mx-2.5 mb-2 rounded-xl bg-slate-50/90 border border-slate-200/90 text-xs text-slate-700 space-y-2 shrink-0 shadow-2xs">
          <div className="flex items-center justify-between gap-1.5 font-bold text-slate-900">
            <span className="flex items-center gap-1.5 text-xs font-extrabold tracking-tight whitespace-nowrap">
              <span>Trạng Thái Bếp &amp; AMR</span>
            </span>
            <button
              type="button"
              onClick={handleQuickRefreshKds}
              disabled={isRefreshingKds}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white hover:bg-blue-50 text-blue-700 border border-blue-200 text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-60 shrink-0 whitespace-nowrap"
              title="Làm mới trạng thái bếp, bàn và đội robot"
            >
              <RefreshCw className={`w-3 h-3 ${isRefreshingKds ? "animate-spin" : ""}`} />
              <span>Làm mới</span>
            </button>
          </div>
          <div className="grid grid-cols-3 gap-1">
            <button
              type="button"
              onClick={handleQuickFocusRobots}
              className="px-1.5 py-1.5 rounded-lg bg-white border border-emerald-200 hover:border-emerald-400 hover:bg-emerald-50/40 text-left transition-all cursor-pointer group"
              title="Chuyển nhanh tới danh sách chọn robot"
            >
              <div className="flex items-center justify-between text-[10.5px] font-bold uppercase tracking-tight text-slate-600 font-mono whitespace-nowrap">
                <span>ROBOT</span>
                <span className="text-emerald-600 group-hover:translate-x-0.5 transition-transform">›</span>
              </div>
              <div className="text-xs font-mono font-extrabold text-emerald-700 truncate tabular-nums mt-0.5 whitespace-nowrap">
                {readyRobotsCount} Sẵn
              </div>
            </button>
            <button
              type="button"
              onClick={handleQuickFilterWaitingTables}
              aria-pressed={viewMode === "grid" && tableStatusFilter === "waiting"}
              className={`px-1.5 py-1.5 rounded-lg bg-white border text-left transition-all cursor-pointer group ${
                viewMode === "grid" && tableStatusFilter === "waiting"
                  ? "border-amber-500 ring-2 ring-amber-300/60 bg-amber-50/60"
                  : "border-amber-200 hover:border-amber-400 hover:bg-amber-50/40"
              }`}
              title="Lọc nhanh các bàn đang chờ ra món"
            >
              <div className="flex items-center justify-between text-[10.5px] font-bold uppercase tracking-tight text-slate-600 font-mono whitespace-nowrap">
                <span>CHỜ MÓN</span>
                <span className="text-amber-600 group-hover:translate-x-0.5 transition-transform">›</span>
              </div>
              <div className="text-xs font-mono font-extrabold text-amber-700 truncate tabular-nums mt-0.5 whitespace-nowrap">
                {waitingTablesCount} Bàn
              </div>
            </button>
            <button
              type="button"
              onClick={handleQuickFocusPendingOrders}
              className="px-1.5 py-1.5 rounded-lg bg-white border border-blue-200 hover:border-blue-400 hover:bg-blue-50/40 text-left transition-all cursor-pointer group"
              title="Làm mới và nạp nhanh đơn bếp chờ ra món"
            >
              <div className="flex items-center justify-between text-[10.5px] font-bold uppercase tracking-tight text-slate-600 font-mono whitespace-nowrap">
                <span>ĐƠN BẾP</span>
                <span className="text-blue-600 group-hover:translate-x-0.5 transition-transform">›</span>
              </div>
              <div className="text-xs font-mono font-extrabold text-blue-700 truncate tabular-nums mt-0.5 whitespace-nowrap">
                {pendingOrders.length} Đơn
              </div>
            </button>
          </div>
        </div>
      )}

      {/* User Footer */}
      <div className="px-3 py-2.5 border-t border-slate-200/80 bg-slate-50/60 flex items-center justify-between gap-2 shrink-0">
        <div className={`flex items-center gap-2.5 overflow-hidden ${collapsed ? "justify-center w-full" : ""}`}>
          <div
            className="w-8 h-8 rounded-xl flex items-center justify-center font-extrabold text-xs shrink-0 shadow-2xs bg-gradient-to-br from-blue-50 to-indigo-100 border border-blue-200/90 text-blue-700 font-mono"
            title={cleanKdsUserName}
          >
            {kdsUserInitials}
          </div>
          {!collapsed && (
            <div className="truncate">
              <div className="text-xs font-extrabold text-slate-900 truncate" title={cleanKdsUserName}>
                {cleanKdsUserName}
              </div>
              <div className="text-xs text-slate-500 truncate font-mono" title={cleanKdsUserEmail}>
                {cleanKdsUserEmail}
              </div>
            </div>
          )}
        </div>

        {!collapsed && (
          <Link
            to="/login"
            onClick={handleKdsLogout}
            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer shrink-0"
            title="Đăng xuất khỏi hệ thống"
          >
            <LogOut className="w-4 h-4" />
          </Link>
        )}
      </div>

      {/* Desktop Collapse / Expand Rail Button */}
      <div className="hidden lg:block px-3 py-1.5 border-t border-slate-200/80 bg-slate-50/30 shrink-0">
        <button
          type="button"
          onClick={toggleSidebarCollapse}
          className="w-full flex items-center justify-center gap-1.5 py-1 text-xs text-slate-500 hover:text-slate-800 rounded-lg hover:bg-slate-100 transition-colors font-semibold cursor-pointer"
          title={collapsed ? "Mở rộng thanh điều hướng" : "Thu gọn thanh điều hướng"}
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
        className={`hidden lg:flex flex-col shrink-0 h-full transition-all duration-200 border-r border-slate-200/80 bg-white z-30 ${
          isSidebarCollapsed ? "w-20" : "w-[236px]"
        }`}
      >
        {renderKdsSidebarContent(isSidebarCollapsed)}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {isMobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity"
            onClick={() => setIsMobileMenuOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] h-full shadow-2xl z-10 bg-white">
            {renderKdsSidebarContent(false)}
          </div>
        </div>
      )}
    </>
  );
};
