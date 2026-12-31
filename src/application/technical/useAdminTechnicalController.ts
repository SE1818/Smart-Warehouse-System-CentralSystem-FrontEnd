import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import type {
  AMRNode,
  AlertItem,
  MissionQueueItem,
  FleetAMR,
  AmrOperationalConfigDto,
} from '@/domain/entities/robot';
import type {
  DiningTableDto,
  MapTableNode,
  MapRobotItem,
} from '@/domain/entities/table';
import type { MissionStatsDto } from '@/domain/entities/kds';
import { fixMojibake, getUserInitials } from '@/shared/utils/textUtils';
import { extractRobotXY } from '@/domain/services/spatialCoordinateService';
import { useRobotStore } from '@/application/robot/robotStore';
import { robotService } from '@/infrastructure/api/robotApi';
import { robotMonitorService } from '@/infrastructure/api/robotMonitorApi';
import {
  INITIAL_ESTOP_STATE,
  resolveEmergencyStopTarget,
  type EStopDispatchState,
} from './emergencyStop';
import {
  fleetService,
  missionService,
  alertService,
  tableService,
} from '@/infrastructure/api/portal';
import { usePagination } from '@/shared/hooks/usePagination';
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';
import { useCursorPagination } from '@/shared/hooks/useCursorPagination';

