# Design Document — Edumora Move (Production-Ready Smart Pickup & School Shuttle Platform)

## 1. System Architecture Diagram

```mermaid
flowchart TB
  subgraph Clients["Mobile-First Clients (id-ID)"]
    WEB["Edumora Web / PWA\n(15 Move Views + AES-GCM Offline Vault)"]
    SIGNAGE["Digital Signage Display\n(Privacy-Safe Queue Board)"]
    AND["Android Native Tracker\n(Foreground Location Service + WakeLock)"]
  end

  subgraph Edge["IoT & Smart School Gate Edge (integrations/move-edge)"]
    GW["Python HTTPS Edge Gateway\n(Zero-Redirect, Scoped Bearer Secret)"]
    ADAPT["Adapters: GPSD · CCTV · NVR/VMS · RFID\nANPR · Parking · Gate Barrier · MQTT · ESP32 · LED"]
    ADAPT --> GW
  end

  subgraph Backend["Edumora Express API (Multi-Instance Stateless)"]
    RL["Redis Rate Limiter\n(Auth + Device Brute-Force Guard)"]
    AUTH["Session / Device Auth + Tenant/School Scope + Plan M26/M49"]
    MOVE["Move Core: Smart Pickup · Shuttle · Geofence Proximity · SLA · Signage"]
    DEV["IoT Device Manager (11 Kinds · Heartbeat · Rotation · Alerts)"]
    PAY["Midtrans Shuttle Billing (Packages · Auto-Invoice · Reminders · Reconciler)"]
    AI["Transportation Intelligence (Time-Window VRP · Fleet CVRP · Queue Forecast · AI Assistant)"]
    OFF["Offline Sync Engine (Idempotent Receipts · Conflict Detection)"]
    RL --> AUTH
    AUTH --> MOVE & DEV & PAY & AI & OFF
  end

  subgraph Workers["Background Operations"]
    OPS["ops-worker.ts (Advisory Lock)\nMidtrans Checkout/Reconcile · Google Routes ETA · Retention Pruning"]
  end

  subgraph Infra["Preserved Production Infrastructure"]
    PG[("PostgreSQL 17 (Schema v13 + Tenant RLS)")]
    REDIS[("Redis 7 (Rate Limiting & Pub/Sub)")]
    MID["Midtrans Snap & Status API"]
    GROUTES["Google Routes API (Traffic-Aware ETA)"]
  end

  WEB & SIGNAGE --> RL
  AND & GW -->|HTTPS Bearer move_...| RL
  MOVE & DEV & PAY & AI & OFF --> PG
  RL --> REDIS
  OPS --> PG & MID & GROUTES
  PAY --> MID
```

## 2. Database Design (PostgreSQL Schema v13 — Zero-Loss Compatibility)
All existing v13 tables (`moveSettings`, `pickupZones`, `pickupSlots`, `pickupRequests`, `shuttleTrips`, `transportRoutes`, `busPassengers`, `moveDevices`, `moveDeviceEvents`, `moveFares`, `movePayments`, `moveOfflineReceipts`, `moveTrafficEstimates`) are preserved without breaking migrations (`v1→v13`, `v8→v13`, `v12→v13`).
- Queue numbers (`Q-001`), masked plates, recommended zones, device health (`ONLINE`/`DEGRADED`/`OFFLINE`), and SLA metrics are deterministically computed on read without schema drift.
- Passenger proximity alert flags and optional time windows live inside `shuttleTrips.passengers` JSONB; structured IoT payloads live in `moveDeviceEvents.payload` JSONB; incident categories (`[SOS]`, `[BREAKDOWN]`, `[DELAY]`, `[ROUTE_CHANGE]`) live in `shuttleTrips.incident` with full audit trail in `auditLogs`.

## 3. UI/UX Architecture (15 Views in Edumora Purple Compact Mobile-First System)
- **Visual Language:** Edumora violet-indigo palette (`violet-700`/`indigo-800`), 60-30-10 neutral canvas, `font-sans` display headers, `tabular-nums` / monospace numeric counters, hairline `1px` borders, `min-h-[44px]` mobile touch targets, inline confirmations (zero `window.confirm`/`window.alert`), bottom-sheet detail drawer on mobile, and zero horizontal overflow at `390×844`.
- **15 Covered Views:**
  1. Parent Smart Pickup (`Jemput anak`)
  2. Parent Shuttle Tracking (`Shuttle`)
  3. Parent Shuttle Subscription (`Langganan`)
  4. Teacher Pickup Dashboard (`Jemput anak`)
  5. Security Smart Gate (`Jemput anak` + `Papan Antrean`)
  6. QR Scanner (`Scan QR`)
  7. Driver Dashboard (`Shuttle`)
  8. Driver Navigation (`Shuttle` active trip + `Peta Armada`)
  9. Shuttle Management (`Pengaturan` armada/rute/manifest/jadwal)
  10. Vehicle Tracking Map (`Peta Armada`)
  11. Device Management (`Perangkat`)
  12. Traffic & Queue Analytics (`Analitik & AI`)
  13. AI Route Optimization (`Analitik & AI` + per-trip VRP in `Shuttle`)
  14. Transportation Finance (`Langganan` admin/finance view + CSV export)
  15. School Transportation Settings (`Pengaturan` + operational health summary)
