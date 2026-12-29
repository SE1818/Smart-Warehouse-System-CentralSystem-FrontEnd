import React from "react";
import { DeleteConfirmModal } from "@/presentation/components/common/DeleteConfirmModal";
import type { StaffKdsController } from "@/application/kds/useStaffKdsController";

export const KdsAbortMissionModal: React.FC<{ ctrl: StaffKdsController }> = ({ ctrl }) => {
  const {
    activeSequence,
    isAbortConfirmModalOpen,
    setIsAbortConfirmModalOpen,
    isAborting,
    handleExecuteAbortMission,
  } = ctrl;
  return (
    <>
      {/* MODAL XÁC NHẬN HỦY LỆNH ĐIỀU PHỐI / DỪNG XE */}
      <DeleteConfirmModal
        theme="light"
        isOpen={Boolean(isAbortConfirmModalOpen && activeSequence)}
        onClose={() => {
          if (!isAborting) setIsAbortConfirmModalOpen(false);
        }}
        onConfirm={handleExecuteAbortMission}
        isLoading={isAborting}
        loadingLabel="Đang dừng xe..."
        title="Xác Nhận Dừng Xe & Hủy Lệnh"
        subtitle={
          activeSequence ? `Lượt điều phối: #${activeSequence.sequenceId}` : undefined
        }
        description={
          activeSequence ? (
            <>
              Bạn có chắc chắn muốn gửi lệnh khẩn cấp dừng robot{' '}
              <strong className="text-slate-900 font-extrabold">
                {activeSequence.robotCode}
              </strong>
              {activeSequence.robotName &&
              activeSequence.robotName !== activeSequence.robotCode
                ? ` (${activeSequence.robotName})`
                : ""}
              , hủy nhiệm vụ giao món hiện tại và đưa xe về trạng thái sẵn sàng?
            </>
          ) : null
        }
        chips={
          activeSequence
            ? [
                {
                  label: `Bàn đích: ${activeSequence.legs[activeSequence.currentLegIndex]?.tableNo || 'Bàn ăn'}`,
                  accent: true,
                },
                {
                  label: `Khay: ${activeSequence.legs[activeSequence.currentLegIndex]?.cargoLevel || 1}`,
                },
              ]
            : []
        }
        cancelLabel="Giữ Lệnh (Đóng)"
        confirmLabel="Xác Nhận Hủy & Dừng Xe"
      />
    </>
  );
};
