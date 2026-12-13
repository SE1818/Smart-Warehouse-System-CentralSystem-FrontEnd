# VORA Central System — FrontEnd

Web application for the **VORA (Virtual Operations for Restaurant Assistance)** platform, providing real-time kitchen dispatch, dining table operations, and AMR robot fleet monitoring for restaurant staff and technicians.

## Overview

- **Staff KDS (`/staff`)**: Kitchen dispatch console for managing dining tables, robot delivery missions, real-time 2D floor map tracking, and drop-off station assignments.
- **Technical Console (`/technical`, `/robot-monitor`)**: Operational dashboard for monitoring AMR fleet status, managing floor maps & stations, maintenance controls, and edge logs.
- **Authentication (`/login`)**: Role-based access control for Staff, Technician, and SuperAdmin accounts.

## Tech Stack

- **React 19** + **TypeScript** + **Vite**
- **Tailwind CSS** + **Lucide React**
- **React Router** + **Zustand** + **TanStack React Query**
- **Axios** + **SignalR** + **sql.js**
- **Vitest** + **ESLint**

## Project Structure (Clean Architecture)

```text
src/
├── domain/          # Core entities, domain services, and gateway interfaces
├── infrastructure/  # HTTP clients, API gateways, SignalR, SQLite, and audio adapters
├── application/     # Use-case controllers, state stores, and auth contexts
├── presentation/    # Reusable UI components and feature pages (auth, kds, technical)
├── shared/          # Generic hooks and utilities
├── App.tsx          # Composition root & routing
└── main.tsx         # Application entry point
```

## Getting Started

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure `.env`:
   ```env
   VITE_API_BASE_URL=http://localhost:5000/api
   ```
3. Start development server:
   ```bash
   npm run dev
   ```

## Scripts

- `npm run dev` — Start development server
- `npm run lint` — Run ESLint
- `npm run test` — Run Vitest test suite
- `npm run build` — Type-check and build for production
- `npm run preview` — Preview production build
