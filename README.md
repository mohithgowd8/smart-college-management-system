# Smart Integrated College Management System (SICMS)

A centralized, role-based College ERP connecting four institutional portals—**HOD**, **Faculty**, **Administrative Officer (AO)**, and **Placement Officer**—with genuine backend authentication, authorization, persistence, and live database analytics.

## Dual Real-Backend Architecture

The frontend communicates strictly through a unified `DataRepository` (`src/services/dataService.ts`) backed by **two real, complete backend implementations**:

1. **Local Node.js + SQLite API (Active out of the box, zero cloud setup required)**
   - Built on Node's native `node:sqlite` (`data/college.db`) in `server/`.
   - Salted `scrypt` password hashing, HMAC-signed session tokens with revocation on logout, single-use hashed password reset tokens, and strict server-side RBAC + department isolation.
   - Atomic SQLite ACID transactions for verified fee payments (blocks direct manual `Paid` overrides).
   - Contains all 14 collections: `users`, `departments`, `students`, `faculty`, `staffAttendance`, `studentAttendance`, `subjects`, `syllabusReports`, `feeRecords`, `feeTransactions`, `companies`, `jobNotifications`, `jobApplications`, `announcements` (+ `auditLogs`).

2. **Firebase Auth + Cloud Firestore + Storage (Ready to connect)**
   - Full repository in `src/services/firebaseRepository.ts`.
   - Production-grade backend security rules in `firestore.rules` & `storage.rules`.
   - Composite indexes in `firestore.indexes.json` and seed script in `scripts/seed-firestore.mjs`.
   - See [FIREBASE_SETUP.md](./FIREBASE_SETUP.md) for the exact env vars and deploy steps.

## Quick Start

```bash
npm install
npm run dev:all    # Starts API server (http://127.0.0.1:4000) + Vite dev server (http://localhost:5173)
```

For production single-server mode:
```bash
npm run build
npm start          # Serves both API and compiled React app on http://127.0.0.1:4000
```

## Seeded Local Accounts

Default password for all local seeded accounts: **`Campus@2026`**

| Role | Email | Portal |
|------|-------|--------|
| HOD (CSE) | `hod.cse@sicms.edu` | `/hod` |
| Faculty (CSE) | `faculty.cse@sicms.edu` | `/faculty` |
| Administrative Officer | `ao@sicms.edu` | `/ao` |
| Placement Officer | `placement@sicms.edu` | `/placement` |

## Run Automated API & Security Smoke Tests

With the server running:
```bash
npm run test:api
```
Tests: health check, `401` unauthenticated blocking, all 4 role logins, bad password rejection, `403` cross-role & cross-department blocking, rejection of unverified/manual fee status overrides, student CRUD + duplicate roll number `409` enforcement, live analytics endpoints, and logout token revocation.
