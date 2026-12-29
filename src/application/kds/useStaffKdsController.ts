import React, { useState, useMemo, useEffect, useRef } from 'react';
import type { Station } from '@/domain/entities/robot';
import type { TableNode } from '@/domain/entities/table';
import type { RobotFleetItem } from '@/domain/entities/robot';
import type {
  PendingOrderDto,
  CargoTrayAssignmentDto,
} from '@/domain/entities/kds';
import type {
  TransferAuditDto,
  TransferCommandStatusDto,
  LogTransferCommandDto,
} from '@/domain/entities/transferAudit';
import type {
  MapTableNode,
  MapRobotItem,
  MapArrivalAlert,
} from '@/domain/entities/table';
import {
  fleetService,
  tableService,
  orderService,
  tenantService,
  resolveEffectiveStoreId,
} from '@/infrastructure/api/portal';
import { robotService } from '@/infrastructure/api/robotApi';
import { sqliteService } from '@/infrastructure/persistence/sqliteService';
import apiClient from '@/infrastructure/http/apiClient';
import { useRobotStore } from '@/application/robot/robotStore';
import { fixMojibake, getUserInitials } from '@/shared/utils/textUtils';
import {
  normalizeEnumKey,
  mapBackendTables,
  normalizeTableCode,
  matchesTableIdentifier,
} from '@/domain/services/tableDomainService';
import {
  UUID_REGEX,
  formatShortTaskCode,
  normalizeTaskKey,
  formatTransferStatusLabel,
} from '@/domain/services/transferFormattingService';
import { usePagination } from '@/shared/hooks/usePagination';
import { useArrivalChime } from '@/application/kds/useArrivalChime';

