# StaffSuite — Company Admin App

Comprehensive project documentation covering the technology stack, architecture, features, data layer, and conventions for the **StaffSuite Master Admin** Flutter application.

> **Package name:** `admin` · **Version:** `1.1.9+23` · **Branding:** "Company Portal" · _Powered by Atmez.ai_

---

## 1. Overview

StaffSuite Admin is a cross-platform **workforce / HR management** application built with Flutter. It is the company-facing admin client for the StaffSuite platform, letting a company owner (and invited admins) manage employees, attendance, payroll, leaves, work-from-home, teams, projects, task sheets, holidays, notices, and the company's subscription.

The app talks to a REST backend (the StaffSuite API) and supports **role-based access control** so that invited admins (HR, Manager, Accountant, Viewer) only see the features they are permitted to use.

**Tagline shown on splash:** _"Manage your workforce with ease."_

---

## 2. Technology Stack

### Core
| Area | Technology |
|------|-----------|
| Framework | Flutter (Dart SDK `^3.7.2`) |
| Language | Dart |
| State management | `provider` (`^6.1.1`) + static session singleton (`AppUser`) |
| Networking | `http` (`^1.4.0`) REST client |
| Local storage | `shared_preferences` (`^2.2.3`) |
| Connectivity | `connectivity_plus` (`^6.1.4`) |

### Firebase & Notifications
- `firebase_core` (`^4.7.0`)
- `firebase_messaging` (`^16.2.0`) — push notifications (FCM)
- `flutter_local_notifications` (`^21.0.0`) — local/foreground notifications

### UI & Visualization
- `fluentui_system_icons`, `cupertino_icons`, `flutter_svg` — iconography & vector assets
- `fl_chart` (`^1.0.0`) — charts/graphs
- `data_table_2` — rich data tables
- `table_calendar` + `calendar_view` — calendar views
- `smooth_page_indicator`, `marquee`, `slide_to_act`, `showcaseview` — UX widgets
- `month_year_picker` — month/year selection (localized)

### Documents, Media & Device
- `pdf` + `printing` — PDF generation & printing (e.g. attendance/payroll reports)
- `image_picker` — profile/logo uploads
- `path_provider`, `open_file`, `share_plus` — file handling & sharing
- `google_maps_flutter`, `geolocator`, `geocoding` — location (check-in radius, maps)
- `url_launcher` — external links
- `package_info_plus`, `new_version_plus` — app version & update prompts

### Dev / Tooling
- `flutter_lints` (`^5.0.0`) + `analysis_options.yaml`
- `flutter_launcher_icons` (`^0.14.3`) — app icon generation (adaptive icon, `assets/app_icon.png`)
- `flutter_test`

### Supported Platforms
`android` · `ios` · `web` · `windows` · `macos` · `linux` (full Flutter multi-platform targets present in the repo).

---

## 3. Architecture

The app follows a pragmatic **layered architecture**: presentation (screens/widgets) → services (business logic + API) → models (data) → constants/utils (cross-cutting concerns).

```
lib/
├── main.dart                 # App entry, theme, routing table
├── constants/                # Config, theme, strings, dimensions, permissions
├── models/                   # Plain Dart data models (fromJson/toJson)
├── services/                 # API + feature services (networking, caching, FCM...)
├── screens/                  # Feature screens (grouped by domain)
├── widgets/                  # Reusable UI components
└── utils/                    # Helpers (network, shifts, working days)
```

### 3.1 App Startup Flow
Defined in `main.dart` + `screens/screens/splash_screen.dart`:

1. `main()` configures system UI (edge-to-edge, portrait lock, transparent bars) and initializes `ConnectivityService`, then launches the app **immediately** for a fast first frame (~300 ms).
2. `SplashScreen` runs heavy init **in parallel**: `Firebase.initializeApp()` + `SharedPreferences.getInstance()`.
3. `AppUser.restore()` rehydrates the signed-in user's role & permissions.
4. `NotificationService.initialize()` runs in the background (non-blocking).
5. **Auth check** — decodes the JWT locally, checks `exp`; if expired, attempts a refresh with a 3s timeout.
6. **Onboarding gate** — first-time users see the onboarding flow.
7. **Subscription gate** — fetches trial + subscription status (5s timeout, with cached fallback). Active → `DashboardScreen`; expired → `PlanExpiredScreen`.

