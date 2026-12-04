import React, { useState, useMemo, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  UtensilsCrossed,
  Sparkles,
  CheckCircle2,
  Clock,
  BatteryCharging,
  RotateCcw,
  Store,
  Send,
  Map as MapIcon,
  LayoutGrid,
  LogOut,
  AlertTriangle,
  MapPin,
  ArrowRight,
  ArrowRightLeft,
  Layers,
  Cpu,
  Navigation,
  Radio,
  Plus,
  FileSpreadsheet,
  Download,
  Upload,
  X,
  Target,
  Bot,
  XCircle,
  ChevronLeft,
  ChevronRight,
  Menu,
  RefreshCw,
  SkipForward,
} from "lucide-react";
import type { Station } from "@/types/robot";
import {
  fleetService,
  tableService,
  orderService,
  resolveEffectiveStoreId,
  type PendingOrderDto,
} from "@/services/portalApi";
import {
  robotService,
  type CargoTrayAssignmentDto,
  type TransferAuditDto,
  type TransferCommandStatusDto,
  type LogTransferCommandDto,
} from "@/services/robot";
import { sqliteService } from "@/services/sqliteService";
import apiClient from "@/services/api";
import { useRobotStore } from "@/stores/robotStore";
import { fixMojibake, getUserInitials } from "@/utils/textUtils";
import { normalizeTableCode, matchesTableIdentifier } from "@/utils/tableMatching";
import { usePagination } from "@/hooks/usePagination";
import { Pagination } from "@/components/common/Pagination";
import { DeleteConfirmModal } from "@/components/common/DeleteConfirmModal";
import {
  SlamFloorMapViewer,
  type MapTableNode,
  type MapRobotItem,
  type MapArrivalAlert,
} from "@/components/map/SlamFloorMapViewer";

interface TableNode {
  id: string;
  tableNo?: string;
  name: string;
  zone: string;
  status: "occupied" | "serving" | "served" | "empty" | "waiting";
  currentOrders?: string[];
  guestsCount?: number;
  assignedRobot?: string | null;
  worldX?: number;
  worldY?: number;
  stationId?: string | null;
  stationName?: string | null;
  isRestricted?: boolean;
}

/* eslint-disable react-refresh/only-export-components */
export const normalizeEnumKey = (raw?: string | null): string =>
  (raw || "").trim().toLowerCase().replace(/[\s_-]+/g, "");

export const mapBackendTables = (backendTables?: any[]): TableNode[] => {
  return (backendTables || []).map((t) => {
    let rawNo = t.tableNo || t.table_number || "";
    if (!rawNo || (rawNo.length > 20 && rawNo.includes("-"))) {
      const match = (t.tableName || "").match(/\d+/);
      rawNo = match ? `T${match[0].padStart(2, "0")}` : "Bàn";
    }
    const statusKey = normalizeEnumKey(t.status);
    return {
      id: t.id ? t.id.toString() : rawNo || "Table",
      tableNo: rawNo,
      name: t.tableName || (rawNo ? (rawNo.startsWith("Bàn") ? rawNo : `Bàn ${rawNo}`) : `Bàn ${t.id}`),
      zone: t.zone || "Khu Trong Nhà",
      status: (statusKey === "serving"
        ? "serving"
        : statusKey === "served"
          ? "served"
          : statusKey === "occupied"
            ? "occupied"
            : statusKey === "waiting" || statusKey === "waitingforservice"
              ? "waiting"
              : "empty") as TableNode["status"],
      guestsCount: t.capacity || 4,
      currentOrders: t.currentOrders || [],
      assignedRobot: t.assignedRobotCode || null,
      stationId: t.stationId,
      stationName: t.stationName,
      isRestricted: t.isRestricted,
      worldX: t.worldX,
      worldY: t.worldY,
    };
  });
};

export const formatTableShortCode = (table?: TableNode | null): string => {
  if (!table) return "Bàn";
  const numMatch = (table.tableNo || table.name || "").match(/\d+/);
  if (table.tableNo && table.tableNo.length <= 5 && !table.tableNo.includes("-")) {
    return table.tableNo;
  }
  if (numMatch) {
    return `T${numMatch[0].padStart(2, "0")}`;
  }
  return "Bàn";
};

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const formatShortTaskCode = (id?: string | null): string => {
  if (!id) return "TSK";
  if (UUID_REGEX.test(id)) return `TSK-${id.slice(0, 8).toUpperCase()}`;
  return id;
};

const normalizeTaskKey = (id?: string | null): string => {
  if (!id) return "";
  const clean = id.trim().toLowerCase();
  return clean.startsWith("tsk-") ? clean.slice(4) : clean;
};

const formatTransferStatusLabel = (raw?: string | null): string => {
  const s = normalizeEnumKey(raw);
  if (s === "pending") return "Chờ lệnh";
  if (s === "assigned") return "Đã gán khay";
  if (s === "loading") return "Đang nạp món";
  if (s === "intransit" || s === "inprogress" || s === "moving" || s === "movingtopickup" || s === "delivering") {
    return "Đang di chuyển";
  }
  if (s === "arrived") return "Chờ lấy món";
  if (s === "accepted") return "Đã tiếp nhận";
  if (s === "paused") return "Đang tạm dừng";
  if (s === "delivered" || s === "completed") return "Hoàn tất";
  if (s === "failed") return "Thất bại";
  if (s === "cancelled") return "Đã hủy";
  return raw ? raw.replace(/_/g, " ") : "Hoàn tất";
};

const formatCommandTypeLabel = (raw?: string | null): string => {
  const s = normalizeEnumKey(raw);
  if (s === "dispatchwaypoint" || s === "movetotable" || s === "movetodropoff" || s === "move") return "Điều hướng tới bàn";
  if (s === "movetokitchen" || s === "returntokitchen" || s === "returnkitchen" || s === "returntodock") return "Quay về quầy bếp";
  if (s === "movetopickup") return "Đến trạm lấy món";
  if (s === "reroute") return "Đổi bàn giữa chặng";
  if (s === "pause" || s === "stop") return "Tạm dừng tránh vật cản";
  if (s === "resume") return "Tiếp tục di chuyển";
  if (s === "cancel") return "Hủy lệnh giao món";
  return raw ? raw.replace(/_/g, " ") : "Điều hướng";
};

const formatCommandStatusLabel = (raw?: string | null): string => {
  const s = (raw || "").toLowerCase();
  if (s === "sent") return "Đã gửi lệnh";
  if (s === "queued") return "Đang xếp hàng";
  if (s === "executing") return "Đang thực thi";
  if (s === "executed" || s === "completed" || s === "success") return "Đã hoàn thành";
  if (s === "failed") return "Thất bại";
  if (s === "cancelled") return "Đã hủy";
  return raw ? raw.replace(/_/g, " ") : "Đang xử lý";
};

const formatExecutionResultLabel = (raw?: string | null): string => {
  const s = (raw || "").toLowerCase();
  if (s === "dispatched" || s === "sent") return "Đã phát lệnh tới Robot";
  if (s === "queued") return "Đã xếp hàng đợi";
  if (s === "executing") return "Đang thực thi chuyển động";
  if (s === "arrived" || s === "success" || s === "executed") return "Thành công cập trạm";
  if (s === "failed") return "Thất bại";
  if (s === "cancelled") return "Đã hủy bỏ";
  return raw ? raw.replace(/_/g, " ") : "Thành công";
};
export interface TrayItem {
  dishName: string;
  qty: number;
  note?: string;
}

interface RobotFleetItem {
  id: string;
  code: string;
  name: string;
  status: "Idle" | "Delivering" | "SwappingBattery" | "Offline";
  battery: number;
  currentZone: string;
  dockNumber?: number;
}