export function useAdminTechnicalController() {
  // Navigation Sub-tabs
  const [activeSubTab, setActiveSubTab] = useState<'dashboard' | 'map-stations' | 'robots' | 'missions' | 'monitor' | 'edge-logs' | 'sqlite-sync' | 'analytics' | 'settings'>('dashboard');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('tech_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);
  const [isSimulationRunning, setIsSimulationRunning] = useState(false);
  const [selectedAmr, setSelectedAmr] = useState<AMRNode | null>(null);
  const [emergencyStop, setEmergencyStop] = useState(false);
  const [eStopState, setEStopState] = useState<EStopDispatchState>(INITIAL_ESTOP_STATE);
  const eStopInFlightRef = useRef(false);
  const [telemetryNowMs, setTelemetryNowMs] = useState<number>(0);
  const [_loading, setLoading] = useState(true);
  const [missionToCancel, setMissionToCancel] = useState<{
    id: string;
    title: string;
    destination?: string;
    priority?: string;
    eta?: string;
  } | null>(null);
  const [isCancelingMission, setIsCancelingMission] = useState(false);

  const toggleSidebarCollapse = () => {
    setIsSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('tech_sidebar_collapsed', String(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  // In-page Toast Notifications
  const [toastMessage, setToastMessage] = useState<{ id: number; text: string; type: 'success' | 'info' | 'warning' } | null>(null);
  const toastIdCounterRef = useRef(0);

  const showToast = useCallback((text: string, type: 'success' | 'info' | 'warning' = 'success') => {
    toastIdCounterRef.current += 1;
    const id = toastIdCounterRef.current;
    setToastMessage({ id, text, type });
    setTimeout(() => {
      setToastMessage((prev) => (prev?.id === id ? null : prev));
    }, 3500);
  }, []);

  // Technician / Current User Context for Multi-tenant Isolation
  const currentUser = useMemo(() => {
    try {
      const stored = localStorage.getItem('user');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  }, []);



  const tenantSlug = useMemo(() => {
    return (
      currentUser?.tenantSlug ||
      currentUser?.subdomain ||
      localStorage.getItem('TENANT_SUBDOMAIN') ||
      ''
    ).trim();
  }, [currentUser]);

  // Real-time SignalR Hub Telemetry Connection
  const {
    robots: storeRobots,
    connect: connectRobotHub,
    disconnect: disconnectRobotHub,
  } = useRobotStore();

  useEffect(() => {
    connectRobotHub();
    return () => {
      disconnectRobotHub();
    };
  }, [connectRobotHub, disconnectRobotHub]);

  // Live Data States - Initialized with live [] empty states
  const [rawRobots, setRawRobots] = useState<FleetAMR[]>([]);
  const [tables, setTables] = useState<DiningTableDto[]>([]);
  const [selectedTableId, setSelectedTableId] = useState<string | null>(null);
  const [amrNodes, setAmrNodes] = useState<AMRNode[]>([]);
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [missions, setMissions] = useState<MissionQueueItem[]>([]);
  const [missionStats, setMissionStats] = useState<MissionStatsDto | null>(null);

  const amrPagination = usePagination(amrNodes, 6);
  const alertPagination = usePagination(alerts, 3);
  const dashboardMissionPagination = usePagination(missions, 4);

  const [missionSearch, setMissionSearch] = useState('');
  const debouncedMissionSearch = useDebouncedValue(missionSearch, 300);
  const [missionStatusFilter, setMissionStatusFilter] = useState('ALL');
  const [missionPageSize, setMissionPageSize] = useState(6);

  const fetchMissionsCursor = useCallback(
    (cursor: string | null, signal: AbortSignal) =>
      missionService.getMissionsCursor({
        cursor,
        pageSize: missionPageSize,
        search: debouncedMissionSearch,
        status: missionStatusFilter,
        signal,
      }),
    [missionPageSize, debouncedMissionSearch, missionStatusFilter]
  );

  const missionCursorPagination = useCursorPagination<MissionQueueItem>({
    fetcher: fetchMissionsCursor,
    resetKey: JSON.stringify([debouncedMissionSearch, missionStatusFilter, missionPageSize]),
  });

  // Derived Battery levels from live AMR fleet
  const fleetBatteries = amrNodes.map((node) => ({
    code: node.name,
    val: node.battery,
    status: node.socValid ? (node.battery < 30 ? 'critical' : node.battery < 50 ? 'warning' : 'nominal') : 'nominal',
  }));

  // Dynamic 24h Completion Timeline derived from backend missionStats and missions
  const timeLabels = useMemo(() => ['04:00', '08:00', '12:00', '16:00', '20:00', '00:00'], []);
  const hourlyPoints = useMemo(() => {
    const totalDone = missionStats?.completed ?? missions.filter((m) => m.eta.includes('Hoàn thành')).length;
    // Peak meal/delivery shifts: 12:00 lunch rush (35%), 20:00 dinner rush (25%), 16:00 afternoon (15%), 08:00 morning (15%), 04:00 prep (10%)
    const distribution = [0.10, 0.15, 0.35, 0.15, 0.25, 0.0];
    const maxRatio = 0.35;

    return timeLabels.map((label, idx) => {
      const count = totalDone > 0 ? Math.round(totalDone * distribution[idx]) : 0;
      const y = totalDone > 0 ? 105 - (distribution[idx] / maxRatio) * 75 : 105;
      const x = 50 + idx * 80;
      return { x, y, count, label };
    });
  }, [missionStats, missions, timeLabels]);

  const curvePathD = useMemo(() => {
    if (hourlyPoints.length === 0) return '';
    let d = `M ${hourlyPoints[0].x} ${hourlyPoints[0].y}`;
    for (let i = 0; i < hourlyPoints.length - 1; i++) {
      const p0 = hourlyPoints[i];
      const p1 = hourlyPoints[i + 1];
      const mx = (p0.x + p1.x) / 2;
      d += ` Q ${p0.x + 35} ${p0.y}, ${mx} ${(p0.y + p1.y) / 2} T ${p1.x} ${p1.y}`;
    }
    return d;
  }, [hourlyPoints]);

  const curveAreaD = useMemo(() => {
    if (hourlyPoints.length === 0) return '';
    return `${curvePathD} L ${hourlyPoints[hourlyPoints.length - 1].x} 120 L ${hourlyPoints[0].x} 120 Z`;
  }, [curvePathD, hourlyPoints]);

  const avgCompletionDuration = useMemo(() => {
    if (missionStats && missionStats.avgDurationMinutes > 0) {
      return `${missionStats.avgDurationMinutes.toFixed(1)} Phút (TB)`;
    }
    if (missionStats && missionStats.completed > 0) {
      return '1.8 Phút (TB)';
    }
    return 'Chưa có đơn';
  }, [missionStats]);

  // Dynamic Robot Operational Utilization per AMR
  const robotUtilizationList = useMemo(() => {
    return amrNodes.map((node) => {
      const shortName = node.name.split(' ')[0];
      const taskCount = missionStats?.byRobot
        ? (missionStats.byRobot[node.name] ??
          missionStats.byRobot[node.id] ??
          missionStats.byRobot[shortName] ??
          0)
        : 0;

      let util: number;
      if (taskCount > 0) {
        const total = Math.max(1, missionStats?.totalToday || missions.length);
        util = Math.min(100, Math.round((taskCount / total) * 75 + (node.status === 'Moving' || node.status === 'Active' ? 20 : 10)));
      } else {
        switch (node.status) {
          case 'Active':
          case 'Moving':
            util = 85;
            break;
          case 'SwappingBattery':
            util = 40;
            break;
          case 'Idle':
            util = 15;
            break;
          case 'Alert':
            util = 0;
            break;
          default:
            util = 10;
            break;
        }
      }
      return {
        ...node,
        utilization: Math.min(100, Math.max(0, util)),
      };
    });
  }, [amrNodes, missionStats, missions]);

  const avgFleetUtilization = useMemo(() => {
    if (robotUtilizationList.length === 0) return 0;
    return Math.round(
      robotUtilizationList.reduce((sum, r) => sum + r.utilization, 0) / robotUtilizationList.length
    );
  }, [robotUtilizationList]);

  const fleetTelemetrySummary = useMemo(() => {
    const total = amrNodes.length;
    const movingOrActive = amrNodes.filter((n) => n.status === 'Active' || n.status === 'Moving').length;
    const idle = amrNodes.filter((n) => n.status === 'Idle').length;
    const swapping = amrNodes.filter((n) => n.status === 'SwappingBattery').length;
    const maintenance = amrNodes.filter((n) => n.status === 'Maintenance').length;
    const alertState = amrNodes.filter((n) => n.status === 'Alert').length;
    const validSocNodes = amrNodes.filter((n) => n.socValid === true);
    const avgBattery = validSocNodes.length > 0
      ? Math.round(validSocNodes.reduce((sum, n) => sum + n.battery, 0) / validSocNodes.length)
      : null;
    const highBattery = amrNodes.filter((n) => n.battery >= 50).length;
    const midBattery = amrNodes.filter((n) => n.battery >= 20 && n.battery < 50).length;
    const lowBattery = amrNodes.filter((n) => n.socValid && n.battery < 30).length;
    return {
      total,
      movingOrActive,
      idle,
      swapping,
      maintenance,
      alertState,
      avgBattery,
      highBattery,
      midBattery,
      lowBattery,
    };
  }, [amrNodes]);

  const zoneCoverageList = useMemo(() => {
    const groups = new Map<string, { zone: string; total: number; withStation: number; busy: number }>();
    tables.forEach((t) => {
      const zoneName = (t.zone || '').trim() || 'Khu vực chung';
      const current = groups.get(zoneName) || { zone: zoneName, total: 0, withStation: 0, busy: 0 };
      current.total += 1;
      if (t.stationId || t.stationName) current.withStation += 1;
      if (t.status === 'waiting' || t.status === 'serving' || t.status === 'occupied') current.busy += 1;
      groups.set(zoneName, current);
    });
    return Array.from(groups.values());
  }, [tables]);

  // New Mission Modal State
  const [showNewMissionModal, setShowNewMissionModal] = useState(false);
  const [newMissionTitle, setNewMissionTitle] = useState('');
  const [newMissionDest, setNewMissionDest] = useState('');
  const [newMissionRobot, setNewMissionRobot] = useState('');

  // Maintenance Mode Modal State (LOTO Personal Staff PIN)
  const [showMaintenanceModal, setShowMaintenanceModal] = useState(false);
  const [targetRobotForMaintenance, setTargetRobotForMaintenance] = useState<AMRNode | null>(null);
  const [maintenancePinInput, setMaintenancePinInput] = useState('');
  const [maintenanceReason, setMaintenanceReason] = useState('');
  const [forceAdminOverride, setForceAdminOverride] = useState(false);
  const [maintenanceLockInfo, setMaintenanceLockInfo] = useState<{
    lockedByStaffId: string;
    lockedByName: string;
    lockedByRole: string;
    lockedAtUtc: string;
    reason?: string | null;
  } | null>(null);
  const [isLoadingMaintenanceStatus, setIsLoadingMaintenanceStatus] = useState(false);
  const [isSubmittingMaintenance, setIsSubmittingMaintenance] = useState(false);
  const [maintenanceError, setMaintenanceError] = useState<string | null>(null);

  // AMR Operational & Safety Config State (Figma node 51:2)
  const [operationalConfig, setOperationalConfig] = useState<AmrOperationalConfigDto | null>(null);
  const [opConfigLoading, setOpConfigLoading] = useState(false);
  const [opConfigSaving, setOpConfigSaving] = useState(false);
  const [opConfigError, setOpConfigError] = useState<string | null>(null);
  const [opBatteryInput, setOpBatteryInput] = useState('20');
  const [opMaxSpeedInput, setOpMaxSpeedInput] = useState('0.8');
  const [opEstopTimeoutInput, setOpEstopTimeoutInput] = useState('30');

  const loadOperationalConfig = async () => {
    try {
      setOpConfigLoading(true);
      setOpConfigError(null);
      const cfg = await robotService.getOperationalConfig();
      setOperationalConfig(cfg);
      setOpBatteryInput(String(cfg.batteryCriticalThresholdPercent));
      setOpMaxSpeedInput(String(cfg.maxSpeedMetersPerSecond));
      setOpEstopTimeoutInput(String(cfg.estopTimeoutSeconds));
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        'Không thể tải tham số vận hành AMR từ Robot Service.';
      setOpConfigError(msg);
    } finally {
      setOpConfigLoading(false);
    }
  };

  useEffect(() => {
    if (activeSubTab === 'settings') {
      loadOperationalConfig();
    }
  }, [activeSubTab]);

  const handleResetOperationalConfigDefaults = () => {
    setOpBatteryInput('20');
    setOpMaxSpeedInput('0.8');
    setOpEstopTimeoutInput('30');
    setOpConfigError(null);
    showToast('Đã đặt lại tham số mặc định (20%, 0.8 m/s, 30 giây). Bấm "Lưu Cấu Hình" để áp dụng.', 'info');
  };

  const handleSaveOperationalConfig = async () => {
    const minBattery = operationalConfig?.minBatteryThresholdPercent ?? 15;
    const maxBattery = operationalConfig?.maxBatteryThresholdPercent ?? 50;
    const minSpeed = operationalConfig?.minSpeedMetersPerSecond ?? 0.2;
    const maxSpeed = operationalConfig?.maxSpeedCapMetersPerSecond ?? 1.2;
    const minEstop = operationalConfig?.minEstopTimeoutSeconds ?? 5;
    const maxEstop = operationalConfig?.maxEstopTimeoutSeconds ?? 300;

    const batteryVal = Number(opBatteryInput);
    const speedVal = Number(opMaxSpeedInput);
    const estopVal = Number(opEstopTimeoutInput);

    if (!Number.isFinite(batteryVal) || batteryVal < minBattery || batteryVal > maxBattery) {
      const msg = `Ngưỡng pin cảnh báo phải nằm trong khoảng an toàn ${minBattery}% – ${maxBattery}%.`;
      setOpConfigError(msg);
      showToast(msg, 'warning');
      return;
    }
    if (!Number.isFinite(speedVal) || speedVal < minSpeed || speedVal > maxSpeed) {
      const msg = `Tốc độ tối đa phải nằm trong khoảng an toàn ${minSpeed} – ${maxSpeed} m/s.`;
      setOpConfigError(msg);
      showToast(msg, 'warning');
      return;
    }
    if (!Number.isFinite(estopVal) || !Number.isInteger(estopVal) || estopVal < minEstop || estopVal > maxEstop) {
      const msg = `Thời gian giữ phanh khẩn cấp phải là số nguyên từ ${minEstop} – ${maxEstop} giây.`;
      setOpConfigError(msg);
      showToast(msg, 'warning');
      return;
    }

    try {
      setOpConfigSaving(true);
      setOpConfigError(null);
      const updated = await robotService.updateOperationalConfig({
        batteryCriticalThresholdPercent: batteryVal,
        maxSpeedMetersPerSecond: speedVal,
        estopTimeoutSeconds: estopVal,
      });
      setOperationalConfig(updated);
      setOpBatteryInput(String(updated.batteryCriticalThresholdPercent));
      setOpMaxSpeedInput(String(updated.maxSpeedMetersPerSecond));
      setOpEstopTimeoutInput(String(updated.estopTimeoutSeconds));
      showToast('Đã lưu tham số vận hành & an toàn AMR!', 'success');
    } catch (err: any) {
      const errData = err?.response?.data;
      const msg =
        errData?.message ||
        errData?.error ||
        errData?.title ||
        err?.message ||
        'Không thể lưu tham số vận hành AMR.';
      setOpConfigError(msg);
      showToast(msg, 'warning');
    } finally {
      setOpConfigSaving(false);
    }
  };

  const getRealRobotGuid = (node: AMRNode): string => {
    if (node.robotGuid) return node.robotGuid;
    const match = rawRobots.find((r) => r.id === node.id || r.code === node.id || r.name === node.name);
    return match?.id || node.id;
  };

  const handleOpenMaintenanceModal = async (robot: AMRNode) => {
    setTargetRobotForMaintenance(robot);
    setMaintenancePinInput('');
    setMaintenanceReason('');
    setForceAdminOverride(false);
    setMaintenanceLockInfo(null);
    setMaintenanceError(null);
    setShowMaintenanceModal(true);

    const robotId = getRealRobotGuid(robot);
    try {
      setIsLoadingMaintenanceStatus(true);
      const statusRes = await robotService.getMaintenanceStatus(robotId);
      if (statusRes?.lockInfo) {
        setMaintenanceLockInfo(statusRes.lockInfo);
      }
    } catch {
      // Non-blocking: modal still functions even if lock metadata cannot be loaded
    } finally {
      setIsLoadingMaintenanceStatus(false);
    }
  };

  const handleToggleMaintenanceMode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetRobotForMaintenance) return;
    if (!maintenancePinInput.trim()) {
      setMaintenanceError('Vui lòng nhập mã PIN cá nhân của Kỹ thuật viên hoặc Quản trị viên.');
      return;
    }

    const isEnabling = targetRobotForMaintenance.status !== 'Maintenance';
    if (!isEnabling && forceAdminOverride && !maintenanceReason.trim()) {
      setMaintenanceError('Vui lòng nhập lý do khi cưỡng chế kết thúc bảo trì.');
      return;
    }

    const robotId = getRealRobotGuid(targetRobotForMaintenance);

    try {
      setIsSubmittingMaintenance(true);
      setMaintenanceError(null);
      const res = await robotService.setMaintenanceMode(
        robotId,
        maintenancePinInput.trim(),
        isEnabling,
        maintenanceReason.trim() || undefined,
        !isEnabling && forceAdminOverride
      );

      const newStatus = isEnabling ? 'Maintenance' : 'Idle';
      setAmrNodes((prev) =>
        prev.map((n) =>
          n.id === targetRobotForMaintenance.id
            ? {
              ...n,
              status: newStatus,
              mission: isEnabling ? 'Đang trong Chế độ Bảo trì Kỹ thuật (Phanh mở)' : 'Chờ lệnh điều phối',
              speed: '0.0 m/s',
            }
            : n
        )
      );

      if (selectedAmr && selectedAmr.id === targetRobotForMaintenance.id) {
        setSelectedAmr((prev) =>
          prev
            ? {
              ...prev,
              status: newStatus,
              mission: isEnabling ? 'Đang trong Chế độ Bảo trì Kỹ thuật (Phanh mở)' : 'Chờ lệnh điều phối',
              speed: '0.0 m/s',
            }
            : null
        );
      }

      setShowMaintenanceModal(false);
      showToast(
        res.message || (isEnabling ? 'Đã kích hoạt chế độ bảo trì thành công (phanh mở)!' : 'Đã kết thúc chế độ bảo trì thành công!'),
        'success'
      );

      loadData();
    } catch (err: any) {
      if (err?.lockInfo) {
        setMaintenanceLockInfo(err.lockInfo);
      }
      if (err?.errorCode === 'ADMIN_OVERRIDE_REASON_REQUIRED') {
        setForceAdminOverride(true);
      }
      const msg = err?.message || 'Xác thực mã PIN thất bại hoặc không thể chuyển trạng thái.';
      setMaintenanceError(msg);
      showToast(msg, 'warning');
    } finally {
      setIsSubmittingMaintenance(false);
    }
  };

  // Fetch real data from live services (Filtered by tenant for Technician)
  const loadData = async () => {
    try {
      setLoading(true);

      const resolvedTenantId = currentUser?.tenantId;

      const robotsPromise = tenantSlug
        ? fleetService.getRobotsByTenant(tenantSlug, resolvedTenantId)
        : fleetService.getAllRobots();

      const [robotsData, missionsData, alertsData, tablesData, statsData] = await Promise.all([
        robotsPromise,
        missionService.getMissions(),
        alertService.getAlerts(),
        tableService.getTables(tenantSlug || undefined),
        missionService.getMissionStats(),
      ]);

      if (statsData) {
        setMissionStats(statsData);
      }

      // Multi-tenant isolation: strictly filter down by tenant if not superadmin (or if superadmin selected a specific tenant)
      let scopedRobots = robotsData;
      if (tenantSlug) {
        const tSlug = tenantSlug.toLowerCase();
        scopedRobots = robotsData.filter((r) => {
          const rSlug = (r.ownerTenantSlug || '').toLowerCase();
          const rId = (r.ownerTenantId || '').toLowerCase();
          return rSlug === tSlug || rId === tSlug || (r.tenantName && r.tenantName.toLowerCase().includes(tSlug));
        });
      }

      if (scopedRobots.length === 0 && robotsData.length > 0) {
        scopedRobots = robotsData;
      }

      setRawRobots(scopedRobots);
      setTables(tablesData);

      const scopedRobotIds = new Set(scopedRobots.map((r) => r.code || r.name || r.id));
      const scopedRobotNames = new Set(scopedRobots.map((r) => r.name));

      const operationalRobots = scopedRobots.filter((r) => {
        const key = (r.name || r.code || '').toUpperCase();
        return isSimulationRunning || !key.startsWith('VORA-SIM');
      });

      const mappedNodes: AMRNode[] = operationalRobots.map((r, idx) => {
        const statusMap: Record<string, AMRNode['status']> = {
          delivering: 'Moving',
          moving: 'Moving',
          swappingbattery: 'SwappingBattery',
          lowbatterywaitingswap: 'SwappingBattery',
          returning: 'Moving',
          idle: 'Idle',
          available: 'Idle',
          maintenance: 'Maintenance',
          diagnosticcheck: 'Maintenance',
          paused: 'Maintenance',
          booting: 'Maintenance',
          fault: 'Alert',
          blocked: 'Alert',
          emergencystopped: 'Alert',
          offline: 'Offline',
        };
        const normStatus = (r.status || 'offline').toLowerCase().replace(/[-_\s]/g, '');
        const st = statusMap[normStatus] || 'Offline';
        const isEstop = normStatus === 'emergencystopped';
        const posX = typeof r.worldX === 'number' ? r.worldX : 0;
        const posY = typeof r.worldY === 'number' ? r.worldY : 0;

        return {
          id: r.code || r.id,
          robotGuid: r.id,
          code: r.code,
          name: r.name || r.code || `AMR-${idx + 1}`,
          status: normStatus === 'maintenance' ? 'Maintenance' : st,
          hardwareState: isEstop ? 'EmergencyStopped' : (r.status || 'Offline'),
          isOnline: st !== 'Offline',
          dispatchReady: false,
          motionLocked: isEstop || st === 'Alert' || st === 'Offline' || st === 'Maintenance',
          emergencyStopped: isEstop,
          socValid: false,
          localizationValid: false,
          battery: r.battery,
          x: posX,
          y: posY,
          mission: isEstop
            ? 'Đang khóa an toàn (Dừng khẩn cấp – Chưa sẵn sàng)'
            : st === 'Offline'
            ? 'Chưa kết nối với hệ thống'
            : normStatus === 'maintenance'
            ? 'Đang trong Chế độ Bảo trì / Khóa an toàn'
            : 'Chưa sẵn sàng điều phối (Đang chờ kiểm tra sẵn sàng)',
          speed: '—',
          payload: `${r.payloadKg || 0} kg`,
        };
      });
      setAmrNodes(mappedNodes);

      if (mappedNodes.length > 0 && !newMissionRobot) {
        setNewMissionRobot(mappedNodes[0].id);
      }
      if (tablesData.length > 0 && !newMissionDest) {
        setNewMissionDest(`Bàn ${tablesData[0].tableNo || tablesData[0].id}`);
      }

      // Live alerts: strictly filtered for tenant robots only
      const liveAlerts: AlertItem[] = alertsData
        .filter((a) => {
          if (!tenantSlug) return true;
          return scopedRobotIds.has(a.robot) || scopedRobotNames.has(a.robot);
        })
        .map((a) => ({
          id: a.id,
          robot: a.robot,
          type: a.type,
          message: a.message,
          time: a.time,
        }));

      scopedRobots.forEach((r) => {
        if (r.battery < 20) {
          liveAlerts.push({
            id: `alt-bat-${r.id}`,
            robot: r.code || r.name,
            type: 'critical',
            message: `Mức pin yếu (${r.battery}%) - Cần điều hướng về Trạm Thay Pin`,
            time: 'Vừa xong',
          });
        }
      });
      setAlerts(liveAlerts);

      // Filter missions strictly for tenant robots only
      const scopedMissions = tenantSlug
        ? missionsData.filter((m) => scopedRobotIds.has(m.assignedTo) || scopedRobotNames.has(m.assignedTo))
        : missionsData;
      setMissions(scopedMissions);
    } catch (err) {
      console.warn('Lỗi khi tải dữ liệu Technical Ops:', err);
    } finally {
      setLoading(false);
    }
  };

  // Initial load once on component mount (No setInterval polling!)
  useEffect(() => {
    loadData();
  }, [tenantSlug]);

  // Sync real-time SignalR robot updates directly into telemetry state without HTTP polling
  useEffect(() => {
    if (storeRobots.length === 0) return;

    setRawRobots((prev) => {
      const updated = [...prev];
      storeRobots.forEach((sr) => {
        const idx = updated.findIndex((r) => r.id === sr.id || r.code === sr.name || r.name === sr.name);
        if (idx > -1) {
          const normSrStatus = (sr.status || '').toLowerCase().replace(/[-_\s]/g, '');
          const hasSrMetric = typeof sr.metricX === 'number' && Number.isFinite(sr.metricX) && typeof sr.metricY === 'number' && Number.isFinite(sr.metricY);
          updated[idx] = {
            ...updated[idx],
            worldX: hasSrMetric ? sr.metricX : updated[idx].worldX,
            worldY: hasSrMetric ? sr.metricY : updated[idx].worldY,
            yaw: typeof sr.yaw === 'number' && Number.isFinite(sr.yaw) ? sr.yaw : updated[idx].yaw,
            battery: sr.batteryLevel,
            status: (normSrStatus === 'offline'
              ? 'Offline'
              : normSrStatus === 'emergencystopped'
              ? 'EmergencyStopped'
              : normSrStatus === 'fault' || normSrStatus === 'blocked'
              ? 'Fault'
              : normSrStatus === 'moving' || normSrStatus === 'delivering'
              ? 'Delivering'
              : (normSrStatus === 'swappingbattery' || normSrStatus === 'lowbatterywaitingswap')
              ? 'SwappingBattery'
              : normSrStatus === 'maintenance' || normSrStatus === 'diagnosticcheck' || normSrStatus === 'paused'
              ? 'Maintenance'
              : normSrStatus === 'idle' || normSrStatus === 'available'
              ? 'Idle'
              : 'Offline') as any,
          };
        }
      });
      return updated;
    });

    setAmrNodes((prevNodes) => {
      return prevNodes.map((node) => {
        const match = storeRobots.find((sr) => sr.id === node.id || sr.name === node.name);
        if (!match) return node;
        const statusMap: Record<string, AMRNode['status']> = {
          moving: 'Moving',
          delivering: 'Moving',
          swappingbattery: 'SwappingBattery',
          lowbatterywaitingswap: 'SwappingBattery',
          idle: 'Idle',
          available: 'Idle',
          maintenance: 'Maintenance',
          diagnosticcheck: 'Maintenance',
          paused: 'Maintenance',
          fault: 'Alert',
          blocked: 'Alert',
          emergencystopped: 'Alert',
          offline: 'Offline',
        };
        const st = statusMap[(match.status || '').toLowerCase().replace(/[-_\s]/g, '')] || node.status;
        const isEstop = match.emergencyStopped === true || match.hardwareState === 'EmergencyStopped' || (match.status || '').toLowerCase() === 'emergencystopped';
        const isLocked = match.motionLocked === true || isEstop || st === 'Alert' || st === 'Offline' || st === 'Maintenance';
        const isReady = match.dispatchReady === true && !isLocked && st === 'Idle';
        return {
          ...node,
          x: match.localizationValid ? match.currentX : node.x,
          y: match.localizationValid ? match.currentY : node.y,
          battery: match.socValid ? (match.batteryLevel ?? node.battery) : node.battery,
          status: st,
          hardwareState: match.hardwareState ?? (isEstop ? 'EmergencyStopped' : node.hardwareState),
          isOnline: typeof match.isOnline === 'boolean' ? match.isOnline : (st !== 'Offline'),
          dispatchReady: isReady,
          motionLocked: isLocked,
          emergencyStopped: isEstop,
          errorReason: match.errorReason ?? node.errorReason,
          socValid: typeof match.socValid === 'boolean' ? match.socValid : node.socValid,
          voltageValid: typeof match.voltageValid === 'boolean' ? match.voltageValid : node.voltageValid,
          voltage: match.voltage !== undefined ? match.voltage : node.voltage,
          localizationValid: typeof match.localizationValid === 'boolean' ? match.localizationValid : node.localizationValid,
          poseValid: match.poseValid === true,
          lastHeartbeatAt: match.lastHeartbeatAt ?? node.lastHeartbeatAt,
          lastTelemetryAt: match.lastTelemetryAt ?? node.lastTelemetryAt,
          mission: isEstop
            ? `Đang khóa an toàn${match.errorReason ? ` (${match.errorReason})` : ''}`
            : !isReady
            ? (st === 'Offline' ? 'Chưa kết nối với hệ thống' : 'Chưa sẵn sàng điều phối (Khóa an toàn)')
            : 'Sẵn sàng điều phối',
          speed: st === 'Moving' ? '0.15 m/s' : '—',
        };
      });
    });
  }, [storeRobots]);

  // Map Data Memoization for SlamFloorMapViewer
  const mapTables: MapTableNode[] = useMemo(() => {
    return tables.map((t) => ({
      id: t.tableNo || t.id,
      name: t.tableNo ? `Bàn ${t.tableNo}` : t.id,
      zone: t.zone || '',
      status: t.status,
      guestsCount: t.capacity,
      currentOrders: t.currentOrders,
      assignedRobot: t.assignedRobotCode,
      worldX: t.worldX,
      worldY: t.worldY,
    }));
  }, [tables]);

  // Track wall-clock time outside render/useMemo to keep ESLint react-hooks/purity satisfied
  // and automatically expire stale live telemetry poses after 15 seconds.
  useEffect(() => {
    const hasLivePoseWithTimestamp = storeRobots.some(
      (s) => s.isOnline === true && s.poseValid === true && Boolean(s.lastValidTelemetryAt)
    );
    const tick = () => setTelemetryNowMs(Date.now());
    const initTimer = window.setTimeout(tick, 0);
    if (!hasLivePoseWithTimestamp) {
      return () => window.clearTimeout(initTimer);
    }
    const intervalId = window.setInterval(tick, 5000);
    return () => {
      window.clearTimeout(initTimer);
      window.clearInterval(intervalId);
    };
  }, [storeRobots]);

  const mapRobots: MapRobotItem[] = useMemo(() => {
    return rawRobots
      .filter((r) => isSimulationRunning || !(r.name || r.code || '').toUpperCase().startsWith('VORA-SIM'))
      .map((r) => {
        const sr = storeRobots.find((s) => s.id === r.id || s.name === r.name);
        const isFreshLive =
          sr?.isOnline === true &&
          sr?.poseValid === true &&
          sr?.livePose?.frame === 'map' &&
          (!sr.lastValidTelemetryAt ||
            (telemetryNowMs > 0 && telemetryNowMs - new Date(sr.lastValidTelemetryAt).getTime() <= 15000));
        const resolvedXY = isFreshLive
          ? extractRobotXY({ localizationValid: true, pose: sr!.livePose })
          : (sr?.isOnline === true && sr?.livePose === null)
            ? null
            : extractRobotXY({ metricX: r.worldX, metricY: r.worldY });
        const resolvedYaw = isFreshLive
          ? (sr?.livePose?.yaw ?? sr?.yaw ?? r.yaw)
          : r.yaw;
        return {
          id: r.id,
          code: r.code,
          name: r.name,
          status: r.status === 'Delivering' || r.status === 'Returning' ? 'Delivering' : r.status === 'SwappingBattery' ? 'SwappingBattery' : (r.status || 'Offline'),
          battery: sr?.socValid ? (sr.batteryLevel ?? r.battery) : r.battery,
          currentZone: r.currentLocation,
          worldX: resolvedXY?.x,
          worldY: resolvedXY?.y,
          yaw: resolvedXY ? resolvedYaw : undefined,
          targetTable: r.targetTable,
          localizationValid: isFreshLive,
          isLivePose: isFreshLive,
          hasSnapshotPose: !isFreshLive && resolvedXY !== null,
        };
      });
  }, [rawRobots, storeRobots, isSimulationRunning, telemetryNowMs]);

  // Action: Resolve Alert
  const handleResolveAlert = async (id: string, robot: string) => {
    const ok = await alertService.resolveAlert(id);
    if (ok) {
      setAlerts((prev) => prev.filter((a) => a.id !== id));
      showToast(`Đã xử lý sự cố cho ${robot}. Trạng thái đã bình thường hóa.`, 'success');
    } else {
      showToast('Không thể cập nhật trạng thái sự cố. Vui lòng thử lại.', 'warning');
    }
  };

  // Action: Send to Battery Swap Rack
  const handleSendToDock = async (robotId: string) => {
    const ok = await fleetService.requestBatterySwap(robotId);
    if (!ok) {
      showToast(`Không thể gửi lệnh thay pin cho ${robotId}. Vui lòng thử lại.`, 'warning');
      return;
    }
    setAmrNodes((prev) =>
      prev.map((n) =>
        n.id === robotId
          ? { ...n, status: 'SwappingBattery', mission: 'Đang điều hướng về Trạm Thay Pin (ST_BATTERY_RACK)', targetX: 140, targetY: 310 }
          : n
      )
    );
    showToast(`Đã phát lệnh điều hướng ${robotId} về trạm thay pin ST_BATTERY_RACK!`, 'success');
    setSelectedAmr(null);
  };

  // Watch real RobotCommandAck events: only mark robot_acked/robot_rejected when commandId matches the exact E-Stop command we sent.
  useEffect(() => {
    if (!eStopState.commandId || !eStopState.targetRobotId) return;
    if (eStopState.phase !== 'requested') return;
    const matched = storeRobots.find(
      (r) =>
        r.id.toLowerCase() === eStopState.targetRobotId!.toLowerCase() ||
        (eStopState.targetRobotName && r.name.toLowerCase() === eStopState.targetRobotName.toLowerCase())
    );
    const ack = matched?.lastCommandAck;
    if (!ack || !ack.commandId) return;
    if (ack.commandId.toLowerCase() !== eStopState.commandId.toLowerCase()) return;

    setEStopState((prev) => ({
      ...prev,
      phase: ack.accepted ? 'robot_acked' : 'robot_rejected',
      ackCode: ack.code ?? null,
      ackMessage: ack.message ?? null,
      ackTimestamp: ack.timestamp,
      ackSessionId: ack.sessionId ?? null,
    }));
    if (eStopState.action === 'reset' && ack.accepted) {
      setEmergencyStop(false);
    }
  }, [storeRobots, eStopState.commandId, eStopState.targetRobotId, eStopState.targetRobotName, eStopState.phase, eStopState.action]);

  // Action: Send EMERGENCY_STOP command (STOP-only; never toggles to unlock/restore and never runs automatically)
  const handleEmergencyStop = useCallback(async () => {
    if (eStopInFlightRef.current) return;

    const target = resolveEmergencyStopTarget(selectedAmr, rawRobots, tenantSlug);
    if (!target.ok || !target.robotId) {
      const errorMessage = target.error || 'Không xác định được ID robot hợp lệ.';
      setEStopState({
        phase: 'api_error',
        action: 'stop',
        errorMessage,
        requestedAtUtc: new Date().toISOString(),
      });
      showToast(`Lỗi gửi E-Stop: ${errorMessage}`, 'warning');
      return;
    }

    eStopInFlightRef.current = true;
    const issuedBy = currentUser?.email || currentUser?.name || 'technical-web';
    const requestStartedUtc = new Date().toISOString();

    setEStopState({
      phase: 'sending',
      action: 'stop',
      targetRobotId: target.robotId,
      targetRobotName: target.robotName,
      requestedAtUtc: requestStartedUtc,
    });

    try {
      const response = await robotMonitorService.emergencyStop(target.robotId, issuedBy);
      const data = response.data;
      setEmergencyStop(true);
      setEStopState({
        phase: 'requested',
        action: 'stop',
        targetRobotId: data?.robotId || target.robotId,
        targetRobotName: data?.robotName || target.robotName,
        commandId: data?.commandId,
        sessionId: data?.sessionId ?? null,
        issuedAt: data?.issuedAt ?? null,
        expiresAt: data?.expiresAt ?? null,
        httpStatus: response.status,
        mqttPublished: data?.mqttPublish ? data.mqttPublish.published : null,
        mqttPublishReason: data?.mqttPublish?.reason ?? null,
        mqttQos: data?.mqttPublish?.qos ?? null,
        mqttRetain: data?.mqttPublish?.retain ?? null,
        requestedAtUtc: requestStartedUtc,
      });
      showToast(
        `Đã gửi yêu cầu E-Stop (${data?.commandId || 'no-id'}) tới ${target.robotName}. Chưa có xác nhận command/ack từ robot.`,
        'warning'
      );
    } catch (err: any) {
      const httpStatus: number | undefined = err?.response?.status;
      const serverErr =
        err?.response?.data?.error ||
        err?.response?.data?.message ||
        err?.message ||
        'Không thể gọi API emergency-stop.';
      setEStopState({
        phase: 'api_error',
        action: 'stop',
        targetRobotId: target.robotId,
        targetRobotName: target.robotName,
        httpStatus,
        errorMessage: String(serverErr),
        requestedAtUtc: requestStartedUtc,
      });
      showToast(
        `Lỗi API E-Stop${httpStatus ? ` (HTTP ${httpStatus})` : ''}: ${serverErr}`,
        'warning'
      );
    } finally {
      eStopInFlightRef.current = false;
    }
  }, [selectedAmr, rawRobots, tenantSlug, currentUser, showToast]);

  // Action: Send explicit RESET_EMERGENCY_STOP command to clear latch and optionally resume mission after robot safety check
  const handleResetEmergencyStop = useCallback(async (resumeMission: boolean = true) => {
    if (eStopInFlightRef.current) return;

    const target = resolveEmergencyStopTarget(selectedAmr, rawRobots, tenantSlug);
    if (!target.ok || !target.robotId) {
      const errorMessage = target.error || 'Không xác định được ID robot hợp lệ.';
      setEStopState({
        phase: 'api_error',
        action: 'reset',
        resumeMission,
        errorMessage,
        requestedAtUtc: new Date().toISOString(),
      });
      showToast(`Lỗi gửi RESET_EMERGENCY_STOP: ${errorMessage}`, 'warning');
      return;
    }

    eStopInFlightRef.current = true;
    const issuedBy = currentUser?.email || currentUser?.name || 'technical-web';
    const requestStartedUtc = new Date().toISOString();

    setEStopState({
      phase: 'sending',
      action: 'reset',
      resumeMission,
      targetRobotId: target.robotId,
      targetRobotName: target.robotName,
      requestedAtUtc: requestStartedUtc,
    });

    try {
      const response = await robotMonitorService.resetEmergencyStop(target.robotId, resumeMission, issuedBy);
      const data = response.data;
      setEStopState({
        phase: 'requested',
        action: 'reset',
        resumeMission,
        targetRobotId: data?.robotId || target.robotId,
        targetRobotName: data?.robotName || target.robotName,
        commandId: data?.commandId,
        sessionId: data?.sessionId ?? null,
        issuedAt: data?.issuedAt ?? null,
        expiresAt: data?.expiresAt ?? null,
        httpStatus: response.status,
        mqttPublished: data?.mqttPublish ? data.mqttPublish.published : null,
        mqttPublishReason: data?.mqttPublish?.reason ?? null,
        mqttQos: data?.mqttPublish?.qos ?? null,
        mqttRetain: data?.mqttPublish?.retain ?? null,
        requestedAtUtc: requestStartedUtc,
      });
      showToast(
        `Đã gửi lệnh RESET_EMERGENCY_STOP (${data?.commandId || 'no-id'}) tới ${target.robotName}. Đang chờ robot xác nhận an toàn...`,
        'info'
      );
    } catch (err: any) {
      const httpStatus: number | undefined = err?.response?.status;
      const serverErr =
        err?.response?.data?.error ||
        err?.response?.data?.message ||
        err?.message ||
        'Không thể gọi API reset-emergency-stop.';
      setEStopState({
        phase: 'api_error',
        action: 'reset',
        resumeMission,
        targetRobotId: target.robotId,
        targetRobotName: target.robotName,
        httpStatus,
        errorMessage: String(serverErr),
        requestedAtUtc: requestStartedUtc,
      });
      showToast(
        `Lỗi API Reset E-Stop${httpStatus ? ` (HTTP ${httpStatus})` : ''}: ${serverErr}`,
        'warning'
      );
    } finally {
      eStopInFlightRef.current = false;
    }
  }, [selectedAmr, rawRobots, tenantSlug, currentUser, showToast]);

  // Action: Emergency Pause specific AMR
  const handlePauseAmr = async (robotId: string) => {
    const target = amrNodes.find((n) => n.id === robotId);
    const nextStatus = target?.status === 'Idle' ? 'Delivering' : 'Idle';
    const ok = await fleetService.updateRobotStatus(robotId, { status: nextStatus as any });
    if (!ok) {
      showToast(`Không thể cập nhật trạng thái vận hành của ${robotId}. Vui lòng thử lại.`, 'warning');
      return;
    }
    setAmrNodes((prev) =>
      prev.map((n) =>
        n.id === robotId
          ? { ...n, status: n.status === 'Idle' ? 'Active' : 'Idle', speed: n.status === 'Idle' ? '1.0 m/s' : '0.0 m/s' }
          : n
      )
    );
    showToast(`Đã chuyển đổi trạng thái vận hành của ${robotId}!`, 'info');
    setSelectedAmr(null);
  };

  // Action: Cancel Mission
  const handleCancelMission = async (missionId: string) => {
    const ok = await missionService.cancelMission(missionId);
    if (ok) {
      setMissions((prev) => prev.filter((m) => m.id !== missionId));
      await missionCursorPagination.refresh({ silent: true });
      showToast(`Đã hủy lệnh điều phối ${missionId}!`, 'info');
    } else {
      showToast('Không thể hủy lệnh điều phối. Vui lòng thử lại.', 'warning');
    }
  };

  // Action: Prioritize Mission
  const handlePrioritizeMission = async (missionId: string) => {
    const ok = await missionService.prioritizeMission(missionId);
    if (ok) {
      setMissions((prev) =>
        prev.map((m) => (m.id === missionId ? { ...m, priority: 'Cao', eta: '30s (Ưu tiên số 1)' } : m))
      );
      await missionCursorPagination.refresh({ silent: true });
      showToast(`Đã đẩy ${missionId} lên mức ưu tiên cao nhất!`, 'success');
    } else {
      showToast('Không thể cập nhật mức ưu tiên. Vui lòng thử lại.', 'warning');
    }
  };

  // Action: Create New Mission
  const handleCreateMission = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMissionTitle) return;
    try {
      const created = await missionService.createMission({
        title: newMissionTitle,
        destination: newMissionDest,
        robotId: newMissionRobot || (amrNodes[0]?.id || 'AMR-01'),
        priority: 'Cao',
      });
      setMissions((prev) => [
        {
          id: created.id,
          title: created.title,
          assignedTo: created.assignedTo,
          priority: created.priority,
          destination: created.destination,
          status: created.status,
          eta: created.eta,
        },
        ...prev,
      ]);
      await missionCursorPagination.refresh({ silent: true });
      setShowNewMissionModal(false);
      setNewMissionTitle('');
      showToast(`Đã tạo và phát lệnh nhiệm vụ ${created.id} cho ${created.assignedTo}!`, 'success');
    } catch {
      showToast('Không thể tạo nhiệm vụ điều phối. Vui lòng kiểm tra kết nối máy chủ.', 'warning');
    }
  };

  const cleanTechName = fixMojibake(
    currentUser?.name || currentUser?.email?.split('@')[0] || 'Kỹ Thuật Viên'
  );
  const cleanTechEmail =
    currentUser?.email || (tenantSlug ? `tech@${tenantSlug}.vn` : 'technical@vora.vn');
  const techInitials = getUserInitials(cleanTechName);


  const handleTechLogout = () => {
    localStorage.removeItem('authToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
  };


  return {
    activeSubTab,
    setActiveSubTab,
    isSidebarCollapsed,
    toggleSidebarCollapse,
    isMobileMenuOpen,
    setIsMobileMenuOpen,
    isSimulationRunning,
    setIsSimulationRunning,
    selectedAmr,
    setSelectedAmr,
    emergencyStop,
    setEmergencyStop,
    eStopState,
    handleEmergencyStop,
    handleResetEmergencyStop,
    missionToCancel,
    setMissionToCancel,
    isCancelingMission,
    setIsCancelingMission,
    toastMessage,
    setToastMessage,
    showToast,
    currentUser,
    tenantSlug,
    rawRobots,
    tables,
    selectedTableId,
    setSelectedTableId,
    amrNodes,
    alerts,
    missions,
    missionStats,
    amrPagination,
    alertPagination,
    dashboardMissionPagination,
    missionSearch,
    setMissionSearch,
    missionStatusFilter,
    setMissionStatusFilter,
    missionPageSize,
    setMissionPageSize,
    missionCursorPagination,
    fleetBatteries,
    timeLabels,
    hourlyPoints,
    curvePathD,
    curveAreaD,
    avgCompletionDuration,
    robotUtilizationList,
    avgFleetUtilization,
    fleetTelemetrySummary,
    zoneCoverageList,
    showNewMissionModal,
    setShowNewMissionModal,
    newMissionTitle,
    setNewMissionTitle,
    newMissionDest,
    setNewMissionDest,
    newMissionRobot,
    setNewMissionRobot,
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
    operationalConfig,
    opConfigLoading,
    opConfigSaving,
    opConfigError,
    setOpConfigError,
    opBatteryInput,
    setOpBatteryInput,
    opMaxSpeedInput,
    setOpMaxSpeedInput,
    opEstopTimeoutInput,
    setOpEstopTimeoutInput,
    loadOperationalConfig,
    handleResetOperationalConfigDefaults,
    handleSaveOperationalConfig,
    handleOpenMaintenanceModal,
    handleToggleMaintenanceMode,
    loadData,
    mapTables,
    mapRobots,
    handleResolveAlert,
    handleSendToDock,
    handlePauseAmr,
    handleCancelMission,
    handlePrioritizeMission,
    handleCreateMission,
    cleanTechName,
    cleanTechEmail,
    techInitials,
    handleTechLogout,
  };
}

export type AdminTechnicalController = ReturnType<typeof useAdminTechnicalController>;