### 3.2 Routing
Named routes are registered via `onGenerateRoute` in `main.dart`:
`/login`, `/settings`, `/employees`, `/attendance` (+ `/attendance-records`), `/weekend-management`, `/payroll`, `/holiday-requests`, `/notice-board`, `/teams`, `/subscription-plans`, `/subscription-status`, `/account-management`. The home screen is `SplashScreen`.

### 3.3 Session & Auth (`models/user.dart`)
`AppUser` is a static, in-memory session holder (id, email, name, role, companyId, permissions, isLoggedIn), persisted to `SharedPreferences`:
- `populateFromLogin()` normalizes multiple backend response shapes (company-owner vs invited-admin, camelCase/snake_case) and resolves role + permissions.
- `restore()` rehydrates on app start, including legacy-session fallbacks.
- `can(feature)` / `isOwner` drive UI feature gating.

---

## 4. Role-Based Access Control

Defined in `constants/role_permissions.dart`.

### Feature keys (`Features`)
`dashboard`, `company_profile`, `employees`, `positions`, `teams`, `projects`, `leaves`, `wfh`, `weekends`, `leave_policy`, `holidays`, `attendance`, `payroll`, `notice_board`, `task_sheets`, `account_management`, `settings`, `device_checkin`, `complaints`.

### Full-access roles
`owner`, `company`, `admin`, `superadmin` → granted **every** feature.

### Default permissions per role (when backend sends no explicit map)
| Role | Granted features |
|------|-----------------|
| **HR** | dashboard, employees, positions, teams, leaves, wfh, weekends, leave_policy, holidays, attendance, notice_board, task_sheets |
| **Manager** | dashboard, employees, teams, projects, leaves, wfh, attendance, notice_board, task_sheets |
| **Accountant** | dashboard, employees, payroll, attendance, notice_board |
| **Viewer** | dashboard, attendance, notice_board |
| **Unknown** | dashboard only (never fully locked out, nothing sensitive exposed) |

A backend-supplied `permissions` map (object of `feature→bool` **or** a list of allowed keys) always takes precedence over these defaults, normalized by `RolePermissions.fromBackend()`.

---

## 5. Features (by domain)

### Authentication & Onboarding
- Company registration (`register/register_screen.dart`)
- Company owner login + invited-admin login (`auth/login_screen.dart`, `auth/admin_login_screen.dart`)
- Onboarding carousel (`onboarding/onboarding_screen.dart`)
- Forgot/reset password (API-backed)

### Dashboard
- Main dashboard with summary metrics (`dashboard/dashboard_screen.dart`)
- Today's attendance donut with three segments: **Present**, **Absent**, **Leave**. WFH is not a separate segment: WFH employees who checked in count as Present, the rest as Absent (matched via `currently_wfh` and today's check-ins).
- Tapping a donut segment shows that category's percentage and label in the centre (default: Present). Hit-testing lives in `_RoundedDonutChartPainter.segmentAt`.
- Guided tour (`dashboard/dashboard_guide_screen.dart`)
- Notice board (`dashboard/notice_board_screen.dart` + wrapper)

### Employees
- List, search, create, detail, update, soft-delete & restore
  (`employees/employees_screen.dart`, `create_employee_screen.dart`, `employee_detail_screen.dart`, `deleted_employees_screen.dart`)
- Supports soft-delete / restore via dedicated API endpoints.

