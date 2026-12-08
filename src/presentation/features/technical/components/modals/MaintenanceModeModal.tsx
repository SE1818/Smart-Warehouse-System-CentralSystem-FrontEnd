import React from 'react';
import { RefreshCw, X, Wrench, ShieldCheck } from 'lucide-react';
import { DeleteConfirmModal } from '@/presentation/components/common/DeleteConfirmModal';
import type { AdminTechnicalController } from '@/application/technical/useAdminTechnicalController';

export const MaintenanceModeModal: React.FC<{ ctrl: AdminTechnicalController }> = ({ ctrl }) => {
  const {
    missionToCancel,
    setMissionToCancel,
    isCancelingMission,
    showMaintenanceModal,
    setShowMaintenanceModal,
    targetRobotForMaintenance,
    maintenancePinInput,
    setMaintenancePinInput,
    maintenanceReason,
    setMaintenanceReason,
    forceAdminOverride,
    setForceAdminOverride,
    maintenanceLockInfo,
    isLoadingMaintenanceStatus,
    isSubmittingMaintenance,
    maintenanceError,
    setMaintenanceError,
    setIsCancelingMission,
    handleToggleMaintenanceMode,
    handleCancelMission,
  } = ctrl;
  return (
    <>
      {/* TECHNICIAN MAINTENANCE MODE MODAL */}
      {showMaintenanceModal && targetRobotForMaintenance && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 border border-slate-200 shadow-2xl space-y-5 animate-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="flex items-start justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className={`p-2.5 rounded-xl ${targetRobotForMaintenance.status === 'Maintenance'
                    ? 'bg-amber-100 text-amber-700'
                    : 'bg-orange-100 text-orange-700'
                  }`}>
                  <Wrench className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900">
                    Chế Độ Bảo Trì Kỹ Thuật Viên
                  </h3>
                  <p className="text-xs text-slate-500">
                    Mở phanh điện từ động cơ để đẩy tay & hiệu chỉnh cảm biến
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowMaintenanceModal(false)}
                className="text-slate-400 hover:text-slate-700 font-bold p-1 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Target Robot Information Card */}
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between text-xs">
              <div className="space-y-0.5">
                <div className="font-bold text-slate-800 text-xs">
                  {targetRobotForMaintenance.name} ({targetRobotForMaintenance.id})
                </div>
                <div className="text-slate-500 flex items-center gap-3">
                  <span>Pin: <b className="font-mono text-emerald-600">{targetRobotForMaintenance.battery}%</b></span>
                  <span>Vị trí: <b className="font-mono text-slate-700">X:{targetRobotForMaintenance.x.toFixed(2)}, Y:{targetRobotForMaintenance.y.toFixed(2)}</b></span>
                </div>
              </div>
              <div>
                <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold font-mono ${targetRobotForMaintenance.status === 'Maintenance'
                    ? 'bg-amber-100 text-amber-800 border border-amber-300'
                    : 'bg-slate-200 text-slate-700'
                  }`}>
                  {targetRobotForMaintenance.status === 'Maintenance' ? 'ĐANG BẢO TRÌ' : 'HOẠT ĐỘNG THƯỜNG'}
                </span>
              </div>
            </div>

            {/* Current State & LOTO Lock Owner Notice */}
            {targetRobotForMaintenance.status === 'Maintenance' ? (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div className="space-y-1 flex-1">
                  <p className="font-bold">
                    {isLoadingMaintenanceStatus
                      ? 'Đang tải thông tin người giữ khóa bảo trì...'
                      : maintenanceLockInfo
                        ? `Đang khóa bảo trì bởi: ${maintenanceLockInfo.lockedByName} (${maintenanceLockInfo.lockedByRole === 'Admin' ? 'Quản Trị Viên' : 'Kỹ Thuật Viên'})`
                        : 'Robot đang trong chế độ bảo trì kỹ thuật'}
                  </p>
                  {maintenanceLockInfo && (
                    <p className="font-mono text-xs text-amber-800">
                      Bắt đầu lúc {new Date(maintenanceLockInfo.lockedAtUtc).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                      {maintenanceLockInfo.reason ? ` • Lý do: ${maintenanceLockInfo.reason}` : ''}
                    </p>
                  )}
                  <p className="text-amber-800/90 text-xs">
                    Phanh điện từ đã mở. Chỉ đúng người giữ khóa (hoặc Quản trị viên xác nhận ghi đè có lý do) mới được kết thúc bảo trì và khóa phanh.
                  </p>
                </div>
              </div>
            ) : (
              <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 text-xs flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-bold">Khóa bảo trì an toàn (Lockout / Tagout)</p>
                  <p className="text-blue-800/90 text-xs">
                    Khi kích hoạt, robot sẽ tạm dừng mọi điều phối tự động và nhả phanh điện từ. Hệ thống ghi nhận người giữ khóa — chỉ đúng người này hoặc Quản trị viên mới có quyền kết thúc bảo trì.
                  </p>
                </div>
              </div>
            )}

            {/* Confirmation Form */}
            <form onSubmit={handleToggleMaintenanceMode} className="space-y-4 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  {targetRobotForMaintenance.status === 'Maintenance'
                    ? 'Mã PIN Cá Nhân Xác Nhận Kết Thúc:'
                    : 'Mã PIN Cá Nhân Kỹ Thuật Viên / Quản Trị Viên:'}
                </label>
                <div className="relative">
                  <input
                    type="password"
                    inputMode="numeric"
                    autoComplete="off"
                    required
                    maxLength={10}
                    placeholder="Nhập mã PIN cá nhân..."
                    value={maintenancePinInput}
                    onChange={(e) => {
                      setMaintenancePinInput(e.target.value);
                      if (maintenanceError) setMaintenanceError(null);
                    }}
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl font-mono text-base tracking-widest font-bold focus:outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-100"
                  />
                  <div className="absolute right-3 top-2.5 text-xs text-slate-400 font-mono">
                    {maintenancePinInput.length > 0 && `${maintenancePinInput.length} ký tự`}
                  </div>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Chỉ chấp nhận mã PIN cá nhân của tài khoản Kỹ thuật viên hoặc Quản trị viên đang hoạt động.
                </p>
              </div>

              {targetRobotForMaintenance.status !== 'Maintenance' ? (
                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    Lý Do Bảo Trì (Tùy chọn):
                  </label>
                  <input
                    type="text"
                    maxLength={120}
                    placeholder="Ví dụ: Hiệu chỉnh cảm biến, kiểm tra bánh xe..."
                    value={maintenanceReason}
                    onChange={(e) => setMaintenanceReason(e.target.value)}
                    className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs focus:outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-100"
                  />
                </div>
              ) : (
                <div className="p-3 rounded-xl bg-rose-50/70 border border-rose-200 space-y-2.5">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={forceAdminOverride}
                      onChange={(e) => {
                        setForceAdminOverride(e.target.checked);
                        if (maintenanceError) setMaintenanceError(null);
                      }}
                      className="w-4 h-4 rounded border-rose-300 text-rose-600 focus:ring-rose-500"
                    />
                    <span className="font-bold text-rose-900 text-xs">
                      Cưỡng chế kết thúc thay người giữ khóa (Chỉ Quản trị viên)
                    </span>
                  </label>
                  {forceAdminOverride && (
                    <input
                      type="text"
                      required
                      maxLength={150}
                      placeholder="Nhập lý do cưỡng chế bắt buộc (vd: Kỹ thuật viên đã hết ca)..."
                      value={maintenanceReason}
                      onChange={(e) => {
                        setMaintenanceReason(e.target.value);
                        if (maintenanceError) setMaintenanceError(null);
                      }}
                      className="w-full px-3 py-2 bg-white border border-rose-200 rounded-lg text-xs focus:outline-none focus:border-rose-500"
                    />
                  )}
                </div>
              )}

              {maintenanceError && (
                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium">
                  {maintenanceError}
                </div>
              )}

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowMaintenanceModal(false)}
                  disabled={isSubmittingMaintenance}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-bold cursor-pointer transition-colors"
                >
                  Đóng
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingMaintenance || !maintenancePinInput.trim()}
                  className={`px-5 py-2.5 rounded-xl font-bold cursor-pointer transition-colors flex items-center gap-1.5 shadow-sm text-white disabled:opacity-50 ${targetRobotForMaintenance.status === 'Maintenance'
                      ? 'bg-slate-800 hover:bg-slate-900'
                      : 'bg-amber-600 hover:bg-amber-700'
                    }`}
                >
                  {isSubmittingMaintenance && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                  <span>
                    {targetRobotForMaintenance.status === 'Maintenance'
                      ? 'Kết Thúc Bảo Trì (Khóa Phanh)'
                      : 'Kích Hoạt Bảo Trì (Mở Phanh)'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <DeleteConfirmModal
        theme="light"
        isOpen={Boolean(missionToCancel)}
        onClose={() => {
          if (!isCancelingMission) setMissionToCancel(null);
        }}
        onConfirm={async () => {
          if (!missionToCancel) return;
          setIsCancelingMission(true);
          try {
            await handleCancelMission(missionToCancel.id);
            setMissionToCancel(null);
          } finally {
            setIsCancelingMission(false);
          }
        }}
        isLoading={isCancelingMission}
        loadingLabel="Đang hủy lệnh..."
        title="Xác Nhận Hủy Lệnh Điều Phối"
        subtitle={missionToCancel ? `Mã lệnh: ${missionToCancel.id}` : undefined}
        description={
          <>
            Bạn có chắc chắn muốn hủy nhiệm vụ{' '}
            <strong className="text-slate-900 font-extrabold">
              {missionToCancel?.title}
            </strong>
            ?
          </>
        }
        warningNote="Nhiệm vụ sẽ bị loại khỏi hàng đợi điều phối hiện tại của đội robot."
        chips={
          missionToCancel
            ? [
                ...(missionToCancel.destination
                  ? [{ label: `Đích: ${missionToCancel.destination}`, accent: true }]
                  : []),
                ...(missionToCancel.priority ? [{ label: `Ưu tiên: ${missionToCancel.priority}` }] : []),
                ...(missionToCancel.eta ? [{ label: `ETA: ${missionToCancel.eta}` }] : []),
              ]
            : []
        }
        confirmLabel="Xác Nhận Hủy Lệnh"
      />
    </>
  );
};
