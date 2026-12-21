import React from "react";
import { Link } from "react-router-dom";
import {
  LogOut,
  MapPin,
  ArrowRightLeft,
  Cpu,
  Plus,
  FileSpreadsheet,
  X,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
} from "lucide-react";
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
      <div className="h-14 px-3.5 flex items-center justify-between border-b border-slate-200 shrink-0">
        <Link
          to="/staff"
          onClick={() => setIsMobileMenuOpen(false)}
          className={`flex items-center gap-2.5 min-w-0 ${
            collapsed ? "justify-center w-full" : ""
          }`}
          title="VORA Staff KDS"
        >
          <div className="w-8 h-8 rounded-lg bg-white border border-slate-200 p-1 flex items-center justify-center shrink-0">
            <img
              src="/brand/vora-icon.png"
              alt="VORA Emblem"
              className="w-full h-full object-contain"
            />
          </div>
          {!collapsed && (
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-sm font-semibold tracking-tight text-slate-900 truncate">
                VORA KDS
              </span>
              <span className="text-[10px] uppercase px-1.5 py-0.5 rounded-md font-mono font-medium bg-slate-100 text-slate-600 shrink-0">
                STAFF
              </span>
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
        <div className="px-3 py-2.5 mx-3 mt-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1 shrink-0">
          <span
            className="text-xs font-semibold text-slate-900 block truncate"
            title={storeName}
          >
            {storeName}
          </span>
          <div className="flex items-center gap-1.5 text-[11px] text-slate-500 font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 shrink-0" />
            <span className="truncate">Bếp Trung Tâm · Hoạt động</span>
          </div>
        </div>
      )}

      {/* Navigation Groups */}
      <div className="flex-1 overflow-y-auto py-3.5 px-3 space-y-4">
        {/* Group 1: Quick Table & Station Operations */}
        <div className="space-y-0.5">
          {!collapsed && (
            <div className="px-2.5 pb-1 text-[11px] font-medium text-slate-500">
              Thao tác nhanh
            </div>
          )}
          <button
            type="button"
            onClick={handleOpenQuickCreateTable}
            className={`w-full flex items-center gap-2.5 px-2.5 h-9 rounded-lg text-xs font-medium text-slate-700 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer ${
              collapsed ? "justify-center px-0" : ""
            }`}
            title="Thêm bàn ăn mới"
          >
            <Plus className="w-4 h-4 text-slate-500 shrink-0" />
            {!collapsed && <span className="truncate">Thêm bàn mới</span>}
          </button>

          <button
            type="button"
            onClick={handleOpenQuickAssignStation}
            className={`w-full flex items-center gap-2.5 px-2.5 h-9 rounded-lg text-xs font-medium text-slate-700 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer ${
              collapsed ? "justify-center px-0" : ""
            }`}
            title="Gán trạm dừng robot"
          >
            <MapPin className="w-4 h-4 text-slate-500 shrink-0" />
            {!collapsed && <span className="truncate">Gán trạm robot</span>}
          </button>

          <button
            type="button"
            onClick={() => {
              handleOpenWorkflowRerouteModal();
              setIsMobileMenuOpen(false);
            }}
            className={`w-full flex items-center gap-2.5 px-2.5 h-9 rounded-lg text-xs font-medium text-slate-700 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer ${
              collapsed ? "justify-center px-0" : ""
            }`}
            title="Đổi bàn giao món"
          >
            <ArrowRightLeft className="w-4 h-4 text-slate-500 shrink-0" />
            {!collapsed && <span className="truncate">Đổi bàn giao món</span>}
          </button>

          <button
            type="button"
            onClick={() => {
              setImportResult(null);
              setImportCsvFile(null);
              setIsImportCsvModalOpen(true);
              setIsMobileMenuOpen(false);
            }}
            className={`w-full flex items-center gap-2.5 px-2.5 h-9 rounded-lg text-xs font-medium text-slate-700 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer ${
              collapsed ? "justify-center px-0" : ""
            }`}
            title="Nhập bàn CSV / Excel"
          >
            <FileSpreadsheet className="w-4 h-4 text-slate-500 shrink-0" />
            {!collapsed && <span className="truncate">Nhập bàn CSV / Excel</span>}
          </button>
        </div>

        <div className="h-px bg-slate-200 mx-1" />

        {/* Group 2: Switch Interface */}
        <div className="space-y-0.5">
          {!collapsed && (
            <div className="px-2.5 pb-1 text-[11px] font-medium text-slate-500">
              Chuyển giao diện
            </div>
          )}
          <Link
            to="/technical"
            onClick={() => setIsMobileMenuOpen(false)}
            className={`w-full flex items-center justify-between gap-2 px-2.5 h-9 rounded-lg text-xs font-medium text-slate-700 hover:text-slate-900 hover:bg-slate-100 transition-colors ${
              collapsed ? "justify-center px-0" : ""
            }`}
            title="Quản trị kỹ thuật AMR"
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <Cpu className="w-4 h-4 text-slate-500 shrink-0" />
              {!collapsed && <span className="truncate">Quản trị kỹ thuật AMR</span>}
            </span>
            {!collapsed && <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />}
          </Link>
        </div>
      </div>

      {/* Telemetry Status Card */}
      {!collapsed && (
        <div className="p-2.5 mx-3 mb-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-2 shrink-0">
          <div className="flex items-center justify-between gap-1.5">
            <span className="text-[11px] font-semibold text-slate-600 whitespace-nowrap">
              Trạng thái bếp
            </span>
            <button
              type="button"
              onClick={handleQuickRefreshKds}
              disabled={isRefreshingKds}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-slate-900 transition-colors cursor-pointer disabled:opacity-60 shrink-0 whitespace-nowrap"
              title="Làm mới trạng thái bếp, bàn và đội robot"
            >
              <RefreshCw className={`w-3 h-3 ${isRefreshingKds ? "animate-spin" : ""}`} />
              <span>Làm mới</span>
            </button>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={handleQuickFocusRobots}
              className="px-2 py-1.5 rounded-md bg-white border border-slate-200 hover:border-slate-300 text-left transition-colors cursor-pointer"
              title="Chuyển nhanh tới danh sách chọn robot"
            >
              <div className="text-[10px] font-medium text-slate-500 whitespace-nowrap">
                Robot
              </div>
              <div className="text-sm font-mono font-bold text-emerald-700 tabular-nums leading-tight mt-0.5">
                {readyRobotsCount}
              </div>
            </button>
            <button
              type="button"
              onClick={handleQuickFilterWaitingTables}
              aria-pressed={viewMode === "grid" && tableStatusFilter === "waiting"}
              className={`px-2 py-1.5 rounded-md bg-white border text-left transition-colors cursor-pointer ${
                viewMode === "grid" && tableStatusFilter === "waiting"
                  ? "border-amber-500 bg-amber-50/40"
                  : "border-slate-200 hover:border-slate-300"
              }`}
              title="Lọc nhanh các bàn đang chờ ra món"
            >
              <div className="text-[10px] font-medium text-slate-500 whitespace-nowrap">
                Chờ món
              </div>
              <div className="text-sm font-mono font-bold text-amber-600 tabular-nums leading-tight mt-0.5">
                {waitingTablesCount}
              </div>
            </button>
            <button
              type="button"
              onClick={handleQuickFocusPendingOrders}
              className="px-2 py-1.5 rounded-md bg-white border border-slate-200 hover:border-slate-300 text-left transition-colors cursor-pointer"
              title="Làm mới và nạp nhanh đơn bếp chờ ra món"
            >
              <div className="text-[10px] font-medium text-slate-500 whitespace-nowrap">
                Đơn bếp
              </div>
              <div className="text-sm font-mono font-bold text-slate-900 tabular-nums leading-tight mt-0.5">
                {pendingOrders.length}
              </div>
            </button>
          </div>
        </div>
      )}

      {/* User Footer */}
      <div className="px-3 py-2.5 border-t border-slate-200 bg-white flex items-center justify-between gap-2 shrink-0">
        <div className={`flex items-center gap-2.5 overflow-hidden ${collapsed ? "justify-center w-full" : ""}`}>
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center font-semibold text-xs shrink-0 bg-slate-200 text-slate-700"
            title={cleanKdsUserName}
          >
            {kdsUserInitials}
          </div>
          {!collapsed && (
            <div className="truncate">
              <div className="text-xs font-semibold text-slate-900 truncate" title={cleanKdsUserName}>
                {cleanKdsUserName}
              </div>
              <div className="text-[11px] text-slate-500 truncate" title={cleanKdsUserEmail}>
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
      <div className="hidden lg:block px-3 py-1.5 border-t border-slate-200 bg-slate-50/50 shrink-0">
        <button
          type="button"
          onClick={toggleSidebarCollapse}
          className="w-full flex items-center justify-center gap-1.5 py-1 text-[11px] text-slate-500 hover:text-slate-900 rounded-md hover:bg-slate-100 transition-colors font-medium cursor-pointer"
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
        className={`hidden lg:flex flex-col shrink-0 h-full transition-all duration-200 border-r border-slate-200 bg-white z-30 ${
          isSidebarCollapsed ? "w-20" : "w-[236px]"
        }`}
      >
        {renderKdsSidebarContent(isSidebarCollapsed)}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {isMobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-slate-900/40 transition-opacity"
            onClick={() => setIsMobileMenuOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] h-full shadow-lg z-10 bg-white">
            {renderKdsSidebarContent(false)}
          </div>
        </div>
      )}
    </>
  );
};
