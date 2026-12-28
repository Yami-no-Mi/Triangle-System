<p align="center">
  <img src="docs/assets/triangle-system-banner.jpg" alt="TRIANGLE-SYSTEM — Business Performance & KPI Intelligence" width="100%" />
</p>

<p align="center">
  <img src="docs/assets/brand-logo.png" alt="TRIANGLE-SYSTEM logo" width="104" />
</p>

<h1 align="center">TRIANGLE-SYSTEM</h1>
<h3 align="center">Business Performance · KPI Intelligence · Organizational Operations</h3>

<p align="center">
  A unified workspace for turning organizational performance data into clear, trackable execution.
</p>

<p align="center">
  <a href="README-FA.md">فارسی</a> ·
  <a href="https://github.com/Yami-no-Mi/KPI-Tool">Repository</a> ·
  <a href="https://github.com/Yami-no-Mi">Maintainer</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Project-KPI--TRIANGLE-7c3aed?style=for-the-badge&logo=github&logoColor=white" alt="Project KPI-TRIANGLE" />
  <img src="https://img.shields.io/badge/Product-TRIANGLE--SYSTEM-a855f7?style=for-the-badge" alt="Product TRIANGLE-SYSTEM" />
  <img src="https://img.shields.io/badge/Runtime-Node.js%2022.13%2B-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" alt="Node.js 22.13 or newer" />
  <img src="https://img.shields.io/badge/Database-SQLite-003B57?style=for-the-badge&logo=sqlite&logoColor=white" alt="SQLite" />
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Interface-Persian%20%7C%20RTL-0ea5e9?style=flat-square" alt="Persian RTL interface" />
  <img src="https://img.shields.io/badge/Architecture-Modular-64748b?style=flat-square" alt="Modular architecture" />
  <img src="https://img.shields.io/badge/Agent-Roadmap%20Only-f59e0b?style=flat-square" alt="Agent planned only" />
</p>

> **Project:** `KPI-TRIANGLE` &nbsp;·&nbsp; **In-app product name:** `TRIANGLE-SYSTEM`  
> **Demo workspace:** `RedTriangle` — a sample digital-services company.

---

## ✦ What is TRIANGLE-SYSTEM?

**TRIANGLE-SYSTEM** is a web-based performance and operations workspace for organizations that need a connected view of their people, responsibilities, targets, and day-to-day execution.

It brings together **KPIs, historical measurements, tasks, goals, projects, feedback, team performance, and organizational structure** in one role-aware application. The included `RedTriangle` workspace demonstrates these capabilities with editable, cross-department sample data.

The current release is a management and measurement system. The dedicated intelligent agent described in the roadmap is **planned, not implemented**.

## ◈ Product at a glance

<table>
  <tr>
    <td align="center" width="25%"><strong>📈 KPI Tracking</strong><br/><sub>Targets, measurements, history, formulas</sub></td>
    <td align="center" width="25%"><strong>🧭 Organization</strong><br/><sub>Departments, workgroups, squads, reporting lines</sub></td>
    <td align="center" width="25%"><strong>✅ Execution</strong><br/><sub>Tasks, priorities, goals, projects</sub></td>
    <td align="center" width="25%"><strong>📊 Reporting</strong><br/><sub>Trends, comparisons, CSV exports</sub></td>
  </tr>
</table>

### Interface previews

<p align="center">
  <img src="docs/assets/screenshots/analytics-overview.jpg" alt="TRIANGLE-SYSTEM analytics and reporting screen" width="100%" />
  <sub>Management analytics · KPI trends · Status distribution · Team comparisons</sub>
</p>

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/assets/screenshots/login-experience.jpg" alt="TRIANGLE-SYSTEM login experience" width="100%" />
      <sub>Secure workspace entry</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/assets/brand-logo.png" alt="TRIANGLE-SYSTEM purple triangle mark" width="58%" />
      <sub>Product identity</sub>
    </td>
  </tr>
</table>

---

## 🧭 Contents