### Attendance
- Overview with four tabs: **All / Present / Absent / Leave** (`attendance/attendance_overview_screen.dart`). There is no separate WFH tab.
  - WFH employees (approved WFH request covering the selected date) appear under **Present** once checked in (badges: WFH + Present) and under **Absent** until they check in (badges: WFH + Absent).
  - WFH employees on leave appear under **Leave** with an extra WFH badge.
  - A shared **"WFH only"** filter chip on every tab narrows the list to WFH employees; the "Showing N …" count sits on the right of the same row.
  - Pull-to-refresh on every tab (one `RefreshIndicator` per tab, since the `TabBarView` is horizontal).
  - Company holidays: employees without a check-in are shown as Holiday instead of Absent.
- Per-employee attendance (`employee_attendance_screen.dart`)
- Manual attendance entry (`add_attendance_screen.dart`)
- Reports: today, recent, monthly, date-range + **monthly PDF export**

### Leaves, WFH & Holidays
- Leave requests: list, approve/reject, admin create/edit/delete (`screens/holiday_requests_screen.dart`). Requests are expandable cards: collapsed shows avatar, name, employee ID, leave-type badge and status; tapping reveals dates, working days, reason, admin comment, requested-on time and Approve/Reject.
- Custom leave types (`screens/custom_leave_types_screen.dart`)
- Leave policy configuration (`screens/leave_policy_screen.dart`)
- Work-from-home management + admin assign/edit/delete (`screens/WFH_Management_Screen.dart`). WFH requests use the same expandable card pattern (`_ExpandableRequestCard`); Approve/Reject and Edit/Delete are inside the expanded section.
- The Leave and WFH **Assign** forms resize with the keyboard (`resizeToAvoidBottomInset: true`) so the submit button can be scrolled into view; dragging the form dismisses the keyboard.
- Weekend configuration (`screens/weekend_management_screen.dart`)
- National & company holidays (`settings/holidays_settings_screen.dart`)

### Device Check-in
- Device Approvals: Pending / Approved / Rejected / Revoked / Blocked tabs with approve, reject, revoke and block actions (`device_checkin/device_approvals_screen.dart`, `services/device_admin_service.dart`). Gated by `Features.deviceCheckin`.
- Device check-in settings: enforce check-in from approved devices only, with readiness cards (`device_checkin/device_checkin_settings_screen.dart`).
- Per-employee device history (`device_checkin/employee_devices_screen.dart`).

### Complaints
- Review employee complaints, filter by status (Open / In Progress / Resolved), reply and update status, or delete (`complaints/admin_complaints_screen.dart`, `services/admin_complaint_service.dart`). Gated by `Features.complaints`.

### Payroll
- Payroll list, create/edit via form sheet, mark-as-credited, delete
  (`payroll/payroll_screen.dart`, `payroll/payroll_form_sheet.dart`)
- Salary records support.

### Teams, Projects, Positions & Task Sheets
- Teams: list, create, detail, update, delete (`teams/teams_screen.dart`, `team_detail_screen.dart`)
- Projects (active/all) (`projects/projects_screen.dart`)
- Positions management (`settings/positions_screen.dart`)
- Task sheets: company/today/employee views (`task_sheets/task_sheets_screen.dart`)

### Company & Settings
- Company profile (`companies/company_profile_screen.dart` + wrapper)
- Company settings & logo upload (`settings/company_settings_screen.dart`)
- General settings hub (`settings/settings_screen.dart`)

### Account Management (invited admins)
- Admin accounts list & invite flow (`account_management/account_management_screen.dart`, `invite_admin_screen.dart`)

### Subscription & Billing
- Plans listing, trial status, subscribe/verify, status, cancel/update
  (`subscription/subscription_plans_screen.dart`, `subscription_status_screen.dart`, `payment_checkout_screen.dart`, `plan_expired_screen.dart`)
- Payments handled via web portal (Razorpay referenced but in-app flow routes to web).

### Notifications
- FCM push + local notifications with careful de-duplication (data-only messages surfaced manually; messages with a `notification` payload are left to the OS). See `services/notification_service.dart`.

---

## 6. Data Models (`lib/models/`)

