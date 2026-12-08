import React from "react";
import { AlertTriangle, Navigation } from "lucide-react";
import type { StaffKdsController } from "@/application/kds/useStaffKdsController";

export const KdsRerouteConflictModal: React.FC<{ ctrl: StaffKdsController }> = ({ ctrl }) => {
  const {
    rerouteConflictModal,
    isSubmittingSecondLeg,
    isSubmittingManualHandover,
    handleConfirmManualHandover,
    handleConfirmSecondLeg,
  } = ctrl;
  return (
    <>
      {/* FLOW 3: ARRIVAL RACE CONDITION & SECOND-LEG DISPATCH MODAL (HC-06 & UC-06 / ETM-14) */}
      {rerouteConflictModal && rerouteConflictModal.isOpen && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl border-2 border-rose-500 shadow-2xl max-w-lg w-full p-5 space-y-4 text-slate-800 animate-in zoom-in-95">
            <div className="border-b border-rose-100 pb-3 flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-100 border border-rose-300 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5 text-rose-600" />
              </div>
              <div className="flex-1">
                <h3 className="text-sm font-bold text-slate-900 font-heading">
                  Xung Đột Đổi Bàn: Robot Đã Đến Trạm Cũ
                </h3>
                <p className="text-xs text-rose-700 mt-1">
                  Robot AMR đã hoàn thành hành trình tới{" "}
                  <strong>{rerouteConflictModal.oldTableNo}</strong> trước khi
                  lệnh đổi sang{" "}
                  <strong>{rerouteConflictModal.newTableNo}</strong> được xử lý.
                </p>
              </div>
            </div>
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2 text-xs text-slate-700">
              <div className="font-semibold text-slate-800">
                Chọn phương án giải quyết:
              </div>
              <div className="text-xs leading-relaxed space-y-1">
                <p>
                  • <strong>Bàn giao thủ công:</strong> Nhân viên phục vụ tại
                  bàn {rerouteConflictModal.oldTableNo} nhận món từ khay và mang
                  tay qua bàn {rerouteConflictModal.newTableNo}.
                </p>
                <p>
                  •{" "}
                  <strong>
                    Cho robot đi tiếp sang bàn mới:
                  </strong>{" "}
                  Robot tự động lập quỹ đạo mới và di chuyển tiếp từ{" "}
                  {rerouteConflictModal.oldTableNo} sang{" "}
                  {rerouteConflictModal.newTableNo}.
                </p>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                disabled={isSubmittingManualHandover}
                onClick={handleConfirmManualHandover}
                className="w-full sm:w-auto px-4 py-2.5 rounded-xl text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 transition-all cursor-pointer flex items-center justify-center gap-1.5"
              >
                {isSubmittingManualHandover ? "Đang Xử Lý..." : "1. Bàn Giao Thủ Công (Về Bếp)"}
              </button>
              <button
                type="button"
                disabled={isSubmittingSecondLeg}
                onClick={handleConfirmSecondLeg}
                className="w-full sm:w-auto px-4 py-2.5 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 active:scale-95 shadow-md shadow-blue-500/20 transition-all cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Navigation className="w-3.5 h-3.5 text-cyan-200" />
                <span>
                  {isSubmittingSecondLeg
                    ? "Đang Điều Phối..."
                    : "2. Robot Tự Động Đến Bàn Mới"}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
