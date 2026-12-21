import React from "react";
import { Menu } from "lucide-react";
import type { StaffKdsController } from "@/application/kds/useStaffKdsController";

export const KdsTopHeader: React.FC<{ ctrl: StaffKdsController }> = ({ ctrl }) => {
  const {
    storeName,
    setIsMobileMenuOpen,
    readyRobotsCount,
    waitingTablesCount,
  } = ctrl;
  return (
    <>
      {/* Staff Touch Header */}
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
            <span
              className="hidden sm:inline font-medium text-slate-500 truncate max-w-[220px]"
              title={storeName}
            >
              {storeName}
            </span>
            <span className="hidden md:inline text-slate-300 shrink-0">/</span>
            <span className="font-semibold text-[13px] text-slate-900 truncate">
              KDS Bếp Trung Tâm
            </span>
          </nav>
        </div>

        {/* Right Quick Stats */}
        <div className="hidden md:flex items-center gap-3.5 shrink-0 text-xs">
          <span className="inline-flex items-center gap-1.5 text-slate-700 font-medium whitespace-nowrap tabular-nums">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 shrink-0" />
            <span>{readyRobotsCount} robot sẵn sàng</span>
          </span>
          <span className="h-3.5 w-px bg-slate-200 shrink-0" />
          <span className="inline-flex items-center gap-1.5 text-slate-700 font-medium whitespace-nowrap tabular-nums">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-600 shrink-0" />
            <span>{waitingTablesCount} bàn chờ món</span>
          </span>
        </div>
      </header>
    </>
  );
};