`admin_user`, `attendance_report`, `company`, `custom_leave_type`, `dashboard_summary`, `employee`, `employee_salary`, `holiday_request`, `leave_policy`, `national_holiday`, `notice`, `payroll`, `position`, `project`, `subscription`, `subscription_plan`, `task_sheet`, `team`, `user`, `weekend_config`.

These are plain Dart data classes with JSON (de)serialization used across services and screens.

---

## 7. Services Layer (`lib/services/`)

| Service | Responsibility |
|---------|---------------|
| `api_service.dart` | Central REST client (auth, employees, attendance, leaves, etc.), token refresh, uses cache + connectivity |
| `account_management_service.dart` | Invited-admin CRUD / invites |
| `cache_service.dart` | In-app response caching for offline/perf |
| `connectivity_service.dart` | Network status monitoring, drives offline UI |
| `custom_leave_type_service.dart` | Custom leave types |
| `holiday_service.dart` | National & company holidays |
| `location_service.dart` | Geolocation / check-in radius |
| `notification_service.dart` | FCM + local notifications, token registration |
| `pdf_generator_service.dart` | PDF report generation |
| `position_service.dart` | Positions |
| `project_service.dart` | Projects |
| `subscription_service.dart` | Trial/subscription status & management |
| `task_sheet_service.dart` | Task sheets |
| `team_service.dart` | Teams |
| `weekend_service.dart` | Weekend config |

### Networking details
- `ApiService.baseUrl` is sourced from `ApiConstants.baseUrl`.
- Current base URL (staging API): `https://staging.api.staffsuite.atmez.ai/api`
  - Local, staging-admin-frontend, and production (`https://emp.atmez.ai/api`) URLs are present but commented out.
- Auth tokens (`accessToken` / `refreshToken`) stored in `SharedPreferences`; JWT `exp` is decoded locally to avoid unnecessary network calls on startup.
- Standard timeout: 30 s (`AppConstants.apiTimeout`); retry: up to 3 attempts with 2 s delay.

---

## 8. API Surface (from `constants/api_constants.dart`)

Grouped REST endpoints (relative to `baseUrl`):

- **Auth / Company:** `/company/register`, `/company/login`, `/account-management/login`, `/company/refresh`, `/company/profile`, `/company/update/profile`, `/company/upload-logo/`, `/company/suspend`, `/company/regenerate`, `/company/forgot-password`, `/company/reset-password`, `/company/create-employee`
- **Employees:** `getAllEmployees`, `get`, `create`, `update`, `delete`, `deleted`, `restore`
- **Attendance:** `create`, `/attendance`, `today`, `recent`, `report`, `monthly-pdf`, `monthly-report`, `date-range-report`
- **Leaves / WFH:** `/leaveRequest/getAll`, `update`, `on-leave`, `admin-create`, `/leave-requests/admin-edit`, `admin-delete`, `/wfh/currently-wfh`, `/wfh/admin-assign`, `admin-edit`, `admin-delete`
- **Payroll / Salary:** `/payrolls/*` (create, get-All, get-By-Id, update, delete, mark-as-credited, my-payrolls), `/salaries/`
- **Notice Board:** create, getAllNotice, update, delete
- **Company Settings:** `/company/settings`, `/company/dashboard-summary`
- **Notifications:** `/notification/save-token`
- **Teams:** create, all, details, update, delete
- **Task Sheets:** `/task-sheets`, `/company`, `/company/today`, `/employee`
- **Projects:** `/projects`, `/projects/active`
- **Positions:** `/positions`, `create`, `delete`
- **Holidays:** national (`get-all`), company (`get-enabled`, `all`, `set-status`), `/holidays`
- **Subscriptions:** plans, trial-status, create, verify, status, my-subscription, cancel, payments, update
- **Weekend:** `/weekend`

---

## 9. Constants & Configuration (`lib/constants/`)

