# Jeevanta GHMS — Supabase Multi-User & Strict RBAC Upgrade

Upgrade Jeevanta from a browser-local prototype into a real multi-user Government Hospital Management System backed by **Supabase PostgreSQL** and **Supabase Storage**, while keeping the React frontend 100% deployable on **GitHub Pages** (`base: './'`) and preserving the Deep Navy (`#163956`) clinical design system.

---

## User Review & Critical Decisions

> [!IMPORTANT]
> **Confirmed Choices from Clarification**
> - **Walk-in Patient Login Credentials (Receptionist)**: **Optional** — When a Receptionist registers a walk-in patient, they can optionally set a username and password to create a live Patient Portal login account alongside the generated Patient ID (`PID-PL00xxx`) and OPD queue token.
> - **Unconfigured Environment Behavior**: **Strict Block with Setup Notice** — When `VITE_SUPABASE_URL` or `VITE_SUPABASE_ANON_KEY` are not configured (e.g., before adding secrets), the Login screen displays a clear Supabase setup notice and blocks sign-in completely (zero demo bypasses).
>
> **Core Security & Account Rules Locked In**
> - **Exactly 5 Seeded Staff Accounts**: `admin1` (Administrator), `nurse1` (Nurse), `doctor1` (Doctor), `lab1` (Laboratory Technician), and `recep1` (Receptionist) — hashed in PostgreSQL via `pgcrypto` (`bcrypt`). Zero other pre-seeded accounts.
> - **Strict Account Creation Boundaries**: Patients self-register via the public registration form; Receptionists can register walk-in patients (with optional Patient login creation, never staff); Administrators can manage all 6 staff roles (`Administrator`, `Doctor`, `Nurse`, `Laboratory Technician`, `Receptionist`, `Pharmacist`) and are blocked from creating Patient accounts in both the UI and database RPC logic.

---

## 1. Overview & Core Concept

- **What It Does**: Replaces client-side `localStorage` data storage with live **Supabase PostgreSQL** tables, real-time cross-device synchronization, secure PostgreSQL `pgcrypto` authentication RPCs, and **Supabase Storage** file hosting for diagnostic lab reports (PDF, JPG, PNG).
- **Target Audience / Persona**: Hospital administrators, clinicians (doctors, nurses, lab technicians, pharmacists, receptionists), and patients accessing Jeevanta concurrently across phones, tablets, and clinic workstations over GitHub Pages.
- **Key Value**: True multi-user hospital workflows across devices with verified credentials, strict role isolation, permanent cloud persistence, and zero backend hosting fees (GitHub Pages + Supabase Free Tier + automated 5-day keep-alive workflow).

---

## 2. User Experience & Visual Design

- **Key User Flows**:
  1. **Strict Portal Sign-In**: Users enter their exact Username, Password, and Workspace Role (zero pre-filled credentials, zero role-switching shortcuts). Invalid credentials, mismatched workspace selection, or deactivated accounts display explicit error feedback. If Supabase keys are missing, an inline configuration banner blocks sign-in.
  2. **Patient Self-Registration**: Citizens create a unique username, password, full name, phone number, and basic profile. The database atomically generates `PID-PL00xxx`, creates the active Patient account, and signs them into their strictly scoped Patient Portal.
  3. **Receptionist Walk-In Registration & Triage**: Receptionists register walk-in patients (with an optional Patient Portal username/password toggle), automatically issuing `PID-PL00xxx` and an OPD queue token (`GM-xxx`), and manage appointments and queue stages.
  4. **Doctor OPD Consultation, Orders & Prescriptions**: Doctors consult patients from the live queue, save EMR clinical notes, order diagnostic lab tests, and issue multi-item digital prescriptions directly to Supabase.
  5. **Lab Technician Report Upload & Cross-Device Viewing**: Lab technicians fulfill pending test orders by entering results/remarks and uploading real **PDF, JPG, or PNG** reports to the `lab-reports` Supabase Storage bucket. Lab Techs, Doctors, and the matching Patient get working **View** and **Download** buttons accessible from any device.
  6. **Pharmacist Dispensing & Inventory**: Pharmacists dispense pending prescriptions with atomic database stock deduction, trigger automatic `Low Stock` status flags, and restock or add medicines.
  7. **Nurse Inpatient Ward & Vitals**: Nurses admit/discharge patients across wards/beds and record live vitals logs persisted in PostgreSQL.
  8. **Administrator Staff Governance & Audit Trail**: Administrators create staff accounts across all 6 staff roles (explicitly blocking `Patient`), activate/deactivate staff accounts, view analytics, and inspect immutable audit logs.
- **Visual Identity & Theme**:
  - Preserves the existing Jeevanta clinical theme (`--color-primary: #163956` Deep Navy, `#F8FAFC` slate canvas, crisp white rounded-3xl cards, tabular numerals, Plus Jakarta Sans typography, and zero visual regressions).
- **Interactive Feedback & Motion**:
  - Loading states during Supabase queries/uploads, inline form error banners for authentication/validation failures, confirmation toasts (`animate-fade-in`), and a strict **403 Security Exception** view whenever an unauthorized workspace tab is accessed.

---

## 3. Key Product Decisions & Trade-Offs

- **Decision 1: PostgreSQL `pgcrypto` RPC Authentication (`SECURITY DEFINER`)**
  - *Chosen Approach*: Store `bcrypt` password hashes in `app_users` using PostgreSQL `pgcrypto` (`crypt` + `gen_salt('bf')`) and expose `authenticate_user`, `register_patient_user`, `reception_create_patient_user`, `admin_create_staff_user`, and `admin_set_user_status` RPC functions.
  - *Why*: Keeps password hashes completely inside PostgreSQL so the frontend never reads a password hash, supports exact username + password + workspace role verification without requiring email confirmation flows, and enforces account creation boundaries at the database layer.
  - *Alternatives Considered*: Standard Supabase Auth email/password sign-up, which requires email verification and complicates username-only login (`admin1`, `doctor1`, etc.) and Receptionist-created walk-in patient logins.
