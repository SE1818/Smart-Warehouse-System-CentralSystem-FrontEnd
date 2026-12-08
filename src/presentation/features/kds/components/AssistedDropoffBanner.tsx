import React from "react";
import { CheckCircle2, AlertTriangle } from "lucide-react";
import type { StaffKdsController } from "@/application/kds/useStaffKdsController";

export const AssistedDropoffBanner: React.FC<{ ctrl: StaffKdsController }> = ({ ctrl }) => {
  const {
    assistedDropoffAlert,
    setAssistedDropoffAlert,
    handleConfirmAssistedHandover,
  } = ctrl;
  return (
    <>
        {/* TASK-24: Assisted Drop-off Last-Mile Handoff Banner */}
        {assistedDropoffAlert && (
          <div className="lg:col-span-2 bg-amber-900/90 border-2 border-amber-400 text-amber-50 rounded-2xl p-4 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-3 animate-in fade-in slide-in-from-top-4 duration-300">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/30 border border-amber-300/40 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5 text-amber-200" />
              </div>
              <div>
                <h4 className="font-bold text-amber-200 text-sm">
                  AMR {assistedDropoffAlert.robotName || "Robot"} đã tới {assistedDropoffAlert.stagingStationName} (Trạm Đệm Tiếp Ứng)
                </h4>
                <p className="text-xs sm:text-sm text-amber-100">
                  Nhân viên vui lòng lấy món tại <strong>Khay {assistedDropoffAlert.cargoLevel}</strong> và bưng bộ giao tận <strong>{assistedDropoffAlert.destinationTableNo}</strong> cho khách.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleConfirmAssistedHandover(assistedDropoffAlert)}
                className="px-4 py-2 bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-500 hover:to-green-500 text-white text-xs font-bold rounded-xl shadow transition-all cursor-pointer flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Đã Giao Tận Bàn (AMR Về Bếp)</span>
              </button>
              <button
                type="button"
                onClick={() => setAssistedDropoffAlert(null)}
                className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl text-xs transition-all cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        )}
    </>
  );
};
