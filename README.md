# VORA Central System — FrontEnd (`Smart-Warehouse-System-CentralSystem-FrontEnd`)

Web portal vận hành trung tâm và trạm Edge tại nhà hàng cho nền tảng **VORA (Virtual Operations for Restaurant Assistance)**, phục vụ **Kitchen Staff** (`/staff`), **Technician** (`/technical`, `/robot-monitor`) và **SuperAdmin**.

## Key Features & Routes

- **Staff KDS (`/staff`)**:
  - **Multi-Tray Dispatch (`WF-02`)**: Điều phối robot AMR 2 khay (Khay 1 tầng dưới, Khay 2 tầng trên), tự động đề xuất hoặc chọn thủ công AMR, tạm dừng tránh vật cản (`pause`/`resume`), hoãn chặng (`defer-stop`) và hủy lệnh khẩn cấp.
  - **Dynamic Table Transfer & Safety Guard (`WF-03`, `F-07`, `ETM-14`)**: Đổi bàn giữa chặng (`< 1.5s`), xử lý xung đột khi robot đã cập bàn cũ (`ETM-14` Arrived Motor Lock — chọn chạy chặng 2 hoặc bàn giao thủ công).
  - **Real-Time 2D SLAM Spatial Tracking (`WF-03`, `F-08`)**: Theo dõi vị trí `(X, Y, Yaw)` của AMR qua SignalR (`<= 500ms P95`) trên bản đồ mặt bằng 2D và chế độ thẻ bàn.
  - **Drop-off Station Assignment & Last-Mile Handover (`WF-03`, `F-09`)**: Gán trạm dừng robot gần nhất cho bàn trong lối hẹp, cảnh báo âm thanh/hiển thị khi AMR tới trạm và xác nhận bàn giao chặng cuối.
  - **Table & Order Operations**: Tạo bàn mới, nhập danh sách bàn qua CSV/Excel, theo dõi hàng đợi nhiệm vụ và lịch sử kiểm toán lệnh (`TransferAudit`).
- **Technical Operations Console (`/technical`, `/robot-monitor`)**:
  - Giám sát đội xe AMR, pin, cảnh báo và biểu đồ hiệu suất vận hành.
  - Quản lý bản đồ SLAM & trạm dừng (`MapStationManager`).
  - Cấu hình tham số vận hành & an toàn AMR, chế độ bảo trì LOTO có mã PIN.
  - Quản lý nhật ký robot tại trạm Edge (`EdgeRobotLogsPanel`) và đồng bộ SQLite cục bộ (`LocalSqliteSyncCard`).
- **Authentication & Security Guards (`/login`, `/forgot-password`, `/reset-password`, `/unauthorized`)**:
  - Xác thực JWT + refresh token, cô lập multi-tenant (`ETM-02`), phân quyền RBAC (`ProtectedRoute`) và chặn phiên thời gian thực (`BanRealtimeGuard`).

## Tech Stack

- **React 19** + **TypeScript 6** + **Vite 8**
- **Tailwind CSS 3.4** + **Lucide React**
- **React Router 7** (`React.lazy` route code-splitting)
- **Zustand 5** (realtime robot telemetry store) + **TanStack React Query 5**
- **Axios** + **@microsoft/signalr 10** + **sql.js** (SQLite WASM local edge cache)
- **Vitest 4** + **React Testing Library** + **ESLint 10**

## Clean Architecture (`src/` Structure)

Codebase áp dụng **Clean Architecture 4 tầng** với **Dependency Rule hướng vào trong** (`presentation` / `infrastructure` / `application` → `domain`):

```text
src/
├── domain/                  # Layer 1: Pure TypeScript (0 phụ thuộc React/Axios/SignalR/SQLite)
│   ├── entities/            # Auth, Robot, Table, KDS, TransferAudit, Tenant, EdgeLog, File
│   ├── ports/               # Gateway interfaces (IAuthGateway, IRobotGateway, IPortalGateway, ...)
│   └── services/            # Pure domain policies & math (robotStatusPolicy, tableDomainService,
│                            # transferFormattingService, spatialCoordinateService, tenantSubdomainPolicy)
├── infrastructure/          # Layer 2: External adapters (depends only on domain & shared)
│   ├── api/                 # authApi, robotApi, robotMonitorApi, edgeRobotLogsApi, portal/*
│   ├── audio/               # arrivalChimePlayer (Web Audio API)
│   ├── http/                # apiClient (Axios + JWT/Edge interceptors), queryClient
│   ├── persistence/         # sqliteService (sql.js), edgeSyncService
│   ├── realtime/            # signalrService
│   └── index.ts             # Infrastructure barrel
├── application/             # Layer 3: Use-case controllers, Zustand stores & session contexts
│   ├── auth/                # AuthContext, useBanRealtimeGuard
│   ├── kds/                 # useStaffKdsController, useArrivalChime
│   ├── robot/               # robotStore (SignalR fleet hub state)
│   └── technical/           # useAdminTechnicalController
├── presentation/            # Layer 4: UI components & feature pages (thin composition shells)
│   ├── components/          # auth/ProtectedRoute, common/*, map/SlamFloorMapViewer
│   ├── features/
│   │   ├── auth/pages/      # LoginPage, RegisterPage, ForgotPasswordPage, ResetPasswordPage
│   │   ├── kds/             # StaffKdsPage + 16 modular KDS sections & modals
│   │   └── technical/       # AdminTechnicalPage, RobotMonitorPage + tabs, panels & modals
│   └── pages/index.ts
├── shared/                  # Cross-cutting generic hooks & pure technical utils
│   ├── hooks/               # usePagination, useCursorPagination, useDebounce, useVisibilityPolling
│   └── utils/               # crypto, prefetch, textUtils
├── __tests__/               # App & main composition tests
├── App.tsx                  # Composition Root (Router + Providers)
└── main.tsx                 # Application entrypoint
```

### Dependency Rules
- `src/domain/` **không** import từ `application`, `infrastructure`, `presentation`, `react`, `axios`, `@microsoft/signalr`, hay `sql.js`.
- `src/infrastructure/` chỉ phụ thuộc `domain` và `shared`.
- `src/application/` chỉ phụ thuộc `domain`, `infrastructure`, và `shared` (không import `presentation`).
- `src/presentation/` chịu trách nhiệm hiển thị UI và ủy quyền điều phối state/use-case cho các controller hooks trong `src/application/`.

## Getting Started

### Prerequisites
- Node.js 20+
- npm

### Installation & Local Run
1. Cài đặt dependencies:
   ```bash
   npm install
   ```
2. Cấu hình file `.env`:
   ```env
   VITE_API_BASE_URL=http://localhost:5000/api
   ```
3. Khởi chạy dev server:
   ```bash
   npm run dev
   ```
4. Truy cập `http://localhost:5173`.

## Available Scripts & Verification Gates

- `npm run dev` — Khởi chạy Vite dev server (mặc định cổng `5173`)
- `npm run lint` — Kiểm tra mã nguồn với ESLint
- `npx tsc --noEmit` — Kiểm tra kiểu TypeScript toàn dự án
- `npm run test` — Chạy toàn bộ **20 test suites (`171` unit & integration tests)** bằng Vitest
- `npm run build` — Kiểm tra `tsc -p tsconfig.app.json` và build production bundle vào `dist/`
- `npm run preview` — Xem trước bản build production