- **Decision 2: Live Supabase Data Layer + Session-Only Client State**
  - *Chosen Approach*: Remove all `localStorage` database persistence and "Reset Demo Data" controls. Fetch and write all 11 operational collections directly to Supabase PostgreSQL with real-time refresh, keeping only the signed-in user session profile in `sessionStorage` (validated against active status in Supabase on reload).
  - *Why*: Guarantees true multi-user consistency across devices and eliminates stale local mock data.
- **Decision 3: Supabase Storage `lab-reports` Bucket with Safe File Validation**
  - *Chosen Approach*: Validate uploaded file MIME types (`application/pdf`, `image/jpeg`, `image/png`) and size (max 10 MB) on the client, upload using sanitized patient/test paths to the `lab-reports` bucket, persist the public URL in `lab_reports.file_url`, and validate URL schemes (`https://`) before rendering View/Download controls.
  - *Why*: Enables reliable cross-device viewing and downloading on GitHub Pages without a custom file server.
- **Decision 4: Automated GitHub Pages + Keep-Alive CI/CD**
  - *Chosen Approach*: Inject `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from GitHub Repository Secrets during the GitHub Pages build, and schedule a lightweight 5-day cron workflow sending a REST ping to Supabase.
  - *Why*: Prevents free-tier Supabase pausing while keeping deployment keys out of source control.

---

## 4. Technical Architecture & Data Strategy *(Technical Reference)*

### System Architecture & Data Flow

```
┌────────────────────────────────────────────────────────────────────────────┐
│                   GitHub Pages Static Host (base: './')                    │
│                 Compiled React 19 + Vite Frontend Bundle                   │
└────────────────────────────────────┬───────────────────────────────────────┘
                                     │ HTTPS (VITE_SUPABASE_URL + ANON_KEY)
                                     ▼
┌────────────────────────────────────────────────────────────────────────────┐
│                          Supabase Platform                                 │
│                                                                            │
│  ┌───────────────────────────────────────┐  ┌───────────────────────────┐  │
│  │   PostgreSQL + pgcrypto RPC Layer     │  │    Supabase Storage       │  │
│  │  • authenticate_user                  │  │  Bucket: "lab-reports"    │  │
│  │  • register_patient_user              │  │  • PDF / JPG / PNG upload │  │
│  │  • reception_create_patient_user      │  │  • Public cross-device    │  │
│  │  • admin_create_staff_user (no Pat.)  │  │    View & Download URLs   │  │
│  │  • admin_set_user_status              │  └───────────────────────────┘  │
│  └──────────────────┬────────────────────┘                                 │
│                     ▼                                                      │
│  ┌──────────────────────────────────────────────────────────────────────┐  │
│  │                    Normalized Relational Tables                      │  │
│  │  app_users • patients • appointments • opd_queue • clinical_records  │  │
│  │  lab_reports • prescriptions • medicines • wards • ward_beds         │  │
│  │  vitals_logs • audit_logs • hospital_settings                        │  │
│  └──────────────────────────────────────────────────────────────────────┘  │
└────────────────────────────────────▲───────────────────────────────────────┘
                                     │ Every 5 days (Cron REST Ping)
                        ┌────────────┴─────────────┐
                        │ GitHub Actions Keepalive │
                        └──────────────────────────┘
```

### Security Safeguards Built Into the Architecture
- **No Plaintext or Client-Exposed Credentials**: All password verification and hashing execute inside parameterized PostgreSQL `pgcrypto` functions; password hashes are never selected or sent to the browser.
- **Database-Level Role & Ownership Enforcement**: Administrator staff creation blocks `Patient` role at both UI and SQL RPC levels; Patient Portal queries filter strictly by the authenticated patient's `patient_id` (`PID-PL00xxx`) across appointments, EMR records, prescriptions, and lab reports; switching roles requires full logout.
- **Safe File Handling & Zero Hardcoded Secrets**: File uploads enforce MIME/size validation and sanitized storage keys, rendered file URLs validate `https://` protocol, and Supabase credentials come strictly from environment variables / GitHub Secrets.

### Interactive Component & State Mapping
- **Central Hospital Context**: Connects to the Supabase client, manages authenticated session state (`sessionStorage`), loads role-scoped live collections on login, subscribes to real-time table changes/refreshes, and exposes async Supabase-backed handlers for all clinical, pharmacy, laboratory, nursing, reception, patient, and admin operations.
- **Role Views & Modals**: Every workspace (`LoginPage`, `DashboardView`, `PatientsView`, `AppointmentsView`, `OpdConsultationView`, `LaboratoryView`, `PharmacyView`, `InpatientWardsView`, `ReportsAnalyticsView`, `SettingsView`, `Navbar`, `Sidebar`) reads exclusively from live `HospitalContext` state (removing hardcoded mock dataset references) and strictly enforces `isAuthorizedTab` and `hasPermission`.
- **Deployment Artifacts**: Generates a single self-contained Supabase SQL setup script (tables, `pgcrypto`, RPCs, exact 5 seeded staff accounts, starter wards/beds/medicines, and `lab-reports` storage bucket/policies), updates the GitHub Pages deploy workflow with Supabase Secrets, and creates the 5-day keep-alive cron workflow.