| File | Purpose |
|------|---------|
| `api_constants.dart` | Base URL + all endpoint paths, headers, storage/response keys |
| `app_constants.dart` | App config (version, timeouts, pagination, image/password/employee-ID limits, check-in radius, HTTP status codes, retry config) |
| `app_theme.dart` | `AppColors` + `AppTheme.lightTheme` |
| `app_dimensions.dart` | Spacing/sizing scale |
| `app_icons.dart` | Icon references |
| `app_strings.dart` | Centralized UI strings & error messages |
| `date_formats.dart` | Date/time formatting patterns |
| `regex_patterns.dart` | Validation patterns |
| `role_permissions.dart` | RBAC feature keys & role defaults |
| `constants.dart` | Barrel export |

### Theme
- **Primary:** Slate 900 `#1E293B` · **Secondary:** Slate 800 `#2D3748` · **Accent:** Amber 400 `#FBBF24`
- Light theme, white background, slate text palette.
- **Attendance status colors (single source of truth):** Present = green, WFH = blue, Absent = red, Leave = purple, Holiday = teal.

### Key config values
- Image upload cap: 5 MB (`jpg`, `jpeg`, `png`)
- Password: 6–50 chars · Employee ID: 3–20 chars
- Default check-in radius: 100 m (range 50–1000 m)
- Pagination: default 20, max 100

---

## 10. Reusable Widgets (`lib/widgets/`)

`app_drawer.dart` (navigation drawer, permission-aware), `appbar_helpers.dart`, `back_to_dashboard.dart`, `employee_picker.dart`, `no_connection_widget.dart` / `no_internet_widget.dart` (offline UI via `ConnectivityWrapper`), `safe_network_image.dart` (resilient image loading).

---

## 11. Utilities (`lib/utils/`)

- `network_error_handler.dart` — maps/handles API errors
- `network_helper.dart` — networking helpers
- `shift_helper.dart` — shift calculations
- `working_days_helper.dart` — working-day / weekend logic

---

## 12. Project Conventions & Notes

- **Fast startup:** heavy init is parallelized and deferred to the splash screen so the first frame renders quickly.
- **Offline resilience:** `ConnectivityWrapper` wraps the app; subscription status falls back to a cached end-date when offline.
- **Notification de-duplication:** avoid showing a local notification for FCM messages that already carry a `notification` payload (OS shows them).
- **Permission-first UI:** screens/menu items are gated with `AppUser.can(feature)` so invited admins see a scoped UI.
- **Localization:** scaffolding present (`flutter_localizations`, `MonthYearPickerLocalizations`); currently supports `en_US`.
- **Linting:** `flutter_lints` enforced via `analysis_options.yaml`.

### Related docs in repo
- `README.md` — project overview, highlights and quick start
- `RESTORE_EMPLOYEE_MOBILE_INTEGRATION.md` — employee restore/mobile integration notes
- `MARKETING_INTELLIGENCE_REPORT.md` — marketing report
- `doc/` — additional documentation

---

## 13. Getting Started (dev)

```bash
# Install dependencies
flutter pub get

# Run (choose a device/platform)
flutter run

# Build release (example: Android)
flutter build apk --release

# Build smaller per-ABI APKs (output: build/app/outputs/flutter-apk/)
flutter build apk --release --split-per-abi

# Generate launcher icons after changing assets/app_icon.png
dart run flutter_launcher_icons
```

> Most phones need `app-arm64-v8a-release.apk`; `armeabi-v7a` is for older 32-bit phones and `x86_64` for emulators.
>
> If `flutter analyze` suddenly reports core types such as `TextStyle` or `BoxDecoration` as undefined across many files, the Flutter SDK checkout is damaged (missing framework files), not the app code. Run `git status` inside the SDK folder to confirm and `git checkout -- .` there to restore it.

> Backend target is controlled by `ApiConstants.baseUrl` in `lib/constants/api_constants.dart`. Switch between local / staging / production by uncommenting the appropriate line.

---

_This document was generated from a review of the project source (`lib/`, `pubspec.yaml`, and configuration files). Update it as the codebase evolves._
