import React from 'react';
import { X } from 'lucide-react';
import type { AdminTechnicalController } from '@/application/technical/useAdminTechnicalController';

export const NewMissionModal: React.FC<{ ctrl: AdminTechnicalController }> = ({ ctrl }) => {
  const {
    tables,
    amrNodes,
    showNewMissionModal,
    setShowNewMissionModal,
    newMissionTitle,
    setNewMissionTitle,
    newMissionDest,
    setNewMissionDest,
    newMissionRobot,
    setNewMissionRobot,
    handleCreateMission,
  } = ctrl;
  return (
    <>
      {/* NEW MISSION MODAL */}
      {showNewMissionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 border border-slate-200 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="text-sm font-extrabold text-slate-900">Tạo Lệnh Điều Phối AMR Mới</h3>
              <button
                type="button"
                onClick={() => setShowNewMissionModal(false)}
                className="text-slate-400 hover:text-slate-700 font-bold p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateMission} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Tên Nhiệm Vụ:</label>
                <input
                  type="text"
                  required
                  placeholder="VD: Giao thức ăn Bàn B-03..."
                  value={newMissionTitle}
                  onChange={(e) => setNewMissionTitle(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:border-blue-600"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Bàn Hoặc Vị Trí Đích:</label>
                <select
                  value={newMissionDest}
                  onChange={(e) => setNewMissionDest(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:border-blue-600"
                >
                  {tables.length > 0 ? (
                    tables.map((t) => (
                      <option key={t.id} value={`Bàn ${t.tableNo || t.id}`}>
                        Bàn {t.tableNo || t.id} {t.zone ? `(${t.zone})` : ''}
                      </option>
                    ))
                  ) : (
                    <option value="Bàn 01">Bàn 01 (Mặc định)</option>
                  )}
                  <option value="Trạm Thay Pin #01">Trạm Thay Pin #01</option>
                  <option value="Khu Bếp Chính">Khu Bếp Chính</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Chỉ Định AMR:</label>
                <select
                  value={newMissionRobot}
                  onChange={(e) => setNewMissionRobot(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:border-blue-600"
                >
                  {amrNodes.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.id} ({r.name}) • Pin: {r.battery}% • Trạng thái: {r.status}
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowNewMissionModal(false)}
                  className="px-3 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-bold cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold cursor-pointer shadow-xs"
                >
                  Phát Lệnh Ngay
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
