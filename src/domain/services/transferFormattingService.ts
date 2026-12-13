import { normalizeEnumKey } from './tableDomainService';

export const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const formatShortTaskCode = (id?: string | null): string => {
  if (!id) return 'TSK';
  if (UUID_REGEX.test(id)) return `TSK-${id.slice(0, 8).toUpperCase()}`;
  return id;
};

export const normalizeTaskKey = (id?: string | null): string => {
  if (!id) return '';
  const clean = id.trim().toLowerCase();
  return clean.startsWith('tsk-') ? clean.slice(4) : clean;
};

export const formatTransferStatusLabel = (raw?: string | null): string => {
  const s = normalizeEnumKey(raw);
  if (s === 'pending') return 'Chờ lệnh';
  if (s === 'assigned') return 'Đã gán khay';
  if (s === 'loading') return 'Đang nạp món';
  if (
    s === 'intransit' ||
    s === 'inprogress' ||
    s === 'moving' ||
    s === 'movingtopickup' ||
    s === 'delivering'
  ) {
    return 'Đang di chuyển';
  }
  if (s === 'arrived') return 'Chờ lấy món';
  if (s === 'accepted') return 'Đã tiếp nhận';
  if (s === 'paused') return 'Đang tạm dừng';
  if (s === 'delivered' || s === 'completed') return 'Hoàn tất';
  if (s === 'failed') return 'Thất bại';
  if (s === 'cancelled') return 'Đã hủy';
  return raw ? raw.replace(/_/g, ' ') : 'Hoàn tất';
};

export const formatCommandTypeLabel = (raw?: string | null): string => {
  const s = normalizeEnumKey(raw);
  if (s === 'dispatchwaypoint' || s === 'movetotable' || s === 'movetodropoff' || s === 'move')
    return 'Điều hướng tới bàn';
  if (s === 'movetokitchen' || s === 'returntokitchen' || s === 'returnkitchen' || s === 'returntodock')
    return 'Quay về quầy bếp';
  if (s === 'movetopickup') return 'Đến trạm lấy món';
  if (s === 'reroute') return 'Đổi bàn giữa chặng';
  if (s === 'pause' || s === 'stop') return 'Tạm dừng tránh vật cản';
  if (s === 'resume') return 'Tiếp tục di chuyển';
  if (s === 'cancel') return 'Hủy lệnh giao món';
  return raw ? raw.replace(/_/g, ' ') : 'Điều hướng';
};

export const formatCommandStatusLabel = (raw?: string | null): string => {
  const s = (raw || '').toLowerCase();
  if (s === 'sent') return 'Đã gửi lệnh';
  if (s === 'queued') return 'Đang xếp hàng';
  if (s === 'executing') return 'Đang thực thi';
  if (s === 'executed' || s === 'completed' || s === 'success') return 'Đã hoàn thành';
  if (s === 'failed') return 'Thất bại';
  if (s === 'cancelled') return 'Đã hủy';
  return raw ? raw.replace(/_/g, ' ') : 'Đang xử lý';
};

export const formatExecutionResultLabel = (raw?: string | null): string => {
  const s = (raw || '').toLowerCase();
  if (s === 'dispatched' || s === 'sent') return 'Đã phát lệnh tới Robot';
  if (s === 'queued') return 'Đã xếp hàng đợi';
  if (s === 'executing') return 'Đang thực thi chuyển động';
  if (s === 'arrived' || s === 'success' || s === 'executed') return 'Thành công cập trạm';
  if (s === 'failed') return 'Thất bại';
  if (s === 'cancelled') return 'Đã hủy bỏ';
  return raw ? raw.replace(/_/g, ' ') : 'Thành công';
};
