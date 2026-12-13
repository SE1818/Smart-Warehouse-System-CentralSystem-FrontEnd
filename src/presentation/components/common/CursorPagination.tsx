import React from 'react';
import { ChevronLeft, ChevronRight, ChevronsLeft } from 'lucide-react';

export interface CursorPaginationProps {
  pageNumber: number;
  itemCount: number;
  hasMore: boolean;
  canGoPrev: boolean;
  isLoading?: boolean;
  pageSize?: number;
  pageSizeOptions?: number[];
  onPrev: () => void;
  onNext: () => void;
  onFirst?: () => void;
  onPageSizeChange?: (size: number) => void;
  className?: string;
  itemLabel?: string;
}

export const CursorPagination: React.FC<CursorPaginationProps> = ({
  pageNumber,
  itemCount,
  hasMore,
  canGoPrev,
  isLoading = false,
  pageSize,
  pageSizeOptions = [10, 15, 25, 50],
  onPrev,
  onNext,
  onFirst,
  onPageSizeChange,
  className = '',
  itemLabel = 'bản ghi',
}) => {
  return (
    <div
      className={`flex flex-col sm:flex-row items-center justify-between gap-3 py-3 px-3 text-xs border-t border-slate-100 bg-slate-50/50 rounded-b-2xl ${className}`}
    >
      <div className="flex flex-wrap items-center gap-2 text-slate-600">
        <span>
          Trang <strong className="font-semibold text-slate-900">{pageNumber}</strong> ·{' '}
          <strong className="font-semibold text-slate-900">{itemCount}</strong> {itemLabel}
        </span>

        {onPageSizeChange && pageSize && (
          <div className="flex items-center gap-1.5 ml-2">
            <span className="text-slate-400">Mỗi trang:</span>
            <select
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              aria-label="Số bản ghi mỗi trang"
              className="bg-white border border-slate-200 rounded-lg px-2 py-1 text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 cursor-pointer"
            >
              {pageSizeOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      <div className="flex items-center gap-1.5">
        {onFirst && (
          <button
            type="button"
            onClick={onFirst}
            disabled={!canGoPrev || isLoading}
            aria-label="Trang đầu"
            title="Trang đầu"
            className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <ChevronsLeft className="w-3.5 h-3.5" />
          </button>
        )}

        <button
          type="button"
          onClick={onPrev}
          disabled={!canGoPrev || isLoading}
          aria-label="Trang trước"
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer font-medium"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          <span>Trước</span>
        </button>

        <span className="min-w-[64px] text-center font-mono font-semibold text-slate-900 px-1.5">
          Trang {pageNumber}
        </span>

        <button
          type="button"
          onClick={onNext}
          disabled={!hasMore || isLoading}
          aria-label="Trang sau"
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer font-medium"
        >
          <span>Sau</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};

export default CursorPagination;