export const StaffKdsPage: React.FC = () => {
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

  // 2-Tray Setup: Khay 1 (tầng dưới) & Khay 2 (tầng trên) with independent active toggles & Multi-Table support
  const [isTray1Active, setIsTray1Active] = useState<boolean>(true);
  const [isTray2Active, setIsTray2Active] = useState<boolean>(false);
  const [tray1Tables, setTray1Tables] = useState<string[]>([]);
  const [tray2Tables, setTray2Tables] = useState<string[]>([]);
  const tray1Table = tray1Tables.join(", ");
  const tray2Table = tray2Tables.join(", ");
  const setTray1Table = (tbl: string) => {
    setTray1Tables(tbl ? [tbl] : []);
  };
  const setTray2Table = (tbl: string) => {
    setTray2Tables(tbl ? [tbl] : []);
  };
  const addTableToTray1 = (tbl: string) => {
    if (!tbl) return;
    setTray1Tables((prev) => (prev.includes(tbl) ? prev : [...prev, tbl]));
  };
  const removeTableFromTray1 = (tbl: string) => {
    setTray1Tables((prev) => prev.filter((t) => t !== tbl));
  };
  const addTableToTray2 = (tbl: string) => {
    if (!tbl) return;
    setTray2Tables((prev) => (prev.includes(tbl) ? prev : [...prev, tbl]));
  };
  const removeTableFromTray2 = (tbl: string) => {
    setTray2Tables((prev) => prev.filter((t) => t !== tbl));
  };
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
  const lastChimedLegRef = React.useRef<string>("");
  const lastAssistedLegRef = React.useRef<string>("");
  const audioCtxRef = React.useRef<AudioContext | null>(null);
  const chimedTaskKeysRef = React.useRef<Set<string>>(new Set());
  const [isChimeEnabled, setIsChimeEnabled] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem("kds_arrival_chime_enabled");
      return saved === null ? true : saved === "true";
    } catch {
      return true;
    }
  });
  const isChimeEnabledRef = React.useRef<boolean>(isChimeEnabled);
  useEffect(() => {
    isChimeEnabledRef.current = isChimeEnabled;
  }, [isChimeEnabled]);

  const ensureUnlockedAudioContext = React.useCallback((): AudioContext | null => {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      if (!audioCtxRef.current || audioCtxRef.current.state === "closed") {
        audioCtxRef.current = new AudioCtx();
      }
      if (audioCtxRef.current.state === "suspended") {
        void audioCtxRef.current.resume().catch(() => {});
      }
      return audioCtxRef.current;
    } catch {
      return null;
    }
  }, []);

  // Unlock singleton AudioContext on first user touch/click on mobile tablets
  useEffect(() => {
    const unlock = () => {
      ensureUnlockedAudioContext();
    };
    window.addEventListener("pointerdown", unlock, { passive: true });
    window.addEventListener("touchstart", unlock, { passive: true });
    window.addEventListener("keydown", unlock, { passive: true });
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("touchstart", unlock);
      window.removeEventListener("keydown", unlock);
      if (audioCtxRef.current && audioCtxRef.current.state !== "closed") {
        void audioCtxRef.current.close().catch(() => {});
      }
      audioCtxRef.current = null;
    };
  }, [ensureUnlockedAudioContext]);

  const playStationArrivalChime = React.useCallback(
    (dedupeKey?: string): boolean => {
      if (!isChimeEnabledRef.current) return false;
      const normKey = dedupeKey ? normalizeTaskKey(dedupeKey) : "";
      if (normKey) {
        if (chimedTaskKeysRef.current.has(normKey)) return false;
        chimedTaskKeysRef.current.add(normKey);
        if (chimedTaskKeysRef.current.size > 50) {
          const first = chimedTaskKeysRef.current.values().next().value;
          if (first) chimedTaskKeysRef.current.delete(first);
        }
      }

      try {
        const ctx = ensureUnlockedAudioContext();
        if (!ctx) return false;
        const scheduleTone = () => {
          const now = ctx.currentTime;
          [587.33, 880].forEach((freq, idx) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = "sine";
            osc.frequency.setValueAtTime(freq, now + idx * 0.14);
            gain.gain.setValueAtTime(0.12, now + idx * 0.14);
            gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 0.25);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.onended = () => {
              osc.disconnect();
              gain.disconnect();
            };
            osc.start(now + idx * 0.14);
            osc.stop(now + idx * 0.14 + 0.26);
          });
        };

        if (ctx.state === "suspended") {
          void ctx.resume().then(scheduleTone).catch(() => {});
        } else {
          scheduleTone();
        }
        return true;
      } catch {
        // Ignore audio autoplay restriction in headless browsers
        return false;
      }
    },
    [ensureUnlockedAudioContext],
  );

  // Active Multi-Table Sequence Mission (Realtime Tracking & Dual Confirmation)
  const [activeSequence, setActiveSequence] = useState<{
    sequenceId: string;
    robotCode: string;
    robotName: string;
    currentLegIndex: number; // 0 = Leg 1, 1 = Leg 2, 2 = Completed/Returning
    legs: Array<{
      cargoLevel: number;
      tableNo: string;
      orderId: string;
      status: "pending" | "delivering" | "completed";
      taskId: string;
    }>;
    status: "in_progress" | "completed";
    startTime: string;
  } | null>(null);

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
  const [clearTrayConfirm, setClearTrayConfirm] = useState<1 | 2 | null>(null);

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
  const [toasts, setToasts] = useState<
    { id: number; message: string; type: "success" | "info" }[]
  >([]);
  const showToast = (message: string, type: "success" | "info" = "success") => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  };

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

  const handleToggleChime = React.useCallback(() => {
    setIsChimeEnabled((prev) => {
      const next = !prev;
      isChimeEnabledRef.current = next;
      try {
        localStorage.setItem("kds_arrival_chime_enabled", String(next));
      } catch {
        // ignore storage restrictions
      }
      if (next) {
        ensureUnlockedAudioContext();
        showToast("Đã bật chuông báo khi AMR cập trạm bàn.", "success");
      } else {
        showToast("Đã tắt chuông báo khi AMR cập trạm bàn.", "info");
      }
      return next;
    });
  }, [ensureUnlockedAudioContext]);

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

    signalRConnection.on("AssistedDropoffArrived", handleAssistedDropoffArrived);
    signalRConnection.on("TaskStatusUpdated", handleTaskStatusUpdated);
    signalRConnection.on("RobotStatusUpdated", handleRobotStatusUpdated);
    signalRConnection.on("ReceiveRobotStatusChanged", handleRobotStatusUpdated);
    signalRConnection.on("TableRerouteConflictArrived", handleTableRerouteConflictArrived);
    signalRConnection.on("ReceiveTaskRerouted", handleRealtimeTaskRerouted);
    signalRConnection.on("ReceiveTaskStatusChanged", handleReceiveTaskStatusChanged);
    return () => {
      signalRConnection.off("AssistedDropoffArrived", handleAssistedDropoffArrived);
      signalRConnection.off("TaskStatusUpdated", handleTaskStatusUpdated);
      signalRConnection.off("RobotStatusUpdated", handleRobotStatusUpdated);
      signalRConnection.off("ReceiveRobotStatusChanged", handleRobotStatusUpdated);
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
        const stored = localStorage.getItem("user");
        if (stored) {
          const u = JSON.parse(stored);
          if (u.subdomain) sub = u.subdomain;
          if (u.restaurantName || u.storeName)
            currentStore = fixMojibake(u.restaurantName || u.storeName);
        }

        // 🛡️ Edge Node Alignment: If running on a physical Edge Node, enforce Edge Node's tenant identity
        try {
          const edgeInfo = await robotService.getEdgeNodeInfo();
          if (edgeInfo && edgeInfo.isEdgeNode && edgeInfo.subdomain) {
            sub = edgeInfo.subdomain;
            if (edgeInfo.restaurantName) {
              currentStore = edgeInfo.restaurantName;
            }
          }
        } catch (e) {
          console.warn("[StaffKdsPage] Failed to load edge node info:", e);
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
        if (fullTables.length > 0) {
          setSelectedTableId(fullTables[0].id);
          setTray1Table(fullTables[0].name);
          setTray2Table(
            fullTables.length > 1 ? fullTables[1].name : fullTables[0].name,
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
          if (first.tableNo && !tray1Table) {
            setTray1Table(first.tableNo);
            setSelectedTableId(first.tableNo.replace(/^Bàn\s*/i, ""));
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

  // SMART AUTO-SELECT ALGORITHM:
  // 1. Filter robots with status 'idle' and battery >= 20% (unified with Backend low-battery threshold)
  // 2. Prioritize robot with highest battery
  const autoSelectedRobot = useMemo(() => {
    const idleRobots = robots.filter(
      (r) => (r.status === "Idle" || !r.status) && (r.battery >= 20 || r.battery === undefined),
    );
    if (idleRobots.length > 0) {
      return [...idleRobots].sort((a, b) => b.battery - a.battery)[0];
    }
    return robots[0] || null;
  }, [robots]);
  // Active chosen robot (Auto or Manual)
  const effectiveRobot = isAutoSelectMode
    ? autoSelectedRobot
    : robots.find((r) => r.code === manualSelectedRobot) || autoSelectedRobot || robots[0] || null;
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
        `Bàn "${tableName}" chưa được gán trạm robot. Vui lòng bấm [Gán/Đổi Trạm] để liên kết trước khi robot xuất phát!`,
        "info",
      );
    }

    if (activeTrayTarget === "tray1" || (!isTray2Active && isTray1Active)) {
      setTray1Tables((prev) => {
        if (prev.includes(tableName)) {
          showToast(`Đã bỏ ${tableName} khỏi Khay 1 (Tầng Dưới).`, "info");
          return prev.filter((t) => t !== tableName);
        } else {
          showToast(`Đã thêm ${tableName} vào Khay 1 (Tầng Dưới). Khay 1 hiện có ${prev.length + 1} bàn.`, "info");
          return [...prev, tableName];
        }
      });
      setIsTray1Active(true);
      if (!tray1OrderId && matched?.currentOrders?.[0]) {
        setTray1OrderId(matched.currentOrders[0]);
      }
      if (isTray2Active && tray2Tables.length === 0) {
        setActiveTrayTarget("tray2");
      }
    } else {
      setTray2Tables((prev) => {
        if (prev.includes(tableName)) {
          showToast(`Đã bỏ ${tableName} khỏi Khay 2 (Tầng Trên).`, "info");
          return prev.filter((t) => t !== tableName);
        } else {
          showToast(`Đã thêm ${tableName} vào Khay 2 (Tầng Trên). Khay 2 hiện có ${prev.length + 1} bàn.`, "info");
          return [...prev, tableName];
        }
      });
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
      showToast(
        newStatus === "occupied"
          ? `Bàn ${table.name} đã nhận khách (Có khách ngồi dùng bữa)!`
          : `Đã dọn dẹp và trả ${table.name} về Bàn Trống sẵn sàng!`,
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
    if (activeTrayTarget === "tray1" || (!isTray2Active && isTray1Active)) {
      setTray1OrderId(order.orderNumber);
      setIsTray1Active(true);
      if (order.tableNo) {
        addTableToTray1(order.tableNo);
        setSelectedTableId(order.tableNo.replace(/^Bàn\s*/i, ""));
      }
      showToast(`Đã nạp đơn ${order.orderNumber} vào Khay 1.`);
    } else {
      setTray2OrderId(order.orderNumber);
      setIsTray2Active(true);
      if (order.tableNo) {
        addTableToTray2(order.tableNo);
        setSelectedTableId(order.tableNo.replace(/^Bàn\s*/i, ""));
      }
      showToast(`Đã nạp đơn ${order.orderNumber} vào Khay 2.`);
    }
  };

  // Unified Smart Dispatch Action: Automatically adapts to 1 or 2 active trays & multiple destination tables
  const handleSmartDispatch = async () => {
    if (!isTray1Active && !isTray2Active) {
      showToast("Vui lòng bật ít nhất một khay (Khay 1 hoặc Khay 2) để giao món!", "info");
      return;
    }

    if (isTray1Active && tray1Tables.length === 0) {
      showToast("Vui lòng chọn ít nhất một bàn đích cho Khay 1 (Tầng Dưới)!", "info");
      return;
    }
    if (isTray2Active && tray2Tables.length === 0) {
      showToast("Vui lòng chọn ít nhất một bàn đích cho Khay 2 (Tầng Trên)!", "info");
      return;
    }
    if (!effectiveRobot) {
      showToast("Không có robot nào sẵn sàng nhận lệnh điều phối!", "info");
      return;
    }

    setIsDispatching(true);
    try {
      const timeStr = new Date().toLocaleTimeString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
      });
      const seqCode = `SEQ-${Date.now().toString().slice(-4)}`;

      // Build active tray assignments
      const trayAssignments: CargoTrayAssignmentDto[] = [];
      let priorityCounter = 1;

      if (isTray1Active) {
        for (let i = 0; i < tray1Tables.length; i++) {
          const tbl = tray1Tables[i];
          const matched = tables.find((t) => matchesTableIdentifier(t, tbl));
          trayAssignments.push({
            cargoLevel: 1,
            toStationId: matched?.stationId || undefined,
            destinationTableNo: tbl,
            orderReference: tray1OrderId ? `${tray1OrderId}${tray1Tables.length > 1 ? `-${i + 1}` : ""}` : `ORD-K1-${priorityCounter}`,
            priority: priorityCounter++,
          });
        }
      }

      if (isTray2Active) {
        for (let i = 0; i < tray2Tables.length; i++) {
          const tbl = tray2Tables[i];
          const matched = tables.find((t) => matchesTableIdentifier(t, tbl));
          trayAssignments.push({
            cargoLevel: 2,
            toStationId: matched?.stationId || undefined,
            destinationTableNo: tbl,
            orderReference: tray2OrderId ? `${tray2OrderId}${tray2Tables.length > 1 ? `-${i + 1}` : ""}` : `ORD-K2-${priorityCounter}`,
            priority: priorityCounter++,
          });
        }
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

      setActiveSequence({
        sequenceId: seqCode,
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

      // Xóa đơn đã xuất khỏi danh sách chờ
      const assignedOrderRefs = new Set(trayAssignments.map((t) => t.orderReference));
      setPendingOrders((prev) => prev.filter((o) => !assignedOrderRefs.has(o.orderNumber || o.id)));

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

  // Single Confirmation Handler: Confirm Tray Pickup & Advance / Return to Kitchen
  const handleConfirmNextTable = async (viaHardwareButton: boolean = false) => {
    if (!activeSequence) return;
    setIsConfirmingTable(true);
    try {
      const currentLeg = activeSequence.legs[activeSequence.currentLegIndex];
      const confirmRes = await robotService.confirmNextTable(
        currentLeg.taskId,
        viaHardwareButton ? "Nút Bấm Trên Robot" : "Nhân Viên Bếp (Web)",
        viaHardwareButton,
      );

      if (!confirmRes.success) {
        showToast(confirmRes.message || "Không thể xác nhận hoàn tất chặng giao món!", "info");
        return;
      }

      // Cập nhật bàn vừa trả món sang Đã phục vụ (served)
      setTables((prev) =>
        prev.map((t) =>
          t.name.toLowerCase() === currentLeg.tableNo.toLowerCase()
            ? { ...t, status: "served", assignedRobot: null }
            : t,
        ),
      );

      const isLastLeg = activeSequence.currentLegIndex >= activeSequence.legs.length - 1;
      if (!isLastLeg) {
        // Chuyển sang Chặng tiếp theo: Backend Simulator thực thi di chuyển thật sang bàn kế
        const nextLeg = activeSequence.legs[activeSequence.currentLegIndex + 1];
        setLiveTaskAudit(null);
        setMissionPhase("moving");

        setRecentSqliteTasks((prev) =>
          prev.map((rt) => {
            const k = normalizeTaskKey(rt.taskId);
            if (k === normalizeTaskKey(currentLeg.taskId)) return { ...rt, status: "completed" };
            if (k === normalizeTaskKey(nextLeg.taskId)) return { ...rt, status: "in_transit" };
            return rt;
          }),
        );

        showToast(
          `Đã xác nhận lấy món tại ${currentLeg.tableNo}! Robot đang di chuyển tiếp tới ${nextLeg.tableNo}.`,
          "success",
        );
        setActiveSequence((prev) => {
          if (!prev) return null;
          const updatedLegs = [...prev.legs];
          updatedLegs[prev.currentLegIndex] = { ...updatedLegs[prev.currentLegIndex], status: "completed" };
          updatedLegs[prev.currentLegIndex + 1] = { ...updatedLegs[prev.currentLegIndex + 1], status: "delivering" };

          return {
            ...prev,
            currentLegIndex: prev.currentLegIndex + 1,
            legs: updatedLegs,
          };
        });
        setRobots((prev) =>
          prev.map((r) =>
            r.code === activeSequence.robotCode
              ? {
                  ...r,
                  status: "Delivering",
                  currentZone: `Đang di chuyển tới ${nextLeg.tableNo}`,
                }
              : r,
          ),
        );
      } else {
        // Hoàn tất toàn bộ lượt giao: Robot thực thi lệnh move_to_kitchen quay về Bếp
        setMissionPhase("returning");
        setRecentSqliteTasks((prev) =>
          prev.map((rt) =>
            normalizeTaskKey(rt.taskId) === normalizeTaskKey(currentLeg.taskId)
              ? { ...rt, status: "completed" }
              : rt,
          ),
        );

        showToast(
          `Đã xác nhận lấy món tại ${currentLeg.tableNo}! Hoàn tất lượt giao, robot đang tự động quay về Bếp.`,
          "success",
        );
        setActiveSequence((prev) => {
          if (!prev) return null;
          const updatedLegs = [...prev.legs];
          updatedLegs[prev.currentLegIndex] = { ...updatedLegs[prev.currentLegIndex], status: "completed" };

          return {
            ...prev,
            currentLegIndex: prev.legs.length,
            legs: updatedLegs,
            status: "completed",
          };
        });
        setRobots((prev) =>
          prev.map((r) =>
            r.code === activeSequence.robotCode
              ? { ...r, status: "Delivering", currentZone: "Đang tự động quay về Bếp..." }
              : r,
          ),
        );
      }
    } catch (err) {
      console.warn("Lỗi xác nhận món bàn tiếp theo:", err);
      showToast("Không thể xác nhận hoàn tất chặng giao món!", "info");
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
        : [...tray1Tables, ...tray2Tables].filter(Boolean),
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

      // Synchronize Dispatch Console multi-table tray array without wiping sibling tables
      if (rerouteLegIndex === 0) {
        setTray1Tables((prev) =>
          prev.includes(oldTableNo)
            ? prev.map((t) => (t === oldTableNo ? rerouteNewTable : t))
            : [rerouteNewTable],
        );
      } else if (rerouteLegIndex === 1) {
        setTray2Tables((prev) =>
          prev.includes(oldTableNo)
            ? prev.map((t) => (t === oldTableNo ? rerouteNewTable : t))
            : [rerouteNewTable],
        );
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
    let cancelled = false;
    const loadNearest = async () => {
      const candidates = await tableService.getNearestDropoffStations(
        targetTable?.id || assignStationTableId,
        typeof targetTable?.worldX === "number" && typeof targetTable?.worldY === "number"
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
    const robotId = effectiveRobot?.id;
    try {
      await robotService.abortTask(curTaskId, robotId);
      setMissionPhase("idle");
      setActiveSequence(null);
      setIsDispatching(false);
      setIsTaskPaused(false);
      setIsAbortConfirmModalOpen(false);
      localStorage.removeItem("vora_active_sequence");
      setRobots((prev) =>
        prev.map((r) =>
          r.code === activeSequence.robotCode
            ? { ...r, status: "Idle", currentZone: "Bếp Trung Tâm" }
            : r,
        ),
      );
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
    setAssignStationTableId(currentSelectedTable.id);
    setAssignStationTargetStationId(currentSelectedTable.stationId || "");
    setIsAssignStationModalOpen(true);
    setIsMobileMenuOpen(false);
  };

  const readyRobotsCount = robots.filter((r) => r.status === "Idle").length;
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

    const baseRobots: RobotFleetItem[] =
      robots.length > 0
        ? robots
        : liveRobots.map((lr) => ({
            id: lr.id,
            code: lr.name || lr.id,
            name: lr.name || lr.id,
            status:
              lr.status === "Moving"
                ? "Delivering"
                : lr.status === "SwappingBattery"
                  ? "SwappingBattery"
                  : lr.status === "Offline" || lr.status === "Error"
                    ? "Offline"
                    : "Idle",
            battery: Math.round(lr.battery ?? 100),
            currentZone: lr.destination || "Bếp Trung Tâm",
          }));

    return baseRobots.map((r) => {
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

      return {
        id: r.id,
        code: r.code,
        name: r.name,
        status: isExecutingActiveSeq && currentWorkflowStep === 3 ? "Arrived" : r.status,
        battery: typeof live?.battery === "number" ? Math.round(live.battery) : r.battery,
        currentZone: live?.destination || r.currentZone,
        worldX: typeof live?.x === "number" ? live.x : undefined,
        worldY: typeof live?.y === "number" ? live.y : undefined,
        yaw: typeof live?.yaw === "number" ? live.yaw : undefined,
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

  const renderKdsSidebarContent = (collapsed: boolean) => (
    <div className="flex flex-col h-full bg-white text-slate-700 select-none overflow-hidden">
      {/* Brand Header */}
      <div className="h-16 px-4 flex items-center justify-between border-b border-slate-200/80 bg-gradient-to-r from-slate-50/80 via-white to-slate-50/40 shrink-0">
        <Link
          to="/staff"
          onClick={() => setIsMobileMenuOpen(false)}
          className={`flex items-center gap-3 transition-opacity ${
            collapsed ? "justify-center w-full" : ""
          }`}
          title="VORA Staff KDS"
        >
          <div className="w-10 h-10 rounded-xl bg-white border border-slate-200/90 shadow-2xs p-1 flex items-center justify-center shrink-0">
            <img
              src="/brand/vora-icon.png"
              alt="VORA Emblem"
              className="w-full h-full object-contain"
            />
          </div>
          {!collapsed && (
            <div className="overflow-hidden">
              <div className="text-xs font-extrabold tracking-tight text-slate-900 flex items-center gap-1.5">
                <span className="font-display">VORA KDS</span>
                <span className="text-[11px] uppercase px-1.5 py-0.5 rounded-md font-mono font-extrabold bg-blue-50 text-blue-700 border border-blue-200/90 tracking-wider">
                  STAFF WEB
                </span>
              </div>
              <div className="text-xs text-slate-500 truncate mt-0.5 font-medium">
                Hệ Thống Điều Phối Bếp &amp; AMR
              </div>
            </div>
          )}
        </Link>

        <button
          type="button"
          onClick={() => setIsMobileMenuOpen(false)}
          className="lg:hidden p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 cursor-pointer"
          aria-label="Đóng thanh điều hướng"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Store Identity Card */}
      {!collapsed && (
        <div className="px-3 py-2.5 mx-3 mt-3 rounded-xl bg-slate-50/90 border border-slate-200/80 space-y-1.5 shrink-0 shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 overflow-hidden">
              <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center shrink-0 border border-emerald-200/90 shadow-2xs">
                <Store className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="truncate">
                <span
                  className="text-xs font-extrabold text-slate-900 block truncate tracking-tight"
                  title={storeName}
                >
                  {storeName}
                </span>
                <span className="text-xs text-slate-500 block truncate font-mono">
                  Bếp Trung Tâm
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Navigation Groups */}
      <div className="flex-1 overflow-y-auto py-3.5 px-3 space-y-4">
        {/* Group 1: Quick Table & Station Operations */}
        <div className="space-y-1">
          {!collapsed && (
            <div className="px-2.5 pb-1 text-[11px] font-extrabold tracking-widest uppercase text-slate-400 font-mono">
              THAO TÁC BÀN &amp; TRẠM NHANH
            </div>
          )}
          <div className="space-y-1">
            <button
              type="button"
              onClick={handleOpenQuickCreateTable}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-600 hover:text-blue-700 hover:bg-blue-50/70 border border-transparent hover:border-blue-200/70 transition-all group cursor-pointer ${
                collapsed ? "justify-center px-0" : ""
              }`}
              title="Thêm Bàn Ăn Mới"
            >
              <div className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0 bg-blue-50 text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                <Plus className="w-3.5 h-3.5 shrink-0" />
              </div>
              {!collapsed && <span className="truncate">Thêm Bàn Ăn Mới</span>}
            </button>

            <button
              type="button"
              onClick={handleOpenQuickAssignStation}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-600 hover:text-purple-700 hover:bg-purple-50/70 border border-transparent hover:border-purple-200/70 transition-all group cursor-pointer ${
                collapsed ? "justify-center px-0" : ""
              }`}
              title="Gán Trạm Dừng Robot"
            >
              <div className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0 bg-purple-50 text-purple-600 group-hover:bg-purple-600 group-hover:text-white transition-colors">
                <MapPin className="w-3.5 h-3.5 shrink-0" />
              </div>
              {!collapsed && <span className="truncate">Gán Trạm Dừng Robot</span>}
            </button>

            <button
              type="button"
              onClick={() => {
                handleOpenWorkflowRerouteModal();
                setIsMobileMenuOpen(false);
              }}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-600 hover:text-amber-700 hover:bg-amber-50/70 border border-transparent hover:border-amber-200/70 transition-all group cursor-pointer ${
                collapsed ? "justify-center px-0" : ""
              }`}
              title="Đổi Bàn Giao Món"
            >
              <div className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0 bg-amber-50 text-amber-600 group-hover:bg-amber-500 group-hover:text-white transition-colors">
                <ArrowRightLeft className="w-3.5 h-3.5 shrink-0" />
              </div>
              {!collapsed && <span className="truncate">Đổi Bàn Giao Món</span>}
            </button>

            <button
              type="button"
              onClick={() => {
                setImportResult(null);
                setImportCsvFile(null);
                setIsImportCsvModalOpen(true);
                setIsMobileMenuOpen(false);
              }}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-600 hover:text-emerald-700 hover:bg-emerald-50/70 border border-transparent hover:border-emerald-200/70 transition-all group cursor-pointer ${
                collapsed ? "justify-center px-0" : ""
              }`}
              title="Nhập Bàn Excel / CSV"
            >
              <div className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0 bg-emerald-50 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                <FileSpreadsheet className="w-3.5 h-3.5 shrink-0" />
              </div>
              {!collapsed && <span className="truncate">Nhập Bàn Excel / CSV</span>}
            </button>
          </div>
        </div>

        {/* Group 3: Switch Interface */}
        <div className="space-y-1">
          {!collapsed && (
            <div className="px-2.5 pb-1 text-[11px] font-extrabold tracking-widest uppercase text-slate-400 font-mono">
              CHUYỂN GIAO DIỆN
            </div>
          )}
          <Link
            to="/technical"
            onClick={() => setIsMobileMenuOpen(false)}
            className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-slate-600 hover:text-blue-700 hover:bg-blue-50/80 border border-transparent hover:border-blue-200/80 transition-all group ${
              collapsed ? "justify-center px-0" : ""
            }`}
            title="Quản Trị Kỹ Thuật AMR"
          >
            <div className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0 bg-slate-100 text-slate-600 group-hover:bg-blue-600 group-hover:text-white transition-colors">
              <Cpu className="w-3.5 h-3.5 shrink-0" />
            </div>
            {!collapsed && <span className="truncate">Quản Trị Kỹ Thuật AMR</span>}
          </Link>
        </div>
      </div>

      {/* Telemetry Status Card */}
      {!collapsed && (
        <div className="p-2.5 mx-2.5 mb-2 rounded-xl bg-slate-50/90 border border-slate-200/90 text-xs text-slate-700 space-y-2 shrink-0 shadow-2xs">
          <div className="flex items-center justify-between gap-1.5 font-bold text-slate-900">
            <span className="flex items-center gap-1.5 text-xs font-extrabold tracking-tight whitespace-nowrap">
              <span>Trạng Thái Bếp &amp; AMR</span>
            </span>
            <button
              type="button"
              onClick={handleQuickRefreshKds}
              disabled={isRefreshingKds}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white hover:bg-blue-50 text-blue-700 border border-blue-200 text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-60 shrink-0 whitespace-nowrap"
              title="Làm mới trạng thái bếp, bàn và đội robot"
            >
              <RefreshCw className={`w-3 h-3 ${isRefreshingKds ? "animate-spin" : ""}`} />
              <span>Làm mới</span>
            </button>
          </div>
          <div className="grid grid-cols-3 gap-1">
            <button
              type="button"
              onClick={handleQuickFocusRobots}
              className="px-1.5 py-1.5 rounded-lg bg-white border border-emerald-200 hover:border-emerald-400 hover:bg-emerald-50/40 text-left transition-all cursor-pointer group"
              title="Chuyển nhanh tới danh sách chọn robot"
            >
              <div className="flex items-center justify-between text-[10.5px] font-bold uppercase tracking-tight text-slate-600 font-mono whitespace-nowrap">
                <span>ROBOT</span>
                <span className="text-emerald-600 group-hover:translate-x-0.5 transition-transform">›</span>
              </div>
              <div className="text-xs font-mono font-extrabold text-emerald-700 truncate tabular-nums mt-0.5 whitespace-nowrap">
                {readyRobotsCount} Sẵn
              </div>
            </button>
            <button
              type="button"
              onClick={handleQuickFilterWaitingTables}
              aria-pressed={viewMode === "grid" && tableStatusFilter === "waiting"}
              className={`px-1.5 py-1.5 rounded-lg bg-white border text-left transition-all cursor-pointer group ${
                viewMode === "grid" && tableStatusFilter === "waiting"
                  ? "border-amber-500 ring-2 ring-amber-300/60 bg-amber-50/60"
                  : "border-amber-200 hover:border-amber-400 hover:bg-amber-50/40"
              }`}
              title="Lọc nhanh các bàn đang chờ ra món"
            >
              <div className="flex items-center justify-between text-[10.5px] font-bold uppercase tracking-tight text-slate-600 font-mono whitespace-nowrap">
                <span>CHỜ MÓN</span>
                <span className="text-amber-600 group-hover:translate-x-0.5 transition-transform">›</span>
              </div>
              <div className="text-xs font-mono font-extrabold text-amber-700 truncate tabular-nums mt-0.5 whitespace-nowrap">
                {waitingTablesCount} Bàn
              </div>
            </button>
            <button
              type="button"
              onClick={handleQuickFocusPendingOrders}
              className="px-1.5 py-1.5 rounded-lg bg-white border border-blue-200 hover:border-blue-400 hover:bg-blue-50/40 text-left transition-all cursor-pointer group"
              title="Làm mới và nạp nhanh đơn bếp chờ ra món"
            >
              <div className="flex items-center justify-between text-[10.5px] font-bold uppercase tracking-tight text-slate-600 font-mono whitespace-nowrap">
                <span>ĐƠN BẾP</span>
                <span className="text-blue-600 group-hover:translate-x-0.5 transition-transform">›</span>
              </div>
              <div className="text-xs font-mono font-extrabold text-blue-700 truncate tabular-nums mt-0.5 whitespace-nowrap">
                {pendingOrders.length} Đơn
              </div>
            </button>
          </div>
        </div>
      )}

      {/* User Footer */}
      <div className="px-3 py-2.5 border-t border-slate-200/80 bg-slate-50/60 flex items-center justify-between gap-2 shrink-0">
        <div className={`flex items-center gap-2.5 overflow-hidden ${collapsed ? "justify-center w-full" : ""}`}>
          <div
            className="w-8 h-8 rounded-xl flex items-center justify-center font-extrabold text-xs shrink-0 shadow-2xs bg-gradient-to-br from-blue-50 to-indigo-100 border border-blue-200/90 text-blue-700 font-mono"
            title={cleanKdsUserName}
          >
            {kdsUserInitials}
          </div>
          {!collapsed && (
            <div className="truncate">
              <div className="text-xs font-extrabold text-slate-900 truncate" title={cleanKdsUserName}>
                {cleanKdsUserName}
              </div>
              <div className="text-xs text-slate-500 truncate font-mono" title={cleanKdsUserEmail}>
                {cleanKdsUserEmail}
              </div>
            </div>
          )}
        </div>

        {!collapsed && (
          <Link
            to="/login"
            onClick={handleKdsLogout}
            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer shrink-0"
            title="Đăng xuất khỏi hệ thống"
          >
            <LogOut className="w-4 h-4" />
          </Link>
        )}
      </div>

      {/* Desktop Collapse / Expand Rail Button */}
      <div className="hidden lg:block px-3 py-1.5 border-t border-slate-200/80 bg-slate-50/30 shrink-0">
        <button
          type="button"
          onClick={toggleSidebarCollapse}
          className="w-full flex items-center justify-center gap-1.5 py-1 text-xs text-slate-500 hover:text-slate-800 rounded-lg hover:bg-slate-100 transition-colors font-semibold cursor-pointer"
          title={collapsed ? "Mở rộng thanh điều hướng" : "Thu gọn thanh điều hướng"}
        >
          {collapsed ? (
            <ChevronRight className="w-4 h-4" />
          ) : (
            <>
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Thu gọn menu</span>
            </>
          )}
        </button>
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 flex h-screen w-screen overflow-hidden bg-slate-100 text-slate-800 font-sans antialiased selection:bg-blue-600 selection:text-white">
      {/* Toast notifications */}
      <div className="fixed top-5 right-5 z-50 flex flex-col gap-2 pointer-events-none">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto px-4 py-3 rounded-xl shadow-xl flex items-center gap-2.5 text-xs font-semibold animate-in slide-in-from-right duration-200 border ${
              toast.type === "success"
                ? "bg-emerald-600 text-white border-emerald-500"
                : "bg-blue-600 text-white border-blue-500"
            }`}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0 text-white" />
            <span>{toast.message}</span>
          </div>
        ))}
      </div>

      {/* Desktop Fixed App Shell Sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 h-full transition-all duration-200 border-r border-slate-200/80 bg-white z-30 ${
          isSidebarCollapsed ? "w-20" : "w-[236px]"
        }`}
      >
        {renderKdsSidebarContent(isSidebarCollapsed)}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {isMobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity"
            onClick={() => setIsMobileMenuOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] h-full shadow-2xl z-10 bg-white">
            {renderKdsSidebarContent(false)}
          </div>
        </div>
      )}

      {/* Main Operational Workspace Canvas */}
      <div className="flex-1 flex flex-col h-full min-w-0 overflow-hidden">
        {/* Staff Touch Header */}
        <header className="shrink-0 z-20 h-14 sm:h-16 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-sm flex items-center justify-between px-3 sm:px-5 gap-2 sm:gap-3">
          {/* Left: Mobile Trigger & Compact Breadcrumb */}
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
              aria-label="Mở menu điều hướng"
            >
              <Menu className="w-5 h-5" />
            </button>

            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 sm:gap-2 text-xs min-w-0">
              <span
                className="font-bold text-slate-800 hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200/80 max-w-[200px] sm:max-w-[240px]"
                title={storeName}
              >
                <span className="w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-emerald-500/20 shrink-0" />
                <Store className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span className="truncate">{storeName}</span>
              </span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400 hidden md:inline shrink-0" />
              <span className="hidden md:inline font-semibold text-slate-600 truncate">
                KDS Bếp Trung Tâm
              </span>
            </nav>
          </div>

          {/* Right Quick Stats */}
          <div className="hidden md:flex items-center gap-2 shrink-0 text-xs">
            <span className="px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 font-bold border border-emerald-200 flex items-center gap-1.5 whitespace-nowrap">
              <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
              <span className="tabular-nums">{readyRobotsCount} Robot Sẵn Sàng</span>
            </span>
            <span className="px-2.5 py-1.5 rounded-lg bg-amber-50 text-amber-800 font-bold border border-amber-200 whitespace-nowrap tabular-nums">
              {waitingTablesCount} Bàn Chờ Ra Món
            </span>
          </div>
        </header>

        {/* Main Staff Operational Canvas */}
        <main className="flex-1 overflow-y-auto bg-transparent p-2.5 sm:p-3.5 lg:p-4 pb-24 lg:pb-4">
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_380px] xl:grid-cols-[minmax(0,1fr)_410px] gap-3.5 max-w-[1920px] mx-auto w-full">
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
        {/* LEFT / CENTER COLUMN: TABLE FLOOR MAP */}
        <div className="min-w-0 flex flex-col gap-3">
          {/* Interactive Table Section */}
          <div className="bg-white rounded-2xl border border-slate-200 p-3 sm:p-3.5 shadow-2xs flex-1 flex flex-col">
            {/* Table Area Header */}
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2 pb-2 border-b border-slate-100">
              <div className="flex flex-col gap-1.5 min-w-0">
                <h2 className="text-sm font-bold text-slate-900 tracking-wide truncate">
                  Sơ Đồ Bàn Ăn &amp; Vị Trí Robot
                </h2>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-mono font-bold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-200 shadow-2xs tabular-nums">
                    {tables.length} Bàn
                  </span>
                  <span
                    className={`text-[11px] font-mono font-semibold px-2.5 py-0.5 rounded-full border tabular-nums inline-flex items-center gap-1.5 ${
                      tables.length > 0 && assignedStationCount === tables.length
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                        : "bg-slate-50 text-slate-600 border-slate-200"
                    }`}
                  >
                    <MapPin className="w-3 h-3 shrink-0" />
                    <span>
                      {assignedStationCount}/{tables.length} Đã gán trạm
                    </span>
                  </span>
                </div>
              </div>

              {/* Touch-Friendly View Mode Switcher */}
              <div
                role="group"
                aria-label="Chế độ hiển thị sơ đồ bàn"
                className="inline-flex items-center p-1 rounded-xl bg-slate-100/95 border border-slate-200/90 shadow-inner gap-1 shrink-0"
              >
                <button
                  type="button"
                  onClick={() => setViewMode("slam-map")}
                  aria-pressed={viewMode === "slam-map"}
                  title="Chế độ Bản Đồ Mặt Bằng"
                  className={`min-h-[34px] px-2.5 sm:px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all duration-150 cursor-pointer ${
                    viewMode === "slam-map"
                      ? "bg-blue-600 text-white shadow-sm shadow-blue-600/25"
                      : "text-slate-600 hover:text-slate-900 hover:bg-white/80"
                  }`}
                >
                  <MapIcon className="w-3.5 h-3.5 shrink-0" />
                  <span>Bản Đồ Mặt Bằng</span>
                </button>

                <button
                  type="button"
                  onClick={() => setViewMode("grid")}
                  aria-pressed={viewMode === "grid"}
                  title="Chế độ Dạng Thẻ Bàn"
                  className={`min-h-[34px] px-2.5 sm:px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all duration-150 cursor-pointer ${
                    viewMode === "grid"
                      ? "bg-blue-600 text-white shadow-sm shadow-blue-600/25"
                      : "text-slate-600 hover:text-slate-900 hover:bg-white/80"
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
                  <span>Dạng Thẻ Bàn</span>
                  <span
                    className={`text-xs font-mono font-extrabold px-1.5 py-0.5 rounded-md tabular-nums ${
                      viewMode === "grid"
                        ? "bg-white/20 text-white border border-white/25"
                        : "bg-white text-slate-700 border border-slate-200"
                    }`}
                  >
                    {tables.length}
                  </span>
                </button>
              </div>
            </div>

            {/* Tray Target Selector */}
            <div className="flex flex-wrap items-center justify-between gap-2 p-2 bg-blue-50/70 border border-blue-200/80 rounded-xl mb-2 shadow-2xs">
              <div className="flex items-center gap-1.5 text-xs">
                <span className="text-slate-600 font-bold shrink-0">Gán bàn cho:</span>
                <button
                  type="button"
                  onClick={() => setActiveTrayTarget("tray1")}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer border ${
                    activeTrayTarget === "tray1"
                      ? "bg-blue-600 text-white border-blue-600 shadow-2xs ring-2 ring-blue-300"
                      : "bg-white text-blue-700 border-blue-200 hover:bg-blue-50"
                  }`}
                >
                  <span className="w-4 h-4 rounded-full bg-blue-500 text-white text-[11px] flex items-center justify-center font-mono font-bold">1</span>
                  <span>Khay 1: <strong className="font-mono">{tray1Tables.length === 0 ? "Chưa chọn" : tray1Tables.length === 1 ? tray1Tables[0] : `${tray1Tables.length} bàn (${tray1Tables.join(", ")})`}</strong></span>
                </button>
                {isTray2Active && (
                  <button
                    type="button"
                    onClick={() => setActiveTrayTarget("tray2")}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer border ${
                      activeTrayTarget === "tray2"
                        ? "bg-indigo-600 text-white border-indigo-600 shadow-2xs ring-2 ring-indigo-300"
                        : "bg-white text-indigo-700 border-indigo-200 hover:bg-indigo-50"
                    }`}
                  >
                    <span className="w-4 h-4 rounded-full bg-indigo-500 text-white text-[11px] flex items-center justify-center font-mono font-bold">2</span>
                    <span>Khay 2: <strong className="font-mono">{tray2Tables.length === 0 ? "Chưa chọn" : tray2Tables.length === 1 ? tray2Tables[0] : `${tray2Tables.length} bàn (${tray2Tables.join(", ")})`}</strong></span>
                  </button>
                )}
              </div>
              <span className="text-xs text-slate-600 hidden sm:inline">
                Chạm vào bàn trên sơ đồ để chọn giao món
              </span>
            </div>

            {/* View Mode 1: Floor Map Viewer (Staff Simplified Mode) */}
            {viewMode === "slam-map" ? (
              <SlamFloorMapViewer
                tables={mapTables}
                selectedTableId={selectedTableId}
                onSelectTable={(id) => handleTableSelect(id)}
                robots={mapRobots}
                stations={stations}
                mode="simplified"
                chimeEnabled={isChimeEnabled}
                onToggleChime={handleToggleChime}
                arrivalAlert={mapArrivalAlert}
                className="flex-1 min-h-[540px] lg:min-h-[620px]"
              />
            ) : tables.length === 0 ? (
              <div className="p-12 text-center bg-slate-50/60 rounded-2xl border border-dashed border-slate-200 space-y-2">
                <UtensilsCrossed className="w-8 h-8 text-slate-400 mx-auto" />
                <h4 className="text-sm font-bold text-slate-700">
                  Chưa có danh mục bàn ăn nào
                </h4>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  Danh sách bàn ăn được đồng bộ từ sơ đồ điểm dừng tại nhà hàng. Hiện chưa có dữ liệu điểm dừng bàn ăn được cấu hình.
                </p>
              </div>
            ) : (
              <>
                {tableStatusFilter === "waiting" && (
                  <div className="mb-3 px-3.5 py-2.5 rounded-xl bg-amber-50 border border-amber-300 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-amber-900">
                      Đang lọc: Chỉ bàn chờ món ({filteredTables.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setTableStatusFilter("all");
                        setTablePage(1);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-white hover:bg-amber-100 border border-amber-300 text-xs font-bold text-amber-900 transition-colors cursor-pointer"
                    >
                      Xem tất cả ×
                    </button>
                  </div>
                )}
                {/* Status Legend */}
                <div className="flex items-center gap-3 text-xs text-slate-600 mb-3">
                  <span className="flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />{" "}
                    Chờ món
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />{" "}
                    Đang phục vụ
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />{" "}
                    Có khách
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-slate-200" />{" "}
                    Bàn trống
                  </span>
                </div>
                {tableStatusFilter === "waiting" && filteredTables.length === 0 ? (
                  <div className="p-8 text-center bg-amber-50/40 rounded-2xl border border-dashed border-amber-200 space-y-2.5">
                    <p className="text-xs font-bold text-slate-700">
                      Hiện chưa có bàn nào đang chờ món
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setTableStatusFilter("all");
                        setTablePage(1);
                      }}
                      className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-xs font-bold text-slate-700 transition-colors cursor-pointer"
                    >
                      Xem tất cả bàn
                    </button>
                  </div>
                ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5 auto-rows-max content-start">
                  {paginatedTables.map((table) => {
                    const isSelected = table.id === selectedTableId;
                    const isDeliveringToTable =
                      robots.some(
                        (r) =>
                          r.status === "Delivering" &&
                          (r.currentZone?.toLowerCase().includes(table.name.toLowerCase()) ||
                            (table.tableNo &&
                              r.currentZone?.toLowerCase().includes(table.tableNo.toLowerCase()))),
                      ) ||
                      (activeSequence &&
                        activeSequence.legs.some(
                          (leg) => leg.tableNo === table.name || leg.tableNo === table.tableNo,
                        ));

                    const isServing = table.status === "serving" || Boolean(isDeliveringToTable);
                    const isWaiting =
                      !isServing &&
                      (table.status === "waiting" ||
                        (Boolean(table.currentOrders) && table.currentOrders!.length > 0));
                    const isServed = !isServing && !isWaiting && table.status === "served";
                    const isOccupied = !isServing && !isWaiting && !isServed && table.status === "occupied";
                    const isEmpty = !isServing && !isWaiting && !isServed && !isOccupied;

                    const hasStation = Boolean(table.stationId || table.stationName);

                    return (
                      <div
                        key={table.id}
                        onClick={() => handleTableSelect(table.id)}
                        className={`relative p-3.5 rounded-2xl text-left transition-all border-2 flex flex-col justify-between group h-[155px] cursor-pointer ${
                          isSelected
                            ? "border-blue-600 bg-blue-50/70 shadow-md ring-2 ring-blue-600/20"
                            : isServing
                              ? "border-blue-500 bg-blue-50/80 shadow-[0_0_12px_rgba(59,130,246,0.3)] ring-2 ring-blue-500/30"
                              : isWaiting
                                ? "border-amber-300 bg-amber-50/50 hover:border-amber-400"
                                : isServed
                                  ? "border-teal-200 bg-teal-50/40 hover:border-teal-300"
                                  : isOccupied
                                    ? "border-emerald-300 bg-emerald-50/30 hover:border-emerald-400"
                                    : "border-slate-200 bg-slate-50/50 hover:border-slate-300"
                        }`}
                      >
                        {/* Top Row: Name, Station & Status Badge */}
                        <div className="flex items-start justify-between gap-1">
                          <div className="flex flex-col min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="font-extrabold text-slate-900 text-xs font-mono tracking-tight truncate">
                                {table.name}
                              </span>
                              {table.isRestricted && (
                                <span
                                  className="text-xs text-amber-800 font-bold bg-amber-100 border border-amber-200 px-1 py-0.5 rounded shrink-0"
                                  title="Hành lang hẹp <0.8m"
                                >
                                  Lối hẹp
                                </span>
                              )}
                            </div>
                            <div className="mt-0.5">
                              {hasStation ? (
                                <span className="text-xs font-mono font-bold text-purple-700 bg-purple-50 px-1.5 py-0.5 rounded border border-purple-200 inline-flex items-center gap-0.5">
                                  <MapPin className="w-2.5 h-2.5 text-purple-600 shrink-0" />
                                  <span className="truncate max-w-[85px]">{table.stationName || table.stationId}</span>
                                </span>
                              ) : (
                                <span className="text-xs font-mono font-bold text-amber-700 bg-amber-50 px-1 py-0.5 rounded border border-amber-200">
                                  Chưa gán trạm
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <span
                              className={`px-1.5 py-0.5 rounded text-xs font-bold ${
                                isServing
                                  ? "bg-blue-600 text-white shadow-xs"
                                  : isWaiting
                                    ? "bg-amber-500 text-white"
                                    : isServed
                                      ? "bg-teal-50 text-teal-700 border border-teal-200"
                                      : isOccupied
                                        ? "bg-emerald-600 text-white"
                                        : "bg-slate-200 text-slate-600"
                              }`}
                            >
                              {isServing
                                ? "Đang giao"
                                : isWaiting
                                  ? "Chờ món"
                                  : isServed
                                    ? "Đã phục vụ"
                                    : isOccupied
                                      ? "Có khách"
                                      : "Bàn trống"}
                            </span>
                          </div>
                        </div>

                        {/* Middle Info: Orders & Robot */}
                        <div className="my-1.5 space-y-1">
                          <div className="text-xs font-mono flex items-center justify-between">
                            {isServing ? (
                              <span className="text-blue-700 font-bold bg-blue-100/80 px-1.5 py-0.5 rounded flex items-center gap-1">
                                <Bot className="w-3 h-3 text-blue-600" />
                                {table.assignedRobot || "Robot"} Đang Giao
                              </span>
                            ) : isWaiting ? (
                              <span className="text-amber-800 font-bold bg-amber-100 px-1.5 py-0.5 rounded">
                                Bếp Cần Ra Món
                              </span>
                            ) : isServed ? (
                              <span className="text-teal-700 font-medium">
                                Đã giao món • Chờ thanh toán
                              </span>
                            ) : isOccupied ? (
                              <span className="text-emerald-700 font-medium">
                                {table.guestsCount || 4} Khách đang ngồi
                              </span>
                            ) : (
                              <span className="text-slate-400">Chưa có khách</span>
                            )}
                          </div>
                        </div>

                        {/* Footer: Quick Occupancy Action Button & Selection Pill */}
                        <div className="pt-2 border-t border-slate-200/60 flex items-center justify-between text-xs">
                          {/* Quick Occupancy Toggle */}
                          <div className="flex items-center gap-1">
                            {isOccupied || isServed ? (
                              <button
                                type="button"
                                onClick={(e) => handleToggleTableOccupied(e, table)}
                                className="px-2 py-0.5 rounded-lg text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 transition-colors shadow-2xs"
                                title="Khách trả bàn / Dọn bàn thành trống"
                              >
                                Trả Bàn
                              </button>
                            ) : isEmpty ? (
                              <button
                                type="button"
                                onClick={(e) => handleToggleTableOccupied(e, table)}
                                className="px-2 py-0.5 rounded-lg text-xs font-bold bg-emerald-100 hover:bg-emerald-200 text-emerald-800 border border-emerald-300 transition-colors shadow-2xs"
                                title="Nhận khách ngồi vào bàn này"
                              >
                                Nhận Khách
                              </button>
                            ) : null}
                          </div>

                          <span
                            className={`text-xs font-bold ${
                              isSelected
                                ? "text-blue-700"
                                : "text-slate-400 group-hover:text-blue-600 transition-colors"
                            }`}
                          >
                            {isSelected ? "Đang chọn" : "Chọn bàn"}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
                )}
                <div className="mt-4 pt-3 border-t border-slate-100">
                  <Pagination
                    currentPage={tablePage}
                    totalPages={tableTotalPages}
                    totalItems={tableTotalItems}
                    pageSize={tablePageSize}
                    onPageChange={setTablePage}
                    onPageSizeChange={setTablePageSize}
                    pageSizeOptions={[8, 12, 16, 24]}
                    itemLabel="bàn"
                  />
                </div>
              </>
            )}
            {/* Quick Dispatch Log Notification if any */}
            {lastDispatchedMission && (
              <div className="mt-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>
                    Chuyến giao gần nhất:{" "}
                    <strong>{lastDispatchedMission.robot}</strong> đang giao tới{" "}
                    <strong>{lastDispatchedMission.table}</strong> (
                    {lastDispatchedMission.time})
                  </span>
                </div>
                <span className="font-mono text-xs font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded">
                  {lastDispatchedMission.missionId}
                </span>
              </div>
            )}
          </div>
        </div>
        {/* RIGHT COLUMN: TRAY SETUP & AUTO-SELECT ROBOT DISPATCH */}
        <div className="min-w-0 flex flex-col gap-3">
          {/* Target Table Header Banner */}
          <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 transition-all hover:border-slate-300">
            <div className="flex items-center gap-3.5 min-w-0">
              <div
                className={`w-11 h-11 rounded-xl flex flex-col items-center justify-center font-mono font-black text-xs shadow-2xs shrink-0 border overflow-hidden ${
                  currentSelectedTable.id &&
                  currentSelectedTable.id !== "Chưa có"
                    ? "bg-gradient-to-br from-blue-50 to-blue-100 text-blue-700 border-blue-200"
                    : "bg-slate-50 text-slate-400 border-slate-200"
                }`}
              >
                {currentSelectedTable.id &&
                currentSelectedTable.id !== "Chưa có" ? (
                  <>
                    <UtensilsCrossed className="w-3.5 h-3.5 text-blue-600 mb-0.5" />
                    <span className="text-xs font-extrabold tracking-tighter leading-none">
                      {formatTableShortCode(currentSelectedTable)}
                    </span>
                  </>
                ) : (
                  <Target className="w-5 h-5 text-slate-400" />
                )}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-slate-900 flex flex-wrap items-center gap-2">
                  <span className="text-xs font-black tracking-tight truncate">
                    {currentSelectedTable.name}
                  </span>
                  {currentSelectedTable.id &&
                    currentSelectedTable.id !== "Chưa có" && (
                      <span
                        className="text-[11px] font-mono font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200 shadow-2xs"
                        title={`Mã ID CSDL: ${currentSelectedTable.id}`}
                      >
                        #{formatTableShortCode(currentSelectedTable)}
                      </span>
                    )}
                  {currentSelectedTable.zone &&
                    currentSelectedTable.zone !== "Toàn quán" && (
                      <span className="text-[11px] font-mono font-normal text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200">
                        {currentSelectedTable.zone}
                      </span>
                    )}
                </div>
                <div className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5">
                  <span>Trạng thái:</span>
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.2 rounded-full text-[11px] font-bold ${
                      currentSelectedTable.status === "waiting"
                        ? "bg-amber-100 text-amber-800 border border-amber-200"
                        : currentSelectedTable.status === "serving"
                          ? "bg-blue-100 text-blue-800 border border-blue-200 animate-pulse"
                          : currentSelectedTable.status === "served"
                            ? "bg-teal-50 text-teal-700 border border-teal-200"
                            : currentSelectedTable.status === "occupied"
                                ? "bg-emerald-100 text-emerald-800 border border-emerald-200"
                                : "bg-slate-100 text-slate-700 border border-slate-200"
                    }`}
                  >
                    {currentSelectedTable.status === "waiting"
                      ? "Đang chờ món ăn"
                      : currentSelectedTable.status === "serving"
                        ? "Đang giao"
                        : currentSelectedTable.status === "served"
                          ? "Đã phục vụ"
                          : currentSelectedTable.status === "occupied"
                              ? "Khách đang dùng bữa"
                              : "Đang đón khách"}
                  </span>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs">
                  <span className="text-slate-500 font-semibold whitespace-nowrap">
                    Trạm Robot:
                  </span>
                  {currentSelectedTable.stationName ||
                  currentSelectedTable.stationId ? (
                    <span className="font-mono font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded border border-purple-200 inline-flex items-center gap-1 shadow-2xs whitespace-nowrap">
                      <MapPin className="w-3 h-3 text-purple-600" />
                      <span>
                        {currentSelectedTable.stationName ||
                          currentSelectedTable.stationId}
                      </span>
                    </span>
                  ) : (
                    <span className="text-amber-700 font-mono text-[11px] bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200 whitespace-nowrap">
                      Chưa gán trạm
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setAssignStationTableId(currentSelectedTable.id);
                      setAssignStationTargetStationId(
                        currentSelectedTable.stationId || "",
                      );
                      setIsAssignStationModalOpen(true);
                    }}
                    className="text-xs text-blue-600 hover:text-blue-800 font-bold hover:underline cursor-pointer transition-colors whitespace-nowrap"
                  >
                    [Gán/Đổi Trạm]
                  </button>
                </div>
              </div>
            </div>
            {/* Quick Actions Bridging Map to Dispatch Trays & Table Transfer */}
            <div className="flex flex-wrap items-center gap-1.5 sm:self-center">
              {currentSelectedTable.id !== "Chưa có" && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        if (tray1Tables.includes(currentSelectedTable.name)) {
                          removeTableFromTray1(currentSelectedTable.name);
                          showToast(
                            `Đã bỏ ${currentSelectedTable.name} khỏi Khay 1 (Tầng Dưới)`,
                            "info",
                          );
                        } else {
                          addTableToTray1(currentSelectedTable.name);
                          setIsTray1Active(true);
                          setActiveTrayTarget("tray1");
                          showToast(
                            `Đã thêm ${currentSelectedTable.name} vào Khay 1 (Tầng Dưới)`,
                            "info",
                          );
                        }
                      }}
                      className={`px-2 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer whitespace-nowrap ${
                        isTray1Active && tray1Tables.includes(currentSelectedTable.name)
                          ? "bg-blue-600 text-white border-blue-600 shadow-2xs"
                          : "bg-white text-blue-700 border-blue-200 hover:bg-blue-50"
                      }`}
                      title="Thêm/bỏ bàn này vào Khay 1 (Tầng Dưới)"
                    >
                      {isTray1Active && tray1Tables.includes(currentSelectedTable.name) ? "Đã chọn Khay 1" : "+ Khay 1"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (tray2Tables.includes(currentSelectedTable.name)) {
                          removeTableFromTray2(currentSelectedTable.name);
                          showToast(
                            `Đã bỏ ${currentSelectedTable.name} khỏi Khay 2 (Tầng Trên)`,
                            "info",
                          );
                        } else {
                          addTableToTray2(currentSelectedTable.name);
                          setIsTray2Active(true);
                          setActiveTrayTarget("tray2");
                          showToast(
                            `Đã thêm ${currentSelectedTable.name} vào Khay 2 (Tầng Trên)`,
                            "info",
                          );
                        }
                      }}
                      className={`px-2 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer whitespace-nowrap ${
                        isTray2Active && tray2Tables.includes(currentSelectedTable.name)
                          ? "bg-indigo-600 text-white border-indigo-600 shadow-2xs"
                          : "bg-white text-indigo-700 border-indigo-200 hover:bg-indigo-50"
                      }`}
                      title="Thêm/bỏ bàn này vào Khay 2 (Tầng Trên)"
                    >
                      {isTray2Active && tray2Tables.includes(currentSelectedTable.name) ? "Đã chọn Khay 2" : "+ Khay 2"}
                    </button>
                  </>
                )}
              <span className="inline-flex items-center gap-1 text-[11px] font-mono bg-blue-50 text-blue-700 font-bold px-2 py-1 rounded-lg border border-blue-200 shadow-2xs whitespace-nowrap">
                <Target className="w-3.5 h-3.5 text-blue-600" />
                <span>Đích Đến</span>
              </span>
            </div>
          </div>
          {/* Pending Orders Selector Bar & Dining Table Transfer */}
          <div
            ref={pendingOrdersSectionRef}
            className={`rounded-2xl transition-all duration-300 ${
              highlightedPanel === "orders"
                ? "ring-2 ring-blue-500 ring-offset-2"
                : ""
            }`}
          >
          {pendingOrders.length > 0 ? (
            <div className="p-3.5 bg-gradient-to-r from-amber-50/90 via-amber-50/60 to-orange-50/80 rounded-2xl border border-amber-200 space-y-2.5 shadow-2xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs">
                <span className="flex items-center gap-2 font-black text-amber-950">
                  <span className="w-2 h-2 rounded-full bg-amber-500" />
                  <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>Đơn Món Chờ Ra Bếp ({pendingOrders.length})</span>
                </span>
                <span className="text-xs font-medium text-amber-800">
                  Chọn đơn để nạp nhanh vào khay
                </span>
              </div>
              <div className="flex gap-2.5 overflow-x-auto pb-1 pt-0.5">
                {pendingOrders.map((ord) => (
                  <div
                    key={ord.id}
                    className={`inline-flex items-stretch shrink-0 rounded-xl overflow-hidden border shadow-2xs transition-all ${
                      activeOrderId === ord.id
                        ? "border-amber-500 ring-2 ring-amber-400/40 bg-white"
                        : "border-amber-200/90 bg-white hover:border-amber-300"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleSelectPendingOrder(ord)}
                      className={`px-3 py-2 text-xs font-semibold transition-all cursor-pointer flex items-center gap-2 ${
                        activeOrderId === ord.id
                          ? "bg-amber-600 text-white"
                          : "bg-white text-slate-800 hover:bg-amber-50/60"
                      }`}
                    >
                      <span className="font-mono font-black">
                        {ord.orderNumber}
                      </span>
                      <span
                        className={`text-xs ${activeOrderId === ord.id ? "text-amber-200" : "text-slate-400"}`}
                      >
                        •
                      </span>
                      <span className="font-bold">{ord.tableNo}</span>
                      <span
                        className={`text-xs font-normal ${activeOrderId === ord.id ? "text-amber-100" : "text-slate-500"}`}
                      >
                        ({ord.items.length} món)
                      </span>
                    </button>

                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="p-3.5 bg-slate-50/90 rounded-2xl border border-dashed border-slate-200 flex items-center justify-between text-xs text-slate-600 shadow-2xs">
              <span className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <Clock className="w-4 h-4 text-slate-400" />
                <span>Chưa có đơn mới chờ ra món</span>
              </span>
            </div>
          )}
          </div>
          {/* ACTIVE MULTI-TABLE 2-TRAY MISSION MONITOR */}
          {activeSequence && (
            <div className="bg-slate-900 text-white rounded-2xl p-4 sm:p-5 shadow-2xl border-2 border-blue-500 space-y-4 animate-in fade-in zoom-in-95 duration-200 relative overflow-hidden">
              {/* Ambient High-Tech Glow */}
              <div className="absolute -top-16 -right-16 w-48 h-48 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
              <div className="absolute -bottom-16 -left-16 w-48 h-48 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
              {/* Mission Telemetry Top Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-white/10 gap-2 relative z-10">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-blue-500/20 border border-blue-400/40 flex items-center justify-center shadow-inner shrink-0">
                    <Navigation className="w-4 h-4 text-cyan-300 animate-spin-slow" />
                  </div>
                  <div>
                    <div className="text-xs font-black tracking-tight flex items-center gap-2">
                      <span className="text-cyan-200">
                        Lệnh Điều Phối Đang Thực Hiện
                      </span>
                      <span className="font-mono text-xs font-bold bg-blue-500/30 text-cyan-300 px-2 py-0.5 rounded border border-blue-400/30">
                        {activeSequence.sequenceId}
                      </span>
                    </div>
                    <div className="text-xs text-slate-300 flex items-center gap-2 mt-0.5">
                      <span>
                        Robot:{" "}
                        <strong className="text-white font-mono">
                          {activeSequence.robotCode}
                        </strong>{" "}
                        ({activeSequence.robotName})
                      </span>
                      <span className="text-slate-500">•</span>
                      <span>
                        Bắt đầu:{" "}
                        <strong className="text-slate-200 font-mono">
                          {activeSequence.startTime}
                        </strong>
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`text-[11px] font-mono font-bold px-3 py-1 rounded-full border shadow-2xs ${
                      activeSequence.status === "completed"
                        ? "bg-emerald-500/20 text-emerald-300 border-emerald-400/40"
                        : missionPhase === "arrived"
                          ? "bg-amber-500/20 text-amber-300 border-amber-400/40"
                          : "bg-blue-500/25 text-cyan-200 border-cyan-400/40"
                    }`}
                  >
                    {activeSequence.status === "completed"
                      ? missionPhase === "returning"
                        ? "Đang quay về Bếp..."
                        : "Hoàn tất toàn chuỗi"
                      : missionPhase === "arrived"
                        ? `Chờ lấy món: Chặng ${activeSequence.currentLegIndex + 1}/${activeSequence.legs.length}`
                        : `Đang giao: Chặng ${activeSequence.currentLegIndex + 1}/${activeSequence.legs.length}`}
                  </span>
                </div>
              </div>
              {/* Dynamic Visual Sequence Stepper with Realtime Indicators */}
              <div className="relative z-10">
                <div className={`grid gap-2 text-center ${
                  activeSequence.legs.length === 1 ? "grid-cols-3" : "grid-cols-4"
                }`}>
                  {/* Step 1: Central Kitchen */}
                  <div className="p-2.5 rounded-xl bg-emerald-500/20 border border-emerald-500/40 shadow-inner flex flex-col justify-between">
                    <div>
                      <div className="text-[11px] text-emerald-300/80 font-mono font-bold uppercase">
                        Khởi hành
                      </div>
                      <div className="text-xs font-black text-emerald-300 mt-0.5">
                        Bếp Trung Tâm
                      </div>
                    </div>
                    <div className="text-xs text-emerald-400 font-mono mt-1 font-bold">
                      Đã xuất phát
                    </div>
                  </div>

                  {/* Dynamic Leg Steps */}
                  {activeSequence.legs.map((leg, idx) => {
                    const isCompleted = leg.status === "completed";
                    const isCurrent = activeSequence.currentLegIndex === idx && activeSequence.status === "in_progress";
                    return (
                      <div
                        key={leg.taskId || idx}
                        className={`p-2.5 rounded-xl border transition-all flex flex-col justify-between ${
                          isCompleted
                            ? "bg-emerald-500/20 border-emerald-500/40"
                            : isCurrent
                              ? missionPhase === "arrived"
                                ? "bg-amber-500/25 border-amber-400 ring-2 ring-amber-400/40 shadow-lg shadow-amber-500/20"
                                : "bg-blue-600/40 border-cyan-400 ring-2 ring-cyan-400/40 shadow-lg shadow-blue-500/20"
                              : "bg-white/5 border-white/10 opacity-60"
                        }`}
                      >
                        <div>
                          <div className="text-[11px] text-cyan-200/80 font-mono font-bold uppercase">
                            Khay {leg.cargoLevel} (Tầng {leg.cargoLevel})
                          </div>
                          <div className="text-xs font-black text-white mt-0.5">
                            {leg.tableNo}
                          </div>
                        </div>
                        <div>
                          <div
                            className={`text-xs font-mono mt-1 ${
                              isCompleted
                                ? "text-emerald-400 font-bold"
                                : isCurrent
                                  ? missionPhase === "arrived"
                                    ? "text-amber-300 font-extrabold"
                                    : "text-cyan-300 font-extrabold"
                                  : "text-slate-400"
                            }`}
                          >
                            {isCompleted
                              ? "Đã lấy món"
                              : isCurrent
                                ? missionPhase === "arrived"
                                  ? "Đang chờ lấy món!"
                                  : "Đang di chuyển tới bàn..."
                                : `Chờ chặng ${idx + 1}`}
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {/* Final Step: Back to Central Kitchen */}
                  <div
                    className={`p-2.5 rounded-xl border transition-all flex flex-col justify-between ${
                      activeSequence.status === "completed"
                        ? missionPhase === "returning"
                          ? "bg-cyan-500/20 border-cyan-400/50 ring-1 ring-cyan-400/40"
                          : "bg-emerald-500/20 border-emerald-500/40"
                        : "bg-white/5 border-white/10 opacity-60"
                    }`}
                  >
                    <div>
                      <div className="text-[11px] text-slate-400 font-mono font-bold uppercase">
                        Trạm Cuối
                      </div>
                      <div className="text-xs font-black text-white mt-0.5">
                        Về Bếp
                      </div>
                    </div>
                    <div className="text-xs font-mono mt-1 text-slate-300">
                      {activeSequence.status === "completed"
                        ? missionPhase === "returning"
                          ? "Đang về trạm bếp..."
                          : "Đã về trạm bếp"
                        : "Tự động quay về"}
                    </div>
                  </div>
                </div>
              </div>

              {/* SINGLE CONFIRMATION & TRANSFER LIFECYCLE TERMINAL */}
              {activeSequence.status === "in_progress" ? (
                <div className="p-4 rounded-xl bg-gradient-to-b from-blue-950/70 to-slate-900/95 border border-cyan-500/40 space-y-3.5 relative z-10 shadow-xl">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 pb-2 border-b border-white/10">
                    <span className="flex items-center gap-2 text-xs font-black text-cyan-300 tracking-wide">
                      <Radio className="w-4 h-4 text-cyan-400" />
                      <span>
                        {missionPhase === "arrived"
                          ? "Xác Nhận Đã Lấy Món Tại Bàn"
                          : "Tiến Trình Điều Phối & Di Chuyển Tự Động"}
                      </span>
                    </span>
                    <span
                      className={`text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full border flex items-center gap-1 ${
                        missionPhase === "arrived"
                          ? "text-amber-300 bg-amber-500/20 border-amber-400/40"
                          : "text-cyan-200 bg-blue-500/25 border-cyan-400/40"
                      }`}
                    >
                      <span>{missionPhase === "arrived" ? "Đang Chờ Lấy Tại:" : "Đang Di Chuyển Tới:"}</span>
                      <strong className="text-white">
                        {activeSequence.legs[activeSequence.currentLegIndex]?.tableNo || activeSequence.legs[0]?.tableNo}
                      </strong>
                    </span>
                  </div>

                  {/* Live 5-Stage SQLite Transfer Lifecycle Strip */}
                  {(() => {
                    const reqSt = (liveTaskAudit?.request?.status || (missionPhase === "arrived" ? "arrived" : "in_transit")).toLowerCase();
                    const cmdItem = liveTaskAudit?.commands?.[0];
                    const cmdSt = (cmdItem?.status || (missionPhase === "arrived" ? "executed" : "executing")).toLowerCase();
                    const respCount = liveTaskAudit?.responses?.length ?? 1;
                    const latestResp = liveTaskAudit?.responses?.[0];
                    const logSt = (liveTaskAudit?.transferLog?.statusResult || reqSt).toLowerCase();

                    return (
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 text-xs font-mono">
                        <div className="p-2 rounded-lg bg-emerald-500/15 border border-emerald-400/30">
                          <div className="text-[11px] text-emerald-300 font-bold uppercase">1. Yêu cầu &amp; Trạng thái</div>
                          <div className="text-white font-extrabold truncate mt-0.5">{formatTransferStatusLabel(reqSt)}</div>
                          <div className="text-xs text-slate-300 truncate">
                            {liveTaskAudit?.statusHistory?.length ?? 2} mốc lịch sử
                          </div>
                        </div>

                        <div
                          className={`p-2 rounded-lg border ${
                            cmdSt === "executed"
                              ? "bg-emerald-500/15 border-emerald-400/30"
                              : "bg-blue-500/20 border-cyan-400/40"
                          }`}
                        >
                          <div className="text-[11px] text-cyan-300 font-bold uppercase">2. Lệnh &amp; Thực thi</div>
                          <div className="text-white font-extrabold truncate mt-0.5">
                            {formatCommandTypeLabel(cmdItem?.commandType)}
                          </div>
                          <div className="text-xs text-slate-300 truncate">Lệnh: {formatCommandStatusLabel(cmdSt)}</div>
                        </div>

                        <div className="p-2 rounded-lg bg-emerald-500/15 border border-emerald-400/30">
                          <div className="text-[11px] text-emerald-300 font-bold uppercase">3. Phản hồi Robot</div>
                          <div className="text-white font-extrabold truncate mt-0.5">
                            {formatTransferStatusLabel(latestResp?.status || (missionPhase === "arrived" ? "arrived" : "in_transit"))}
                          </div>
                          <div className="text-xs text-slate-300 truncate">
                            {respCount} lượt{latestResp?.currentX != null ? ` (${latestResp.currentX},${latestResp.currentY})` : ""}
                          </div>
                        </div>

                        <div
                          className={`p-2 rounded-lg border ${
                            missionPhase === "arrived"
                              ? "bg-amber-500/15 border-amber-400/40"
                              : "bg-blue-500/20 border-cyan-400/40"
                          }`}
                        >
                          <div className="text-[11px] text-cyan-300 font-bold uppercase">4. Nhật ký giao món</div>
                          <div className="text-white font-extrabold truncate mt-0.5">{formatTransferStatusLabel(logSt)}</div>
                          <div className="text-xs text-slate-300 truncate">Nhật ký hành trình</div>
                        </div>

                        <div
                          className={`p-2 rounded-lg border col-span-2 sm:col-span-1 ${
                            missionPhase === "arrived"
                              ? "bg-amber-500/25 border-amber-400 ring-1 ring-amber-400/50"
                              : "bg-slate-800/80 border-white/10 opacity-75"
                          }`}
                        >
                          <div className="text-[11px] text-amber-300 font-bold uppercase">5. Trả Món</div>
                          <div className="text-white font-extrabold truncate mt-0.5">
                            {missionPhase === "arrived" ? "Đang chờ lấy" : "Đang di chuyển"}
                          </div>
                          <div className="text-xs text-slate-300 truncate">
                            {missionPhase === "arrived" ? "Sẵn sàng xác nhận" : "Đang đến bàn..."}
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Tray Guidance Banner */}
                  {(() => {
                    const curLeg = activeSequence.legs[activeSequence.currentLegIndex];
                    const nextLeg = activeSequence.legs[activeSequence.currentLegIndex + 1];
                    const curCargoLevel = curLeg?.cargoLevel ?? 1;
                    const hasRemainingStop =
                      activeSequence.currentLegIndex < activeSequence.legs.length - 1;
                    return (
                      <div
                        className={`p-3 rounded-xl border flex items-start gap-3 transition-all ${
                          curCargoLevel === 1
                            ? "bg-amber-500/15 border-amber-400/40 text-amber-200"
                            : "bg-indigo-500/15 border-indigo-400/40 text-indigo-200"
                        }`}
                      >
                        <div
                          className={`p-2 rounded-lg shrink-0 mt-0.5 ${
                            curCargoLevel === 1
                              ? "bg-amber-500/30 text-amber-300"
                              : "bg-indigo-500/30 text-indigo-300"
                          }`}
                        >
                          <Layers className="w-4 h-4" />
                        </div>
                        <div className="flex-1 space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-black tracking-wider uppercase">
                              {activeSequence.legs.length === 1
                                ? `GIAO MÓN TỚI BÀN ${activeSequence.legs[0]?.tableNo}`
                                : `CHẶNG ${activeSequence.currentLegIndex + 1}: GIAO MÓN BÀN ${curLeg?.tableNo}`}
                            </span>
                            <span className="text-xs font-mono px-2 py-0.5 rounded-md bg-white/10 font-bold">
                              Chặng {activeSequence.currentLegIndex + 1}/{activeSequence.legs.length}
                            </span>
                          </div>
                          <div className="text-xs font-bold text-white flex items-center gap-1.5 flex-wrap">
                            <span>Khay phục vụ:</span>
                            <span
                              className={`px-2 py-0.5 rounded-md font-mono font-black text-xs ${
                                curCargoLevel === 1
                                  ? "bg-amber-400 text-slate-950 shadow-xs"
                                  : "bg-indigo-400 text-slate-950 shadow-xs"
                              }`}
                            >
                              KHAY {curCargoLevel} ({curCargoLevel === 1 ? "TẦNG DƯỚI" : "TẦNG TRÊN"})
                            </span>
                          </div>
                          <p className="text-xs text-slate-300 leading-normal">
                            {missionPhase === "moving" ? (
                              <>
                                Robot đang thực thi lệnh điều hướng tới trạm dừng của bàn{" "}
                                <strong>{curLeg?.tableNo}</strong>. Khi xe cập trạm, trạng thái sẽ chuyển sang{" "}
                                <strong>Chờ lấy món</strong> để xác nhận.
                              </>
                            ) : activeSequence.legs.length === 1 ? (
                              <>
                                Robot đã dừng tại bàn <strong>{activeSequence.legs[0]?.tableNo}</strong>. Sau khi lấy món xong, bấm nút xác nhận bên dưới để xe tự động quay về trạm bếp.
                              </>
                            ) : hasRemainingStop && nextLeg ? (
                              <>
                                Robot đã dừng tại bàn <strong>{curLeg?.tableNo}</strong>. Sau khi lấy món ở Khay {curCargoLevel}, bấm xác nhận để xe đi tiếp tới bàn{" "}
                                <strong>{nextLeg.tableNo}</strong> (Khay {nextLeg.cargoLevel}).
                              </>
                            ) : (
                              <>
                                Chặng trước đã giao xong. Sau khi bàn <strong>{curLeg?.tableNo}</strong> nhận Khay {curCargoLevel}, bấm xác nhận để robot quay về trạm bếp.
                              </>
                            )}
                          </p>
                        </div>
                      </div>
                    );
                  })()}

                  {/* SINGLE UNIFIED CONFIRMATION BUTTON */}
                  <div className="pt-1">
                    <button
                      type="button"
                      disabled={isConfirmingTable || missionPhase === "moving"}
                      onClick={() => handleConfirmNextTable(false)}
                      className={`w-full py-3 px-4 rounded-xl text-xs sm:text-sm font-black flex items-center justify-center gap-2 transition-all border ${
                        isConfirmingTable || missionPhase === "moving"
                          ? "bg-slate-800/90 text-slate-300 border-cyan-500/30 cursor-not-allowed"
                          : "bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 active:scale-98 text-white shadow-lg shadow-emerald-500/25 border-emerald-400/60 cursor-pointer"
                      }`}
                    >
                      {isConfirmingTable ? (
                        <>
                          <RotateCcw className="w-4 h-4 animate-spin text-white" />
                          <span>Đang ghi nhận hoàn tất...</span>
                        </>
                      ) : missionPhase === "moving" ? (
                        <>
                          <RotateCcw className="w-4 h-4 animate-spin text-cyan-300" />
                          <span>
                            Robot đang di chuyển tới{" "}
                            {activeSequence.legs[activeSequence.currentLegIndex]?.tableNo}... (Chờ cập trạm để xác nhận)
                          </span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="w-4 h-4 text-white" />
                          <span>
                            {activeSequence.currentLegIndex >= activeSequence.legs.length - 1
                              ? "Xác Nhận Đã Lấy Món • Cho Xe Quay Về Bếp"
                              : `Xác Nhận Đã Lấy Món • Đi Tiếp Tới ${activeSequence.legs[activeSequence.currentLegIndex + 1]?.tableNo || "Bàn Tiếp Theo"}`}
                          </span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Operational Override & Obstacle Control */}
                  <div className="pt-2 border-t border-white/10 space-y-2">
                    {missionPhase === "moving" &&
                      activeSequence.currentLegIndex < activeSequence.legs.length - 1 &&
                      (() => {
                        const curLeg = activeSequence.legs[activeSequence.currentLegIndex];
                        const nextLeg = activeSequence.legs[activeSequence.currentLegIndex + 1];
                        return (
                          <button
                            type="button"
                            disabled={isDeferringStop}
                            onClick={handleDeferCurrentStop}
                            className="w-full py-2.5 px-3 rounded-xl text-xs font-bold border transition-all cursor-pointer flex items-center justify-center gap-2 bg-[#082f49] border-[#06b6d4] text-[#67e8f9] hover:bg-cyan-950/90 active:scale-98 disabled:opacity-60 disabled:cursor-not-allowed"
                            title={`Hoãn Khay ${curLeg?.cargoLevel ?? 1} (${curLeg?.tableNo}) xuống sau để giao Khay ${nextLeg?.cargoLevel ?? 2} (${nextLeg?.tableNo}) trước`}
                          >
                            {isDeferringStop ? (
                              <RotateCcw className="w-3.5 h-3.5 animate-spin text-[#67e8f9]" />
                            ) : (
                              <SkipForward className="w-3.5 h-3.5 text-[#67e8f9]" />
                            )}
                            <span>
                              Hoãn Khay {curLeg?.cargoLevel ?? 1} • Giao Khay {nextLeg?.cargoLevel ?? 2} Trước ({nextLeg?.tableNo})
                            </span>
                          </button>
                        );
                      })()}

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handleTogglePauseTask}
                        className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold border transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                          isTaskPaused
                            ? "bg-amber-500/20 text-amber-300 border-amber-400/50 hover:bg-amber-500/30"
                            : "bg-slate-800/90 text-slate-300 border-white/10 hover:bg-slate-700"
                        }`}
                      >
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                        <span>
                          {isTaskPaused
                            ? "Tiếp Tục Di Chuyển"
                            : "Tạm Dừng Tránh Vật Cản"}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={handleOpenAbortModal}
                        className="py-2 px-3 rounded-xl text-xs font-bold border transition-all cursor-pointer flex items-center justify-center gap-1.5 bg-rose-500/20 text-rose-300 border-rose-400/40 hover:bg-rose-500/30 active:scale-95"
                        title="Dừng khẩn cấp và hủy nhiệm vụ điều phối hiện tại"
                      >
                        <XCircle className="w-3.5 h-3.5 text-rose-400" />
                        <span>Hủy Lệnh / Dừng Xe</span>
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-3.5 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-xs text-emerald-300 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                    <span className="font-bold">
                      {missionPhase === "returning"
                        ? "Đã xác nhận trả món! Robot đang thực thi nhiệm vụ quay về Bếp tự động..."
                        : "Toàn bộ lượt giao đã phục vụ thành công! Xe đã quay về trạm bếp an toàn."}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setMissionPhase("idle");
                      setActiveSequence(null);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold border border-emerald-400/30 transition-all cursor-pointer shadow-xs shrink-0"
                  >
                    Tạo Lượt Mới
                  </button>
                </div>
              )}
            </div>
          )}
          {/* STAFF MOVE REQUEST FORM - UNIFIED 2-TRAY CONSOLE */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-2xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Send className="w-4 h-4 text-blue-600" />
                <h3 className="text-sm font-bold text-slate-900 tracking-tight font-heading">
                  Điều Phối Giao Món Theo Khay
                </h3>
              </div>
            </div>

            {/* UNIFIED 2-TRAY FORM WITH EXPLICIT CONFIRMATION TOGGLE PER TRAY */}
            <div className="space-y-3.5">
              {/* TRAY 1 (LEVEL 1 - TẦNG DƯỚI) */}
              <div
                className={`p-3.5 rounded-xl border transition-all ${
                  isTray1Active
                    ? "border-blue-300 bg-blue-50/40 shadow-xs"
                    : "border-slate-200 bg-slate-50/60 opacity-75"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="w-5 h-5 rounded-md bg-blue-600 text-white flex items-center justify-center text-[11px] font-mono font-bold shrink-0">
                      1
                    </span>
                    <span className="text-xs font-black text-slate-900 whitespace-nowrap">
                      Khay 1 (Tầng Dưới)
                    </span>
                    {isTray1Active && (
                      <span className="text-[11px] font-mono font-bold text-blue-700 bg-blue-100 px-1.5 py-0.5 rounded whitespace-nowrap">
                        {isTray2Active && tray1Table !== tray2Table ? "Chặng 1" : "Đang dùng"}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {isTray1Active && (
                      <button
                        type="button"
                        onClick={() => setActiveTrayTarget("tray1")}
                        className={`px-2 py-1 rounded-lg text-[11px] font-mono font-bold border transition-all cursor-pointer whitespace-nowrap ${
                          activeTrayTarget === "tray1"
                            ? "bg-blue-600 text-white border-blue-600 ring-2 ring-blue-300 shadow-2xs"
                            : "bg-white text-blue-700 border-blue-200 hover:bg-blue-50"
                        }`}
                      >
                        {activeTrayTarget === "tray1" ? "Đang nhận bàn" : "Gán từ bản đồ"}
                      </button>
                    )}
                    {/* Confirmation toggle button */}
                    <button
                      type="button"
                      onClick={() => {
                        const next = !isTray1Active;
                        setIsTray1Active(next);
                        if (next) setActiveTrayTarget("tray1");
                      }}
                      className={`px-2 py-1 rounded-lg text-[11px] font-bold transition-all flex items-center gap-1 cursor-pointer border whitespace-nowrap ${
                        isTray1Active
                          ? "bg-blue-600 hover:bg-blue-700 text-white border-blue-600 shadow-2xs"
                          : "bg-white hover:bg-slate-100 text-slate-600 border-slate-300"
                      }`}
                    >
                      {isTray1Active ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5 text-white" />
                          <span>Đang Dùng Khay 1</span>
                        </>
                      ) : (
                        <>
                          <Plus className="w-3.5 h-3.5 text-slate-500" />
                          <span>Bật Khay 1</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
                {isTray1Active ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2.5 pt-2 border-t border-blue-100">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-xs font-bold text-slate-700">
                          Bàn Đích Đến (Khay 1) {tray1Tables.length > 0 ? `• ${tray1Tables.length} bàn` : ""}
                        </label>
                        {tray1Tables.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setClearTrayConfirm(1)}
                            className="text-xs text-red-500 hover:text-red-700 font-bold cursor-pointer"
                          >
                            Xóa hết
                          </button>
                        )}
                      </div>

                      {/* Selected Tables Tag List */}
                      {tray1Tables.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5 mb-1.5 p-1.5 bg-blue-50/70 rounded-lg border border-blue-200">
                          {tray1Tables.map((tbl) => (
                            <span
                              key={tbl}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-600 text-white text-xs font-mono font-bold shadow-2xs"
                            >
                              <span>{tbl}</span>
                              <button
                                type="button"
                                onClick={() => removeTableFromTray1(tbl)}
                                className="hover:bg-blue-700 rounded-full p-0.5 cursor-pointer"
                                title={`Bỏ ${tbl} khỏi Khay 1`}
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Dropdown to add table */}
                      <select
                        value=""
                        onChange={(e) => {
                          if (e.target.value) {
                            addTableToTray1(e.target.value);
                          }
                        }}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-900 font-mono focus:ring-2 focus:ring-blue-600 focus:outline-none cursor-pointer"
                      >
                        <option value="">+ Chọn thêm bàn vào Khay 1...</option>
                        {tables
                          .filter((t) => Boolean(t.stationId || t.stationName))
                          .map((t) => (
                            <option key={t.id} value={t.name}>
                              {tray1Tables.includes(t.name) ? "[Đã chọn] " : ""}
                              {t.name} {t.zone ? `[${t.zone}]` : ""} • Trạm: {t.stationName || t.stationId}
                            </option>
                          ))}
                        {tables.filter((t) => Boolean(t.stationId || t.stationName)).length === 0 && (
                          <option value="" disabled>-- Chưa có bàn nào được gán trạm --</option>
                        )}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1">
                        Mã Đơn / Món
                      </label>
                      <input
                        type="text"
                        value={tray1OrderId}
                        onChange={(e) => setTray1OrderId(e.target.value)}
                        placeholder="Ví dụ: ORD-101..."
                        className="w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-900 font-mono focus:ring-2 focus:ring-blue-600 focus:outline-none"
                      />
                      {pendingOrders.length > 0 && (
                        <div className="flex items-center gap-1 pt-1 overflow-x-auto">
                          <span className="text-xs text-slate-400 font-medium shrink-0">Gợi ý:</span>
                          {pendingOrders.slice(0, 4).map((order) => {
                            const chip = order.orderNumber || order.id;
                            return (
                              <button
                                key={chip}
                                type="button"
                                onClick={() => {
                                  setTray1OrderId(chip);
                                  if (order.tableNo && tray1Tables.length === 0) {
                                    addTableToTray1(order.tableNo);
                                  }
                                }}
                                className={`px-1.5 py-0.5 rounded text-xs font-mono font-bold border cursor-pointer shrink-0 ${
                                  tray1OrderId === chip
                                    ? "bg-blue-600 text-white border-blue-600"
                                    : "bg-white text-slate-600 border-slate-200 hover:bg-slate-100"
                                }`}
                              >
                                {chip}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-slate-500 mt-1.5">
                    Chưa dùng khay tầng dưới. Bấm Bật Khay 1 để giao thêm món.
                  </p>
                )}
              </div>

              {/* TRAY 2 (LEVEL 2 - TẦNG TRÊN) */}
              <div
                className={`p-3.5 rounded-xl border transition-all ${
                  isTray2Active
                    ? "border-indigo-300 bg-indigo-50/40 shadow-xs"
                    : "border-slate-200 bg-slate-50/60 opacity-75"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="w-5 h-5 rounded-md bg-indigo-600 text-white flex items-center justify-center text-[11px] font-mono font-bold shrink-0">
                      2
                    </span>
                    <span className="text-xs font-black text-slate-900 whitespace-nowrap">
                      Khay 2 (Tầng Trên)
                    </span>
                    {isTray2Active && (
                      <span className="text-[11px] font-mono font-bold text-indigo-700 bg-indigo-100 px-1.5 py-0.5 rounded whitespace-nowrap">
                        {isTray1Active && tray1Table !== tray2Table ? "Chặng 2" : "Đang dùng"}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {isTray2Active && (
                      <button
                        type="button"
                        onClick={() => setActiveTrayTarget("tray2")}
                        className={`px-2 py-1 rounded-lg text-[11px] font-mono font-bold border transition-all cursor-pointer whitespace-nowrap ${
                          activeTrayTarget === "tray2"
                            ? "bg-indigo-600 text-white border-indigo-600 ring-2 ring-indigo-300 shadow-2xs"
                            : "bg-white text-indigo-700 border-indigo-200 hover:bg-indigo-50"
                        }`}
                      >
                        {activeTrayTarget === "tray2" ? "Đang nhận bàn" : "Gán từ bản đồ"}
                      </button>
                    )}
                    {/* Confirmation toggle button */}
                    <button
                      type="button"
                      onClick={() => {
                        const next = !isTray2Active;
                        setIsTray2Active(next);
                        if (next) setActiveTrayTarget("tray2");
                      }}
                    className={`px-2 py-1 rounded-lg text-[11px] font-bold transition-all flex items-center gap-1 cursor-pointer border whitespace-nowrap ${
                      isTray2Active
                        ? "bg-indigo-600 hover:bg-indigo-700 text-white border-indigo-600 shadow-2xs"
                        : "bg-white hover:bg-slate-100 text-slate-600 border-slate-300"
                    }`}
                  >
                    {isTray2Active ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5 text-white" />
                        <span>Đang Dùng Khay 2</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-3.5 h-3.5 text-slate-500" />
                        <span>Bật Khay 2</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
              {isTray2Active ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2.5 pt-2 border-t border-indigo-100">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-xs font-bold text-slate-700">
                          Bàn Đích Đến (Khay 2) {tray2Tables.length > 0 ? `• ${tray2Tables.length} bàn` : ""}
                        </label>
                        {tray2Tables.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setClearTrayConfirm(2)}
                            className="text-xs text-red-500 hover:text-red-700 font-bold cursor-pointer"
                          >
                            Xóa hết
                          </button>
                        )}
                      </div>

                      {/* Selected Tables Tag List */}
                      {tray2Tables.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5 mb-1.5 p-1.5 bg-indigo-50/70 rounded-lg border border-indigo-200">
                          {tray2Tables.map((tbl) => (
                            <span
                              key={tbl}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-600 text-white text-xs font-mono font-bold shadow-2xs"
                            >
                              <span>{tbl}</span>
                              <button
                                type="button"
                                onClick={() => removeTableFromTray2(tbl)}
                                className="hover:bg-indigo-700 rounded-full p-0.5 cursor-pointer"
                                title={`Bỏ ${tbl} khỏi Khay 2`}
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Dropdown to add table */}
                      <select
                        value=""
                        onChange={(e) => {
                          if (e.target.value) {
                            addTableToTray2(e.target.value);
                          }
                        }}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-indigo-200 bg-white text-xs font-bold text-slate-900 font-mono focus:ring-2 focus:ring-indigo-600 focus:outline-none cursor-pointer"
                      >
                        <option value="">+ Chọn thêm bàn vào Khay 2...</option>
                        {tables
                          .filter((t) => Boolean(t.stationId || t.stationName))
                          .map((t) => (
                            <option key={t.id} value={t.name}>
                              {tray2Tables.includes(t.name) ? "[Đã chọn] " : ""}
                              {t.name} {t.zone ? `[${t.zone}]` : ""} • Trạm: {t.stationName || t.stationId}
                            </option>
                          ))}
                        {tables.filter((t) => Boolean(t.stationId || t.stationName)).length === 0 && (
                          <option value="" disabled>-- Chưa có bàn nào được gán trạm --</option>
                        )}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1">
                        Mã Đơn / Món
                      </label>
                      <input
                        type="text"
                        value={tray2OrderId}
                        onChange={(e) => setTray2OrderId(e.target.value)}
                        placeholder="Ví dụ: ORD-102..."
                        className="w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-900 font-mono focus:ring-2 focus:ring-indigo-600 focus:outline-none"
                      />
                      {pendingOrders.length > 0 && (
                        <div className="flex items-center gap-1 pt-1 overflow-x-auto">
                          <span className="text-xs text-slate-400 font-medium shrink-0">Gợi ý:</span>
                          {pendingOrders.slice(0, 4).map((order) => {
                            const chip = order.orderNumber || order.id;
                            return (
                              <button
                                key={chip}
                                type="button"
                                onClick={() => {
                                  setTray2OrderId(chip);
                                  if (order.tableNo && tray2Tables.length === 0) {
                                    addTableToTray2(order.tableNo);
                                  }
                                }}
                                className={`px-1.5 py-0.5 rounded text-xs font-mono font-bold border cursor-pointer shrink-0 ${
                                  tray2OrderId === chip
                                    ? "bg-indigo-600 text-white border-indigo-600"
                                    : "bg-white text-slate-600 border-slate-200 hover:bg-slate-100"
                                }`}
                              >
                                {chip}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-slate-500 mt-1.5">
                    Chưa dùng khay tầng trên. Bấm Bật Khay 2 để giao thêm món.
                  </p>
                )}
              </div>

              {/* DYNAMIC ROUTE PREVIEW */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 font-bold text-slate-900">
                    <Store className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                    <span>
                      {!isTray1Active && !isTray2Active
                        ? "Chưa chọn khay giao món:"
                        : (() => {
                            const total = (isTray1Active ? tray1Tables.length : 0) + (isTray2Active ? tray2Tables.length : 0);
                            if (total === 0) return "Chưa chọn bàn giao món:";
                            if (total === 1) return "Lộ trình giao 1 bàn:";
                            return `Lộ trình chuỗi ${total} chặng dừng liên tiếp:`;
                          })()}
                    </span>
                  </span>
                  <div className="flex items-center gap-1 font-mono text-xs text-slate-800 font-bold bg-white px-2 py-1 rounded border border-slate-200 shadow-2xs overflow-x-auto">
                    <span className="text-emerald-700">Bếp</span>
                    {isTray1Active &&
                      tray1Tables.map((tbl, idx) => {
                        const matched = tables.find((t) => t.name.toLowerCase() === tbl.toLowerCase());
                        const stLabel = matched?.stationName ? ` [Trạm: ${matched.stationName}]` : "";
                        return (
                          <React.Fragment key={`k1-${tbl}-${idx}`}>
                            <ArrowRight className="w-3 h-3 text-slate-400 shrink-0" />
                            <span className="text-blue-700 font-extrabold whitespace-nowrap">
                              {tbl}{stLabel} (Khay 1)
                            </span>
                          </React.Fragment>
                        );
                      })}
                    {isTray2Active &&
                      tray2Tables.map((tbl, idx) => {
                        const matched = tables.find((t) => t.name.toLowerCase() === tbl.toLowerCase());
                        const stLabel = matched?.stationName ? ` [Trạm: ${matched.stationName}]` : "";
                        return (
                          <React.Fragment key={`k2-${tbl}-${idx}`}>
                            <ArrowRight className="w-3 h-3 text-slate-400 shrink-0" />
                            <span className="text-indigo-700 font-extrabold whitespace-nowrap">
                              {tbl}{stLabel} (Khay 2)
                            </span>
                          </React.Fragment>
                        );
                      })}
                    <ArrowRight className="w-3 h-3 text-slate-400 shrink-0" />
                    <span className="text-slate-500">Về Bếp</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
          {/* SMART AUTO-SELECT ROBOT & DISPATCH BOX */}
          <div
            ref={dispatchRobotSectionRef}
            className={`bg-white rounded-2xl border-2 border-blue-500/80 p-4 sm:p-5 shadow-lg space-y-4 transition-all duration-300 ${
              highlightedPanel === "dispatch"
                ? "ring-4 ring-blue-400/40"
                : ""
            }`}
          >
            {/* Mode Toggle Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-blue-600 shrink-0" />
                <span className="text-xs font-extrabold text-slate-900 whitespace-nowrap">
                  Điều Phối Robot Giao Món
                </span>
              </div>
              {/* Toggle Auto vs Manual */}
              <div className="flex items-center bg-slate-100 p-0.5 rounded-xl border border-slate-200 text-[11px] font-bold shrink-0">
                <button
                  type="button"
                  onClick={() => setIsAutoSelectMode(true)}
                  className={`px-2 py-1 rounded-lg transition-all flex items-center gap-1 whitespace-nowrap cursor-pointer ${
                    isAutoSelectMode
                      ? "bg-blue-600 text-white shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Sparkles className="w-3 h-3" />
                  <span>Tự Động Chọn</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsAutoSelectMode(false)}
                  className={`px-2 py-1 rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                    !isAutoSelectMode
                      ? "bg-blue-600 text-white shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <span>Thủ Công</span>
                </button>
              </div>
            </div>
            {/* Smart Robot Recommendation Card */}
            {isAutoSelectMode ? (
              effectiveRobot ? (
                <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200/90 text-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-blue-700 bg-blue-100/80 px-2 py-0.5 rounded">
                      Robot Đề Xuất Tự Động
                    </span>
                    <span className="flex items-center gap-1 text-emerald-700 font-mono font-bold">
                      <BatteryCharging className="w-3.5 h-3.5 text-emerald-600" />
                      {effectiveRobot.battery}% Pin
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-extrabold text-slate-900 text-xs block">
                        {effectiveRobot.code} ({effectiveRobot.name})
                      </span>
                      <span className="text-xs text-slate-600">
                        Vị trí hiện tại:{" "}
                        <strong>{effectiveRobot.currentZone}</strong>
                      </span>
                    </div>
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                  </div>
                  <div className="text-xs text-slate-500 pt-1 border-t border-blue-200/60 flex items-center justify-between">
                    <span>
                      Trạng thái: <strong>Sẵn sàng</strong> • Gần quầy ra món
                      nhất
                    </span>
                    <span className="text-blue-700 font-bold">Ưu tiên #1</span>
                  </div>
                  <div className="p-2 bg-blue-100/80 rounded-lg border border-blue-200 text-xs text-blue-900 font-medium flex items-center gap-1.5">
                    <span>Đầu bếp đặt đĩa lên khay của robot <strong className="font-extrabold">{effectiveRobot.code}</strong> trước khi bấm phát lệnh.</span>
                  </div>
                </div>
              ) : (
                <div className="p-3.5 rounded-xl bg-amber-50/90 border border-amber-200 text-xs text-amber-900 space-y-1.5 shadow-2xs">
                  <div className="flex items-center gap-2 font-bold text-amber-950">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>Hiện chưa có robot sẵn sàng</span>
                  </div>
                  <p className="text-xs text-amber-800 leading-relaxed">
                    Kiểm tra robot đang ở trạm bếp, còn từ 20% pin trở lên và đã bật kết nối.
                  </p>
                </div>
              )
            ) : (
              /* Manual Selection Dropdown */
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 block">
                  Chọn AMR cụ thể để giao món:
                </label>
                {robots.length === 0 ? (
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-500 text-center">
                    Chưa có robot nào được gán cho quán này.
                  </div>
                ) : (
                <div className="grid grid-cols-2 gap-2">
                  {robots.map((r) => {
                    const isSelected = manualSelectedRobot === r.code;
                    const isBusy = r.status !== "Idle";
                    return (
                      <button
                        key={r.code}
                        type="button"
                        onClick={() => setManualSelectedRobot(r.code)}
                        className={`p-2.5 rounded-xl border text-left text-xs transition-all flex flex-col justify-between ${
                          isSelected
                            ? "border-blue-600 bg-blue-50 text-blue-900 font-bold shadow-xs"
                            : isBusy
                              ? "border-slate-200 bg-slate-50 text-slate-400 opacity-60"
                              : "border-slate-200 bg-white hover:border-slate-300 text-slate-700"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono font-bold">{r.code}</span>
                          <span className="text-xs font-mono">
                            {r.battery}%
                          </span>
                        </div>
                        <span className="text-xs text-slate-500 truncate mt-1">
                          {r.status === "Idle" ? "Sẵn sàng" : "Bận"}
                        </span>
                      </button>
                    );
                  })}
                </div>
                )}
              </div>
            )}
            {/* DISPATCH ACTION BUTTON */}
            <button
              type="button"
              disabled={
                isDispatching ||
                !effectiveRobot ||
                (!isTray1Active && !isTray2Active) ||
                (isTray1Active && tray1Tables.length === 0) ||
                (isTray2Active && tray2Tables.length === 0)
              }
              onClick={handleSmartDispatch}
              className={`w-full py-2.5 px-3.5 min-h-[40px] rounded-xl text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 transition-all active:scale-[0.98] ${
                isDispatching
                  ? "bg-blue-400 text-white cursor-not-allowed"
                  : !effectiveRobot ||
                      (!isTray1Active && !isTray2Active) ||
                      (isTray1Active && tray1Tables.length === 0) ||
                      (isTray2Active && tray2Tables.length === 0)
                    ? "bg-slate-200 text-slate-400 border border-slate-300 shadow-none cursor-not-allowed opacity-75"
                    : "bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-500 hover:from-blue-700 hover:to-cyan-600 text-white shadow-lg shadow-blue-500/25 cursor-pointer"
              }`}
            >
              {isDispatching ? (
                <>
                  <RotateCcw className="w-4 h-4 animate-spin text-white" />
                  <span>ĐANG PHÁT LỆNH ĐIỀU PHỐI ROBOT...</span>
                </>
              ) : !effectiveRobot ? (
                <>
                  <AlertTriangle className="w-4 h-4 text-slate-400" />
                  <span>Chưa có robot sẵn sàng</span>
                </>
              ) : !isTray1Active && !isTray2Active ? (
                <>
                  <AlertTriangle className="w-4 h-4 text-slate-400" />
                  <span>VUI LÒNG BẬT ÍT NHẤT 1 KHAY ĐỂ GIAO</span>
                </>
              ) : isTray1Active && tray1Tables.length === 0 ? (
                <>
                  <Send className="w-4 h-4 text-slate-400" />
                  <span>VUI LÒNG CHỌN BÀN CHO KHAY 1</span>
                </>
              ) : isTray2Active && tray2Tables.length === 0 ? (
                <>
                  <Send className="w-4 h-4 text-slate-400" />
                  <span>VUI LÒNG CHỌN BÀN CHO KHAY 2</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4 text-white" />
                  <span>
                    PHÁT LỆNH GIAO{" "}
                    {(isTray1Active ? tray1Tables.length : 0) + (isTray2Active ? tray2Tables.length : 0)} CHẶNG BÀN (
                    {[
                      isTray1Active ? `Khay 1: ${tray1Tables.length} bàn` : null,
                      isTray2Active ? `Khay 2: ${tray2Tables.length} bàn` : null,
                    ]
                      .filter(Boolean)
                      .join(" • ")}
                    )
                  </span>
                </>
              )}
            </button>
            <div className="flex items-center justify-end text-xs text-slate-500 font-mono px-1">
              <span>Robot đảm nhận: {effectiveRobot?.code || "Chưa chọn"}</span>
            </div>
          </div>
          {/* HÀNG ĐỢI NHIỆM VỤ TIẾP THEO CỦA ROBOT (ROBOT MISSION QUEUE) */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-3.5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center">
                  <Navigation className="w-4 h-4 text-blue-600" />
                </span>
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900 font-heading">
                    Hàng Đợi Nhiệm Vụ Robot
                  </h3>
                  <p className="text-xs text-slate-500 font-sans">
                    Nhiệm vụ chuẩn bị và đang thực hiện giao món
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-mono font-bold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-200">
                  {missionQueueTasks.length} nhiệm vụ
                </span>
                {queueTotalPages > 1 && (
                  <div className="flex items-center gap-1 bg-slate-100 border border-slate-200 rounded-lg p-0.5">
                    <button
                      type="button"
                      disabled={queuePage <= 1}
                      onClick={() => setQueuePage(queuePage - 1)}
                      className="w-6 h-6 rounded flex items-center justify-center text-slate-600 hover:bg-white hover:text-blue-600 disabled:opacity-30 disabled:pointer-events-none transition-all cursor-pointer"
                      title="Trang trước"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <span className="text-xs font-mono font-bold text-slate-700 px-1">
                      {queuePage}/{queueTotalPages}
                    </span>
                    <button
                      type="button"
                      disabled={queuePage >= queueTotalPages}
                      onClick={() => setQueuePage(queuePage + 1)}
                      className="w-6 h-6 rounded flex items-center justify-center text-slate-600 hover:bg-white hover:text-blue-600 disabled:opacity-30 disabled:pointer-events-none transition-all cursor-pointer"
                      title="Trang kế tiếp"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* List of Queue Tasks (Paginated & Filtered) */}
            <div className="space-y-3">
              {missionQueueTasks.length === 0 ? (
                <div className="py-6 px-4 text-center text-xs text-slate-400 italic bg-slate-50/60 rounded-2xl border border-dashed border-slate-200 flex flex-col items-center justify-center gap-1.5">
                  <Clock className="w-5 h-5 text-slate-300" />
                  <span className="font-semibold text-slate-600 text-xs">Hàng đợi nhiệm vụ đang trống</span>
                  <span className="text-xs text-slate-500 max-w-xs leading-relaxed font-sans">
                    Chọn bàn cho Khay 1 hoặc Khay 2 rồi bấm Phát lệnh giao để bắt đầu.
                  </span>
                </div>
              ) : (
                paginatedQueueTasks.map((task, idx) => {
                  const isCurrent = task.isLive;
                  const isCompleted = task.workflowStep === 4 && task.status.includes("Hoàn tất");
                  return (
                    <div
                      key={`${task.taskId}-${idx}`}
                      className={`p-3.5 rounded-2xl border transition-all duration-200 space-y-2.5 ${
                        isCurrent
                          ? "bg-gradient-to-r from-blue-50/70 via-indigo-50/40 to-white border-blue-400 shadow-sm ring-1 ring-blue-300/60"
                          : isCompleted
                            ? "bg-slate-50/50 border-slate-200 opacity-80"
                            : "bg-white border-slate-200 hover:border-slate-300 shadow-2xs"
                      }`}
                    >
                      {/* Top Row: Mission ID, Tray Badge, Robot, Status */}
                      <div className="flex flex-wrap items-center justify-between gap-1.5 pb-2 border-b border-slate-100">
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2 py-0.5 rounded-md text-xs font-mono font-bold ${
                              task.trayLevel === 1
                                ? "bg-blue-600 text-white"
                                : "bg-indigo-600 text-white"
                            }`}
                          >
                            Khay {task.trayLevel}
                          </span>
                          <span
                            className="font-mono font-extrabold text-xs text-slate-900"
                            title={task.taskId}
                          >
                            #{formatShortTaskCode(task.taskId)}
                          </span>
                          <span className="text-xs font-mono font-bold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">
                            {task.robotCode}
                          </span>
                        </div>
                        {/* Status Badge */}
                        <div className="flex items-center gap-1.5">
                          {isCurrent && (
                            <span className="inline-flex rounded-full h-2 w-2 bg-blue-600" />
                          )}
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-bold font-mono border ${
                              isCompleted
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : isCurrent
                                  ? task.workflowStep === 2
                                    ? "bg-blue-100 text-blue-800 border-blue-300"
                                    : task.workflowStep === 3
                                      ? "bg-amber-100 text-amber-800 border-amber-300"
                                      : "bg-indigo-100 text-indigo-800 border-indigo-300"
                                  : "bg-slate-100 text-slate-600 border-slate-200"
                            }`}
                          >
                            {task.status}
                          </span>
                        </div>
                      </div>

                      {/* Middle: Details (Destination, Station, Order, Time) */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                        <div className="flex items-center gap-1.5 text-slate-700">
                          <span className="text-slate-400 font-semibold text-xs">Đích đến:</span>
                          <span className="font-black text-slate-900 text-xs">
                            {task.tableNo}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 text-slate-700">
                          <span className="text-slate-400 font-semibold text-xs">Trạm robot:</span>
                          {task.stationName ? (
                            <span className="font-mono font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded border border-purple-200 flex items-center gap-1">
                              <MapPin className="w-3 h-3 text-purple-600" />
                              <span>{task.stationName}</span>
                            </span>
                          ) : (
                            <span className="font-mono text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200 text-xs">
                              Chưa gán trạm
                            </span>
                          )}
                        </div>
                        {task.orderId && (
                          <div className="flex items-center gap-1.5 text-slate-600">
                            <span className="text-slate-400 font-semibold text-xs">Đơn món:</span>
                            <span className="font-mono font-semibold text-slate-800 text-xs">
                              {task.orderId}
                            </span>
                          </div>
                        )}
                        <div className="flex items-center gap-1.5 text-slate-400 text-xs">
                          <Clock className="w-3 h-3 text-slate-400" />
                          <span>{task.time}</span>
                        </div>
                      </div>

                      {/* Assisted Drop-off Arrival Badge */}
                      {task.workflowStep === 3 && (
                        <div className="p-2 rounded-xl bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-300 text-amber-900 text-xs font-bold flex items-center justify-between gap-2 shadow-2xs">
                          <div className="flex items-center gap-1.5 truncate">
                            <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                            <span className="truncate">
                              Robot đã tới {task.stationName || "Trạm Giao"} — Nhân viên bàn giao món cho Bàn {task.tableNo}
                            </span>
                          </div>
                          <span className="px-1.5 py-0.5 rounded bg-amber-200/80 text-amber-950 font-mono text-xs shrink-0">
                            Đã Đến Trạm
                          </span>
                        </div>
                      )}

                      {/* Bottom Action Bar */}
                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() => handleOpenWorkflowRerouteModal(task.legIndex)}
                          className="px-2.5 py-1.5 rounded-xl text-xs font-bold bg-amber-50 hover:bg-amber-100 active:scale-95 text-amber-800 border border-amber-300 transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs"
                          title="Đổi bàn đích đến cho nhiệm vụ này"
                        >
                          <ArrowRightLeft className="w-3.5 h-3.5 text-amber-600" />
                          <span>Đổi Bàn</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleOpenTaskAssignStation(task.tableNo)}
                          className="px-2.5 py-1.5 rounded-xl text-xs font-bold bg-purple-50 hover:bg-purple-100 active:scale-95 text-purple-800 border border-purple-300 transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs"
                          title="Gán hoặc đổi trạm dừng cho bàn này"
                        >
                          <MapPin className="w-3.5 h-3.5 text-purple-600" />
                          <span>Đổi Trạm Giao</span>
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Pagination Footer */}
            {queueTotalPages > 1 && (
              <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs text-slate-500">
                <span className="text-xs font-medium text-slate-500">
                  Trang {queuePage} / {queueTotalPages} ({missionQueueTasks.length} nhiệm vụ)
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={queuePage <= 1}
                    onClick={() => setQueuePage(queuePage - 1)}
                    className="px-2.5 py-1 rounded-lg text-xs font-bold border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 disabled:opacity-30 disabled:pointer-events-none transition-all cursor-pointer shadow-2xs"
                  >
                    Trước
                  </button>
                  <button
                    type="button"
                    disabled={queuePage >= queueTotalPages}
                    onClick={() => setQueuePage(queuePage + 1)}
                    className="px-2.5 py-1 rounded-lg text-xs font-bold border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 disabled:opacity-30 disabled:pointer-events-none transition-all cursor-pointer shadow-2xs"
                  >
                    Sau
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
          </div>
        </main>
      </div>
      {/* STICKY BOTTOM DISPATCH BAR FOR MOBILE TABLETS & POS (Thumb-friendly Action Zone) */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 p-3 sm:p-4 shadow-[0_-8px_30px_rgba(0,0,0,0.12)] flex items-center justify-between gap-3 safe-area-pb">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-11 h-11 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center font-mono font-extrabold text-blue-700 text-xs shrink-0 shadow-2xs">
            {isTray1Active && isTray2Active ? "2K" : isTray1Active ? "K1" : isTray2Active ? "K2" : "--"}
          </div>
          <div className="truncate">
            <div className="text-xs font-extrabold text-slate-900 truncate">
              {isTray1Active && isTray2Active
                ? `${tray1Table || "K1"} -> ${tray2Table || "K2"}`
                : isTray1Active
                  ? `Khay 1: ${tray1Table || "Chưa chọn bàn"}`
                  : isTray2Active
                    ? `Khay 2: ${tray2Table || "Chưa chọn bàn"}`
                    : "Chưa bật khay"}
            </div>
            <div className="text-xs text-slate-500 font-mono truncate flex items-center gap-1.5 mt-0.5">
              <span>AMR:</span>
              <strong className="text-blue-600 font-bold">
                {effectiveRobot?.code || "Chưa có"}
              </strong>
              {effectiveRobot && (
                <span className="text-xs text-emerald-600 font-bold bg-emerald-50 px-1 rounded border border-emerald-200">
                  {effectiveRobot.battery}% Pin
                </span>
              )}
            </div>
          </div>
        </div>
        <button
          type="button"
          disabled={
            isDispatching ||
            !effectiveRobot ||
            (!isTray1Active && !isTray2Active) ||
            (isTray1Active && tray1Tables.length === 0) ||
            (isTray2Active && tray2Tables.length === 0)
          }
          onClick={handleSmartDispatch}
          className={`px-5 py-3 rounded-xl font-black text-xs shadow-md transition-all active:scale-95 shrink-0 flex items-center gap-2 min-h-[46px] ${
            isDispatching
              ? "bg-blue-400 text-white cursor-not-allowed"
              : !effectiveRobot ||
                  (!isTray1Active && !isTray2Active) ||
                  (isTray1Active && tray1Tables.length === 0) ||
                  (isTray2Active && tray2Tables.length === 0)
                ? "bg-slate-200 text-slate-400 border border-slate-300 cursor-not-allowed"
                : "bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-700 hover:to-cyan-600 text-white shadow-blue-500/25 cursor-pointer"
          }`}
        >
          {isDispatching ? (
            <>
              <RotateCcw className="w-4 h-4 animate-spin" />
              <span>Đang Lệnh...</span>
            </>
          ) : (
            <>
              <Send className="w-4 h-4" />
              <span>
                XUẤT LỆNH (
                {(isTray1Active ? tray1Tables.length : 0) + (isTray2Active ? tray2Tables.length : 0)} BÀN
                )
              </span>
            </>
          )}
        </button>
      </div>
      {/* MODAL XÁC NHẬN HỦY LỆNH ĐIỀU PHỐI / DỪNG XE & XÓA KHAY */}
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
              </strong>{' '}
              ({activeSequence.robotName}), hủy nhiệm vụ giao món hiện tại và đưa xe về trạng thái sẵn sàng?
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

      <DeleteConfirmModal
        theme="light"
        isOpen={clearTrayConfirm !== null}
        onClose={() => setClearTrayConfirm(null)}
        onConfirm={() => {
          if (clearTrayConfirm === 1) {
            setTray1Tables([]);
          } else if (clearTrayConfirm === 2) {
            setTray2Tables([]);
          }
          setClearTrayConfirm(null);
        }}
        title={
          clearTrayConfirm === 2
            ? 'Xác Nhận Xóa Danh Sách Khay 2'
            : 'Xác Nhận Xóa Danh Sách Khay 1'
        }
        subtitle={`Khay ${clearTrayConfirm ?? 1} • Điều phối giao món`}
        description={
          clearTrayConfirm === 1 ? (
            <>
              Bạn có chắc chắn muốn bỏ toàn bộ{' '}
              <strong className="text-slate-900 font-extrabold">
                {tray1Tables.length} bàn
              </strong>{' '}
              đã chọn khỏi Khay 1?
            </>
          ) : (
            <>
              Bạn có chắc chắn muốn bỏ toàn bộ{' '}
              <strong className="text-slate-900 font-extrabold">
                {tray2Tables.length} bàn
              </strong>{' '}
              đã chọn khỏi Khay 2?
            </>
          )
        }
        warningNote="Các đơn hàng đang chờ vẫn được giữ nguyên; bạn có thể chọn lại bàn trước khi điều phối robot."
        chips={
          (clearTrayConfirm === 1 ? tray1Tables : tray2Tables).map((tbl) => ({
            label: tbl,
            accent: true,
          }))
        }
        confirmLabel="Xóa Hết Bàn"
      />

      {/* MODAL ĐỔI BÀN & CHUYỂN HƯỚNG GIAO MÓN (HIỂN THỊ TIẾN TRÌNH QUY TRÌNH REALTIME & XỬ LÝ THEO TÌNH HUỐNG) */}
      {isRerouteModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full p-5 space-y-4 text-slate-800 max-h-[92vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="border-b border-slate-100 pb-3 flex items-start justify-between">
              <div>
                <h3 className="text-sm font-black text-slate-900 font-heading flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-center">
                    <ArrowRightLeft className="w-4 h-4 text-amber-600" />
                  </div>
                  <span>Đổi Bàn &amp; Chuyển Hướng Giao Món</span>
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  {activeSequence ? (
                    <>
                      Lượt giao <strong className="font-mono text-slate-800">{activeSequence.sequenceId}</strong> • Robot <strong className="font-mono text-slate-800">{activeSequence.robotCode}</strong> ({activeSequence.robotName})
                    </>
                  ) : (
                    "Điều phối giao món tại Quầy Bếp (Chưa xuất lệnh robot)"
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsRerouteModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Robot Status Indicator Bar */}
            <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-700">
                  {activeSequence ? `Robot ${activeSequence.robotCode}:` : "Bộ điều phối:"}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-mono font-bold border ${
                    !activeSequence
                      ? "bg-slate-100 text-slate-700 border-slate-300"
                      : isRobotInTransit
                        ? "bg-blue-100 text-blue-800 border-blue-300"
                        : liveRobotStatus === "arrived"
                          ? "bg-amber-100 text-amber-800 border-amber-300"
                          : "bg-emerald-100 text-emerald-800 border-emerald-300"
                  }`}
                >
                  {!activeSequence
                    ? "Sẵn Sàng (Tại Bếp)"
                    : isRobotInTransit
                      ? "Đang di chuyển (Giao món)"
                      : liveRobotStatus === "arrived"
                        ? "Đã đến bàn (Chờ lấy món)"
                        : formatTransferStatusLabel(liveRobotStatus)}
                </span>
              </div>
            </div>

            {/* THÔNG TIN TIẾN TRÌNH: QUY TRÌNH GIAO ĐANG TỚI ĐÂU */}
            <div className="p-3 rounded-xl bg-slate-50/90 border border-slate-200 space-y-2.5 shadow-2xs">
              <div className="flex items-center justify-between text-xs">
                <span className="font-extrabold text-slate-900 flex items-center gap-1.5 font-heading">
                  <Navigation className="w-4 h-4 text-blue-600" />
                  <span>Quy Trình Giao Đang Tới Đâu:</span>
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold border ${
                    !activeSequence
                      ? "bg-slate-100 text-slate-700 border-slate-300"
                      : currentWorkflowStep === 1
                        ? "bg-emerald-100 text-emerald-800 border-emerald-300"
                        : currentWorkflowStep === 2
                          ? "bg-blue-100 text-blue-800 border-blue-300"
                          : currentWorkflowStep === 3
                            ? "bg-amber-100 text-amber-800 border-amber-300"
                            : "bg-indigo-100 text-indigo-800 border-indigo-300"
                  }`}
                >
                  {!activeSequence
                    ? "Tại Bếp (Soạn Khay)"
                    : currentWorkflowStep === 1
                      ? "Bước 1/4: Xuất Bếp"
                      : currentWorkflowStep === 2
                        ? "Bước 2/4: Đến Bàn (Đang Di Chuyển)"
                        : currentWorkflowStep === 3
                          ? "Bước 3/4: Trả Món (Tại Bàn)"
                          : "Bước 4/4: Về Bếp"}
                </span>
              </div>

              {/* 4-Step Mini Pipeline Stepper */}
              <div className="grid grid-cols-4 gap-1.5 text-center">
                {/* Step 1: Xuất Bếp */}
                <div
                  className={`p-2 rounded-xl border text-center transition-all ${
                    !activeSequence || currentWorkflowStep === 1
                      ? "bg-emerald-50 border-emerald-400 text-emerald-950 ring-2 ring-emerald-400/40 font-bold shadow-xs"
                      : currentWorkflowStep > 1
                        ? "bg-emerald-50/70 border-emerald-200 text-emerald-800"
                        : "bg-white border-slate-200 text-slate-400 opacity-60"
                  }`}
                >
                  <div className="text-[11px] uppercase font-mono font-bold">1. Xuất Bếp</div>
                  <div className="text-xs font-extrabold mt-0.5 truncate">Quầy Bếp</div>
                  <div className="text-[8.5px] font-mono mt-0.5 font-bold">
                    {!activeSequence
                      ? "Soạn khay"
                      : currentWorkflowStep === 1
                        ? "Đang nạp món"
                        : "Đã xong"}
                  </div>
                </div>

                {/* Step 2: Đến Bàn */}
                <div
                  className={`p-2 rounded-xl border text-center transition-all ${
                    activeSequence && currentWorkflowStep === 2
                      ? "bg-blue-50 border-blue-500 text-blue-950 ring-2 ring-blue-500/40 font-bold shadow-md shadow-blue-500/10"
                      : activeSequence && currentWorkflowStep > 2
                        ? "bg-emerald-50/70 border-emerald-200 text-emerald-800"
                        : "bg-white border-slate-200 text-slate-400 opacity-60"
                  }`}
                >
                  <div className="text-[11px] uppercase font-mono font-bold">2. Đến Bàn</div>
                  <div className="text-xs font-extrabold mt-0.5 truncate">Đang Giao</div>
                  <div className="text-[8.5px] font-mono mt-0.5 font-bold">
                    {activeSequence && currentWorkflowStep === 2
                      ? "Đang chạy tới bàn"
                      : activeSequence && currentWorkflowStep > 2
                        ? "Đã tới bàn"
                        : "Chưa tới"}
                  </div>
                </div>

                {/* Step 3: Trả Món */}
                <div
                  className={`p-2 rounded-xl border text-center transition-all ${
                    activeSequence && currentWorkflowStep === 3
                      ? "bg-amber-50 border-amber-500 text-amber-950 ring-2 ring-amber-500/40 font-bold shadow-md shadow-amber-500/10"
                      : activeSequence && currentWorkflowStep > 3
                        ? "bg-emerald-50/70 border-emerald-200 text-emerald-800"
                        : "bg-white border-slate-200 text-slate-400 opacity-60"
                  }`}
                >
                  <div className="text-[11px] uppercase font-mono font-bold">3. Trả Món</div>
                  <div className="text-xs font-extrabold mt-0.5 truncate">Tại Bàn</div>
                  <div className="text-[8.5px] font-mono mt-0.5 font-bold">
                    {activeSequence && currentWorkflowStep === 3
                      ? "Khách nhận món"
                      : activeSequence && currentWorkflowStep > 3
                        ? "Đã trả xong"
                        : "Chờ đến"}
                  </div>
                </div>

                {/* Step 4: Về Bếp */}
                <div
                  className={`p-2 rounded-xl border text-center transition-all ${
                    activeSequence && currentWorkflowStep === 4
                      ? "bg-indigo-50 border-indigo-500 text-indigo-950 ring-2 ring-indigo-500/40 font-bold shadow-xs"
                      : "bg-white border-slate-200 text-slate-400 opacity-60"
                  }`}
                >
                  <div className="text-[11px] uppercase font-mono font-bold">4. Về Bếp</div>
                  <div className="text-xs font-extrabold mt-0.5 truncate">Quay Về</div>
                  <div className="text-[8.5px] font-mono mt-0.5 font-bold">
                    {activeSequence && currentWorkflowStep === 4 ? "Đang quay về" : "Tự động"}
                  </div>
                </div>
              </div>

              {/* Tình Huống Cụ Thể (Situational Context & Action Guidance) */}
              <div
                className={`p-2.5 rounded-xl border text-xs leading-relaxed transition-all shadow-2xs ${
                  !activeSequence || currentWorkflowStep === 1
                    ? "bg-emerald-50/90 border-emerald-200/90 text-emerald-950"
                    : currentWorkflowStep === 2
                      ? "bg-blue-50/90 border-blue-200/90 text-blue-950"
                      : currentWorkflowStep === 3
                        ? "bg-amber-50/90 border-amber-200/90 text-amber-950"
                        : "bg-indigo-50/90 border-indigo-200/90 text-indigo-950"
                }`}
              >
                <div className="font-extrabold flex items-center gap-1.5 mb-1 text-xs">
                  {!activeSequence || currentWorkflowStep === 1 ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>Tình huống: Đổi bàn khi món còn ở Bếp (Xuất Bếp)</span>
                    </>
                  ) : currentWorkflowStep === 2 ? (
                    <>
                      <Navigation className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                      <span>Tình huống: Khách đổi chỗ khi Robot đang trên đường đi</span>
                    </>
                  ) : currentWorkflowStep === 3 ? (
                    <>
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                      <span>Tình huống: Robot đã tới bàn cũ nhưng khách đã sang bàn mới (Trả Món)</span>
                    </>
                  ) : (
                    <>
                      <RotateCcw className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                      <span>Tình huống: Robot đang trên đường quay về Bếp</span>
                    </>
                  )}
                </div>
                <p className="text-xs text-slate-700 leading-snug">
                  {!activeSequence
                    ? "Robot chưa phát lệnh xuất bến. Thao tác đổi bàn sẽ cập nhật ngay bàn đích mới trên khay soạn của bộ điều phối."
                    : currentWorkflowStep === 1
                      ? `Món ăn đang ở quầy bếp. Đổi bàn lúc này sẽ cập nhật ngay bàn đích xuất phát cho Khay ${rerouteLegIndex + 1}, robot sẽ xuất bến đi thẳng tới bàn mới.`
                      : currentWorkflowStep === 2
                        ? `Robot đang chạy tới ${activeSequence.legs[rerouteLegIndex]?.tableNo || "Bàn cũ"}. Hệ thống sẽ gửi lệnh chuyển hướng lập tức để AMR đổi lộ trình trong thời gian thực sang bàn mới mà không cần quay về bếp.`
                        : currentWorkflowStep === 3
                          ? `Robot đã dừng tại ${activeSequence.legs[rerouteLegIndex]?.tableNo || "Bàn cũ"}. Bạn có thể chọn bàn mới để robot di chuyển tiếp, hoặc nhân viên tại sảnh hỗ trợ chuyển món từ khay tới bàn của khách.`
                          : "Robot đã hoàn tất trả món và đang trở về trạm bếp. Chọn bàn mới nếu cần điều hướng robot phục vụ tiếp."}
                </p>
              </div>
            </div>

            <div className="space-y-3.5">
              {/* Tray Selector */}
              {activeSequence && activeSequence.legs.length > 1 ? (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Chọn Khay Cần Đổi Bàn:
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {activeSequence.legs.map((leg, idx) => {
                      const isLegDone = leg.status === "completed";
                      const isSelected = rerouteLegIndex === idx;
                      return (
                        <button
                          key={idx}
                          type="button"
                          disabled={isLegDone}
                          onClick={() => {
                            setRerouteLegIndex(idx);
                            const other = activeSequence.legs.find((_, i) => i !== idx)?.tableNo;
                            const avail = tables.find(
                              (t) =>
                                t.name !== leg.tableNo &&
                                t.name !== other &&
                                t.status !== "occupied" &&
                                t.status !== "serving" &&
                                t.status !== "served" &&
                                t.status !== "waiting",
                            );
                            setRerouteNewTable(avail?.name || "");
                          }}
                          className={`p-2.5 rounded-xl border text-left transition-all ${
                            isSelected
                              ? "border-blue-600 bg-blue-50/80 ring-2 ring-blue-500/20 shadow-xs"
                              : isLegDone
                                ? "border-slate-200 bg-slate-100 opacity-60 cursor-not-allowed"
                                : "border-slate-200 bg-white hover:border-slate-300 cursor-pointer"
                          }`}
                        >
                          <div className="flex items-center justify-between text-xs font-mono font-bold">
                            <span className={isSelected ? "text-blue-700" : "text-slate-500"}>
                              Khay {leg.cargoLevel} (Tầng {leg.cargoLevel})
                            </span>
                            {isLegDone && <span className="text-emerald-600">Đã xong</span>}
                          </div>
                          <div className="text-xs font-black text-slate-900 mt-0.5">
                            Bàn: {leg.tableNo}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : !activeSequence ? (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Chọn Khay Cần Đổi Bàn:
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setRerouteLegIndex(0);
                        const avail = tables.find(
                          (t) =>
                            !tray1Tables.includes(t.name) &&
                            !tray2Tables.includes(t.name) &&
                            t.status !== "occupied" &&
                            t.status !== "serving" &&
                            t.status !== "served" &&
                            t.status !== "waiting" &&
                            Boolean(t.stationId || t.stationName),
                        );
                        setRerouteNewTable(avail?.name || "");
                      }}
                      className={`p-2.5 rounded-xl border text-left transition-all ${
                        rerouteLegIndex === 0
                          ? "border-blue-600 bg-blue-50/80 ring-2 ring-blue-500/20 shadow-xs"
                          : "border-slate-200 bg-white hover:border-slate-300 cursor-pointer"
                      }`}
                    >
                      <div className="text-xs font-mono font-bold text-blue-700">
                        Khay 1 (Tầng Dưới)
                      </div>
                      <div className="text-xs font-black text-slate-900 mt-0.5">
                        {tray1Table || "Chưa chọn bàn"}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRerouteLegIndex(1);
                        const avail = tables.find(
                          (t) =>
                            !tray2Tables.includes(t.name) &&
                            !tray1Tables.includes(t.name) &&
                            t.status !== "occupied" &&
                            t.status !== "serving" &&
                            t.status !== "served" &&
                            t.status !== "waiting" &&
                            Boolean(t.stationId || t.stationName),
                        );
                        setRerouteNewTable(avail?.name || "");
                      }}
                      className={`p-2.5 rounded-xl border text-left transition-all ${
                        rerouteLegIndex === 1
                          ? "border-blue-600 bg-blue-50/80 ring-2 ring-blue-500/20 shadow-xs"
                          : "border-slate-200 bg-white hover:border-slate-300 cursor-pointer"
                      }`}
                    >
                      <div className="text-xs font-mono font-bold text-blue-700">
                        Khay 2 (Tầng Trên)
                      </div>
                      <div className="text-xs font-black text-slate-900 mt-0.5">
                        {tray2Table || "Chưa chọn bàn"}
                      </div>
                    </button>
                  </div>
                </div>
              ) : null}

              {/* From-To Visual Indicator */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs shadow-2xs">
                <div>
                  <div className="text-[11px] font-mono text-slate-500 font-semibold uppercase">
                    Khay {rerouteLegIndex + 1} Hiện Tại
                  </div>
                  <div className="font-extrabold text-slate-900 text-xs mt-0.5">
                    {activeSequence
                      ? activeSequence.legs[rerouteLegIndex]?.tableNo
                      : rerouteLegIndex === 0
                        ? tray1Table || "Chưa chọn"
                        : tray2Table || "Chưa chọn"}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-100/90 border border-amber-200 text-amber-900 font-mono text-[11px] font-bold">
                  <span>Đổi Sang</span>
                  <ArrowRight className="w-3.5 h-3.5 text-amber-700" />
                </div>
                <div className="text-right">
                  <div className="text-[11px] font-mono text-blue-600 font-semibold uppercase">
                    Đích Đến Mới
                  </div>
                  <div className="font-extrabold text-blue-700 text-xs mt-0.5">
                    {rerouteNewTable || "Chưa chọn"}
                  </div>
                </div>
              </div>

              {/* Target Table Dropdown - Filtered Valid Tables */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Chọn bàn đích mới (đang trống):
                </label>
                <select
                  value={rerouteNewTable}
                  onChange={(e) => setRerouteNewTable(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 shadow-2xs cursor-pointer"
                >
                  <option value="">-- Chọn bàn đích chuyển hướng --</option>
                  {tables
                    .filter((t) => {
                      const excluded = activeSequence
                        ? activeSequence.legs.map((l) => l.tableNo)
                        : [...tray1Tables, ...tray2Tables];
                      return (
                        !excluded.includes(t.name) &&
                        t.status !== "occupied" &&
                        t.status !== "serving" &&
                        t.status !== "served" &&
                        t.status !== "waiting" &&
                        Boolean(t.stationId || t.stationName)
                      );
                    })
                    .map((t) => (
                      <option key={t.id} value={t.name}>
                        {t.name} ({t.zone || "Khu Bàn Ăn"}) {t.stationName ? `• Trạm: ${t.stationName}` : ""}
                      </option>
                    ))}
                </select>
                <span className="text-xs text-slate-500 mt-1 block">
                  * Hệ thống chỉ hiển thị bàn trống/sẵn sàng, loại trừ bàn hiện tại và bàn đang có khách dùng bữa.
                </span>
              </div>

              {/* Reason Input */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Lý do chuyển bàn (Tùy chọn):
                </label>
                <input
                  type="text"
                  value={rerouteReason}
                  onChange={(e) => setRerouteReason(e.target.value)}
                  placeholder="Ví dụ: Khách đổi sang bàn phòng lạnh, chuyển chỗ..."
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 shadow-2xs"
                />
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                disabled={isSubmittingReroute}
                onClick={() => setIsRerouteModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 border border-slate-200 transition-all cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={isSubmittingReroute || !rerouteNewTable}
                onClick={handleConfirmReroute}
                className={`px-4 py-2 rounded-xl text-xs font-extrabold text-white shadow-md transition-all flex items-center gap-1.5 ${
                  !isSubmittingReroute && rerouteNewTable
                    ? "bg-blue-600 hover:bg-blue-700 active:scale-95 shadow-blue-500/15 cursor-pointer"
                    : "bg-slate-400 cursor-not-allowed opacity-60"
                }`}
              >
                <ArrowRightLeft className="w-3.5 h-3.5" />
                <span>
                  {isSubmittingReroute
                    ? "Đang Xử Lý Đổi Bàn..."
                    : !activeSequence
                      ? "Xác Nhận Đổi Bàn (Khay Bếp)"
                      : currentWorkflowStep === 2
                        ? "Xác Nhận Đổi Bàn Giao Món"
                        : "Xác Nhận Đổi Bàn"}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
      {/* MODAL 1: TẠO BÀN ĂN MỚI */}
      {isCreateTableModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full p-5 space-y-4 text-slate-800">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 font-heading flex items-center gap-1.5">
                  <Plus className="w-4 h-4 text-blue-600" />
                  <span>Thêm Bàn Ăn Mới</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Tạo thủ công bàn ăn và liên kết trạm dừng Robot AMR.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsCreateTableModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateTable} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Mã / Số Bàn <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={newTableNo}
                  onChange={(e) => setNewTableNo(e.target.value)}
                  placeholder="Ví dụ: T01, B12..."
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tên Hiển Thị
                </label>
                <input
                  type="text"
                  value={newTableName}
                  onChange={(e) => setNewTableName(e.target.value)}
                  placeholder="Ví dụ: Bàn 01 - Khu Ban Công"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Số Chỗ Ngồi (Sức Chứa)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={30}
                    value={newTableCapacity}
                    onChange={(e) =>
                      setNewTableCapacity(parseInt(e.target.value, 10) || 4)
                    }
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Khu Vực
                  </label>
                  <input
                    type="text"
                    value={newTableZone}
                    onChange={(e) => setNewTableZone(e.target.value)}
                    placeholder="Ví dụ: Khu Trong Nhà"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Gán Trạm Dừng Robot (Tùy chọn)
                </label>
                <select
                  value={newTableStationId}
                  onChange={(e) => setNewTableStationId(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 cursor-pointer"
                >
                  <option value="">-- Chưa gán trạm --</option>
                  {stations.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.stationType || "Bàn"})
                    </option>
                  ))}
                </select>
                <span className="text-xs text-slate-500 mt-1 block">
                  * Nếu bàn nằm ở vị trí robot không tới được, có thể gán trạm gần nhất tại đây hoặc dùng tính năng &quot;Gán Trạm Dừng Robot&quot;.
                </span>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsCreateTableModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 border border-slate-200 cursor-pointer transition-colors"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingCreateTable || !newTableNo.trim()}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 shadow-md shadow-blue-500/10 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed transition-all"
                >
                  {isSubmittingCreateTable ? "Đang Tạo..." : "Tạo Bàn Ăn"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: IMPORT TABLES CSV / EXCEL */}
      {isImportCsvModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full p-5 space-y-4 text-slate-800">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 font-heading flex items-center gap-1.5">
                  <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                  <span>Nhập Bàn Ăn Hàng Loạt (Excel / CSV)</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Khởi tạo nhanh danh sách bàn ăn và liên kết trạm dừng từ tệp
                  mẫu.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsImportCsvModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {/* Mode Selector Tabs */}
            <div className="flex items-center justify-between">
              <div className="flex gap-1 p-1 bg-slate-100 rounded-xl">
                <button
                  type="button"
                  onClick={() => setImportCsvMode("upload")}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                    importCsvMode === "upload"
                      ? "bg-white text-blue-700 shadow-2xs"
                      : "text-slate-600"
                  }`}
                >
                  Tải Lên File (.csv)
                </button>
                <button
                  type="button"
                  onClick={() => setImportCsvMode("text")}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                    importCsvMode === "text"
                      ? "bg-white text-blue-700 shadow-2xs"
                      : "text-slate-600"
                  }`}
                >
                  Dán Nội Dung CSV
                </button>
              </div>
              <button
                type="button"
                onClick={handleDownloadSampleCsv}
                className="flex items-center gap-1 text-xs font-bold text-blue-600 hover:text-blue-800 hover:underline"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Tải file mẫu CSV</span>
              </button>
            </div>
            {/* Tab 1: Upload File */}
            {importCsvMode === "upload" ? (
              <div className="space-y-2">
                <label className="border-2 border-dashed border-slate-300 hover:border-blue-500 rounded-xl p-6 flex flex-col items-center justify-center gap-2 cursor-pointer transition-all bg-slate-50/50 hover:bg-blue-50/20">
                  <Upload className="w-6 h-6 text-slate-400" />
                  <span className="text-xs font-semibold text-slate-700">
                    {importCsvFile
                      ? importCsvFile.name
                      : "Chọn hoặc kéo thả file CSV vào đây"}
                  </span>
                  <span className="text-xs text-slate-400">
                    Định dạng file: .csv (phân cách phẩy hoặc chấm phẩy)
                  </span>
                  <input
                    type="file"
                    accept=".csv,text/csv"
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        setImportCsvFile(e.target.files[0]);
                      }
                    }}
                  />
                </label>
              </div>
            ) : (
              /* Tab 2: Text Input */
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">
                  Nội dung CSV (Header: TableNo,TableName,Capacity,StationName)
                </label>
                <textarea
                  rows={5}
                  value={importCsvContent}
                  onChange={(e) => setImportCsvContent(e.target.value)}
                  placeholder={"TableNo,TableName,Capacity,StationName\nT01,Bàn 01,4,ST_TABLE_01"}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 font-mono text-xs text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>
            )}
            {/* Import Result Stats */}
            {importResult && (
              <div
                className={`p-3 rounded-xl border text-xs space-y-1 ${
                  importResult.success
                    ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                    : "bg-rose-50 border-rose-200 text-rose-900"
                }`}
              >
                <div className="font-bold flex items-center justify-between">
                  <span>Kết quả xử lý:</span>
                  <span>
                    Tạo: {importResult.totalCreated} • Bỏ qua:{" "}
                    {importResult.totalSkipped}
                  </span>
                </div>
                {importResult.messages && importResult.messages.length > 0 && (
                  <div className="max-h-24 overflow-y-auto text-xs font-mono space-y-0.5 pt-1 border-t border-emerald-200/60">
                    {importResult.messages.slice(0, 6).map((msg, idx) => (
                      <div key={idx}>• {msg}</div>
                    ))}
                    {importResult.messages.length > 6 && (
                      <div>
                        ... và {importResult.messages.length - 6} thông báo
                        khác.
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsImportCsvModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 border border-slate-200 cursor-pointer"
              >
                Đóng
              </button>
              <button
                type="button"
                disabled={
                  isSubmittingImportCsv ||
                  (importCsvMode === "upload" && !importCsvFile) ||
                  (importCsvMode === "text" && !importCsvContent.trim())
                }
                onClick={handleImportCsv}
                className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 shadow-md shadow-emerald-500/10 cursor-pointer"
              >
                {isSubmittingImportCsv ? "Đang Nhập..." : "Bắt Đầu Nhập Bàn"}
              </button>
            </div>
          </div>
        </div>
      )}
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

      {/* MODAL: CHI TIẾT TIẾN TRÌNH NHIỆM VỤ ROBOT (4 BƯỚC PHỤC VỤ TỰ ĐỘNG) */}
      {selectedTaskDetail && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-2xl w-full p-5 space-y-4 text-slate-800 max-h-[92vh] overflow-y-auto animate-in zoom-in-95">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600">
                  <Navigation className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900 font-heading flex items-center gap-2">
                    <span title={selectedTaskDetail.taskId}>
                      Tiến Trình Nhiệm Vụ #{formatShortTaskCode(selectedTaskDetail.taskId)}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-xs font-mono font-bold ${
                        selectedTaskDetail.trayLevel === 1
                          ? "bg-blue-600 text-white"
                          : "bg-indigo-600 text-white"
                      }`}
                    >
                      Khay {selectedTaskDetail.trayLevel}
                    </span>
                  </h3>
                  <p className="text-xs text-slate-500 font-sans mt-0.5">
                    Theo dõi quy trình phục vụ tự động và chuyển hướng điều phối trực tiếp
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTaskDetail(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Quick Information Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-xs text-slate-400 block font-semibold">Robot AMR:</span>
                <span className="font-extrabold text-slate-900 text-xs">{selectedTaskDetail.robotCode}</span>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-xs text-slate-400 block font-semibold">Bàn Đích Đến:</span>
                <span className="font-extrabold text-blue-700 text-xs">{selectedTaskDetail.tableNo}</span>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-xs text-slate-400 block font-semibold">Trạm Robot:</span>
                <span className="font-mono font-bold text-purple-700 text-xs">
                  {selectedTaskDetail.stationName || "Chưa gán trạm"}
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-xs text-slate-400 block font-semibold">Thời Gian Xuất:</span>
                <span className="font-mono text-slate-700 text-xs">{selectedTaskDetail.time || "Vừa xong"}</span>
              </div>
            </div>

            {/* 4-Step Interactive Pipeline */}
            <div className="p-4 rounded-2xl bg-gradient-to-b from-blue-50/70 via-slate-50/60 to-white border border-blue-200 space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-blue-100">
                <span className="font-bold text-blue-950 text-xs flex items-center gap-1.5 font-heading">
                  <Navigation className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  <span>Quy Trình Phục Vụ Tự Động</span>
                </span>
                <span className="text-[11px] font-mono font-bold bg-white text-blue-700 px-2.5 py-0.5 rounded-full border border-blue-200 flex items-center gap-1.5 shadow-2xs">
                  {selectedTaskDetail.isLive && (
                    <span className="inline-flex rounded-full h-2 w-2 bg-blue-600" />
                  )}
                  <span>
                    {selectedTaskDetail.workflowStep === 1
                      ? "Bước 1/4 • Nạp Món Tại Bếp"
                      : selectedTaskDetail.workflowStep === 2
                        ? `Bước 2/4 • Đang Đến ${selectedTaskDetail.tableNo}`
                        : selectedTaskDetail.workflowStep === 3
                          ? `Bước 3/4 • Trả Món Tại ${selectedTaskDetail.tableNo}`
                          : "Bước 4/4 • Tự Động Về Bếp"}
                  </span>
                </span>
              </div>

              {/* 4 Steps Visual Cards Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-xs font-mono">
                {/* STEP 1: XUẤT BẾP */}
                {(() => {
                  const isActive = selectedTaskDetail.workflowStep === 1;
                  const isDone = selectedTaskDetail.workflowStep > 1;
                  return (
                    <div
                      className={`relative p-2.5 rounded-xl border transition-all flex flex-col justify-between overflow-hidden ${
                        isActive
                          ? "bg-blue-50/90 border-blue-500 text-blue-950 shadow-md ring-2 ring-blue-400/50"
                          : isDone
                            ? "bg-emerald-50/80 border-emerald-300 text-emerald-950 shadow-2xs"
                            : "bg-white/80 border-slate-200 text-slate-500 opacity-75"
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-center gap-1 mb-1">
                          {isActive ? (
                            <span className="inline-flex rounded-full h-2 w-2 bg-blue-600" />
                          ) : isDone ? (
                            <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
                          ) : (
                            <Clock className="w-2.5 h-2.5 text-slate-400 shrink-0" />
                          )}
                          <span
                            className={`text-[11px] font-black uppercase tracking-wider ${
                              isActive ? "text-blue-700" : isDone ? "text-emerald-700 font-bold" : "text-slate-400"
                            }`}
                          >
                            {isActive ? "Đang Ở Bếp" : isDone ? "Đã Xong" : "Chờ"}
                          </span>
                        </div>
                        <div className="font-black text-xs text-slate-900">1. Xuất Bếp</div>
                      </div>
                      <div className="mt-1.5 pt-1 border-t border-slate-200/50 text-xs font-sans text-slate-500">
                        {isDone ? "Đã nạp món" : "Nạp khay tại quầy"}
                      </div>
                    </div>
                  );
                })()}

                {/* STEP 2: ĐẾN BÀN */}
                {(() => {
                  const isActive = selectedTaskDetail.workflowStep === 2;
                  const isDone = selectedTaskDetail.workflowStep > 2;
                  return (
                    <div
                      className={`relative p-2.5 rounded-xl border transition-all flex flex-col justify-between overflow-hidden ${
                        isActive
                          ? "bg-blue-50/90 border-blue-600 text-blue-950 shadow-md ring-2 ring-blue-500/60"
                          : isDone
                            ? "bg-emerald-50/80 border-emerald-300 text-emerald-950 shadow-2xs"
                            : "bg-white/80 border-slate-200 text-slate-500 opacity-75"
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-center gap-1 mb-1">
                          {isActive ? (
                            <span className="inline-flex rounded-full h-2 w-2 bg-blue-600" />
                          ) : isDone ? (
                            <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
                          ) : (
                            <Clock className="w-2.5 h-2.5 text-slate-400 shrink-0" />
                          )}
                          <span
                            className={`text-[11px] font-black uppercase tracking-wider ${
                              isActive ? "text-blue-700" : isDone ? "text-emerald-700 font-bold" : "text-slate-400"
                            }`}
                          >
                            {isActive ? "Đang Chạy" : isDone ? "Đã Xong" : "Chờ"}
                          </span>
                        </div>
                        <div className="font-black text-xs text-slate-900">2. Đến Bàn</div>
                      </div>
                      <div className="mt-1.5 pt-1 border-t border-slate-200/50 text-xs font-sans text-slate-500 truncate">
                        {isActive
                          ? `Đang tới ${selectedTaskDetail.tableNo}...`
                          : isDone
                            ? `Đã đến ${selectedTaskDetail.tableNo}`
                            : "Di chuyển tự động"}
                      </div>
                    </div>
                  );
                })()}

                {/* STEP 3: TRẢ MÓN */}
                {(() => {
                  const isActive = selectedTaskDetail.workflowStep === 3;
                  const isDone = selectedTaskDetail.workflowStep > 3;
                  return (
                    <div
                      className={`relative p-2.5 rounded-xl border transition-all flex flex-col justify-between overflow-hidden ${
                        isActive
                          ? "bg-amber-50/90 border-amber-500 text-amber-950 shadow-md ring-2 ring-amber-400/60"
                          : isDone
                            ? "bg-emerald-50/80 border-emerald-300 text-emerald-950 shadow-2xs"
                            : "bg-white/80 border-slate-200 text-slate-500 opacity-75"
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-center gap-1 mb-1">
                          {isActive ? (
                            <span className="inline-flex rounded-full h-2 w-2 bg-amber-600" />
                          ) : isDone ? (
                            <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
                          ) : (
                            <Clock className="w-2.5 h-2.5 text-slate-400 shrink-0" />
                          )}
                          <span
                            className={`text-[11px] font-black uppercase tracking-wider ${
                              isActive ? "text-amber-800" : isDone ? "text-emerald-700 font-bold" : "text-slate-400"
                            }`}
                          >
                            {isActive ? "Đang Trả Món" : isDone ? "Đã Xong" : "Chờ"}
                          </span>
                        </div>
                        <div className="font-black text-xs text-slate-900">3. Trả Món</div>
                      </div>
                      <div className="mt-1.5 pt-1 border-t border-slate-200/50 text-xs font-sans text-slate-500 truncate">
                        {isActive ? "Chờ khách nhận món" : isDone ? "Khách đã lấy món" : "Nhận món tại bàn"}
                      </div>
                    </div>
                  );
                })()}

                {/* STEP 4: VỀ BẾP */}
                {(() => {
                  const isActive = selectedTaskDetail.workflowStep === 4 && !selectedTaskDetail.status.includes("Hoàn tất");
                  const isDone = selectedTaskDetail.workflowStep === 4 && selectedTaskDetail.status.includes("Hoàn tất");
                  return (
                    <div
                      className={`relative p-2.5 rounded-xl border transition-all flex flex-col justify-between overflow-hidden ${
                        isActive
                          ? "bg-teal-50/90 border-teal-500 text-teal-950 shadow-md ring-2 ring-teal-400/60"
                          : isDone
                            ? "bg-emerald-50/80 border-emerald-300 text-emerald-950 shadow-2xs"
                            : "bg-white/80 border-slate-200 text-slate-500 opacity-75"
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-center gap-1 mb-1">
                          {isActive ? (
                            <span className="inline-flex rounded-full h-2 w-2 bg-teal-600" />
                          ) : isDone ? (
                            <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
                          ) : (
                            <Clock className="w-2.5 h-2.5 text-slate-400 shrink-0" />
                          )}
                          <span
                            className={`text-[11px] font-black uppercase tracking-wider ${
                              isActive ? "text-teal-800" : isDone ? "text-emerald-700 font-bold" : "text-slate-400"
                            }`}
                          >
                            {isActive ? "Đang Về" : isDone ? "Hoàn Tất" : "Chờ"}
                          </span>
                        </div>
                        <div className="font-black text-xs text-slate-900">4. Về Bếp</div>
                      </div>
                      <div className="mt-1.5 pt-1 border-t border-slate-200/50 text-xs font-sans text-slate-500 truncate">
                        {isDone ? "Đã về bến an toàn" : "Quay về quầy bếp"}
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>

            {/* LIVE TRANSFER AUDIT RECORDS */}
            {modalTaskAudit && (
              <div className="p-3.5 rounded-2xl bg-slate-900 text-slate-100 border border-slate-700 space-y-2.5 text-xs font-mono">
                <div className="flex items-center justify-between pb-2 border-b border-slate-700">
                  <span className="font-bold text-cyan-300 tracking-wide flex items-center gap-1.5">
                    <Cpu className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Tiến Trình &amp; Nhật Ký Chuyến Giao</span>
                  </span>
                  <span className="text-xs bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded border border-emerald-400/30 font-bold">
                    Yêu cầu giao: {formatTransferStatusLabel(modalTaskAudit.request.status)}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {/* 1. Transfer Status History */}
                  <div className="p-2.5 rounded-xl bg-slate-800/80 border border-slate-700 space-y-1">
                    <div className="text-xs font-bold text-emerald-300">
                      1. Lịch sử trạng thái ({modalTaskAudit.statusHistory.length} mốc)
                    </div>
                    <div className="space-y-0.5 max-h-24 overflow-y-auto text-xs text-slate-300">
                      {modalTaskAudit.statusHistory.map((st) => (
                        <div key={st.id} className="truncate">
                          • {formatTransferStatusLabel(st.previousStatus)} -&gt; <strong className="text-white">{formatTransferStatusLabel(st.newStatus)}</strong>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* 2. Transfer Command + Command Status + Log Command */}
                  <div className="p-2.5 rounded-xl bg-slate-800/80 border border-slate-700 space-y-1">
                    <div className="text-xs font-bold text-cyan-300">
                      2. Lệnh điều phối AMR ({modalTaskAudit.commands.length} lệnh)
                    </div>
                    <div className="space-y-0.5 text-xs text-slate-300">
                      {modalTaskAudit.commands.length > 0 ? (
                        modalTaskAudit.commands.slice(0, 2).map((cmd) => (
                          <div key={cmd.id} className="truncate">
                            • {formatCommandTypeLabel(cmd.commandType)} • <strong className="text-white">{formatCommandStatusLabel(cmd.status)}</strong>
                          </div>
                        ))
                      ) : (
                        <div className="text-slate-400">Chưa có lệnh</div>
                      )}
                      {modalCmdStatuses.length > 0 && (
                        <div className="text-slate-400 truncate">
                          Trạng thái: {modalCmdStatuses.map((cs) => formatCommandStatusLabel(cs.newStatus)).join(" -> ")}
                        </div>
                      )}
                      {modalCmdLog && (
                        <div className="text-emerald-300 truncate">
                          Kết quả: {formatExecutionResultLabel(modalCmdLog.executionResult)}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* 3. Transfer Responses */}
                  <div className="p-2.5 rounded-xl bg-slate-800/80 border border-slate-700 space-y-1">
                    <div className="text-xs font-bold text-amber-300">
                      3. Phản hồi từ Robot ({modalTaskAudit.responses.length} lượt)
                    </div>
                    <div className="space-y-0.5 max-h-20 overflow-y-auto text-xs text-slate-300">
                      {modalTaskAudit.responses.slice(0, 3).map((r) => (
                        <div key={r.id} className="truncate">
                          • <strong className="text-white">{formatTransferStatusLabel(r.status)}</strong>{" "}
                          {r.currentX != null ? `(${r.currentX},${r.currentY})` : ""}{" "}
                          {r.batteryAtResponse != null ? `• Pin ${r.batteryAtResponse}%` : ""}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* 4. Log Transfer */}
                  <div className="p-2.5 rounded-xl bg-slate-800/80 border border-slate-700 space-y-1">
                    <div className="text-xs font-bold text-indigo-300">
                      4. Nhật ký hành trình
                    </div>
                    {modalTaskAudit.transferLog ? (
                      <div className="space-y-0.5 text-xs text-slate-300">
                        <div>
                          • Kết quả: <strong className="text-white">{formatTransferStatusLabel(modalTaskAudit.transferLog.statusResult)}</strong>
                        </div>
                        <div className="truncate">
                          • Bắt đầu: {new Date(modalTaskAudit.transferLog.startedAt).toLocaleTimeString("vi-VN")}
                        </div>
                        {modalTaskAudit.transferLog.finishedAt && (
                          <div className="truncate text-emerald-300">
                            • Kết thúc: {new Date(modalTaskAudit.transferLog.finishedAt).toLocaleTimeString("vi-VN")}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="text-slate-400 text-xs">Chưa có nhật ký hành trình</div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Quick Actions Footer inside Detail Modal */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const task = selectedTaskDetail;
                    setSelectedTaskDetail(null);
                    handleOpenWorkflowRerouteModal(task.legIndex);
                  }}
                  className="px-3 py-2 rounded-xl text-xs font-bold bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs"
                >
                  <ArrowRightLeft className="w-3.5 h-3.5 text-amber-600" />
                  <span>Đổi Bàn Nhiệm Vụ Này</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const task = selectedTaskDetail;
                    setSelectedTaskDetail(null);
                    handleOpenTaskAssignStation(task.tableNo);
                  }}
                  className="px-3 py-2 rounded-xl text-xs font-bold bg-purple-50 hover:bg-purple-100 text-purple-800 border border-purple-300 transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs"
                >
                  <MapPin className="w-3.5 h-3.5 text-purple-600" />
                  <span>Đổi Trạm Giao</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                {selectedTaskDetail.workflowStep === 3 && activeSequence && (
                  <button
                    type="button"
                    disabled={isConfirmingTable}
                    onClick={() => {
                      setSelectedTaskDetail(null);
                      handleConfirmNextTable(false);
                    }}
                    className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 transition-all cursor-pointer shadow-md flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-4 h-4 text-white" />
                    <span>Xác Nhận Đã Nhận Món</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedTaskDetail(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 border border-slate-200 cursor-pointer"
                >
                  Đóng
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