- [Current capabilities](#capabilities)
- [Roles and access boundaries](#roles)
- [RedTriangle demo workspace](#demo-workspace)
- [Organizational structure](#organization)
- [Application architecture](#architecture)
- [Getting started](#getting-started)
- [Demo accounts](#demo-accounts)
- [User guide](#user-guide)
- [Data model and API overview](#data-api)
- [Persistence and backups](#backups)
- [Tests and quality checks](#tests)
- [Security and deployment notes](#security)
- [Future roadmap: intelligent agent](#agent-roadmap)
- [Known limitations](#limitations)
- [Project structure](#project-structure)

<a id="capabilities"></a>
## ✦ Current capabilities

<details open>
<summary><strong>📈 KPI management and measurement history</strong></summary>

A KPI can store:

- Title, category, measurement unit, description, and weight.
- Target value, desired direction (increase or decrease), and warning threshold.
- Measurement period, responsible owner, and linked goal.
- An optional arithmetic formula for composite indicators.

Measurements are stored as historical records. A second submission for the same KPI on the same date updates that date's value. Composite formulas support `+`, `-`, `*`, `/`, `%`, `^`, and parentheses, with references such as `KPI_12`. Formula validation checks syntax, referenced-KPI access, and circular references.

</details>

<details>
<summary><strong>📊 Dashboards, analytics, and reports</strong></summary>

Management views summarize KPI attainment, available measurements, historical coverage, and indicators that need attention. Reporting includes:

- Trend charts and period comparisons.
- Healthy, warning, and critical status distribution.
- Category and team performance comparisons.
- Top-performing and improvement-needed KPI highlights.
- Data coverage and completeness indicators.
- CSV export for KPI reports and measurement history.

Trend-series inspection highlights the selected series and displays its KPI explanation in the chart information area.

</details>

<details>
<summary><strong>✅ Tasks, goals, and projects</strong></summary>

Tasks support a title, due date, owner, priority (`high`, `medium`, `low`), status (`todo`, `in progress`, `done`), and optional links to a goal, KPI, or project. Tasks are shown in a status-based board.

Goals and projects can be assigned an owner and due date. Linked-task completion contributes to progress visibility, connecting planning with execution.

</details>

<details>
<summary><strong>🏢 Organization and team management</strong></summary>

The hierarchy supports **Department → Workgroup → Squad**. Organizational units have their own identifiers and parent relationships, with optional codes, mission descriptions, colors, status, display order, and designated leads.

Owners can create and edit units, assign leads, place members in units, define job titles and reporting managers, search the structure, and review reporting relationships. Units containing members or child units cannot be deleted. Parent/child types are validated by the server.

</details>

<details>
<summary><strong>📅 Jalali management calendar</strong></summary>

The management calendar is derived from saved KPI and task due dates. It supports Jalali month/day display, month navigation, day selection, event counts, a selected-day agenda, and nearby upcoming items when the selected date has no events. It is not an external calendar synchronization service.

</details>

<details>
<summary><strong>💬 Feedback, activity, and notifications</strong></summary>

Managers can submit feedback for permitted team members, optionally linking it to a KPI. Employees can review received feedback. Important operational changes are recorded in the activity stream, while notifications surface insights derived from existing KPI states and feedback records.

</details>

<details>
<summary><strong>🎨 Interface and usability</strong></summary>

- Persian-language, right-to-left interface.
- Responsive layouts for different screen sizes.
- Dark visual system with restrained purple/cyan accents.
- Dialog-based forms and quick search.
- Management summaries, data visualizations, and employee workspace views.
- Product logo, login background, and dashboard header assets.

</details>

<a id="roles"></a>
## 🔐 Roles and access boundaries

| Role | Main responsibilities | Access scope |
|---|---|---|
| **Company Owner** | Workspace administration, members, roles, organization, KPIs, tasks, goals, projects, and reporting | Organization-wide |
| **Department Manager** | Department KPIs and tasks, team performance, permitted member management, and feedback | Assigned department and permitted records |
| **Employee / Specialist** | Assigned tasks, personal KPIs, measurement submissions, status updates, and received feedback | Personal and explicitly permitted records |

Authorization is enforced by the server-side API. Hiding a button in the browser is not treated as an access-control boundary. Department managers cannot administer the company-wide hierarchy or change organizational roles.

<a id="demo-workspace"></a>
## 🏙️ RedTriangle demo workspace

The included SQLite demo database contains an editable sample workspace for **RedTriangle**, a digital-services company.

### Demo data inventory

| Entity | Sample count |
|---|---:|
| Workspace | **1** |
| Departments | **12** |
| Workgroups | **36** |
| Specialist squads | **6** |
| Total organizational units | **54** |
| Owner / CEO account | **1** |
| Department manager accounts | **12** |
| Employee / specialist accounts | **108** |
| Total user accounts | **121** |
| KPIs | **36** |
| KPI historical measurements | **432** |
| Tasks | **180** |
| Goals | **24** |
| Projects | **18** |
| Feedback records | **36** |
| Activity events | **72** |

The sample covers multiple task states, three priority levels, and projects in planned, active, and completed states. All demo records are illustrative and can be changed.

### Demo departments

1. Strategy and Business Development
2. Product Management and UX
3. Graphic Design and Brand Identity
4. Video Production and Editing
5. Software Engineering
6. Data, AI and Business Intelligence
7. Digital Marketing and Growth
8. Content and Communications
9. Finance, Accounting and Procurement
10. Operations, PMO and Customer Success
11. Human Resources, Legal and Administration
12. IT and Security

<a id="organization"></a>
## 🌳 Organizational structure

The organization model is hierarchical and data-backed. Each unit has an independent identifier and an explicit parent relationship.

<p align="center">
  <img src="docs/assets/diagrams/organization-model.svg" alt="TRIANGLE-SYSTEM organizational model: company, departments, workgroups, squads, and members" width="100%" />
</p>

| Level | Purpose | Typical relationship |
|---|---|---|
| Department | Major business function | Root organizational unit |
| Workgroup | Focused team within a department | Child of a department |
| Squad | Specialist subgroup | Child of a workgroup |

The interactive organization view provides a compact overview of the company. Selecting a node opens its detailed record; choosing a workgroup or squad highlights the relevant section. Existing detail and management tools remain available from the detail view.

<a id="architecture"></a>
## 🧩 Application architecture

The application uses a browser-based frontend, a lightweight Node.js server, and SQLite persistence.

<p align="center">
  <img src="docs/assets/diagrams/system-architecture.svg" alt="TRIANGLE-SYSTEM high-level application architecture" width="100%" />
</p>

| Layer | Responsibility |
|---|---|
| `public/` | Browser-facing interface and static assets |
| `server/` | HTTP server, authentication, API, authorization, persistence, and KPI calculations |
| `data/` | Standard and demo SQLite databases |
| `test/` | Automated tests for calculations, access rules, organization, and rendering |

<a id="getting-started"></a>
## 🚀 Getting started

### Requirements

- **Node.js 22.13 or newer**
- Windows, macOS, or Linux
- No runtime dependency installation is required; the project uses Node.js built-in capabilities.

### Run the demo on Windows

1. Extract the project archive.
2. Install or select the required Node.js version.
3. Run `start-demo.bat` from the project root.
4. On first launch, the demo database is created if it does not already exist.
5. Open **[http://localhost:3001](http://localhost:3001)**.

Keep the terminal window open while using the application. Stop the server from the same terminal when finished.

### Run the demo on macOS / Linux

```bash
npm run seed:demo
DB_PATH=data/demo.db PORT=3001 npm start
```

Then open **[http://localhost:3001](http://localhost:3001)**.

> ⚠️ `npm run seed:demo` rebuilds the demo database and removes changes made to it. Run it only for initial setup or when you intentionally want to reset the demo.

### Run the standard application

On Windows, run `start.bat`. On macOS or Linux:

```bash
npm start
```

The standard application uses `data/kpi.db` and port `3000` by default. Open **[http://localhost:3000](http://localhost:3000)**.

To select a custom database and port:

```bash
DB_PATH=data/custom.db PORT=3002 npm start
```

<a id="demo-accounts"></a>
## 🧪 Demo accounts

> These credentials are for local demonstration only. Never reuse them in production or expose a demo instance to the public internet.

**Password for all demo accounts:** `demo12345`

| Role | Login |
|---|---|
| Owner / CEO | `arash@demo.local` |
| Department managers | `dept01@demo.local` through `dept12@demo.local` |
| Specialists | `member001@demo.local` through `member108@demo.local` |

<a id="user-guide"></a>
## 🗺️ User guide

<details>
<summary><strong>Company Owner</strong></summary>

1. Sign in with the owner account.
2. Review KPI, task, and performance summaries from the overview.
3. Create KPIs and record measurements.
4. Define and assign tasks with priorities and due dates.
5. Organize work through goals and projects.
6. Review members and team results.
7. Manage departments, workgroups, squads, leads, and reporting lines.
8. Explore analytics and export reports as CSV.

</details>

<details>
<summary><strong>Department Manager</strong></summary>

1. Sign in with a department-manager account.
2. Review permitted information for the assigned department.
3. Manage team KPIs and tasks within the allowed scope.
4. Track execution and due dates.
5. Submit feedback for team members.

Department managers cannot administer the company-wide hierarchy or change organizational roles.

</details>

<details>
<summary><strong>Employee / Specialist</strong></summary>

1. Sign in with the personal account.
2. Review assigned KPIs and relevant activity.
3. Review tasks and update their status.
4. Submit measurements for KPIs within the permitted scope.
5. Review performance history and received feedback.
6. Change the account password when needed.

</details>

<a id="data-api"></a>
## 🗄️ Data model and API overview

### Main data entities

- Organizations and workspaces.
- Organizational units and parent/child relationships.
- Users, roles, and sessions.
- KPIs and historical measurements.
- Tasks, goals, and projects.
- Feedback, activity events, and supporting records.

SQLite foreign keys and constraints protect relationships. Incremental migrations are applied when the database is opened.

### Important API routes

All application routes use the `/api` prefix. Data-changing requests use JSON.

| Route | Purpose |
|---|---|
| `POST /api/register` | Create a workspace and owner account |
| `POST /api/login` / `POST /api/logout` | Start or end a session |
| `GET /api/state` | Retrieve data visible to the current user |
| `GET /api/hierarchy` | Retrieve the owner-level organization hierarchy |
| `GET /api/org-units` | List organizational units |
| `POST /api/org-units` | Create an organizational unit |
| `PUT /api/org-units/:id` | Update an organizational unit |
| `DELETE /api/org-units/:id` | Delete an empty unit with no child units |
| `POST /api/users` | Create a user within the permitted scope |
| `DELETE /api/users/:id` | Delete a user as the owner |
| `PUT /api/hierarchy/:id` | Update a user's role, unit, or reporting manager |
| `POST /api/kpis` / `PUT /api/kpis/:id` | Create or update a KPI |
| `POST /api/kpis/:id/measurements` | Submit a KPI measurement |
| `POST /api/tasks` / `PUT /api/tasks/:id` | Create or update a task |
| `PATCH /api/tasks/:id` | Update task status |
| `POST /api/goals` / `PUT /api/goals/:id` | Create or update a goal |
| `POST /api/projects` / `PUT /api/projects/:id` | Create or update a project |
| `POST /api/feedback` | Submit feedback |
| `POST /api/password` | Change the current password |
| `PUT /api/org` | Rename the workspace |

Supported resources use their corresponding `DELETE` routes where available. Authentication, authorization, and organization-scope checks are performed by the server.

<a id="backups"></a>
## 💾 Persistence and backups

| Setting | Default / behavior |
|---|---|
| Standard database | `data/kpi.db` |
| Demo database | `data/demo.db` |
| `DB_PATH` | Selects the database file |
| `PORT` | Selects the HTTP port |
| `SECURE_COOKIE=1` | Enables the `Secure` cookie flag for HTTPS deployments |

SQLite foreign-key enforcement and WAL mode are enabled. `start-demo.bat` preserves an existing demo database on subsequent launches; `npm run seed:demo` intentionally rebuilds it.

### Backup and restore

1. Stop the server.
2. Copy the `data/` directory.
3. Store the copy in a secure, access-controlled location.
4. To restore, place the backup in the intended database location and start the application.

Keep the standard and demo databases separate. Resetting the demo must not affect `data/kpi.db`.

<a id="tests"></a>
## ✅ Tests and quality checks

Run the full test suite from the project root:

```bash
npm test
```

The current tests cover areas including:

- KPI calculations, formula validation, and KPI references.
- Frontend routes, page rendering, and key interface elements.
- Smooth chart rendering and interactive series descriptions.
- Organizational hierarchy, parent/child constraints, and API rules.
- Owner, manager, and employee access boundaries.

Automated tests do not replace manual browser review or end-to-end testing against real user workflows.

<a id="security"></a>
## 🛡️ Security and deployment notes

The project is suitable for local use, demonstrations, and controlled development. Complete an environment-specific security review before production deployment or public internet exposure.

Existing controls include password hashing with `scrypt`, hashed session-token storage, `HttpOnly` and `SameSite=Strict` session cookies, session-expiration checks, process-level login-attempt throttling, request content-type validation, JSON body-size limits, server-side authorization, organization-scope checks, and SQLite foreign-key enforcement.

Before production use, review:

- HTTPS and secure reverse-proxy configuration.
- Secret and environment-variable management.
- Production password policy and removal of demo accounts.
- Backup and restore procedures.
- Monitoring, event logging, and alerting.
- Login rate-limit behavior in multi-process deployments.
- Data-retention, privacy, and organization-wide access policies.

**Never use demo passwords or accounts in a production environment.**

<a id="agent-roadmap"></a>
## 🧠 Future roadmap: dedicated intelligent agent

<p align="center">
  <img src="https://img.shields.io/badge/STATUS-PLANNED%20FOR%20A%20FUTURE%20PHASE-f59e0b?style=for-the-badge" alt="Planned for a future phase" />
</p>

A dedicated agent is planned as a future coordination capability alongside the existing workspace. The intended product-level scope includes:

- **Task assessment:** provide business-context-aware evaluations and priority recommendations.
- **Task breakdown:** propose actionable subtasks and show their relationship to the parent task.
- **Cross-team coordination:** identify relevant departments and specialist groups for execution planning.
- **Assignment support:** provide management-facing recommendations that consider role, expertise, and available performance information.
- **Goal review:** summarize expected value, benefits, limitations, and risks of proposed goals.
- **Goal phasing:** organize approved goals into phases, milestones, and trackable work.
- **Management oversight:** keep recommendations reviewable and subject to configured human approval and access controls.

> **Scope and confidentiality:** The agent is not active in this release. Proprietary evaluation criteria, scoring formulas, internal decision logic, research sources, prompts, and implementation methods are intentionally not documented here.

<a id="limitations"></a>
## ⚠️ Known limitations

The current release does not include:

- The dedicated intelligent agent or AI-model integration.
- Automated external market or domain research.
- Automated task scoring, decomposition, or work assignment.
- Automated intelligent goal evaluation and phasing.
- Active synchronization with external calendar or business services.
- Real email or SMS delivery.
- Single sign-on (SSO).
- In-app backup/restore management.
- Advanced statistical forecasting.

Current analytics are based on stored records and implemented calculation rules.

<a id="project-structure"></a>
## 🧱 Project structure

```text
KPI-TRIANGLE/
├── package.json
├── README.md
├── README-FA.md
├── start.bat
├── start-demo.bat
├── data/
│   └── demo.db
├── docs/
│   └── assets/
│       ├── triangle-system-banner.jpg
│       ├── brand-logo.png
│       ├── screenshots/
│       └── diagrams/
├── public/
│   ├── index.html
│   ├── assets/
│   │   ├── brand-logo.png
│   │   ├── favicon.png
│   │   ├── login-background.webp
│   │   └── dashboard-header.webp
│   ├── css/
│   ├── fonts/
│   └── js/
├── server/
└── test/
```

| Directory | Responsibility |
|---|---|
| `public/` | Browser-facing interface and static assets |
| `public/css/` | Design tokens, components, layout, and responsive rules |
| `public/js/` | Page rendering, UI behavior, charts, selectors, and API communication |
| `server/` | HTTP server, authentication, API, database access, and KPI calculations |
| `data/` | Standard and demo SQLite databases |
| `docs/assets/` | README screenshots, diagrams, and visual identity assets |
| `test/` | Automated tests |

## 🔗 Project links

- **GitHub repository:** [Yami-no-Mi/KPI-Tool](https://github.com/Yami-no-Mi/KPI-Tool)
- **Maintainer profile:** [Yami-no-Mi](https://github.com/Yami-no-Mi)

---

<p align="center">
  <img src="docs/assets/brand-logo.png" alt="TRIANGLE-SYSTEM" width="54" />
  <br/>
  <strong>TRIANGLE-SYSTEM</strong>
  <br/>
  <sub>Measure clearly. Coordinate confidently. Improve continuously.</sub>
</p>

<p align="center"><sub>Project documentation · English · Internal capability overview</sub></p>
