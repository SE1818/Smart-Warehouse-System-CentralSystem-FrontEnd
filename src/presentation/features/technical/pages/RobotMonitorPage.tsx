/* eslint-disable react-hooks/set-state-in-effect */
import { useState, useEffect, useRef } from 'react';
import { useRobotStore } from '@/application/robot/robotStore';
import { Bot, Wifi, Activity, Battery } from 'lucide-react';
import { DeleteConfirmModal } from '@/presentation/components/common/DeleteConfirmModal';

interface LogEntry {
  timestamp: string;
  type: 'info' | 'warning' | 'error' | 'success';
  message: string;
}

interface RobotMonitorPageProps {
  embedded?: boolean;
}

export function RobotMonitorPage({ embedded = false }: RobotMonitorPageProps = {}) {
  const { 
    robots, 
    logs, 
    connect: connectRobotHub, 
    disconnect: disconnectRobotHub, 
    fetchRobots, 
    clearLogs 
  } = useRobotStore();
  const [loading, setLoading] = useState(true);
  const [isClearLogsConfirmOpen, setIsClearLogsConfirmOpen] = useState(false);
  const consoleEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      await fetchRobots();
      setLoading(false);
    };
    void init();
    connectRobotHub();
    return () => {
      disconnectRobotHub();
    };
  }, [fetchRobots, connectRobotHub, disconnectRobotHub]);

  // Auto-scroll terminal log
  useEffect(() => {
    consoleEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase().replace(/[-_\s]/g, '')) {
      case 'idle': return 'bg-emerald-50 text-emerald-700 border-emerald-100';
      case 'moving':
      case 'delivering': return 'bg-blue-50 text-blue-700 border-blue-100';
      case 'swappingbattery':
      case 'lowbatterywaitingswap': return 'bg-amber-50 text-amber-700 border-amber-100';
      case 'maintenance': return 'bg-amber-50 text-amber-800 border-amber-200';
      case 'fault':
      case 'emergencystopped':
      case 'error': return 'bg-rose-50 text-rose-700 border-rose-100';
      default: return 'bg-slate-50 text-slate-700 border-slate-200';
    }
  };

  const getLogTypeColor = (type: LogEntry['type']) => {
    switch (type) {
      case 'success': return 'text-emerald-400';
      case 'warning': return 'text-amber-400';
      case 'error': return 'text-rose-400';
      default: return 'text-slate-300';
    }
  };

  const onlineCount = robots.filter((r) => r.isOnline === true).length;
  const readyCount = robots.filter((r) => r.dispatchReady === true).length;

  return (
    <div className={embedded ? 'text-slate-800 font-sans' : 'min-h-screen bg-slate-50 text-slate-800 p-6 md:p-10 font-sans'}>
      <div className={embedded ? 'w-full lg:h-[calc(100vh-88px)] min-h-[480px] flex flex-col gap-3' : 'max-w-6xl mx-auto space-y-8'}>
        
        {/* Header */}
        <div
          className={
            embedded
              ? 'shrink-0 bg-white p-3.5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5'
              : 'flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-6'
          }
        >
          <div className={embedded ? 'space-y-0.5' : 'space-y-1'}>
            <h1 className={embedded ? 'text-base sm:text-lg font-extrabold text-slate-900 tracking-tight' : 'text-3xl font-extrabold text-slate-900 tracking-tight'}>
              Giám Sát Kết Nối Đội Robot AMR
            </h1>
            <p className={embedded ? 'text-slate-500 text-xs font-medium' : 'text-slate-500 text-xs sm:text-sm font-medium'}>
              Theo dõi trạng thái kết nối thiết bị và nhật ký điều hướng của đội robot tự hành AMR tại nhà hàng.
            </p>
          </div>
          {embedded && (
            <div className="flex items-center gap-2 text-xs font-mono shrink-0">
              <span className="px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-slate-700 font-bold">
                {robots.length} AMR
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-slate-700 font-bold">
                {logs.length} Bản ghi
              </span>
            </div>
          )}
        </div>

        {/* Fleet & Session Summary Cards */}
        <div className={embedded ? 'shrink-0 grid grid-cols-1 md:grid-cols-2 gap-3' : 'grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5'}>
          {/* Fleet Online Count */}
          <div className={embedded ? 'bg-white p-3 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-3' : 'bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4'}>
            <div className={`${embedded ? 'p-2' : 'p-3'} rounded-xl ${
              onlineCount > 0 ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-50 text-slate-400'
            }`}>
              <Wifi className={embedded ? 'w-5 h-5' : 'w-6 h-6'} />
            </div>
            <div>
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Kết Nối Robot MQTT &amp; Điều Phối</span>
              <span className="text-xs font-extrabold text-slate-900">
                Online: {onlineCount}/{robots.length} • Sẵn sàng G_READY: {readyCount}/{robots.length}
              </span>
            </div>
          </div>

          {/* Recorded Telemetry Events */}
          <div className={embedded ? 'bg-white p-3 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-3' : 'bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4'}>
            <div className={`${embedded ? 'p-2' : 'p-3'} rounded-xl bg-blue-50 text-blue-600`}>
              <Activity className={embedded ? 'w-5 h-5' : 'w-6 h-6'} />
            </div>
            <div>
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Nhật Ký Phiên Hiện Tại</span>
              <span className="text-xs font-extrabold text-slate-900">
                {logs.length} Sự kiện
              </span>
            </div>
          </div>
        </div>

        {/* Robot List & Command Stream Split */}
        <div className={embedded ? 'flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3' : 'space-y-8'}>
          {/* Robot List */}
          <div className={embedded ? 'lg:col-span-6 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden p-4 flex flex-col gap-3 min-h-0' : 'bg-white rounded-2xl sm:rounded-3xl border border-slate-200 shadow-sm overflow-hidden p-5 sm:p-6 space-y-4'}>
            <h2 className={`${embedded ? 'shrink-0 text-sm sm:text-base' : 'text-sm sm:text-base'} font-extrabold text-slate-900 flex items-center gap-2`}>
              <Bot className="w-5 h-5 text-brand-600" />
              <span>Danh Sách Thiết Bị AMR</span>
            </h2>
            
            <div className={embedded ? 'flex-1 min-h-0 overflow-y-auto pr-1 grid grid-cols-1 sm:grid-cols-2 gap-3 content-start' : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4'}>
              {robots.map(r => (
                <div key={r.id} className={`border border-slate-200/80 rounded-2xl ${embedded ? 'p-3.5 space-y-2.5' : 'p-4 space-y-3'} shadow-xs hover:border-slate-300 transition-all`}>
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="text-sm font-black text-slate-800">{r.name}</h3>
                      <code className="text-xs text-slate-400 font-mono">Mã: {r.id.substring(0, 8)}</code>
                    </div>
                    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${getStatusColor(r.status)}`}>
                      {r.status.toUpperCase()}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs font-bold text-slate-600 bg-slate-50/50 p-2.5 rounded-xl border border-slate-200/40">
                    <div className="space-y-0.5">
                      <span className="text-slate-400 block text-[11px] uppercase tracking-wider">Vị trí</span>
                      <span>
                        {r.poseValid && r.livePose
                          ? `Live: (${r.livePose.x.toFixed(3)}m, ${r.livePose.y.toFixed(3)}m)`
                          : typeof r.metricX === 'number' && typeof r.metricY === 'number'
                            ? `Gần nhất: (${r.metricX.toFixed(3)}m, ${r.metricY.toFixed(3)}m)`
                            : 'Chưa có định vị hợp lệ'}
                      </span>
                    </div>
                    <div className="space-y-0.5">
                      <span className="text-slate-400 block text-[11px] uppercase tracking-wider">Phần trăm Pin</span>
                      <span className="flex items-center gap-1">
                        <Battery className="w-3.5 h-3.5 text-slate-400" />
                        {r.socValid && r.batteryLevel !== undefined
                          ? `${r.batteryLevel.toFixed(0)}%`
                          : typeof r.voltage === 'number'
                            ? `${r.voltage.toFixed(2)}V (Chưa đo SOC)`
                            : 'Chưa đo SOC'}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5 text-[11px] font-bold">
                    <span className={`px-2 py-0.5 rounded-full border ${r.isOnline ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-100 text-slate-500 border-slate-200'}`}>
                      Kết nối: {r.isOnline ? 'Online' : 'Offline'}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full border ${(r.emergencyStopped || r.motionLocked) ? 'bg-rose-50 text-rose-700 border-rose-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200'}`}>
                      An toàn: {(r.emergencyStopped || r.motionLocked) ? 'Khóa (E-Stop)' : 'Bình thường'}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full border ${r.dispatchReady ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'}`}>
                      Điều phối: {r.dispatchReady ? 'Sẵn sàng' : 'Chưa sẵn sàng'}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400 font-semibold">
                    Heartbeat: {r.lastHeartbeatAt ? new Date(r.lastHeartbeatAt).toLocaleTimeString('vi-VN') : '—'} • Telemetry: {r.lastTelemetryAt ? new Date(r.lastTelemetryAt).toLocaleTimeString('vi-VN') : '—'}
                  </div>

                  <div className="flex justify-between items-center text-xs text-slate-400 font-semibold pt-1 border-t border-slate-100">
                    <span>Địa chỉ mạng: {r.ipAddress || 'Chưa ghi nhận'}</span>
                  </div>
                </div>
              ))}

              {robots.length === 0 && !loading && (
                <p className="col-span-full text-center py-8 text-slate-400 text-xs">Chưa có thiết bị AMR nào đang kết nối.</p>
              )}
            </div>
          </div>

          {/* Command Log Stream */}
          <div className={embedded ? 'lg:col-span-6 bg-slate-950 border border-slate-800 rounded-2xl p-4 shadow-xl flex flex-col min-h-[260px] lg:min-h-0 flex-1 dark-scrollbar' : 'bg-slate-950 border border-slate-800 rounded-2xl sm:rounded-3xl p-5 sm:p-6 shadow-xl flex flex-col h-[420px] dark-scrollbar'}>
            <div className={`flex justify-between items-center border-b border-slate-800 ${embedded ? 'pb-3' : 'pb-4'} shrink-0`}>
              <h2 className="text-sm font-black text-slate-200 tracking-wide flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                <span>Nhật Ký Điều Hướng Thiết Bị</span>
              </h2>
              <button
                type="button"
                disabled={logs.length === 0}
                onClick={() => setIsClearLogsConfirmOpen(true)}
                className="text-xs text-slate-400 hover:text-slate-200 transition-all font-bold px-2.5 py-1 bg-slate-900 border border-slate-800 rounded-lg cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Xóa Nhật Ký
              </button>
            </div>

            <div className={`flex-1 min-h-0 overflow-y-auto dark-scrollbar font-mono text-xs text-slate-300 space-y-1.5 ${embedded ? 'mt-3' : 'mt-4'} pr-2`}>
              {logs.length === 0 ? (
                <div className="h-full flex items-center justify-center text-slate-500 text-xs">
                  Chưa có bản ghi nhật ký nào trong phiên hiện tại.
                </div>
              ) : (
                logs.map((log, index) => (
                  <div key={index} className="hover:bg-slate-900/60 py-0.5 px-2 rounded-md transition-all">
                    <span className="text-slate-500">[{log.timestamp}]</span>{' '}
                    <span className={`${getLogTypeColor(log.type)} font-bold`}>
                      {log.type === 'error' ? '[ERROR]' : log.type === 'warning' ? '[WARN]' : log.type === 'success' ? '[INFO]' : '[DEBUG]'}
                    </span>{' '}
                    <span className="text-slate-300 font-semibold">{log.message}</span>
                  </div>
                ))
              )}
              <div ref={consoleEndRef} />
            </div>
          </div>
        </div>

      </div>

      <DeleteConfirmModal
        theme="dark"
        isOpen={isClearLogsConfirmOpen}
        onClose={() => setIsClearLogsConfirmOpen(false)}
        onConfirm={() => {
          clearLogs();
          setIsClearLogsConfirmOpen(false);
        }}
        title="Xác Nhận Xóa Nhật Ký Điều Hướng"
        subtitle="Nhật Ký Điều Hướng Thiết Bị (Realtime Console)"
        description={
          <>
            Bạn có chắc chắn muốn xóa toàn bộ{' '}
            <strong className="text-white font-extrabold">
              {logs.length} bản ghi nhật ký
            </strong>{' '}
            trong phiên theo dõi hiện tại?
          </>
        }
        warningNote="Các dòng log điều hướng đã xóa sẽ không thể khôi phục trên màn hình console hiện tại."
        chips={[{ label: `${logs.length} bản ghi`, accent: true }]}
        confirmLabel="Xóa Nhật Ký"
      />
    </div>
  );
}