export function useStaffKdsController() {
  // Store context
  const [storeName, setStoreName] = useState<string>("Nhà Hàng VORA");
  const [subdomain, setSubdomain] = useState<string>("");
  const [_isLoading, setIsLoading] = useState<boolean>(true);
  const [selectedTableId, setSelectedTableId] = useState<string>("");
  const [viewMode, setViewMode] = useState<"grid" | "slam-map">("slam-map");
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem("kds_sidebar_collapsed") === "true";
    } catch {
      return false;
    }
  });
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);

  const toggleSidebarCollapse = () => {
    setIsSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("kds_sidebar_collapsed", String(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  // 2-Tray Setup: Khay 1 (tầng dưới) & Khay 2 (tầng trên) with independent active toggles (1 Tray = 1 Table = 1 Order)
  const [isTray1Active, setIsTray1Active] = useState<boolean>(true);
  const [isTray2Active, setIsTray2Active] = useState<boolean>(false);
  const [tray1Table, setTray1Table] = useState<string>("");
  const [tray2Table, setTray2Table] = useState<string>("");
  const [tray1OrderId, setTray1OrderId] = useState<string>("");
  const [tray2OrderId, setTray2OrderId] = useState<string>("");
  // Active focused tray target when clicking tables on map/grid: 'tray1' | 'tray2'
  const [activeTrayTarget, setActiveTrayTarget] = useState<"tray1" | "tray2">(
    "tray1",
  );
  // Realtime mission phase for workflow pipeline:
  // 'idle' = Step 1 (Xuất Bếp - nạp món tại bếp)
  // 'moving' = Step 2 (Đến Bàn - robot đang di chuyển đến bàn)
  // 'arrived' = Step 3 (Trả Món - robot đã tới bàn, chờ lấy món & bấm nút)
  // 'returning' = Step 4 (Về Bếp - robot đang tự động quay về trạm bếp)
  const [missionPhase, setMissionPhase] = useState<
    "idle" | "moving" | "arrived" | "returning"
  >("idle");
  const lastAssistedLegRef = React.useRef<string>("");

  const [toasts, setToasts] = useState<
    { id: number; message: string; type: "success" | "info" }[]
  >([]);
  const showToast = React.useCallback(
    (message: string, type: "success" | "info" = "success") => {
      const id = Date.now();
      setToasts((prev) => [...prev, { id, message, type }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3500);
    },
    [],
  );

  const {
    isChimeEnabled,
    lastChimedLegRef,
    playStationArrivalChime,
    handleToggleChime,
  } = useArrivalChime(showToast);

  // Active Multi-Table Sequence Mission (Realtime Tracking & Dual Confirmation)
  const [activeSequence, setActiveSequence] = useState<{
    sequenceId: string;
    robotId?: string;
    missionId?: string;
    robotCode: string;
    robotName: string;
    currentLegIndex: number; // 0 = Leg 1, 1 = Leg 2, 2 = Completed/Returning
    legs: Array<{
      cargoLevel: number;
      tableNo: string;
      orderId: string;
      status: "pending" | "delivering" | "completed";
      taskId: string;
      deliveryId?: string;
      tableId?: string;
      arrivalToken?: string;
    }>;
    status: "in_progress" | "completed";
    startTime: string;
  } | null>(null);
  // MQTT Contract v1.2: Idempotency guards so concurrent Physical DONE + Web CONFIRM_DONE complete a leg at most once
  const completedDeliveryKeysRef = useRef<Set<string>>(new Set());
  const pendingConfirmDoneRef = useRef<Set<string>>(new Set());

  // Synchronize active sequence with localStorage so data is NEVER lost on page reload (F5)
  useEffect(() => {
    if (activeSequence) {
      localStorage.setItem("vora_active_sequence", JSON.stringify(activeSequence));
    } else {
      localStorage.removeItem("vora_active_sequence");
    }
  }, [activeSequence]);

  // SignalR Live Robot Tracking Store
  const {
    robots: liveRobots,
    status: signalRStatus,
    connection: signalRConnection,
    fetchRobots,
    connect: connectRobotHub,
    disconnect: disconnectRobotHub,
  } = useRobotStore();

  useEffect(() => {
    void fetchRobots();
    connectRobotHub();
    return () => {
      disconnectRobotHub();
    };
  }, [fetchRobots, connectRobotHub, disconnectRobotHub]);

  const isSignalRConnected = signalRStatus === "connected";

  // Identify active robot executing the sequence from SignalR store
  const activeRobot = useMemo(() => {
    if (!activeSequence) return null;
    return (
      liveRobots.find(
        (r) =>
          r.id === activeSequence.robotCode ||
          r.name === activeSequence.robotName ||
          r.name.includes(activeSequence.robotCode),
      ) || null
    );
  }, [activeSequence, liveRobots]);

  // Normalized realtime robot status from SQLite + SignalR
  const liveRobotStatus = useMemo(() => {
    if (!activeSequence) return "idle";
    if (activeSequence.status === "completed" || missionPhase === "returning") return "returning";
    if (missionPhase === "arrived") return "arrived";
    if (missionPhase === "moving") return "in_transit";
    if (activeRobot?.status) {
      return activeRobot.status.toLowerCase().replace(/[\s-]/g, "_");
    }
    return "idle";
  }, [activeSequence, activeRobot, missionPhase]);

  // Active workflow step calculation (1 = Xuất Bếp, 2 = Đến Bàn, 3 = Trả Món, 4 = Về Bếp)
  const currentWorkflowStep = useMemo(() => {
    if (!activeSequence) return 1;
    if (activeSequence.status === "completed" || missionPhase === "returning") return 4;
    if (missionPhase === "arrived") return 3;
    if (missionPhase === "moving") return 2;
    if (liveRobotStatus === "arrived") return 3;
    if (liveRobotStatus === "returning") return 4;
    return 2;
  }, [activeSequence, liveRobotStatus, missionPhase]);

  useEffect(() => {
    if (activeSequence && currentWorkflowStep === 3) {
      const currentLeg = activeSequence.legs[activeSequence.currentLegIndex];
      const legKey = `${activeSequence.sequenceId}-${activeSequence.currentLegIndex}`;
      if (lastChimedLegRef.current !== legKey) {
        lastChimedLegRef.current = legKey;
        playStationArrivalChime(currentLeg?.taskId || legKey);
      }
    }
  }, [activeSequence, currentWorkflowStep, playStationArrivalChime]);

  // Only allow table transfer when robot is actively in_transit via SignalR/SQLite
  const isRobotInTransit = useMemo(() => {
    return (
      activeSequence !== null &&
      activeSequence.status === "in_progress" &&
      currentWorkflowStep === 2
    );
  }, [activeSequence, currentWorkflowStep]);

  const [isConfirmingTable, setIsConfirmingTable] = useState<boolean>(false);
  const [liveTaskAudit, setLiveTaskAudit] = useState<TransferAuditDto | null>(null);
  const [modalTaskAudit, setModalTaskAudit] = useState<TransferAuditDto | null>(null);
  const [modalCmdStatuses, setModalCmdStatuses] = useState<TransferCommandStatusDto[]>([]);
  const [modalCmdLog, setModalCmdLog] = useState<LogTransferCommandDto | null>(null);
  // Mid-Transit Table Reroute Modal State
  const [isRerouteModalOpen, setIsRerouteModalOpen] = useState<boolean>(false);
  const [rerouteLegIndex, setRerouteLegIndex] = useState<number>(0);
  const [rerouteNewTable, setRerouteNewTable] = useState<string>("");
  const [rerouteReason, setRerouteReason] =
    useState<string>("Khách đổi bàn ăn");
  const [isSubmittingReroute, setIsSubmittingReroute] =
    useState<boolean>(false);
  // Physical Stations from ROS SLAM map
  const [stations, setStations] = useState<Station[]>([]);

  // Abort / Cancel Mission Modal State
  const [isAbortConfirmModalOpen, setIsAbortConfirmModalOpen] = useState<boolean>(false);
  const [isAborting, setIsAborting] = useState<boolean>(false);

  // Task Progress Detail Modal State
  const [selectedTaskDetail, setSelectedTaskDetail] = useState<{
    taskId: string;
    missionId: string;
    legIndex: number;
    trayLevel: 1 | 2;
    tableNo: string;
    stationName?: string;
    robotCode: string;
    orderId?: string;
    status: string;
    workflowStep: number;
    time?: string;
    isLive: boolean;
  } | null>(null);

  // Create Table Modal State
  const [isCreateTableModalOpen, setIsCreateTableModalOpen] =
    useState<boolean>(false);
  const [newTableNo, setNewTableNo] = useState<string>("");
  const [newTableName, setNewTableName] = useState<string>("");
  const [newTableCapacity, setNewTableCapacity] = useState<number>(4);
  const [newTableStationId, setNewTableStationId] = useState<string>("");
  const [newTableZone, setNewTableZone] = useState<string>("Khu Bàn Ăn");
  const [isSubmittingCreateTable, setIsSubmittingCreateTable] =
    useState<boolean>(false);

  // Import CSV Modal State
  const [isImportCsvModalOpen, setIsImportCsvModalOpen] =
    useState<boolean>(false);
  const [importCsvMode, setImportCsvMode] = useState<"upload" | "text">(
    "upload",
  );
  const [importCsvFile, setImportCsvFile] = useState<File | null>(null);
  const [importCsvContent, setImportCsvContent] = useState<string>("");
  const [isSubmittingImportCsv, setIsSubmittingImportCsv] =
    useState<boolean>(false);
  const [importResult, setImportResult] = useState<{
    success: boolean;
    totalProcessed: number;
    totalCreated: number;
    totalSkipped: number;
    messages: string[];
  } | null>(null);
  // Assign Station Modal State (Hỗ trợ gán nhiều bàn -> một trạm)
  const [isAssignStationModalOpen, setIsAssignStationModalOpen] =
    useState<boolean>(false);
  const [assignStationTableId, setAssignStationTableId] = useState<string>("");
  const [assignStationTargetStationId, setAssignStationTargetStationId] =
    useState<string>("");
  const [isSubmittingAssignStation, setIsSubmittingAssignStation] =
    useState<boolean>(false);
  const [nearestStationCandidates, setNearestStationCandidates] = useState<
    Array<{
      stationId: string;
      stationName: string;
      stationType: string;
      xCoord: number;
      yCoord: number;
      distanceMeters: number;
      isRecommendedNearest: boolean;
    }>
  >([]);

  // Flow 3: HC-06 & UC-06 Arrival Race Condition & Second-Leg Dispatch State
  const [rerouteConflictModal, setRerouteConflictModal] = useState<{
    isOpen: boolean;
    taskId: string;
    oldTableNo: string;
    newTableNo: string;
    newStationId: string;
  } | null>(null);


  // Staging arrival alert banner
  interface AssistedDropoffAlert {
    robotId?: string;
    robotName?: string;
    taskId: string;
    orderId?: string;
    stagingStationName: string;
    destinationTableNo: string;
    cargoLevel: number;
  }
  const [assistedDropoffAlert, setAssistedDropoffAlert] = useState<AssistedDropoffAlert | null>(null);

  const handleConfirmAssistedHandover = async (alert: AssistedDropoffAlert) => {
    try {
      await robotService.confirmNextTable(
        alert.taskId,
        "Nhân viên KDS (Tiếp ứng chặng cuối)",
        false,
      );
      showToast(
        `Đã xác nhận hoàn tất giao món cho bàn ${alert.destinationTableNo}. AMR tự động hoàn tất/về bếp!`,
        "success",
      );
      setAssistedDropoffAlert(null);
    } catch (err: any) {
      showToast(err?.message || "Lỗi xác nhận hoàn tất giao món", "info");
    }
  };
  const [isSubmittingSecondLeg, setIsSubmittingSecondLeg] =
    useState<boolean>(false);
  const [recentSqliteTasks, setRecentSqliteTasks] = useState<
    Array<{
      taskId: string;
      orderId: string;
      destination: string;
      robotCode: string;
      status: string;
      time: string;
      rawTask?: any;
    }>
  >([]);

  // Synchronize recent tasks with localStorage so data is NEVER lost on reload
  useEffect(() => {
    if (recentSqliteTasks.length > 0) {
      localStorage.setItem("vora_recent_tasks", JSON.stringify(recentSqliteTasks));
    }
  }, [recentSqliteTasks]);
  // Pending Orders from Ordering Microservice
  const [pendingOrders, setPendingOrders] = useState<PendingOrderDto[]>([]);
  const [activeOrderId, setActiveOrderId] = useState<string | null>(null);
  // Mode: Auto-Select AMR vs Manual Select
  const [isAutoSelectMode, setIsAutoSelectMode] = useState<boolean>(true);
  const [manualSelectedRobot, setManualSelectedRobot] = useState<string>("");
  // Dispatch Confirmation State
  const [isDispatching, setIsDispatching] = useState<boolean>(false);
  const [lastDispatchedMission, setLastDispatchedMission] = useState<{
    missionId: string;
    table: string;
    robot: string;
    time: string;
  } | null>(null);

  // Robot Fleet State - Loaded from RobotService API
  const [robots, setRobots] = useState<RobotFleetItem[]>([]);
  // Tables State - Loaded from tableService API with comprehensive restaurant defaults
  const [tables, setTables] = useState<TableNode[]>([]);

  // Quick-Action Status Card State & Section Refs (Trạng Thái Bếp & AMR)
  const [isRefreshingKds, setIsRefreshingKds] = useState<boolean>(false);
  const [tableStatusFilter, setTableStatusFilter] = useState<"all" | "waiting">("all");
  const [highlightedPanel, setHighlightedPanel] = useState<"dispatch" | "orders" | null>(null);
  const dispatchRobotSectionRef = React.useRef<HTMLDivElement | null>(null);
  const pendingOrdersSectionRef = React.useRef<HTMLDivElement | null>(null);
  const highlightTimerRef = React.useRef<number | null>(null);

  const triggerPanelHighlight = React.useCallback((panel: "dispatch" | "orders") => {
    setHighlightedPanel(panel);
    if (highlightTimerRef.current) {
      window.clearTimeout(highlightTimerRef.current);
    }
    highlightTimerRef.current = window.setTimeout(() => {
      setHighlightedPanel(null);
    }, 1800);
  }, []);

  useEffect(() => {
    return () => {
      if (highlightTimerRef.current) {
        window.clearTimeout(highlightTimerRef.current);
      }
    };
  }, []);

  // Subscribe to SignalR AssistedDropoffArrived, TaskStatusUpdated & RobotStatusUpdated events
  useEffect(() => {
    if (!signalRConnection) return;

    const handleAssistedDropoffArrived = (payload: any) => {
      if (!payload) return;
      const taskId = String(payload.taskId ?? payload.TaskId ?? "");
      if (!taskId) return;

      setAssistedDropoffAlert({
        robotId: payload.robotId ? String(payload.robotId) : undefined,
        robotName: payload.robotName || "AMR",
        taskId,
        orderId: payload.orderId ? String(payload.orderId) : undefined,
        stagingStationName: payload.stagingStationName || "Trạm Đệm",
        destinationTableNo: payload.destinationTableNo || "Bàn khách",
        cargoLevel: Number(payload.cargoLevel ?? 1),
      });
      playStationArrivalChime(taskId);
    };

    const handleTaskStatusUpdated = (payload: any) => {
      if (!payload) return;
      const status = String(payload.status ?? payload.Status ?? "").toLowerCase();
      const taskId = String(payload.taskId ?? payload.TaskId ?? "");
      if (!taskId) return;

      if (status === "arrived") {
        setRecentSqliteTasks((prev) =>
          prev.map((rt) =>
            normalizeTaskKey(rt.taskId) === normalizeTaskKey(taskId)
              ? { ...rt, status: "arrived" }
              : rt,
          ),
        );

        setActiveSequence((prev) => {
          if (!prev || prev.status !== "in_progress") return prev;
          const currentLeg = prev.legs[prev.currentLegIndex];
          if (currentLeg && normalizeTaskKey(currentLeg.taskId) === normalizeTaskKey(taskId)) {
            setMissionPhase("arrived");
            setRobots((rPrev) =>
              rPrev.map((r) =>
                r.code === prev.robotCode
                  ? { ...r, status: "Delivering", currentZone: `Đã đến ${currentLeg.tableNo}` }
                  : r,
              ),
            );
          }
          return prev;
        });

        playStationArrivalChime(taskId);
      }
    };

    const handleRobotStatusUpdated = (payload: any) => {
      if (!payload) return;
      const status = String(payload.status ?? payload.Status ?? "").toLowerCase();
      const robotId = String(payload.robotId ?? payload.RobotId ?? "");
      const robotName = String(payload.robotName ?? payload.RobotName ?? "");
      const batteryLevel =
        typeof payload.batteryLevel === "number" ? Math.round(payload.batteryLevel) : undefined;

      setRobots((prev) =>
        prev.map((r) => {
          const matches =
            (robotId && r.id === robotId) ||
            (robotName && (r.name === robotName || r.code === robotName));
          if (!matches) return r;
          return {
            ...r,
            status:
              status === "idle"
                ? "Idle"
                : status === "swappingbattery"
                  ? "SwappingBattery"
                  : status === "offline"
                    ? "Offline"
                    : "Delivering",
            battery: batteryLevel ?? r.battery,
            currentZone: status === "idle" ? "Bếp Trung Tâm" : r.currentZone,
          };
        }),
      );

      if (status === "idle") {
        setMissionPhase((prev) => (prev === "returning" ? "idle" : prev));
      }
    };

    const handleTableRerouteConflictArrived = (payload: any) => {
      if (!payload) return;
      const taskId = String(payload.taskId ?? payload.TaskId ?? "");
      if (!taskId) return;
      const oldTableNo = String(payload.oldTableNo ?? payload.OldTableNo ?? "Bàn cũ");
      const newTableNo = String(payload.newTableNo ?? payload.NewTableNo ?? "Bàn mới");
      const newStationId = String(payload.newStationId ?? payload.NewStationId ?? "");

      setMissionPhase("arrived");
      setRerouteConflictModal({
        isOpen: true,
        taskId,
        oldTableNo,
        newTableNo,
        newStationId,
      });
      playStationArrivalChime(taskId);
    };

    const handleRealtimeTaskRerouted = (payload: any) => {
      if (!payload) return;
      const taskId = String(payload.taskId ?? payload.TaskId ?? "");
      const orderId = String(payload.orderId ?? payload.OrderId ?? "");
      const oldTableNo = String(payload.oldTableNo ?? payload.OldTableNo ?? "");
      const newTableNo = String(
        payload.newTableNo ?? payload.NewTableNo ?? payload.newStationName ?? "",
      );
      if (!newTableNo) return;

      setActiveSequence((prev) => {
        if (!prev || prev.status !== "in_progress") return prev;
        let matchedIdx = -1;
        const updatedLegs = prev.legs.map((leg, idx) => {
          const matchesTask =
            taskId && normalizeTaskKey(leg.taskId) === normalizeTaskKey(taskId);
          const matchesOrder = orderId && leg.orderId === orderId;
          if (matchesTask || matchesOrder) {
            matchedIdx = idx;
            return { ...leg, tableNo: newTableNo };
          }
          return leg;
        });
        if (matchedIdx === -1) return prev;
        if (matchedIdx === prev.currentLegIndex) {
          setRobots((rPrev) =>
            rPrev.map((r) =>
              r.code === prev.robotCode
                ? { ...r, currentZone: `Bẻ lái sang ${newTableNo}` }
                : r,
            ),
          );
        }
        return { ...prev, legs: updatedLegs };
      });

      if (taskId) {
        setRecentSqliteTasks((prev) =>
          prev.map((rt) =>
            normalizeTaskKey(rt.taskId) === normalizeTaskKey(taskId)
              ? { ...rt, destination: newTableNo }
              : rt,
          ),
        );
      }

      setTables((prev) =>
        prev.map((t) => {
          if (
            oldTableNo &&
            matchesTableIdentifier(t, oldTableNo) &&
            t.status === "serving"
          ) {
            return { ...t, status: "empty", assignedRobot: null };
          }
          if (matchesTableIdentifier(t, newTableNo)) {
            return { ...t, status: "serving" };
          }
          return t;
        }),
      );
    };

    const handleReceiveTaskStatusChanged = (payload: any) => {
      if (!payload) return;
      const status = String(payload.status ?? payload.Status ?? "").toLowerCase();
      const taskId = String(payload.taskId ?? payload.TaskId ?? "");
      const newTableNo = String(
        payload.newTableNo ?? payload.NewTableNo ?? payload.toStationName ?? "",
      );
      if (!taskId) return;

      if (status === "in_transit_leg2" || status === "in_transit") {
        setMissionPhase("moving");
        setRerouteConflictModal((prev) =>
          prev && normalizeTaskKey(prev.taskId) === normalizeTaskKey(taskId) ? null : prev,
        );
        setRecentSqliteTasks((prev) =>
          prev.map((rt) =>
            normalizeTaskKey(rt.taskId) === normalizeTaskKey(taskId)
              ? {
                  ...rt,
                  status: "in_transit",
                  destination: newTableNo || rt.destination,
                }
              : rt,
          ),
        );
        if (newTableNo) {
          setActiveSequence((prev) => {
            if (!prev || prev.status !== "in_progress") return prev;
            const updatedLegs = prev.legs.map((leg) =>
              normalizeTaskKey(leg.taskId) === normalizeTaskKey(taskId)
                ? { ...leg, tableNo: newTableNo, status: "delivering" as const }
                : leg,
            );
            return { ...prev, legs: updatedLegs };
          });
        }
      }
    };

    // MQTT Contract v1.2: Sync TABLE_ARRIVED / ARRIVED_AT_TABLE, TABLE_DELIVERED, RETURNING_HOME, ARRIVED_HOME & MISSION_COMPLETED
    const handleRobotHardwareEvent = (payload: any) => {
      const eventName = String(payload?.eventName || payload?.event || "").toUpperCase();
      const isArrivalEvent = eventName === "TABLE_ARRIVED" || eventName === "ARRIVED_AT_TABLE";
      const isReturnEvent = eventName === "RETURNING_HOME";
      const isHomeCompleteEvent = eventName === "ARRIVED_HOME" || eventName === "MISSION_COMPLETED";
      if (!isArrivalEvent && eventName !== "TABLE_DELIVERED" && !isReturnEvent && !isHomeCompleteEvent) return;
      let parsedBody: any = {};
      try {
        if (typeof payload?.payload === "string") parsedBody = JSON.parse(payload.payload);
      } catch {
        // ignore
      }

      if (isReturnEvent) {
        setMissionPhase("returning");
        return;
      }

      if (isHomeCompleteEvent) {
        const homeReached = parsedBody?.homeReached !== false;
        if (homeReached) {
          setMissionPhase("idle");
          setActiveSequence(null);
          completedDeliveryKeysRef.current.clear();
          pendingConfirmDoneRef.current.clear();
          setRobots((prev) =>
            prev.map((r) =>
              payload?.hardwareRobotId && r.code === payload.hardwareRobotId
                ? { ...r, status: "Idle", currentZone: parsedBody?.currentWaypoint || "HOME" }
                : r,
            ),
          );
        }
        return;
      }
      const missionId = String(parsedBody?.missionId || payload?.missionId || "");
      const deliveryId = String(parsedBody?.deliveryId || payload?.deliveryId || "");
      const tableId = String(parsedBody?.tableId || payload?.tableId || "");
      const arrivalToken = String(parsedBody?.arrivalToken || payload?.arrivalToken || "");

      if (isArrivalEvent) {
        setActiveSequence((prev) => {
          if (!prev) return prev;
          const updatedLegs = prev.legs.map((leg, idx) => {
            const isMatch =
              (deliveryId && normalizeTaskKey(leg.taskId) === normalizeTaskKey(deliveryId)) ||
              (tableId && String(leg.tableNo || "").toUpperCase() === tableId.toUpperCase()) ||
              idx === prev.currentLegIndex;
            if (!isMatch) return leg;
            return {
              ...leg,
              deliveryId: deliveryId || leg.deliveryId || leg.taskId,
              tableId: tableId || leg.tableId || leg.tableNo,
              arrivalToken: arrivalToken || leg.arrivalToken,
            };
          });
          return {
            ...prev,
            missionId: missionId || prev.missionId,
            legs: updatedLegs,
          };
        });
        setMissionPhase("arrived");
        return;
      }

      // TABLE_DELIVERED: guarantee single completion even if Physical DONE and Web DONE fire simultaneously
      const dedupKey = normalizeTaskKey(deliveryId || tableId || missionId);
      if (dedupKey && completedDeliveryKeysRef.current.has(dedupKey)) {
        return;
      }
      if (dedupKey) {
        completedDeliveryKeysRef.current.add(dedupKey);
        pendingConfirmDoneRef.current.delete(dedupKey);
      }

      const source = String(parsedBody?.confirmationSource || "PHYSICAL_BUTTON");
      if (tableId) {
        setTables((prev) =>
          prev.map((t) =>
            t.name.toUpperCase() === tableId.toUpperCase()
              ? { ...t, status: "served", assignedRobot: null }
              : t,
          ),
        );
      }

      setActiveSequence((prev) => {
        if (!prev) return prev;
        const matchedIdx = prev.legs.findIndex(
          (leg) =>
            (deliveryId && normalizeTaskKey(leg.deliveryId || leg.taskId) === normalizeTaskKey(deliveryId)) ||
            (tableId && String(leg.tableId || leg.tableNo || "").toUpperCase() === tableId.toUpperCase()),
        );
        const idx = matchedIdx >= 0 ? matchedIdx : prev.currentLegIndex;
        if (idx < 0 || idx >= prev.legs.length) return prev;
        if (prev.legs[idx].status === "completed") return prev;

        const updatedLegs = [...prev.legs];
        updatedLegs[idx] = { ...updatedLegs[idx], status: "completed" };
        const isLastLeg = idx >= updatedLegs.length - 1;
        if (!isLastLeg) {
          updatedLegs[idx + 1] = { ...updatedLegs[idx + 1], status: "delivering" };
          setMissionPhase("moving");
          return { ...prev, currentLegIndex: idx + 1, legs: updatedLegs };
        }
        setMissionPhase("returning");
        return { ...prev, currentLegIndex: updatedLegs.length, legs: updatedLegs, status: "completed" };
      });

      if (deliveryId) {
        setRecentSqliteTasks((prev) =>
          prev.map((rt) =>
            normalizeTaskKey(rt.taskId) === normalizeTaskKey(deliveryId)
              ? { ...rt, status: "completed" }
              : rt,
          ),
        );
      }

      showToast(
        source === "PHYSICAL_BUTTON"
          ? `Robot đã xác nhận giao món tại ${tableId || "bàn"} bằng nút vật lý (DONE).`
          : `Đã nhận xác nhận TABLE_DELIVERED tại ${tableId || "bàn"}.`,
        "success",
      );
    };

    signalRConnection.on("AssistedDropoffArrived", handleAssistedDropoffArrived);
    signalRConnection.on("TaskStatusUpdated", handleTaskStatusUpdated);
    signalRConnection.on("RobotStatusUpdated", handleRobotStatusUpdated);
    signalRConnection.on("ReceiveRobotStatusChanged", handleRobotStatusUpdated);
    signalRConnection.on("RobotHardwareEvent", handleRobotHardwareEvent);
    signalRConnection.on("TableRerouteConflictArrived", handleTableRerouteConflictArrived);
    signalRConnection.on("ReceiveTaskRerouted", handleRealtimeTaskRerouted);
    signalRConnection.on("ReceiveTaskStatusChanged", handleReceiveTaskStatusChanged);
    return () => {
      signalRConnection.off("AssistedDropoffArrived", handleAssistedDropoffArrived);
      signalRConnection.off("TaskStatusUpdated", handleTaskStatusUpdated);
      signalRConnection.off("RobotStatusUpdated", handleRobotStatusUpdated);
      signalRConnection.off("ReceiveRobotStatusChanged", handleRobotStatusUpdated);
      signalRConnection.off("RobotHardwareEvent", handleRobotHardwareEvent);
      signalRConnection.off("TableRerouteConflictArrived", handleTableRerouteConflictArrived);
      signalRConnection.off("ReceiveTaskRerouted", handleRealtimeTaskRerouted);
      signalRConnection.off("ReceiveTaskStatusChanged", handleReceiveTaskStatusChanged);
    };
  }, [signalRConnection, playStationArrivalChime]);

  // Fallback for activeSequence arrival when step reaches 3 (Trả Món) for restricted/shared-station tables
  useEffect(() => {
    if (!activeSequence || currentWorkflowStep !== 3) {
      lastAssistedLegRef.current = "";
      return;
    }

    const currentLeg = activeSequence.legs[activeSequence.currentLegIndex];
    if (!currentLeg) return;

    const legKey = `${activeSequence.sequenceId}-${activeSequence.currentLegIndex}-${currentLeg.taskId}`;
    if (
      lastAssistedLegRef.current === legKey ||
      assistedDropoffAlert?.taskId === currentLeg.taskId
    ) {
      return;
    }

    const matchedTable = tables.find((t) => matchesTableIdentifier(t, currentLeg.tableNo));

    const hasNoDedicatedStation = Boolean(matchedTable && !matchedTable.stationId);
    const sharesStation =
      Boolean(matchedTable?.stationId) &&
      tables.filter((t) => t.stationId === matchedTable?.stationId).length > 1;

    if (matchedTable?.isRestricted || hasNoDedicatedStation || sharesStation) {
      lastAssistedLegRef.current = legKey;
      setAssistedDropoffAlert({
        robotId: activeSequence.robotCode,
        robotName: activeSequence.robotName,
        taskId: currentLeg.taskId,
        orderId: currentLeg.orderId,
        stagingStationName: matchedTable?.stationName || "Trạm Đệm",
        destinationTableNo: currentLeg.tableNo,
        cargoLevel: currentLeg.cargoLevel ?? 1,
      });
    }
  }, [activeSequence, currentWorkflowStep, tables, assistedDropoffAlert?.taskId]);
  // Load Real Data on Mount
  useEffect(() => {
    const initKds = async () => {
      setIsLoading(true);
      try {
        let sub = "";
        let currentStore = "Nhà Hàng VORA";
        let hasResolvedStoreName = false;
        let isEdgeOverride = false;
        let storedUser: Record<string, unknown> | null = null;
        const stored = localStorage.getItem("user");
        if (stored) {
          try {
            const parsed = JSON.parse(stored);
            if (parsed && typeof parsed === "object") {
              storedUser = parsed as Record<string, unknown>;
              sub = String(storedUser.subdomain || storedUser.tenantSlug || "").trim();
              const resolvedLocalStore =
                storedUser.tenantName || storedUser.restaurantName || storedUser.storeName;
              if (typeof resolvedLocalStore === "string" && resolvedLocalStore.trim()) {
                currentStore = fixMojibake(resolvedLocalStore.trim());
                hasResolvedStoreName = true;
              }
            }
          } catch {
            storedUser = null;
          }
        }

        // 🛡️ Edge Node Alignment: If running on a physical Edge Node, enforce Edge Node's tenant identity
        try {
          const edgeInfo = await robotService.getEdgeNodeInfo();
          if (edgeInfo && edgeInfo.isEdgeNode && edgeInfo.subdomain) {
            isEdgeOverride = true;
            sub = edgeInfo.subdomain;
            if (edgeInfo.restaurantName) {
              currentStore = fixMojibake(edgeInfo.restaurantName);
              hasResolvedStoreName = true;
            }
          }
        } catch (e) {
          console.warn("[StaffKdsPage] Failed to load edge node info:", e);
        }

        // Hydrate tenant name & slug for existing logged-in sessions (e.g. after F5)
        if (!isEdgeOverride && (!hasResolvedStoreName || !sub) && storedUser?.email) {
          try {
            const tenantInfo = await tenantService.resolveUserTenant(String(storedUser.email));
            if (tenantInfo) {
              const resolvedSlug = (tenantInfo.tenantSlug || tenantInfo.subdomain || "").trim();
              if (!sub && resolvedSlug) {
                sub = resolvedSlug;
              }
              if (!hasResolvedStoreName && tenantInfo.tenantName && tenantInfo.tenantName.trim()) {
                currentStore = fixMojibake(tenantInfo.tenantName.trim());
                hasResolvedStoreName = true;
              }
              if (resolvedSlug || tenantInfo.tenantName || tenantInfo.tenantId) {
                const mergedUser = {
                  ...storedUser,
                  tenantId: storedUser.tenantId || tenantInfo.tenantId || "",
                  subdomain: sub || storedUser.subdomain || "",
                  tenantSlug: sub || storedUser.tenantSlug || "",
                  tenantName:
                    (hasResolvedStoreName ? currentStore : storedUser.tenantName) || "",
                };
                localStorage.setItem("user", JSON.stringify(mergedUser));
                if (sub) {
                  localStorage.setItem("TENANT_SUBDOMAIN", sub);
                }
              }
            }
          } catch (e) {
            console.warn("[StaffKdsPage] Failed to hydrate user tenant info:", e);
          }
        }

        if (!hasResolvedStoreName && sub) {
          currentStore = sub;
        }

        setSubdomain(sub);
        setStoreName(currentStore);

        const [
          robotsSettled,
          stationsSettled,
          tablesSettled,
          ordersSettled,
          tasksSettled,
        ] = await Promise.allSettled([
          fleetService.getRobotsByTenant(sub),
          robotService.getStations(),
          tableService.getTables(sub),
          orderService.getPendingOrders(),
          apiClient.get<any[]>("/v1/tasks"),
        ]);

        // 1. Apply real robots for this tenant
        const robotList =
          robotsSettled.status === "fulfilled" ? robotsSettled.value : [];
        if (robotsSettled.status === "rejected") {
          console.warn("[StaffKdsPage] Lỗi tải robots:", robotsSettled.reason);
        }
        const mappedRobots: RobotFleetItem[] = robotList.map((r) => ({
          id: r.id,
          code: r.code || r.name || `AMR-${r.id.slice(0, 4)}`,
          name: r.name || r.code || "Robot AMR",
          status:
            r.status === "Delivering" || r.status === "Returning"
              ? "Delivering"
              : r.status === "SwappingBattery"
                ? "SwappingBattery"
                : "Idle",
          battery: typeof r.battery === "number" ? r.battery : 100,
          currentZone: r.currentLocation || "Quầy Bếp",
        }));
        setRobots(mappedRobots);
        if (mappedRobots.length > 0) {
          setManualSelectedRobot(mappedRobots[0].code);
        }

        // Apply physical stations from ROS SLAM map
        if (stationsSettled.status === "fulfilled") {
          const stList = stationsSettled.value;
          if (stList && stList.length > 0) {
            setStations(stList);
          }
        } else {
          console.warn(
            "[StaffKdsPage] Lỗi tải stations:",
            stationsSettled.reason,
          );
        }

        // 2. Apply real tables for this store
        const tableList =
          tablesSettled.status === "fulfilled" ? tablesSettled.value : [];
        if (tablesSettled.status === "rejected") {
          console.warn("[StaffKdsPage] Lỗi tải tables:", tablesSettled.reason);
        }
        const fullTables = mapBackendTables(tableList);
        setTables(fullTables);
        const selectableTables = fullTables.filter(
          (t) => Boolean(t.stationId || t.stationName) && t.status !== "serving",
        );
        if (fullTables.length > 0) {
          setSelectedTableId((selectableTables[0] || fullTables[0]).id);
          setTray1Table(selectableTables[0]?.name || "");
          setTray2Table(
            selectableTables.length > 1 ? selectableTables[1].name : "",
          );
        }

        // 3. Apply real pending orders for KDS
        const pOrders =
          ordersSettled.status === "fulfilled" ? ordersSettled.value : [];
        if (ordersSettled.status === "rejected") {
          console.warn(
            "[StaffKdsPage] Lỗi tải pending orders:",
            ordersSettled.reason,
          );
        }
        setPendingOrders(pOrders);
        if (pOrders.length > 0) {
          const first = pOrders[0];
          setActiveOrderId(first.id);
          if (!tray1OrderId) {
            setTray1OrderId(first.orderNumber);
          }
          if (first.tableNo && selectableTables.length === 0) {
            const matchedOrderTable = fullTables.find((t) =>
              matchesTableIdentifier(t, first.tableNo!),
            );
            if (
              matchedOrderTable &&
              (matchedOrderTable.stationId || matchedOrderTable.stationName) &&
              matchedOrderTable.status !== "serving"
            ) {
              setTray1Table(matchedOrderTable.name);
              setSelectedTableId(matchedOrderTable.id);
            }
          }
        }

        // 4. Restore active sequence and recent tasks from localStorage & Backend Tasks API (Persist on Reload)
        try {
          const cachedSeqStr = localStorage.getItem("vora_active_sequence");
          if (cachedSeqStr) {
            const cachedSeq = JSON.parse(cachedSeqStr);
            const hasFakeLeg = Array.isArray(cachedSeq?.legs) && cachedSeq.legs.some((l: any) => String(l?.taskId || "").startsWith("seq-task-"));
            if (hasFakeLeg) {
              localStorage.removeItem("vora_active_sequence");
            } else if (cachedSeq && cachedSeq.status !== "completed") {
              setActiveSequence(cachedSeq);
              if (cachedSeq.status === "in_progress") {
                setMissionPhase("moving");
              }
            }
          }
        } catch {
          // Ignore malformed cached sequence
        }

        try {
          const cachedTasksStr = localStorage.getItem("vora_recent_tasks");
          if (cachedTasksStr) {
            const cachedTasks = JSON.parse(cachedTasksStr);
            if (Array.isArray(cachedTasks) && cachedTasks.length > 0) {
              const validCached = cachedTasks.filter(
                (ct: any) => ct?.taskId && !String(ct.taskId).startsWith("seq-task-") && !String(ct.taskId).startsWith("SEQ-"),
              );
              setRecentSqliteTasks(validCached);
            }
          }
        } catch {
          // Ignore malformed cached tasks
        }

        // Apply real tasks from backend SQLite to guarantee 100% data persistence on reload
        try {
          if (tasksSettled.status !== "fulfilled") {
            throw tasksSettled.reason;
          }
          const tasksRes = tasksSettled.value;
          if (tasksRes.data && Array.isArray(tasksRes.data)) {
            const sortedRaw = [...tasksRes.data].sort(
              (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime(),
            );
            const mappedTasks = sortedRaw.slice(0, 15).map((t: any) => ({
              taskId: String(t.id),
              orderId: t.orderId ? String(t.orderId).slice(0, 8).toUpperCase() : "",
              robotCode: t.robotCode || t.robotName || mappedRobots[0]?.code || "",
              destination: t.destinationTableNo || (t.toStationId ? `Trạm ${String(t.toStationId).slice(0, 4)}` : ""),
              status: t.status || "completed",
              time: t.createdAt ? new Date(t.createdAt).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }) : "Vừa xong",
              rawTask: t,
            }));
            setRecentSqliteTasks(mappedTasks);
            localStorage.setItem("vora_recent_tasks", JSON.stringify(mappedTasks));

            // Reconstruct active sequence from backend SQLite active tasks
            const activeStatuses = new Set(["intransit", "inprogress", "moving", "movingtopickup", "loading", "arrived", "assigned", "pending", "paused"]);
            const activeTasks = [...tasksRes.data]
              .filter((t: any) => activeStatuses.has(normalizeEnumKey(t.status)))
              .sort((a: any, b: any) => (a.cargoLevel || 1) - (b.cargoLevel || 1));

            if (activeTasks.length > 0) {
              const busyRobot =
                mappedRobots.find((r) => r.status === "Delivering") ||
                mappedRobots[0];
              const currentIdx = Math.max(
                0,
                activeTasks.findIndex((t: any) => {
                  const st = normalizeEnumKey(t.status);
                  return st === "arrived" || st === "intransit" || st === "inprogress" || st === "moving";
                }),
              );
              const curTaskStatus = normalizeEnumKey(activeTasks[currentIdx]?.status);
              const reconstructed = {
                sequenceId: `SEQ-${String(activeTasks[0].id).slice(0, 4).toUpperCase()}`,
                robotCode: busyRobot?.code || "",
                robotName: busyRobot?.name || busyRobot?.code || "",
                currentLegIndex: currentIdx,
                legs: activeTasks.map((t: any, idx: number) => {
                  const st = normalizeEnumKey(t.status);
                  return {
                    cargoLevel: t.cargoLevel || idx + 1,
                    tableNo: t.destinationTableNo || (t.toStationId ? `Trạm ${String(t.toStationId).slice(0, 4)}` : ""),
                    orderId: t.orderId ? String(t.orderId).slice(0, 8).toUpperCase() : "",
                    status: (st === "intransit" || st === "inprogress" || st === "moving" || st === "arrived"
                      ? "delivering"
                      : "pending") as "pending" | "delivering" | "completed",
                    taskId: String(t.id),
                  };
                }),
                status: "in_progress" as const,
                startTime: activeTasks[0].createdAt
                  ? new Date(activeTasks[0].createdAt).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })
                  : new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }),
              };
              setActiveSequence(reconstructed);
              setMissionPhase(curTaskStatus === "arrived" ? "arrived" : "moving");
              localStorage.setItem("vora_active_sequence", JSON.stringify(reconstructed));
              // Sync busy robot status & clear dispatch form so active delivery isn't re-dispatched
              if (busyRobot) {
                setRobots((prev) =>
                  prev.map((r) =>
                    r.id === busyRobot.id || r.code === busyRobot.code
                      ? {
                          ...r,
                          status: "Delivering",
                          currentZone: `Đang đến ${reconstructed.legs[currentIdx]?.tableNo || ""}`.trim(),
                        }
                      : r,
                  ),
                );
              }
              setTray1Table("");
              setTray2Table("");
              setTray1OrderId("");
              setTray2OrderId("");
              setIsTray2Active(false);
            } else {
              setActiveSequence(null);
              setMissionPhase("idle");
              localStorage.removeItem("vora_active_sequence");
            }
          }
        } catch (err) {
          console.warn("[StaffKdsPage] Lỗi tải nhiệm vụ từ Backend SQLite:", err);
        }
      } catch (err) {
        console.warn("Lỗi khi nạp dữ liệu KDS:", err);
      } finally {
        setIsLoading(false);
      }
    };
    initKds();
  }, []);

  // Poll real Edge SQLite audit & lifecycle state for current active leg (no fake client timer)
  useEffect(() => {
    if (!activeSequence || activeSequence.status !== "in_progress") {
      setLiveTaskAudit(null);
      return;
    }
    const currentLeg = activeSequence.legs[activeSequence.currentLegIndex];
    if (!currentLeg?.taskId || !UUID_REGEX.test(currentLeg.taskId)) return;

    let cancelled = false;
    const syncLegFromSqlite = async () => {
      const audit = await robotService.getTaskAuditHistory(currentLeg.taskId);
      if (cancelled || !audit) return;
      setLiveTaskAudit(audit);

      const reqStatus = normalizeEnumKey(audit.request?.status);
      if (reqStatus === "arrived") {
        setMissionPhase((prev) => (prev === "arrived" ? prev : "arrived"));
        setRobots((prev) =>
          prev.map((r) =>
            r.code === activeSequence.robotCode
              ? { ...r, status: "Delivering", currentZone: `Đã đến ${currentLeg.tableNo}` }
              : r,
          ),
        );
        setRecentSqliteTasks((prev) =>
          prev.map((rt) =>
            normalizeTaskKey(rt.taskId) === normalizeTaskKey(currentLeg.taskId)
              ? { ...rt, status: "arrived" }
              : rt,
          ),
        );
      } else if (
        reqStatus === "intransit" ||
        reqStatus === "inprogress" ||
        reqStatus === "moving" ||
        reqStatus === "movingtopickup" ||
        reqStatus === "loading" ||
        reqStatus === "pending" ||
        reqStatus === "assigned"
      ) {
        setMissionPhase((prev) => (prev === "moving" ? prev : "moving"));
        setRecentSqliteTasks((prev) =>
          prev.map((rt) =>
            normalizeTaskKey(rt.taskId) === normalizeTaskKey(currentLeg.taskId)
              ? { ...rt, status: audit.request?.status || reqStatus }
              : rt,
          ),
        );
      } else if (reqStatus === "completed" || reqStatus === "delivered") {
        // Sync if confirmed externally (e.g. hardware button via MQTT)
        setRecentSqliteTasks((prev) =>
          prev.map((rt) =>
            normalizeTaskKey(rt.taskId) === normalizeTaskKey(currentLeg.taskId)
              ? { ...rt, status: "completed" }
              : rt,
          ),
        );
        setActiveSequence((prev) => {
          if (!prev || prev.status !== "in_progress") return prev;
          const isLast = prev.currentLegIndex >= prev.legs.length - 1;
          const updatedLegs = [...prev.legs];
          updatedLegs[prev.currentLegIndex] = { ...updatedLegs[prev.currentLegIndex], status: "completed" };
          if (!isLast) {
            updatedLegs[prev.currentLegIndex + 1] = { ...updatedLegs[prev.currentLegIndex + 1], status: "delivering" };
            setMissionPhase("moving");
            return { ...prev, currentLegIndex: prev.currentLegIndex + 1, legs: updatedLegs };
          }
          setMissionPhase("returning");
          return { ...prev, currentLegIndex: prev.legs.length, legs: updatedLegs, status: "completed" };
        });
      }
    };

    syncLegFromSqlite();
    const interval = setInterval(syncLegFromSqlite, 1200);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [activeSequence?.sequenceId, activeSequence?.status, activeSequence?.currentLegIndex]);

  // Poll robot return-to-kitchen completion from Edge SQLite
  useEffect(() => {
    if (missionPhase !== "returning") return;
    let cancelled = false;
    const checkRobotIdle = async () => {
      try {
        const list = await robotService.listRobots();
        if (cancelled || !Array.isArray(list)) return;
        const targetCode = activeSequence?.robotCode;
        const matched = list.find(
          (r) => !targetCode || r.name === targetCode || r.id === targetCode || r.name.includes(targetCode),
        );
        if (matched && String(matched.status || "").toLowerCase() === "idle") {
          setMissionPhase("idle");
          setRobots((prev) =>
            prev.map((r) =>
              !targetCode || r.code === targetCode || r.id === matched.id
                ? { ...r, status: "Idle", currentZone: "Bếp Trung Tâm", battery: Math.round(matched.battery ?? r.battery) }
                : r,
            ),
          );
        }
      } catch {
        // Ignore transient polling failure
      }
    };
    const interval = setInterval(checkRobotIdle, 1500);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [missionPhase, activeSequence?.robotCode]);

  // Load full 7-table SQLite audit records when opening Task Detail Modal
  useEffect(() => {
    if (!selectedTaskDetail?.taskId || !UUID_REGEX.test(selectedTaskDetail.taskId)) {
      setModalTaskAudit(null);
      setModalCmdStatuses([]);
      setModalCmdLog(null);
      return;
    }
    let cancelled = false;
    const loadAudit = async () => {
      const audit = await robotService.getTaskAuditHistory(selectedTaskDetail.taskId);
      if (cancelled) return;
      setModalTaskAudit(audit);
      const firstCmdId = audit?.commands?.[0]?.id;
      if (firstCmdId) {
        const [statuses, cmdLog] = await Promise.all([
          robotService.getCommandStatusHistory(firstCmdId),
          robotService.getCommandExecutionLog(firstCmdId),
        ]);
        if (!cancelled) {
          setModalCmdStatuses(statuses);
          setModalCmdLog(cmdLog);
        }
      } else {
        setModalCmdStatuses([]);
        setModalCmdLog(null);
      }
    };
    loadAudit();
    const interval = selectedTaskDetail.isLive ? setInterval(loadAudit, 1500) : null;
    return () => {
      cancelled = true;
      if (interval) clearInterval(interval);
    };
  }, [selectedTaskDetail?.taskId, selectedTaskDetail?.isLive]);

  // Selected Table Object
  const currentSelectedTable: TableNode = tables.find(
    (t) => t.id === selectedTableId,
  ) ||
    tables[0] || {
      id: "Chưa có",
      name: "Chưa chọn bàn",
      zone: "",
      status: "empty",
    };

  // Check if a robot is currently busy executing an active mission or non-Idle
  const isRobotBusy = React.useCallback(
    (r: RobotFleetItem): boolean => {
      if (r.status && r.status !== "Idle") return true;
      if (
        activeSequence &&
        activeSequence.status === "in_progress" &&
        ((activeSequence.robotId && r.id === activeSequence.robotId) ||
          (activeSequence.robotCode && r.code === activeSequence.robotCode) ||
          (activeSequence.robotName && r.name === activeSequence.robotName))
      ) {
        return true;
      }
      return false;
    },
    [activeSequence],
  );

  // Tables currently locked by an active delivery leg or serving status
  const activeDeliveryTableNames = useMemo(() => {
    const names = new Set<string>();
    if (activeSequence && activeSequence.status === "in_progress") {
      activeSequence.legs.forEach((leg) => {
        if (leg.status !== "completed" && leg.tableNo) {
          names.add(leg.tableNo);
        }
      });
    }
    tables.forEach((t) => {
      if (t.status === "serving" && t.name) {
        names.add(t.name);
      }
    });
    return Array.from(names);
  }, [activeSequence, tables]);

  // SMART AUTO-SELECT ALGORITHM:
  // 1. Filter robots with status 'Idle' (not executing active sequence) and battery >= 20%
  // 2. Prioritize robot with highest battery; never fall back to a busy robot
  const autoSelectedRobot = useMemo(() => {
    const idleRobots = robots.filter(
      (r) => !isRobotBusy(r) && (r.battery >= 20 || r.battery === undefined),
    );
    if (idleRobots.length > 0) {
      return [...idleRobots].sort((a, b) => b.battery - a.battery)[0];
    }
    return null;
  }, [robots, isRobotBusy]);
  // Active chosen robot (Auto or Manual — never selects a busy robot)
  const effectiveRobot = useMemo(() => {
    if (isAutoSelectMode) return autoSelectedRobot;
    const manual = robots.find(
      (r) => r.code === manualSelectedRobot && !isRobotBusy(r),
    );
    return manual || autoSelectedRobot || null;
  }, [isAutoSelectMode, autoSelectedRobot, robots, manualSelectedRobot, isRobotBusy]);
  const filteredTables = useMemo(() => {
    if (tableStatusFilter === "waiting") {
      return tables.filter(
        (t) =>
          t.status === "waiting" ||
          (Boolean(t.currentOrders) && t.currentOrders!.length > 0),
      );
    }
    return tables;
  }, [tables, tableStatusFilter]);

  const {
    currentPage: tablePage,
    pageSize: tablePageSize,
    totalPages: tableTotalPages,
    totalItems: tableTotalItems,
    paginatedItems: paginatedTables,
    setPage: setTablePage,
    setPageSize: setTablePageSize,
  } = usePagination(filteredTables, 12);

  // Unified Table Selection Handler: Assigns table exclusively to active focused tray target
  const handleTableSelect = (tableId: string) => {
    setSelectedTableId(tableId);
    const matched = tables.find((t) => t.id === tableId);
    const tableName =
      matched?.name ||
      (tableId.startsWith("T") || tableId.startsWith("Bàn")
        ? tableId
        : `Bàn ${tableId}`);

    if (matched && !matched.stationId && !matched.stationName) {
      showToast(
        `Bàn "${tableName}" chưa có điểm dừng. Gán trạm trước.`,
        "info",
      );
      return;
    }

    const isBeingDelivered = activeDeliveryTableNames.some((n) =>
      matched
        ? matchesTableIdentifier(matched, n)
        : normalizeTableCode(n) === normalizeTableCode(tableName),
    );
    if (isBeingDelivered) {
      showToast(
        `${tableName} đang được robot giao món. Vui lòng chọn bàn khác hoặc dùng Đổi Bàn.`,
        "info",
      );
      return;
    }

    if (activeTrayTarget === "tray1" || (!isTray2Active && isTray1Active)) {
      if (tray1Table === tableName) {
        setTray1Table("");
        showToast(`Đã bỏ ${tableName} khỏi Khay 1 (Tầng Dưới).`, "info");
      } else {
        setTray1Table(tableName);
        showToast(`Đã chọn ${tableName} cho Khay 1 (Tầng Dưới).`, "info");
      }
      setIsTray1Active(true);
      if (!tray1OrderId && matched?.currentOrders?.[0]) {
        setTray1OrderId(matched.currentOrders[0]);
      }
      if (isTray2Active && !tray2Table) {
        setActiveTrayTarget("tray2");
      }
    } else {
      if (tray2Table === tableName) {
        setTray2Table("");
        showToast(`Đã bỏ ${tableName} khỏi Khay 2 (Tầng Trên).`, "info");
      } else {
        setTray2Table(tableName);
        showToast(`Đã chọn ${tableName} cho Khay 2 (Tầng Trên).`, "info");
      }
      setIsTray2Active(true);
      if (!tray2OrderId && matched?.currentOrders?.[0]) {
        setTray2OrderId(matched.currentOrders[0]);
      }
    }
  };

  // Toggle Customer Seating / Table Occupancy
  const handleToggleTableOccupied = async (
    e: React.MouseEvent,
    table: TableNode,
  ) => {
    e.stopPropagation();
    const newStatus: TableNode["status"] =
      table.status === "occupied" || table.status === "served" ? "empty" : "occupied";

    // Optimistic UI update
    setTables((prev) =>
      prev.map((t) => (t.id === table.id ? { ...t, status: newStatus } : t)),
    );

    try {
      const apiStatus = newStatus === "occupied" ? "Occupied" : "Available";
      const ok = await tableService.updateTableStatus(table.id, apiStatus);
      if (!ok) {
        await apiClient.post(`/v1/tables/${table.id}/status`, {
          status: apiStatus,
        });
      }
      const displayTableName = table.name.trim().toLowerCase().startsWith("bàn")
        ? table.name
        : `Bàn ${table.name}`;
      showToast(
        newStatus === "occupied"
          ? `${displayTableName} đã nhận khách (Có khách ngồi dùng bữa)!`
          : `Đã dọn dẹp và trả ${displayTableName} về Bàn Trống sẵn sàng!`,
        "success",
      );
    } catch {
      showToast(`Không thể cập nhật trạng thái bàn ${table.name}`, "info");
    }
  };

  const handleOpenTaskAssignStation = (tableNoOrId?: string) => {
    if (!tableNoOrId) {
      setIsAssignStationModalOpen(true);
      return;
    }
    const matched = tables.find((t) => matchesTableIdentifier(t, tableNoOrId));
    const effectiveId = matched?.id || tableNoOrId;
    setAssignStationTableId(effectiveId);
    setAssignStationTargetStationId(matched?.stationId || "");
    setIsAssignStationModalOpen(true);
  };

  // Robot Mission Queue: Active sequence legs + recent preparing/delivering missions (Zero duplicates & Exclude finished/cancelled)
  const missionQueueTasks = useMemo(() => {
    const list: Array<{
      taskId: string;
      missionId: string;
      legIndex: number;
      trayLevel: 1 | 2;
      tableNo: string;
      stationName?: string;
      robotCode: string;
      orderId?: string;
      status: string;
      workflowStep: number;
      time: string;
      isLive: boolean;
    }> = [];

    // 1. If activeSequence is running: only show active current leg and upcoming legs
    if (activeSequence && activeSequence.status === "in_progress") {
      activeSequence.legs.forEach((leg, idx) => {
        const isCurrentLeg = activeSequence.currentLegIndex === idx;
        const isPassedLeg = activeSequence.currentLegIndex > idx;
        
        // Skip completed/passed legs in sequence
        if (isPassedLeg) {
          return;
        }

        let legStep = 1;
        let legStatus = "Chuẩn bị giao";
        if (isCurrentLeg) {
          legStep = currentWorkflowStep;
          legStatus =
            currentWorkflowStep === 1
              ? "Nạp tại bếp"
              : currentWorkflowStep === 2
                ? "Đang giao"
                : currentWorkflowStep === 3
                  ? "Chờ lấy món"
                  : "Về bếp";
        }

        const matchedTable = tables.find((t) => matchesTableIdentifier(t, leg.tableNo));

        list.push({
          taskId: leg.taskId,
          missionId: activeSequence.sequenceId,
          legIndex: idx,
          trayLevel: (leg.cargoLevel || idx + 1) as 1 | 2,
          tableNo: leg.tableNo,
          stationName:
            matchedTable?.stationName || matchedTable?.stationId || undefined,
          robotCode: activeSequence.robotCode,
          orderId: leg.orderId,
          status: legStatus,
          workflowStep: legStep,
          time: activeSequence.startTime || "Vừa xong",
          isLive: isCurrentLeg && activeSequence.status === "in_progress",
        });
      });
    }

    // 2. Add recent SQLite tasks that are preparing or delivering:
    recentSqliteTasks.forEach((rt) => {
      if (!rt?.taskId || String(rt.taskId).startsWith("seq-task-") || String(rt.taskId).startsWith("SEQ-")) {
        return;
      }

      const rawSt = String(rt.status || "").toLowerCase().trim();
      const normSt = normalizeEnumKey(rt.status);
      // Strictly exclude completed, cancelled, aborted, or failed tasks
      const isFinished =
        normSt === "completed" ||
        normSt === "delivered" ||
        normSt === "cancelled" ||
        normSt === "failed" ||
        normSt === "aborted" ||
        rawSt.includes("hủy") ||
        rawSt.includes("hoàn tất") ||
        rawSt.includes("thất bại") ||
        rawSt.includes("xong");

      if (isFinished) {
        return;
      }

      const rtKey = normalizeTaskKey(rt.taskId);
      const alreadyInList = list.some((l) => {
        const lKey = normalizeTaskKey(l.taskId);
        if (lKey && rtKey && (lKey === rtKey || lKey.startsWith(rtKey) || rtKey.startsWith(lKey))) {
          return true;
        }
        if (
          activeSequence?.status === "in_progress" &&
          l.tableNo.toLowerCase() === String(rt.destination || "").toLowerCase() &&
          l.orderId === rt.orderId
        ) {
          return true;
        }
        return false;
      });

      if (!alreadyInList) {
        const matchedTable = tables.find((t) => matchesTableIdentifier(t, rt.destination));
        const wfStep =
          normSt === "arrived"
            ? 3
            : normSt === "intransit" ||
                normSt === "inprogress" ||
                normSt === "moving" ||
                normSt === "movingtopickup" ||
                normSt === "loading" ||
                normSt === "pending" ||
                normSt === "assigned" ||
                normSt === "delivering"
              ? 2
              : 1;

        list.push({
          taskId: rt.taskId,
          missionId: formatShortTaskCode(rt.taskId),
          legIndex: 0,
          trayLevel: (rt.rawTask?.cargoLevel === 2 ? 2 : 1) as 1 | 2,
          tableNo: rt.destination,
          stationName:
            matchedTable?.stationName || matchedTable?.stationId || undefined,
          robotCode: rt.robotCode,
          orderId: rt.orderId,
          status: formatTransferStatusLabel(rt.status),
          workflowStep: wfStep,
          time: rt.time || "Gần đây",
          isLive: true,
        });
      }
    });

    return list;
  }, [activeSequence, currentWorkflowStep, recentSqliteTasks, tables]);

  // Pagination for Robot Mission Queue (2 items per page to prevent layout overflow)
  const {
    currentPage: queuePage,
    totalPages: queueTotalPages,
    paginatedItems: paginatedQueueTasks,
    setPage: setQueuePage,
  } = usePagination(missionQueueTasks, 2);

  // Action: Select Pending Order -> Autofill Order ID & Destination Table in Active Tray
  const handleSelectPendingOrder = (order: PendingOrderDto) => {
    setActiveOrderId(order.id);
    const matchedOrderTable = order.tableNo
      ? tables.find((t) => matchesTableIdentifier(t, order.tableNo!))
      : undefined;
    const canAssignOrderTable = Boolean(
      order.tableNo &&
        (!matchedOrderTable ||
          ((matchedOrderTable.stationId || matchedOrderTable.stationName) &&
            !activeDeliveryTableNames.some((n) =>
              matchesTableIdentifier(matchedOrderTable, n),
            ))),
    );

    if (activeTrayTarget === "tray1" || (!isTray2Active && isTray1Active)) {
      setTray1OrderId(order.orderNumber);
      setIsTray1Active(true);
      if (order.tableNo && canAssignOrderTable) {
        setTray1Table(matchedOrderTable?.name || order.tableNo);
        setSelectedTableId(
          matchedOrderTable?.id || order.tableNo.replace(/^Bàn\s*/i, ""),
        );
      } else if (order.tableNo && matchedOrderTable && !matchedOrderTable.stationId && !matchedOrderTable.stationName) {
        showToast(`Bàn "${matchedOrderTable.name}" chưa có điểm dừng. Gán trạm trước.`, "info");
      }
      showToast(`Đã nạp đơn ${order.orderNumber} vào Khay 1.`);
    } else {
      setTray2OrderId(order.orderNumber);
      setIsTray2Active(true);
      if (order.tableNo && canAssignOrderTable) {
        setTray2Table(matchedOrderTable?.name || order.tableNo);
        setSelectedTableId(
          matchedOrderTable?.id || order.tableNo.replace(/^Bàn\s*/i, ""),
        );
      } else if (order.tableNo && matchedOrderTable && !matchedOrderTable.stationId && !matchedOrderTable.stationName) {
        showToast(`Bàn "${matchedOrderTable.name}" chưa có điểm dừng. Gán trạm trước.`, "info");
      }
      showToast(`Đã nạp đơn ${order.orderNumber} vào Khay 2.`);
    }
  };

  // Unified Smart Dispatch Action: Automatically adapts to 1 or 2 active trays (1 Tray = 1 Table = 1 Order)
  const handleSmartDispatch = async () => {
    if (!isTray1Active && !isTray2Active) {
      showToast("Vui lòng bật ít nhất một khay (Khay 1 hoặc Khay 2) để giao món!", "info");
      return;
    }

    if (isTray1Active && !tray1Table) {
      showToast("Vui lòng chọn bàn đích cho Khay 1 (Tầng Dưới)!", "info");
      return;
    }
    if (isTray2Active && !tray2Table) {
      showToast("Vui lòng chọn bàn đích cho Khay 2 (Tầng Trên)!", "info");
      return;
    }
    if (!effectiveRobot || isRobotBusy(effectiveRobot)) {
      showToast("Không có robot nào sẵn sàng nhận lệnh điều phối!", "info");
      return;
    }

    const activeTrayNames = [
      isTray1Active ? tray1Table : "",
      isTray2Active ? tray2Table : "",
    ].filter(Boolean);
    for (const targetName of activeTrayNames) {
      const matched = tables.find((t) => matchesTableIdentifier(t, targetName));
      if (matched && !matched.stationId && !matched.stationName) {
        showToast(`Bàn "${matched.name}" chưa có điểm dừng. Gán trạm trước.`, "info");
        return;
      }
      const inDelivery = activeDeliveryTableNames.some((n) =>
        matched
          ? matchesTableIdentifier(matched, n)
          : normalizeTableCode(n) === normalizeTableCode(targetName),
      );
      if (inDelivery) {
        showToast(`${targetName} đang có robot giao món.`, "info");
        return;
      }
    }

    setIsDispatching(true);
    try {
      const timeStr = new Date().toLocaleTimeString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
      });
      const seqCode = `SEQ-${Date.now().toString().slice(-4)}`;

      // Build active tray assignments (1 tray = 1 table = 1 order)
      const trayAssignments: CargoTrayAssignmentDto[] = [];
      let priorityCounter = 1;

      if (isTray1Active && tray1Table) {
        const matched = tables.find((t) => matchesTableIdentifier(t, tray1Table));
        trayAssignments.push({
          cargoLevel: 1,
          toStationId: matched?.stationId || undefined,
          destinationTableNo: tray1Table,
          orderReference: tray1OrderId || `ORD-K1-${priorityCounter}`,
          priority: priorityCounter++,
        });
      }

      if (isTray2Active && tray2Table) {
        const matched = tables.find((t) => matchesTableIdentifier(t, tray2Table));
        trayAssignments.push({
          cargoLevel: 2,
          toStationId: matched?.stationId || undefined,
          destinationTableNo: tray2Table,
          orderReference: tray2OrderId || `ORD-K2-${priorityCounter}`,
          priority: priorityCounter++,
        });
      }

      // 1. Call Backend API /v1/tasks/sequence/start
      const kitchenStation = stations.find((s) => s.stationType === "Kitchen" || s.stationType === "Pickup" || s.name.toLowerCase().includes("bếp") || s.name.toLowerCase().includes("st05")) || stations[0];
      const result = await robotService.startServiceSequence({
        robotId: effectiveRobot.id,
        fromStationId: kitchenStation?.id,
        trayAssignments,
      });

      if (!result.success) {
        showToast(result.message || "Không thể khởi động chuỗi điều phối!", "info");
        setIsDispatching(false);
        return;
      }

      // 2. Ghi nhận vào SQLite cho các khay hoạt động
      for (const tray of trayAssignments) {
        try {
          await orderService.dispatchToSqlite(
            subdomain,
            tray.orderReference || "",
            tray.destinationTableNo,
            effectiveRobot.code,
          );
          await sqliteService.recordDispatchTask(
            tray.orderReference || "",
            tray.destinationTableNo,
            effectiveRobot.code,
          );
        } catch {
          // Safe ignore offline
        }
      }

      // 3. Khởi tạo State chuỗi đang hoạt động
      const legs: Array<{
        cargoLevel: number;
        tableNo: string;
        orderId: string;
        status: "pending" | "delivering" | "completed";
        taskId: string;
      }> = trayAssignments.map((t, idx) => {
        const taskId = result.createdTasks?.[idx]?.id || `TSK-${Date.now()}-${idx + 1}`;
        return {
          cargoLevel: t.cargoLevel,
          tableNo: t.destinationTableNo,
          orderId: t.orderReference || "",
          status: idx === 0 ? "delivering" : "pending",
          taskId,
        };
      });

      setLiveTaskAudit(null);
      setMissionPhase("moving");

      completedDeliveryKeysRef.current.clear();
      pendingConfirmDoneRef.current.clear();
      setActiveSequence({
        sequenceId: seqCode,
        robotId: effectiveRobot.id,
        missionId: legs[0]?.taskId || seqCode,
        robotCode: effectiveRobot.code,
        robotName: effectiveRobot.name,
        currentLegIndex: 0,
        legs,
        status: "in_progress",
        startTime: timeStr,
      });

      if (legs[0]?.taskId && UUID_REGEX.test(legs[0].taskId)) {
        robotService.getTaskAuditHistory(legs[0].taskId).then((audit) => {
          if (audit) setLiveTaskAudit(audit);
        });
      }

      // 4. Update Robot & Tables
      setRobots((prev) =>
        prev.map((r) =>
          r.code === effectiveRobot.code
            ? { ...r, status: "Delivering", currentZone: `Đang đến ${legs[0].tableNo}` }
            : r,
        ),
      );

      const targetTableNames = new Set(legs.map((l) => l.tableNo));
      setTables((prev) =>
        prev.map((t) =>
          targetTableNames.has(t.name)
            ? { ...t, status: "serving", assignedRobot: effectiveRobot.code }
            : t,
        ),
      );

      // 5. Thêm vào nhật ký điều phối gần đây bằng đúng ID bản ghi SQLite (không sinh ID phụ gây trùng)
      const newRecentEntries = legs.map((leg, idx) => ({
        taskId: leg.taskId,
        orderId: leg.orderId,
        destination: leg.tableNo,
        robotCode: effectiveRobot.code,
        status: idx === 0 ? "in_transit" : "assigned",
        time: timeStr,
        rawTask: result.createdTasks?.[idx],
      }));
      setRecentSqliteTasks((prev) => {
        const newKeys = new Set(newRecentEntries.map((e) => normalizeTaskKey(e.taskId)));
        const filteredPrev = prev.filter((p) => !newKeys.has(normalizeTaskKey(p.taskId)));
        return [...newRecentEntries, ...filteredPrev].slice(0, 15);
      });

      // 6. Cập nhật lượt xuất phát gần nhất
      const destSummary = legs.map((l) => l.tableNo).join(" -> ");
      setLastDispatchedMission({
        missionId: seqCode,
        table: destSummary,
        robot: effectiveRobot.code,
        time: timeStr,
      });

      // Xóa đơn đã xuất khỏi danh sách chờ và xóa sạch form để tránh gửi trùng lệnh
      const assignedOrderRefs = new Set(trayAssignments.map((t) => t.orderReference));
      setPendingOrders((prev) => prev.filter((o) => !assignedOrderRefs.has(o.orderNumber || o.id)));
      setTray1Table("");
      setTray2Table("");
      setTray1OrderId("");
      setTray2OrderId("");
      setIsTray2Active(false);
      setActiveTrayTarget("tray1");
      setActiveOrderId(null);

      if (legs.length === 1) {
        showToast(
          `Đã xuất lệnh ${seqCode}: ${effectiveRobot.code} đang di chuyển tới ${legs[0].tableNo}!`,
          "success",
        );
      } else {
        const destSummary = legs.map((l, i) => `${i + 1}. ${l.tableNo} (K${l.cargoLevel})`).join(" -> ");
        showToast(
          `Đã xuất chuỗi ${legs.length} chặng ${seqCode}: ${effectiveRobot.code} đang di chuyển: ${destSummary}!`,
          "success",
        );
      }
    } catch (err) {
      console.warn("Lỗi xuất lệnh điều phối:", err);
      showToast("Không thể xuất lệnh điều phối robot!", "info");
    } finally {
      setIsDispatching(false);
    }
  };

  // MQTT Contract v1.2 Confirmation Handler: POST /api/v1/tasks/{id}/confirm-done (with concurrent Physical+Web DONE idempotency)
  const handleConfirmNextTable = async (_viaHardwareButton: boolean = false) => {
    if (!activeSequence) return;
    const currentLeg = activeSequence.legs[activeSequence.currentLegIndex];
    if (!currentLeg || currentLeg.status === "completed") {
      return;
    }

    const deliveryId = currentLeg.deliveryId || currentLeg.taskId;
    const tableId = currentLeg.tableId || currentLeg.tableNo;
    const missionId = activeSequence.missionId || currentLeg.taskId;
    const arrivalToken = currentLeg.arrivalToken || "";
    const dedupKey = normalizeTaskKey(deliveryId || tableId || missionId);

    // Block duplicate submission if already completed (e.g., Physical DONE arrived) or already in-flight
    if (dedupKey && (completedDeliveryKeysRef.current.has(dedupKey) || pendingConfirmDoneRef.current.has(dedupKey))) {
      return;
    }

    const matchedRobot = robots.find((r) => r.code === activeSequence.robotCode);
    const robotId = activeSequence.robotId || matchedRobot?.id || "";
    if (!robotId) {
      showToast("Không xác định được Robot ID để gửi lệnh CONFIRM_DONE!", "info");
      return;
    }

    if (dedupKey) pendingConfirmDoneRef.current.add(dedupKey);
    setIsConfirmingTable(true);
    try {
      const confirmRes = await robotService.confirmDone({
        taskId: currentLeg.taskId,
        robotId,
        missionId,
        deliveryId,
        tableId,
        arrivalToken,
      });

      if (!confirmRes.success) {
        const errCode = String(confirmRes.code || "").toUpperCase();
        // If Physical DONE already completed this leg milliseconds earlier, keep locked & do not double-complete
        if (errCode === "DUPLICATE_CONFIRM_DONE" || errCode === "INVALID_STATE") {
          showToast(
            confirmRes.message || `Lượt giao tại ${tableId} đã được xác nhận trước đó.`,
            "info",
          );
          return;
        }

        // Fallback to REST confirm-next-table when no physical VORA v1.0 MQTT robot session is active (Edge simulator / web-only demo)
        if (
          errCode === "INVALID_SESSION" ||
          errCode === "MQTT_DISABLED" ||
          errCode === "MQTT_DISCONNECTED"
        ) {
          const fallbackRes = await robotService.confirmNextTable(
            currentLeg.taskId,
            "Nhân viên KDS",
            false,
          );
          if (!fallbackRes.success) {
            if (dedupKey) pendingConfirmDoneRef.current.delete(dedupKey);
            showToast(
              fallbackRes.message || "Không thể xác nhận đã lấy món cho lượt giao này.",
              "info",
            );
            return;
          }

          if (dedupKey) {
            completedDeliveryKeysRef.current.add(dedupKey);
            pendingConfirmDoneRef.current.delete(dedupKey);
          }

          setTables((prev) =>
            prev.map((t) =>
              matchesTableIdentifier(t, currentLeg.tableNo)
                ? { ...t, status: "served", assignedRobot: null }
                : t,
            ),
          );

          setRecentSqliteTasks((prev) =>
            prev.map((rt) =>
              normalizeTaskKey(rt.taskId) === normalizeTaskKey(currentLeg.taskId)
                ? { ...rt, status: "completed" }
                : rt,
            ),
          );

          const isLastLeg =
            fallbackRes.nextAction === "return_to_kitchen" ||
            activeSequence.currentLegIndex >= activeSequence.legs.length - 1;

          setActiveSequence((prev) => {
            if (!prev || prev.status !== "in_progress") return prev;
            const updatedLegs = [...prev.legs];
            if (updatedLegs[prev.currentLegIndex]) {
              updatedLegs[prev.currentLegIndex] = {
                ...updatedLegs[prev.currentLegIndex],
                status: "completed",
              };
            }
            if (!isLastLeg && updatedLegs[prev.currentLegIndex + 1]) {
              updatedLegs[prev.currentLegIndex + 1] = {
                ...updatedLegs[prev.currentLegIndex + 1],
                status: "delivering",
              };
              setMissionPhase("moving");
              return {
                ...prev,
                currentLegIndex: prev.currentLegIndex + 1,
                legs: updatedLegs,
              };
            }
            setMissionPhase("returning");
            return {
              ...prev,
              currentLegIndex: prev.legs.length,
              legs: updatedLegs,
              status: "completed",
            };
          });

          if (isLastLeg) {
            setLastDispatchedMission(null);
            setRobots((prev) =>
              prev.map((r) =>
                (robotId && r.id === robotId) || r.code === activeSequence.robotCode
                  ? { ...r, status: "Idle", currentZone: "Bếp Trung Tâm" }
                  : r,
              ),
            );
          }

          showToast(
            isLastLeg
              ? `Đã xác nhận lấy món tại ${currentLeg.tableNo}. Robot đang quay về bếp.`
              : `Đã xác nhận lấy món tại ${currentLeg.tableNo}. Robot tiếp tục tới bàn kế tiếp.`,
            "success",
          );
          return;
        }

        if (dedupKey) pendingConfirmDoneRef.current.delete(dedupKey);
        if (errCode === "ROBOT_OFFLINE") {
          showToast("Robot hiện đang ngoại tuyến, không thể gửi lệnh xác nhận.", "info");
          return;
        }
        if (errCode === "ROBOT_UNSAFE") {
          showToast("Robot đang ở trạng thái dừng khẩn cấp, hãy kiểm tra trước khi tiếp tục.", "info");
          return;
        }
        showToast(confirmRes.message || "Không thể xác nhận đã lấy món cho robot.", "info");
        return;
      }

      // MQTT Contract v1.2: BE returns 202 Accepted; final completion & button lock occur on TABLE_DELIVERED event
      showToast(
        `Đã gửi lệnh xác nhận tới robot tại ${tableId}. Đang chờ robot phản hồi...`,
        "success",
      );
    } catch (err) {
      if (dedupKey) pendingConfirmDoneRef.current.delete(dedupKey);
      console.warn("Lỗi gửi lệnh CONFIRM_DONE:", err);
      showToast("Không thể gửi lệnh CONFIRM_DONE tới robot!", "info");
    } finally {
      setIsConfirmingTable(false);
    }
  };
  // Open Flexible Table Transfer Modal across All Workflow Stages
  const handleOpenWorkflowRerouteModal = (preferredLegIndex?: number) => {
    const targetIdx = preferredLegIndex ?? (activeSequence?.currentLegIndex || 0);
    setRerouteLegIndex(targetIdx);
    const excludedTables = new Set<string>(
      activeSequence
        ? activeSequence.legs.map((l) => l.tableNo).filter(Boolean)
        : [tray1Table, tray2Table].filter(Boolean),
    );
    const defaultTarget = tables.find(
      (t) =>
        !excludedTables.has(t.name) &&
        t.status !== "occupied" &&
        t.status !== "serving" &&
        t.status !== "served" &&
        t.status !== "waiting" &&
        Boolean(t.stationId || t.stationName),
    );
    setRerouteNewTable(defaultTarget?.name || "");
    setIsRerouteModalOpen(true);
  };

  // Resolve real station ID for a table (without falling back to table GUID or Kitchen GUID)
  const resolveTargetStationIdForTable = (targetNode?: TableNode): string => {
    if (!targetNode) return "";
    if (targetNode.stationId) return targetNode.stationId;
    if (targetNode.stationName) {
      const matchedStation = stations.find(
        (s) =>
          s.name.toLowerCase() === targetNode.stationName!.toLowerCase() ||
          s.id === targetNode.stationName,
      );
      if (matchedStation) return matchedStation.id;
    }
    return "";
  };

  // Confirm Flexible Table Transfer according to current delivery stage
  const handleConfirmReroute = async () => {
    if (!rerouteNewTable) {
      showToast("Vui lòng chọn bàn đích mới.", "info");
      return;
    }

    // Situation 1: Pre-dispatch at Central Kitchen (No active sequence running yet)
    if (!activeSequence) {
      if (rerouteLegIndex === 0) {
        setTray1Table(rerouteNewTable);
        setIsTray1Active(true);
      } else {
        setTray2Table(rerouteNewTable);
        setIsTray2Active(true);
      }
      showToast(`Đã đổi bàn đích Khay ${rerouteLegIndex + 1} sang ${rerouteNewTable}!`, "success");
      setIsRerouteModalOpen(false);
      return;
    }

    const leg = activeSequence.legs[rerouteLegIndex];
    if (!leg) return;

    if (!isSignalRConnected) {
      console.warn(
        "[KDS Reroute] Mất kết nối realtime với Robot Hub — fallback gửi lệnh chuyển bàn qua HTTP REST.",
      );
    }

    const targetNode = tables.find((t) => matchesTableIdentifier(t, rerouteNewTable));
    const targetStationId = resolveTargetStationIdForTable(targetNode);
    if (!targetStationId) {
      showToast(
        `Bàn ${rerouteNewTable} chưa được gán trạm dừng Robot trên sơ đồ. Vui lòng gán trạm trước khi đổi bàn.`,
        "info",
      );
      return;
    }

    const isEtm14Conflict = (code?: string, message?: string): boolean => {
      const upper = (code || "").toUpperCase();
      const lower = (message || "").toLowerCase();
      return (
        upper === "ETM-14" ||
        lower.includes("etm-14") ||
        lower.includes("arrived") ||
        lower.includes("trạm giao cũ")
      );
    };

    const openArrivedConflictModal = () => {
      setMissionPhase("arrived");
      setRerouteConflictModal({
        isOpen: true,
        taskId: leg.taskId,
        oldTableNo: leg.tableNo,
        newTableNo: rerouteNewTable,
        newStationId: targetStationId,
      });
      setIsRerouteModalOpen(false);
    };

    setIsSubmittingReroute(true);
    try {
      // If robot is in transit or arrived, call backend reroute
      if (isRobotInTransit || currentWorkflowStep === 2 || currentWorkflowStep === 3 || liveRobotStatus === "moving" || liveRobotStatus === "arrived") {
        const res = await robotService.rerouteTask(
          leg.taskId,
          targetStationId,
          rerouteNewTable,
          rerouteReason || "Khách đổi bàn ăn",
        );
        if (res && res.success === false) {
          const msg = res.message || "";
          if (isEtm14Conflict(res.errorCode, msg)) {
            openArrivedConflictModal();
            return;
          }
          showToast(msg || "Không thể chuyển hướng nhiệm vụ sang bàn này.", "info");
          return;
        }
      }

      const oldTableNo = leg.tableNo;

      // Update sequence in state
      setActiveSequence((prev) => {
        if (!prev) return null;
        const updatedLegs = [...prev.legs];
        updatedLegs[rerouteLegIndex] = {
          ...updatedLegs[rerouteLegIndex],
          tableNo: rerouteNewTable,
        };
        return { ...prev, legs: updatedLegs };
      });

      // Synchronize Dispatch Console tray table without wiping sibling tray
      if (rerouteLegIndex === 0) {
        setTray1Table(rerouteNewTable);
      } else if (rerouteLegIndex === 1) {
        setTray2Table(rerouteNewTable);
      }

      setRecentSqliteTasks((prev) =>
        prev.map((rt) =>
          normalizeTaskKey(rt.taskId) === normalizeTaskKey(leg.taskId)
            ? { ...rt, destination: rerouteNewTable }
            : rt,
        ),
      );

      setTables((prev) =>
        prev.map((t) => {
          if (matchesTableIdentifier(t, oldTableNo) && t.status === "serving") {
            return { ...t, status: "empty", assignedRobot: null };
          }
          if (matchesTableIdentifier(t, rerouteNewTable)) {
            return { ...t, status: "serving", assignedRobot: activeSequence.robotCode };
          }
          return t;
        }),
      );

      if (activeSequence.currentLegIndex === rerouteLegIndex) {
        setRobots((prev) =>
          prev.map((r) =>
            r.code === activeSequence.robotCode
              ? { ...r, currentZone: `Bẻ lái sang ${rerouteNewTable}` }
              : r,
          ),
        );
      }

      showToast(
        `Đã đổi bàn Khay ${rerouteLegIndex + 1} sang ${rerouteNewTable} thành công!`,
        "success",
      );
      setIsRerouteModalOpen(false);
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || "";
      if (isEtm14Conflict(err?.response?.data?.errorCode, msg)) {
        openArrivedConflictModal();
        return;
      }
      showToast(msg || "Lỗi khi chuyển hướng bàn, vui lòng thử lại.", "info");
    } finally {
      setIsSubmittingReroute(false);
    }
  };

  // Create Table Manually
  const handleCreateTable = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTableNo.trim()) {
      showToast("Vui lòng nhập số hiệu bàn", "info");
      return;
    }
    setIsSubmittingCreateTable(true);
    try {
      const storeIdToUse = resolveEffectiveStoreId();
      const res = await tableService.createTable({
        storeId: storeIdToUse,
        tableNo: newTableNo.trim(),
        tableName: newTableName.trim() || `Bàn ${newTableNo.trim()}`,
        capacity: newTableCapacity,
        stationId: newTableStationId || null,
        zone: newTableZone.trim() || "Khu Bàn Ăn",
      });
      if (res.success) {
        showToast(`Tạo thành công bàn ${newTableNo}`, "success");
        setIsCreateTableModalOpen(false);
        // Refresh tables list
        const updatedList = await tableService.getTables(storeIdToUse);
        if (updatedList.length > 0) {
          setTables(mapBackendTables(updatedList));
          setSelectedTableId(newTableNo.trim());
        }
      } else {
        showToast(res.message || "Không thể tạo bàn ăn", "info");
      }
    } catch (err: any) {
      showToast(err?.message || "Lỗi tạo bàn ăn", "info");
    } finally {
      setIsSubmittingCreateTable(false);
    }
  };

  // Import Tables via CSV / Excel
  const handleImportCsv = async () => {
    setIsSubmittingImportCsv(true);
    try {
      let res;
      const storeIdToUse = resolveEffectiveStoreId();
      if (importCsvMode === "upload" && importCsvFile) {
        res = await tableService.uploadCsv(storeIdToUse, importCsvFile);
      } else {
        res = await tableService.importCsv(storeIdToUse, importCsvContent);
      }
      setImportResult(res);
      if (res.success) {
        showToast(`Nhập thành công ${res.totalCreated} bàn ăn!`, "success");
        // Refresh tables list
        const updatedList = await tableService.getTables(subdomain);
        setTables(mapBackendTables(updatedList));
      } else {
        showToast("Có lỗi xảy ra khi nhập file CSV", "info");
      }
    } catch (err: any) {
      showToast(err?.message || "Lỗi xử lý file CSV", "info");
    } finally {
      setIsSubmittingImportCsv(false);
    }
  };

  // Download Sample CSV Template
  const handleDownloadSampleCsv = () => {
    const csvHeader =
      "TableNo,TableName,Capacity,StationName\nT01,Bàn 01,4,ST_TABLE_01\nT02,Bàn 02,4,ST_TABLE_02\nT03,Bàn VIP 03,6,ST_TABLE_03\nT04,Bàn Ban Công 04,2,\nT05,Bàn Ban Công 05,4,";
    const blob = new Blob([csvHeader], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "VORA_DiningTables_Template.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast("Đã tải xuống file CSV mẫu", "info");
  };

  // Pre-select & rank nearest Drop-off stations for F-09 restricted/unassigned tables
  useEffect(() => {
    if (!isAssignStationModalOpen || !assignStationTableId) {
      setNearestStationCandidates([]);
      return;
    }
    const targetTable = tables.find(
      (t) => t.id === assignStationTableId || t.tableNo === assignStationTableId,
    );
    if (!targetTable) {
      setNearestStationCandidates([]);
      return;
    }
    let cancelled = false;
    const loadNearest = async () => {
      const candidates = await tableService.getNearestDropoffStations(
        targetTable.id,
        typeof targetTable.worldX === "number" && typeof targetTable.worldY === "number"
          ? { tableWorldX: targetTable.worldX, tableWorldY: targetTable.worldY }
          : undefined,
      );
      if (cancelled) return;
      setNearestStationCandidates(candidates);
      if (!targetTable?.stationId && candidates.length > 0) {
        const recommended =
          candidates.find((c) => c.isRecommendedNearest) || candidates[0];
        if (recommended?.stationId) {
          setAssignStationTargetStationId((prev) => prev || recommended.stationId);
        }
      }
    };
    void loadNearest();
    return () => {
      cancelled = true;
    };
  }, [isAssignStationModalOpen, assignStationTableId, tables]);

  const sortedStationsForAssignModal = useMemo(() => {
    if (nearestStationCandidates.length === 0) return stations;
    const rankMap = new Map(
      nearestStationCandidates.map((c, idx) => [c.stationId, { idx, candidate: c }]),
    );
    return [...stations].sort((a, b) => {
      const ra = rankMap.get(a.id);
      const rb = rankMap.get(b.id);
      if (ra && rb) return ra.idx - rb.idx;
      if (ra) return -1;
      if (rb) return 1;
      return 0;
    });
  }, [stations, nearestStationCandidates]);

  // Assign Station to Table (SLAM Waypoint — preserves table physical coordinates if already defined per F-09)
  const handleAssignStation = async () => {
    if (!assignStationTableId) {
      showToast("Vui lòng chọn bàn cần gán", "info");
      return;
    }
    setIsSubmittingAssignStation(true);
    try {
      const targetTable = tables.find(
        (t) =>
          t.id === assignStationTableId || t.tableNo === assignStationTableId,
      );
      const effectiveTableId = targetTable?.id || assignStationTableId;
      const res = await tableService.assignStation(
        effectiveTableId,
        assignStationTargetStationId || null,
      );
      if (res.success) {
        const stationObj = stations.find(
          (s) => s.id === assignStationTargetStationId,
        );
        setTables((prev) =>
          prev.map((t) => {
            if (t.id !== assignStationTableId && t.id !== effectiveTableId) return t;
            const hasOwnWaypoint =
              typeof t.worldX === "number" &&
              typeof t.worldY === "number" &&
              (t.worldX !== 0 || t.worldY !== 0);
            return {
              ...t,
              stationId: assignStationTargetStationId || null,
              stationName: stationObj ? stationObj.name : null,
              worldX: hasOwnWaypoint ? t.worldX : stationObj ? (stationObj.metricX ?? stationObj.xCoord) : t.worldX,
              worldY: hasOwnWaypoint ? t.worldY : stationObj ? (stationObj.metricY ?? stationObj.yCoord) : t.worldY,
            };
          }),
        );
        showToast(
          assignStationTargetStationId
            ? `Đã gán ${targetTable?.name || "bàn"} vào ${stationObj?.name} thành công!`
            : `Đã hủy gán trạm cho ${targetTable?.name || "bàn"}!`,
          "success",
        );
        setIsAssignStationModalOpen(false);
      } else {
        showToast(res.message || "Gán trạm thất bại", "info");
      }
    } catch (err: any) {
      showToast(err?.message || "Lỗi gán trạm", "info");
    } finally {
      setIsSubmittingAssignStation(false);
    }
  };

  // Manual handover when robot already arrived at old station
  const [isSubmittingManualHandover, setIsSubmittingManualHandover] = useState(false);
  const handleConfirmManualHandover = async () => {
    if (!rerouteConflictModal) return;
    setIsSubmittingManualHandover(true);
    try {
      const res = await robotService.confirmNextTable(
        rerouteConflictModal.taskId,
        "Nhân viên KDS (Bàn giao thủ công)",
        false,
      );
      if (!res.success) {
        showToast(res.message || "Không thể xác nhận bàn giao thủ công.", "info");
        return;
      }

      setRecentSqliteTasks((prev) =>
        prev.map((rt) =>
          normalizeTaskKey(rt.taskId) === normalizeTaskKey(rerouteConflictModal.taskId)
            ? { ...rt, status: "completed" }
            : rt,
        ),
      );

      setActiveSequence((prev) => {
        if (!prev || prev.status !== "in_progress") return prev;
        const isLastLeg =
          res.nextAction === "return_to_kitchen" ||
          prev.currentLegIndex >= prev.legs.length - 1;
        const updatedLegs = [...prev.legs];
        if (updatedLegs[prev.currentLegIndex]) {
          updatedLegs[prev.currentLegIndex] = {
            ...updatedLegs[prev.currentLegIndex],
            status: "completed",
          };
        }
        if (!isLastLeg && updatedLegs[prev.currentLegIndex + 1]) {
          updatedLegs[prev.currentLegIndex + 1] = {
            ...updatedLegs[prev.currentLegIndex + 1],
            status: "delivering",
          };
          setMissionPhase("moving");
          return {
            ...prev,
            currentLegIndex: prev.currentLegIndex + 1,
            legs: updatedLegs,
          };
        }
        setMissionPhase("returning");
        return {
          ...prev,
          currentLegIndex: prev.legs.length,
          legs: updatedLegs,
          status: "completed",
        };
      });

      showToast(
        `Đã xác nhận bàn giao thủ công cho bàn ${rerouteConflictModal.newTableNo}. Robot tự động quay về quầy bếp!`,
        "success",
      );
      setRerouteConflictModal(null);
    } catch (err: any) {
      showToast(err?.message || "Lỗi khi xác nhận bàn giao thủ công", "info");
    } finally {
      setIsSubmittingManualHandover(false);
    }
  };

  // Flow 3: HC-06 Confirm Second-Leg Autonomous Dispatch
  const handleConfirmSecondLeg = async () => {
    if (!rerouteConflictModal) return;
    setIsSubmittingSecondLeg(true);
    try {
      const res = await robotService.dispatchSecondLeg(
        rerouteConflictModal.taskId,
        rerouteConflictModal.newStationId,
        "Nhân viên KDS",
        rerouteConflictModal.newTableNo,
      );
      if (!res.success) {
        showToast(res.message || "Không thể điều phối chặng 2.", "info");
        return;
      }

      setMissionPhase("moving");
      setActiveSequence((prev) => {
        if (!prev) return prev;
        const updatedLegs = prev.legs.map((leg) =>
          normalizeTaskKey(leg.taskId) === normalizeTaskKey(rerouteConflictModal.taskId)
            ? {
                ...leg,
                tableNo: rerouteConflictModal.newTableNo,
                status: "delivering" as const,
              }
            : leg,
        );
        return { ...prev, status: "in_progress", legs: updatedLegs };
      });
      setRecentSqliteTasks((prev) =>
        prev.map((rt) =>
          normalizeTaskKey(rt.taskId) === normalizeTaskKey(rerouteConflictModal.taskId)
            ? {
                ...rt,
                destination: rerouteConflictModal.newTableNo,
                status: "in_transit",
              }
            : rt,
        ),
      );
      if (activeSequence?.robotCode) {
        setRobots((prev) =>
          prev.map((r) =>
            r.code === activeSequence.robotCode
              ? {
                  ...r,
                  status: "Delivering",
                  currentZone: `Chặng 2 tới ${rerouteConflictModal.newTableNo}`,
                }
              : r,
          ),
        );
      }

      showToast(
        `Đã phát lệnh Robot tự hành đi chặng 2 tới ${rerouteConflictModal.newTableNo}!`,
        "success",
      );
      setRerouteConflictModal(null);
    } catch (err: any) {
      showToast(err?.message || "Lỗi khi điều phối chặng 2.", "info");
    } finally {
      setIsSubmittingSecondLeg(false);
    }
  };

  // Flow 3: UC-08 Obstacle Avoidance Pause / Resume
  const [isTaskPaused, setIsTaskPaused] = useState<boolean>(false);
  const [isDeferringStop, setIsDeferringStop] = useState<boolean>(false);
  const handleTogglePauseTask = async () => {
    if (!activeSequence) return;
    const currentLeg = activeSequence.legs[activeSequence.currentLegIndex];
    if (!currentLeg) return;
    try {
      if (isTaskPaused) {
        await robotService.resumeTask(
          currentLeg.taskId,
          "Nhân viên KDS",
        );
        setIsTaskPaused(false);
        showToast(
          "Đã tiếp tục hành trình cho Robot sau khi giải tỏa vật cản!",
          "success",
        );
      } else {
        await robotService.pauseTask(
          currentLeg.taskId,
          "Gặp chướng ngại vật hành lang",
        );
        setIsTaskPaused(true);
        showToast(
          "Đã tạm dừng Robot tránh va chạm chướng ngại vật!",
          "info",
        );
      }
    } catch (err: any) {
      showToast(
        err?.response?.data?.message ||
          err?.message ||
          "Lỗi khi gửi lệnh dừng/tiếp tục.",
        "info",
      );
    }
  };

  // Flow 3: Defer Current Tray Stop (InTransit / Paused) & Deliver Next Tray First
  const handleDeferCurrentStop = async () => {
    if (
      !activeSequence ||
      activeSequence.status !== "in_progress" ||
      missionPhase !== "moving" ||
      activeSequence.currentLegIndex >= activeSequence.legs.length - 1
    ) {
      return;
    }

    const currentLeg = activeSequence.legs[activeSequence.currentLegIndex];
    const nextLeg = activeSequence.legs[activeSequence.currentLegIndex + 1];
    if (!currentLeg || !nextLeg) return;

    setIsDeferringStop(true);
    try {
      const reason = isTaskPaused
        ? "Tạm dừng bàn hiện tại để giao khay tiếp theo trước"
        : "Hoãn khay hiện tại để giao khay tiếp theo trước";
      const res = await robotService.deferCurrentStop(
        currentLeg.taskId,
        reason,
        "Nhân viên KDS",
      );

      if (!res.success) {
        if ((res.errorCode || "").toUpperCase() === "ETM-14") {
          setMissionPhase("arrived");
          showToast(
            res.message ||
              "Robot đã tới trạm bàn hiện tại (ETM-14), không thể hoãn tự động.",
            "info",
          );
          return;
        }
        showToast(
          res.message || "Không thể chuyển sang giao khay tiếp theo trước.",
          "info",
        );
        return;
      }

      setActiveSequence((prev) => {
        if (!prev || prev.status !== "in_progress") return prev;
        const idx = prev.currentLegIndex;
        if (idx >= prev.legs.length - 1) return prev;

        const before = prev.legs.slice(0, idx);
        const current = { ...prev.legs[idx], status: "pending" as const };
        const after = prev.legs.slice(idx + 1).map((leg, offset) => ({
          ...leg,
          status: (offset === 0 ? "delivering" : leg.status) as
            | "pending"
            | "delivering"
            | "completed",
        }));

        return {
          ...prev,
          legs: [...before, ...after, current],
        };
      });

      setIsTaskPaused(false);
      setMissionPhase("moving");

      const promotedTaskId = res.activeTaskId || nextLeg.taskId;
      setRecentSqliteTasks((prev) =>
        prev.map((rt) => {
          const rtKey = normalizeTaskKey(rt.taskId);
          if (rtKey === normalizeTaskKey(currentLeg.taskId)) {
            return { ...rt, status: "assigned" };
          }
          if (rtKey === normalizeTaskKey(promotedTaskId)) {
            return { ...rt, status: "in_transit" };
          }
          return rt;
        }),
      );

      setRobots((prev) =>
        prev.map((r) =>
          r.code === activeSequence.robotCode
            ? {
                ...r,
                status: "Delivering",
                currentZone: `Ưu tiên giao Khay ${nextLeg.cargoLevel} (${nextLeg.tableNo}) trước`,
              }
            : r,
        ),
      );

      showToast(
        `Đã hoãn Khay ${currentLeg.cargoLevel} (${currentLeg.tableNo}) — Robot đang ưu tiên giao Khay ${nextLeg.cargoLevel} (${nextLeg.tableNo}) trước!`,
        "success",
      );
    } catch (err: any) {
      showToast(
        err?.response?.data?.message ||
          err?.message ||
          "Lỗi khi hoãn khay hiện tại.",
        "info",
      );
    } finally {
      setIsDeferringStop(false);
    }
  };

  const handleOpenAbortModal = () => {
    if (!activeSequence) return;
    setIsAbortConfirmModalOpen(true);
  };

  const handleExecuteAbortMission = async () => {
    if (!activeSequence) return;
    setIsAborting(true);
    const currentLeg = activeSequence.legs[activeSequence.currentLegIndex];
    const curTaskId = currentLeg?.taskId;
    const matchedMissionRobot = robots.find(
      (r) =>
        (activeSequence.robotId && r.id === activeSequence.robotId) ||
        r.code === activeSequence.robotCode ||
        r.name === activeSequence.robotName,
    );
    const robotId = activeSequence.robotId || matchedMissionRobot?.id;
    const abortedTableNames = activeSequence.legs
      .map((l) => l.tableNo)
      .filter(Boolean);
    const abortedTaskKeys = new Set(
      activeSequence.legs.map((l) => normalizeTaskKey(l.taskId)),
    );
    try {
      await robotService.abortTask(curTaskId, robotId);
      setMissionPhase("idle");
      setActiveSequence(null);
      setLastDispatchedMission(null);
      setIsDispatching(false);
      setIsTaskPaused(false);
      setIsAbortConfirmModalOpen(false);
      localStorage.removeItem("vora_active_sequence");
      setRobots((prev) =>
        prev.map((r) =>
          (robotId && r.id === robotId) || r.code === activeSequence.robotCode
            ? { ...r, status: "Idle", currentZone: "Bếp Trung Tâm" }
            : r,
        ),
      );
      setTables((prev) =>
        prev.map((t) => {
          const matchesAborted =
            abortedTableNames.some((name) => matchesTableIdentifier(t, name)) ||
            t.assignedRobot === activeSequence.robotCode;
          if (!matchesAborted) return t;
          return {
            ...t,
            status: t.status === "serving" ? "empty" : t.status,
            assignedRobot: null,
          };
        }),
      );
      setRecentSqliteTasks((prev) =>
        prev.map((rt) =>
          abortedTaskKeys.has(normalizeTaskKey(rt.taskId))
            ? { ...rt, status: "cancelled" }
            : rt,
        ),
      );
      void tableService
        .getTables(subdomain)
        .then((freshTables) => {
          if (freshTables.length > 0) {
            setTables(mapBackendTables(freshTables));
          }
        })
        .catch(() => {
          // Keep optimistic reset if refresh fails
        });
      showToast("Đã hủy lượt điều phối và đưa Robot về trạng thái sẵn sàng!", "success");
    } catch {
      showToast("Lỗi khi hủy lệnh điều phối.", "info");
    } finally {
      setIsAborting(false);
    }
  };

  const kdsUser = useMemo(() => {
    try {
      const stored = localStorage.getItem("user");
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  }, []);

  const cleanKdsUserName = fixMojibake(
    kdsUser?.name || kdsUser?.email?.split("@")[0] || "Nhân Viên KDS",
  );
  const cleanKdsUserEmail = kdsUser?.email || "";
  const kdsUserInitials = getUserInitials(cleanKdsUserName);

  const handleKdsLogout = () => {
    localStorage.removeItem("authToken");
    localStorage.removeItem("refreshToken");
    localStorage.removeItem("user");
  };

  const handleOpenQuickCreateTable = () => {
    const nextNum = (tables.length + 1).toString().padStart(2, "0");
    setNewTableNo(`T${nextNum}`);
    setNewTableName(`Bàn ${nextNum}`);
    setNewTableCapacity(4);
    setNewTableStationId("");
    setNewTableZone("Khu Bàn Ăn");
    setIsCreateTableModalOpen(true);
    setIsMobileMenuOpen(false);
  };

  const handleOpenQuickAssignStation = () => {
    const validTable = tables.find((t) => t.id === currentSelectedTable.id);
    setAssignStationTableId(validTable ? validTable.id : "");
    setAssignStationTargetStationId(validTable?.stationId || "");
    setIsAssignStationModalOpen(true);
    setIsMobileMenuOpen(false);
  };

  const readyRobotsCount = robots.filter((r) => !isRobotBusy(r)).length;
  const waitingTablesCount = tables.filter((t) => t.status === "waiting").length;
  const assignedStationCount = tables.filter((t) => Boolean(t.stationId || t.stationName)).length;

  const refreshKdsLiveData = React.useCallback(async () => {
    setIsRefreshingKds(true);
    try {
      const [robotsSettled, stationsSettled, tablesSettled, ordersSettled] =
        await Promise.allSettled([
          fleetService.getRobotsByTenant(subdomain),
          robotService.getStations(),
          tableService.getTables(subdomain),
          orderService.getPendingOrders(),
        ]);

      if (robotsSettled.status === "fulfilled") {
        const mappedRobots: RobotFleetItem[] = robotsSettled.value.map((r) => ({
          id: r.id,
          code: r.code || r.name || `AMR-${r.id.slice(0, 4)}`,
          name: r.name || r.code || "Robot AMR",
          status:
            r.status === "Delivering" || r.status === "Returning"
              ? "Delivering"
              : r.status === "SwappingBattery"
                ? "SwappingBattery"
                : "Idle",
          battery: typeof r.battery === "number" ? r.battery : 100,
          currentZone: r.currentLocation || "Quầy Bếp",
        }));
        setRobots(mappedRobots);
      }

      if (stationsSettled.status === "fulfilled" && stationsSettled.value.length > 0) {
        setStations(stationsSettled.value);
      }

      if (tablesSettled.status === "fulfilled") {
        setTables(mapBackendTables(tablesSettled.value));
      }

      if (ordersSettled.status === "fulfilled") {
        setPendingOrders(ordersSettled.value);
      }
      return ordersSettled.status === "fulfilled" ? ordersSettled.value : null;
    } finally {
      setIsRefreshingKds(false);
    }
  }, [subdomain]);

  const handleQuickRefreshKds = async () => {
    await refreshKdsLiveData();
    showToast("Đã cập nhật trạng thái bếp và robot.", "info");
  };

  const handleQuickFocusRobots = () => {
    setIsAutoSelectMode(false);
    setIsMobileMenuOpen(false);
    dispatchRobotSectionRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
    triggerPanelHighlight("dispatch");
    if (readyRobotsCount > 0) {
      showToast(`Hiện có ${readyRobotsCount} robot sẵn sàng nhận lệnh.`, "info");
    } else {
      showToast("Chưa có robot sẵn sàng. Kiểm tra pin (>=20%) và kết nối trạm bếp.", "info");
    }
  };

  const handleQuickFilterWaitingTables = () => {
    const nextFilter =
      viewMode === "grid" && tableStatusFilter === "waiting" ? "all" : "waiting";
    setViewMode("grid");
    setTableStatusFilter(nextFilter);
    setTablePage(1);
    setIsMobileMenuOpen(false);
    if (nextFilter === "waiting") {
      showToast(
        waitingTablesCount > 0
          ? `Đang lọc ${waitingTablesCount} bàn chờ ra món.`
          : "Hiện chưa có bàn nào đang chờ ra món.",
        "info",
      );
    } else {
      showToast("Đã hiển thị lại toàn bộ danh sách bàn.", "info");
    }
  };

  const handleQuickFocusPendingOrders = async () => {
    setIsMobileMenuOpen(false);
    setIsRefreshingKds(true);
    let latestOrders = pendingOrders;
    try {
      latestOrders = await orderService.getPendingOrders();
      setPendingOrders(latestOrders);
    } catch {
      // Keep current list if transient network error
    } finally {
      setIsRefreshingKds(false);
    }
    pendingOrdersSectionRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
    triggerPanelHighlight("orders");
    if (latestOrders.length > 0) {
      handleSelectPendingOrder(latestOrders[0]);
    } else {
      showToast("Chưa có đơn mới chờ ra món.", "info");
    }
  };

  const mapTables: MapTableNode[] = useMemo(() => {
    const activeLeg =
      activeSequence?.status === "in_progress"
        ? activeSequence.legs[activeSequence.currentLegIndex]
        : undefined;
    const arrivedTableKey =
      currentWorkflowStep === 3 && activeLeg
        ? normalizeTableCode(activeLeg.tableNo)
        : assistedDropoffAlert?.destinationTableNo
          ? normalizeTableCode(assistedDropoffAlert.destinationTableNo)
          : "";

    return tables.map((t) => {
      const tNameNorm = normalizeTableCode(t.name);
      const tNoNorm = normalizeTableCode(t.tableNo);
      const matchedLeg =
        activeSequence?.status === "in_progress"
          ? activeSequence.legs.find((leg) => matchesTableIdentifier(t, leg.tableNo))
          : undefined;
      const isArrivedTarget = Boolean(
        arrivedTableKey && (tNameNorm === arrivedTableKey || tNoNorm === arrivedTableKey),
      );
      const assignedCargoLevel =
        matchedLeg?.cargoLevel ??
        (isArrivedTarget && assistedDropoffAlert ? assistedDropoffAlert.cargoLevel : null);

      return {
        ...t,
        assignedRobot:
          t.assignedRobot ||
          (matchedLeg && activeSequence ? activeSequence.robotCode : null),
        assignedCargoLevel,
        isArrivedTarget,
      };
    });
  }, [tables, activeSequence, currentWorkflowStep, assistedDropoffAlert]);

  const mapRobots: MapRobotItem[] = useMemo(() => {
    const currentLeg =
      activeSequence?.status === "in_progress"
        ? activeSequence.legs[activeSequence.currentLegIndex]
        : undefined;

    // ETM-02: Only render robots assigned to the current tenant; liveRobots only enriches telemetry.
    return robots.map((r) => {
      const live = liveRobots.find(
        (lr) =>
          lr.id === r.id ||
          lr.name === r.code ||
          lr.name === r.name ||
          (r.code && lr.name.includes(r.code)),
      );
      const isExecutingActiveSeq = Boolean(
        activeSequence &&
          activeSequence.status === "in_progress" &&
          (r.code === activeSequence.robotCode || r.name === activeSequence.robotName),
      );

      const hasValidPose = live?.poseValid === true || live?.localizationValid === true;
      return {
        id: r.id,
        code: r.code,
        name: r.name,
        status: isExecutingActiveSeq
          ? currentWorkflowStep === 3
            ? "Arrived"
            : "Delivering"
          : r.status,
        battery: live?.socValid && typeof live?.batteryLevel === "number" ? Math.round(live.batteryLevel) : r.battery,
        currentZone: live?.destination || r.currentZone,
        worldX: hasValidPose && typeof live?.currentX === "number" ? live.currentX : undefined,
        worldY: hasValidPose && typeof live?.currentY === "number" ? live.currentY : undefined,
        yaw: hasValidPose && typeof live?.yaw === "number" ? live.yaw : undefined,
        localizationValid: hasValidPose,
        latencyMs: live?.transitLatencyMs,
        targetTable: isExecutingActiveSeq && currentLeg ? currentLeg.tableNo : undefined,
        cargoLevel: isExecutingActiveSeq && currentLeg ? currentLeg.cargoLevel : null,
      };
    });
  }, [robots, liveRobots, activeSequence, currentWorkflowStep]);

  const mapArrivalAlert: MapArrivalAlert | null = useMemo(() => {
    if (activeSequence && activeSequence.status === "in_progress" && currentWorkflowStep === 3) {
      const currentLeg = activeSequence.legs[activeSequence.currentLegIndex];
      if (!currentLeg) return null;
      const nextLeg = activeSequence.legs[activeSequence.currentLegIndex + 1];
      const matchedTable = tables.find((t) => matchesTableIdentifier(t, currentLeg.tableNo));
      return {
        taskId: currentLeg.taskId,
        robotCode: activeSequence.robotCode,
        tableName: currentLeg.tableNo,
        stationName: matchedTable?.stationName || assistedDropoffAlert?.stagingStationName || null,
        cargoLevel: currentLeg.cargoLevel ?? 1,
        orderId: currentLeg.orderId || null,
        nextTableName: nextLeg?.tableNo || null,
        chimePlayed: isChimeEnabled,
      };
    }

    if (assistedDropoffAlert) {
      return {
        taskId: assistedDropoffAlert.taskId,
        robotCode: assistedDropoffAlert.robotName || assistedDropoffAlert.robotId || "AMR",
        tableName: assistedDropoffAlert.destinationTableNo,
        stationName: assistedDropoffAlert.stagingStationName,
        cargoLevel: assistedDropoffAlert.cargoLevel,
        orderId: assistedDropoffAlert.orderId || null,
        nextTableName: null,
        chimePlayed: isChimeEnabled,
      };
    }

    return null;
  }, [activeSequence, currentWorkflowStep, tables, assistedDropoffAlert, isChimeEnabled]);


  return {
    storeName,
    subdomain,
    selectedTableId,
    setSelectedTableId,
    viewMode,
    setViewMode,
    isSidebarCollapsed,
    toggleSidebarCollapse,
    isMobileMenuOpen,
    setIsMobileMenuOpen,
    isTray1Active,
    setIsTray1Active,
    isTray2Active,
    setIsTray2Active,
    tray1Table,
    setTray1Table,
    tray2Table,
    setTray2Table,
    tray1OrderId,
    setTray1OrderId,
    tray2OrderId,
    setTray2OrderId,
    activeTrayTarget,
    setActiveTrayTarget,
    missionPhase,
    setMissionPhase,
    isChimeEnabled,
    handleToggleChime,
    activeSequence,
    setActiveSequence,
    liveRobots,
    signalRStatus,
    isSignalRConnected,
    activeRobot,
    liveRobotStatus,
    currentWorkflowStep,
    isRobotInTransit,
    isConfirmingTable,
    liveTaskAudit,
    modalTaskAudit,
    modalCmdStatuses,
    modalCmdLog,
    isRerouteModalOpen,
    setIsRerouteModalOpen,
    rerouteLegIndex,
    setRerouteLegIndex,
    rerouteNewTable,
    setRerouteNewTable,
    rerouteReason,
    setRerouteReason,
    isSubmittingReroute,
    stations,
    isAbortConfirmModalOpen,
    setIsAbortConfirmModalOpen,
    isAborting,
    selectedTaskDetail,
    setSelectedTaskDetail,
    isCreateTableModalOpen,
    setIsCreateTableModalOpen,
    newTableNo,
    setNewTableNo,
    newTableName,
    setNewTableName,
    newTableCapacity,
    setNewTableCapacity,
    newTableStationId,
    setNewTableStationId,
    newTableZone,
    setNewTableZone,
    isSubmittingCreateTable,
    isImportCsvModalOpen,
    setIsImportCsvModalOpen,
    importCsvMode,
    setImportCsvMode,
    importCsvFile,
    setImportCsvFile,
    importCsvContent,
    setImportCsvContent,
    isSubmittingImportCsv,
    importResult,
    setImportResult,
    isAssignStationModalOpen,
    setIsAssignStationModalOpen,
    assignStationTableId,
    setAssignStationTableId,
    assignStationTargetStationId,
    setAssignStationTargetStationId,
    isSubmittingAssignStation,
    nearestStationCandidates,
    rerouteConflictModal,
    setRerouteConflictModal,
    assistedDropoffAlert,
    setAssistedDropoffAlert,
    handleConfirmAssistedHandover,
    isSubmittingSecondLeg,
    pendingOrders,
    activeOrderId,
    isAutoSelectMode,
    setIsAutoSelectMode,
    manualSelectedRobot,
    setManualSelectedRobot,
    isDispatching,
    lastDispatchedMission,
    toasts,
    showToast,
    robots,
    tables,
    isRefreshingKds,
    tableStatusFilter,
    setTableStatusFilter,
    highlightedPanel,
    dispatchRobotSectionRef,
    pendingOrdersSectionRef,
    currentSelectedTable,
    autoSelectedRobot,
    effectiveRobot,
    activeDeliveryTableNames,
    filteredTables,
    tablePage,
    tablePageSize,
    tableTotalPages,
    tableTotalItems,
    paginatedTables,
    setTablePage,
    setTablePageSize,
    handleTableSelect,
    handleToggleTableOccupied,
    handleOpenTaskAssignStation,
    missionQueueTasks,
    queuePage,
    queueTotalPages,
    paginatedQueueTasks,
    setQueuePage,
    handleSelectPendingOrder,
    handleSmartDispatch,
    handleConfirmNextTable,
    handleOpenWorkflowRerouteModal,
    handleConfirmReroute,
    handleCreateTable,
    handleImportCsv,
    handleDownloadSampleCsv,
    sortedStationsForAssignModal,
    handleAssignStation,
    isSubmittingManualHandover,
    handleConfirmManualHandover,
    handleConfirmSecondLeg,
    isTaskPaused,
    isDeferringStop,
    handleTogglePauseTask,
    handleDeferCurrentStop,
    handleOpenAbortModal,
    handleExecuteAbortMission,
    cleanKdsUserName,
    cleanKdsUserEmail,
    kdsUserInitials,
    handleKdsLogout,
    handleOpenQuickCreateTable,
    handleOpenQuickAssignStation,
    readyRobotsCount,
    waitingTablesCount,
    assignedStationCount,
    handleQuickRefreshKds,
    handleQuickFocusRobots,
    handleQuickFilterWaitingTables,
    handleQuickFocusPendingOrders,
    mapTables,
    mapRobots,
    mapArrivalAlert,
  };
}

export type StaffKdsController = ReturnType<typeof useStaffKdsController>;