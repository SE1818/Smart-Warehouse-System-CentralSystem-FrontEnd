import React from "react";
import { Store, ChevronRight, Menu } from "lucide-react";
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
        <header className="shrink-0 z-20 h-14 sm:h-16 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-sm flex items-center justify-between px-3 sm:px-5 gap-2 sm:gap-3">
          {/* Left: Mobile Trigger & Compact Breadcrumb */}
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
              aria-label="Mở menu điều hướng"
            >
              <Menu className="w-5 h-5" />
            </button>

            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 sm:gap-2 text-xs min-w-0">
              <span
                className="font-bold text-slate-800 hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200/80 max-w-[200px] sm:max-w-[240px]"
                title={storeName}
              >
                <span className="w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-emerald-500/20 shrink-0" />
                <Store className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span className="truncate">{storeName}</span>
              </span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400 hidden md:inline shrink-0" />
              <span className="hidden md:inline font-semibold text-slate-600 truncate">
                KDS Bếp Trung Tâm
              </span>
            </nav>
          </div>

          {/* Right Quick Stats */}
          <div className="hidden md:flex items-center gap-2 shrink-0 text-xs">
            <span className="px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 font-bold border border-emerald-200 flex items-center gap-1.5 whitespace-nowrap">
              <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
              <span className="tabular-nums">{readyRobotsCount} Robot Sẵn Sàng</span>
            </span>
            <span className="px-2.5 py-1.5 rounded-lg bg-amber-50 text-amber-800 font-bold border border-amber-200 whitespace-nowrap tabular-nums">
              {waitingTablesCount} Bàn Chờ Ra Món
            </span>
          </div>
        </header>

    </>
  );
};
