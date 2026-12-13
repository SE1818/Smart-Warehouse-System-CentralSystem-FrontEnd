import React from "react";
import { MapPin, X, Target } from "lucide-react";
import type { StaffKdsController } from "@/application/kds/useStaffKdsController";

export const KdsAssignStationModal: React.FC<{ ctrl: StaffKdsController }> = ({ ctrl }) => {
  const {
    isAssignStationModalOpen,
    setIsAssignStationModalOpen,
    assignStationTableId,
    setAssignStationTableId,
    assignStationTargetStationId,
    setAssignStationTargetStationId,
    isSubmittingAssignStation,
    nearestStationCandidates,
    tables,
    sortedStationsForAssignModal,
    handleAssignStation,
  } = ctrl;
  return (
    <>
      {/* MODAL: GÁN TRẠM DỪNG ROBOT */}
      {isAssignStationModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full p-5 space-y-4 text-slate-800">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 font-heading flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-purple-600" />
                  <span>Gán Trạm Dừng Robot</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Liên kết bàn ăn với tọa độ điểm dừng của Robot AMR trên bản đồ mặt bằng.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsAssignStationModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Bàn Ăn Cần Gán Trạm
                </label>
                <select
                  value={assignStationTableId}
                  onChange={(e) => {
                    setAssignStationTableId(e.target.value);
                    const matched = tables.find((t) => t.id === e.target.value);
                    setAssignStationTargetStationId(matched?.stationId || "");
                  }}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 cursor-pointer"
                >
                  {tables.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}{" "}
                      {t.stationName
                        ? `(Hiện tại: ${t.stationName})`
                        : "(Chưa gán trạm)"}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Chọn Trạm Vật Lý Trên Sơ Đồ Quán
                </label>
                <select
                  value={assignStationTargetStationId}
                  onChange={(e) =>
                    setAssignStationTargetStationId(e.target.value)
                  }
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 cursor-pointer"
                >
                  <option value="">-- Hủy gán trạm (Không gán xe) --</option>
                  {sortedStationsForAssignModal.map((s) => {
                    const candidate = nearestStationCandidates.find(
                      (c) => c.stationId === s.id,
                    );
                    const distanceHint =
                      candidate && typeof candidate.distanceMeters === "number"
                        ? ` • Cách ${candidate.distanceMeters}m${candidate.isRecommendedNearest ? " (Gần nhất)" : ""}`
                        : "";
                    return (
                      <option key={s.id} value={s.id}>
                        {s.name} (X: {s.xCoord}, Y: {s.yCoord}) •{" "}
                        {s.stationType || "Bàn ăn"}
                        {distanceHint}
                      </option>
                    );
                  })}
                </select>
              </div>
              <div className="p-3 bg-purple-50/70 rounded-xl border border-purple-200 text-xs text-purple-900 space-y-1">
                <span className="font-bold flex items-center gap-1">
                  <Target className="w-3.5 h-3.5 text-purple-600" />
                  <span>Cơ chế điều phối tự động:</span>
                </span>
                <p className="text-purple-700 leading-relaxed">
                  Khi bếp phát lệnh giao món tới bàn này, Robot AMR sẽ tự động di chuyển đến tọa độ của trạm được chọn để phục vụ.
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsAssignStationModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 border border-slate-200 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={isSubmittingAssignStation}
                onClick={handleAssignStation}
                className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-purple-600 hover:bg-purple-500 shadow-md shadow-purple-500/10 cursor-pointer"
              >
                {isSubmittingAssignStation ? "Đang Lưu..." : "Lưu Gán Trạm"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
