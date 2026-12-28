# KPI-TRIANGLE | KPI Intelligence — Product Documentation & Project Guide

> **Confidential — Internal Project Documentation**
>
> This document describes the product, its current capabilities, setup, operation, maintenance, and scope. It intentionally excludes confidential product-design details, proprietary decision logic, future scoring formulas, internal model instructions, research sources, and proprietary work-allocation methods. Do not distribute this document or demo credentials publicly without authorization.
>
> For the Persian documentation, see [README-FA.md](README-FA.md).
> **Project name:** KPI-TRIANGLE. **Current in-app brand:** Nabz (KPI Intelligence).

---

## 1. Product Overview

**KPI-TRIANGLE** is a web-based business performance and operations management project. The current application interface uses the product brand **Nabz (KPI Intelligence)**. The system provides a shared workspace where company owners, department managers, and employees can work with key performance indicators (KPIs), tasks, goals, projects, feedback, and organizational structure. It provides a shared workspace where company owners, department managers, and employees can work with key performance indicators (KPIs), tasks, goals, projects, feedback, and organizational structure.

The included demonstration workspace represents **RedTriangle**, a digital services company. Its sample data illustrates how departments, working groups, employees, performance indicators, and execution activities relate to one another. Demo records are editable.

### Product objectives

- Provide a clear view of organizational and team performance.
- Define measurable KPIs and track their progress over time.
- Connect tasks and projects to business goals and relevant KPIs.
- Clarify team responsibilities and reporting relationships.
- Explore the organization through an interactive hierarchy.
- Provide management reports and exportable data for further review.

**Scope note:** This release is an organizational KPI and operations management system. The planned intelligent agent is not implemented in this release; it is described separately in the “Future Roadmap: Dedicated Intelligent Agent” section.

## 2. Current System Capabilities

### 2.1. Workspace and Accounts

- Create a business workspace through the registration flow.
- Sign in and sign out.
- Maintain authenticated sessions using an HttpOnly cookie.
- Change the current account password.
- Scope business records to their respective organization workspace.

### 2.2. Roles and Access Control

The system has three primary roles:

| Role | Scope and responsibilities |
|---|---|
| Company Owner | Manages the workspace, members, roles, departments, groups, reporting structure, KPIs, tasks, goals, and projects |
| Department Manager | Views and manages permitted information for their department, creates and tracks team tasks and KPIs, reviews team performance, and provides feedback |
| Employee / Specialist | Uses a personal workspace to view assigned tasks and KPIs, submit measurements, update task status, and review performance history and feedback |

Access boundaries are enforced by the server-side API, not only by hiding interface controls. Department managers cannot create or change organizational roles and cannot administer the company-wide hierarchy.

### 2.3. Key Performance Indicator Management

A KPI can include:

- Title, category, and measurement unit.
- Target value and desired direction (increase or decrease).
- Warning threshold.
- Measurement period start and end dates.
- Responsible owner.
- Linked goal.
- Description and weight.
- Optional calculation formula.

The system stores measurements and their history, then evaluates attainment using the target and KPI direction. Submitting another measurement for the same KPI on the same date updates that date’s value.

Composite KPIs may use arithmetic formulas. Supported operators include `+`, `-`, `*`, `/`, `%`, `^`, and parentheses. References to other KPIs use identifiers such as `KPI_12`. Formula validation checks syntax, access to referenced KPIs, and circular references.

### 2.4. Dashboard and Performance Analytics

The management dashboard provides a summary of KPI performance, goal attainment, and areas requiring attention. The analytics and reporting area includes:

- Average attainment for KPIs with available values.
- Counts of KPIs with data and historical measurements.
- Identification of healthy, warning, and critical KPI states.
- Trend charts and comparisons over time.
- KPI status distribution and category/team performance comparisons.
- Top-performing and improvement-needed KPI highlights.
- Data coverage and completeness indicators.

Trend charts use smooth curves. Users can inspect individual series through the chart legend; the active series is highlighted and its KPI explanation appears in the chart information area.

KPI reports and measurement history can be exported as CSV.

### 2.5. Task Management

Tasks can include:

- Task title and due date.
- Assigned owner.
- Priority: high, medium, or low.
- Status: to do, in progress, or done.
- Linked goal.
- Linked KPI.
- Linked project.

Tasks are displayed in a kanban-style board grouped by execution status. Authorized managers can create and edit tasks, while users can update tasks within their access scope.

### 2.6. Goals and Projects

- Create goals with a title, owner, and due date.
- Create projects with a title, owner, state, and due date.
- Link tasks to goals or projects.
- Track completed tasks against the total linked task count.
- Display progress based on the status of linked tasks.

This area connects organizational plans with day-to-day execution.

### 2.7. Organizational Structure and Interactive Tree

The organizational model supports three levels:

1. **Department**
2. **Workgroup**
3. **Squad**

Each organizational unit can have a name, code, mission description, color, status, display order, parent, and designated lead.

The Organization Structure page provides two distinct experiences:

- **Overview:** A compact, interactive company map showing departments, workgroups, squads, and their relationships. Connections are rendered as SVG curves, while node placement is kept stable using persistent identifiers and ordering.
- **Details:** Selecting a node opens its detailed record. Existing department details and management tools are retained. Selecting a workgroup or squad highlights and navigates to that section in the relevant detail view.

Management capabilities include:

- Create and edit departments, workgroups, and squads.
- Assign leaders to organizational units.
- Assign members to units and define job titles.
- Define reporting managers for members.
- Search the hierarchy and member directory.
- Review reporting relationships.
- Prevent deletion of units that still contain members or child units.
- Validate parent/child unit types on the server.

The organizational model is relational: each unit has its own identifier and an explicit parent. Departments are root units, workgroups belong to departments, and squads belong to workgroups.

### 2.8. Team and Performance Management

The team directory can display name, email, department, workgroup, job title, system role, KPI count, average attainment, and open-task count.

The owner can create, delete, and reassign members within the reporting structure. Department managers can manage permitted members within their scope. Changes to reporting relationships and managerial roles are validated against organizational constraints.

### 2.9. Management Calendar

The management calendar is derived from actual due dates stored on tasks and KPIs:

- Persian (Jalali) month and day display.
- Month navigation.
- Day selection and a view of that day’s events.
- Event counts on calendar days.
- A list of nearby upcoming events when the selected date has no events.

The current calendar uses stored task and KPI deadlines. It is not a general external calendar or a synchronization service.

### 2.10. Feedback, Activity, and Management Insights

- Managers can submit feedback for permitted team members.
- Feedback can be associated with a KPI.
- Employees can view received feedback in their workspace.
- Important operational changes are recorded in the activity stream.
- The notifications view presents insights derived from KPI states and recently received feedback.

Current insights are generated from the system’s existing data and rules. They should not be confused with the planned intelligent agent.

### 2.11. User Interface

- Persian-language, right-to-left (RTL) interface.
- Responsive layout for different screen sizes.
- Dark visual theme with restrained accent colors.
- Dialog-based forms for creating and editing records.
- Quick search for pages and KPIs.
- Management charts and visual summaries.
- Supplied brand assets and images integrated into the product.

## 3. RedTriangle Demo Workspace

The demo database contains one workspace named **RedTriangle**. Its sample records are illustrative and editable.

### 3.1. Demo Data Inventory

| Entity | Count |
|---|---:|
| Workspace | 1 |
| Departments | 12 |
| Workgroups | 36 |
| Specialist squads | 6 |
| Total organizational units | 54 |
| Owner / CEO account | 1 |
| Department manager accounts | 12 |
| Employee / specialist accounts | 108 |
| Total user accounts | 121 |
| KPIs | 36 |
| KPI historical measurements | 432 |
| Tasks | 180 |
| Goals | 24 |
| Projects | 18 |
| Feedback records | 36 |
| Activity events | 72 |

Demo tasks cover to-do, in-progress, and done states, as well as three priority levels. Projects include planned, active, and completed examples.

### 3.2. Demo Departments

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

## 4. Installation and Running the Project

### 4.1. Requirements

- Node.js **22.13 or newer**.
- Windows, macOS, or Linux.
- `npm install` is not required; the runtime uses Node.js built-in capabilities.

### 4.2. Run the Demo on Windows

1. Extract the project ZIP into a folder.
2. Ensure the required Node.js version is installed.
3. Run `start-demo.bat`.
4. On the first run, the separate demo database is created.
5. Open:

```text
http://localhost:3001
```

Keep the terminal window open while using the app. Stop the server from that same window when finished.

### 4.3. Run the Demo on macOS and Linux

From the project root:

```bash
npm run seed:demo
DB_PATH=data/demo.db PORT=3001 npm start
```

Then open:

```text
http://localhost:3001
```

> `npm run seed:demo` rebuilds the demo database and removes previous changes made to it. Run it only for initial setup or when you intentionally want to reset the demo.

### 4.4. Run the Standard Application

On Windows, run `start.bat`. On macOS or Linux:

```bash
npm start
```

The standard command uses the default database at `data/kpi.db` and port `3000`:

```text
http://localhost:3000
```

To specify a database path and port:

```bash
DB_PATH=data/custom.db PORT=3002 npm start
```

## 5. Demo Login Accounts

> The following credentials are for the local demo only. Never use them in a production or internet-exposed environment.

Password for all demo accounts:

```text
demo12345
```

| Role | Login |
|---|---|
| Owner / CEO | `arash@demo.local` |
| Department managers | `dept01@demo.local` through `dept12@demo.local` |
| Specialists | `member001@demo.local` through `member108@demo.local` |

## 6. User Guide

### Company Owner

1. Sign in with the owner account.
2. Use Overview to review KPI, task, and performance summaries.
3. Use Key Performance Indicators to create KPIs and record measurements.
4. Use Tasks to define, prioritize, and assign work.
5. Use Goals and Projects to manage execution plans.
6. Use Team and Performance to review members and team results.
7. Use Organization Structure to manage departments, workgroups, squads, and reporting lines.
8. Use Analytics and Reports to review performance and export CSV data.

### Department Manager

1. Sign in with a department manager account.
2. Review information and performance available for your department.
3. Manage team KPIs and tasks within your permitted scope.
4. Track task execution.
5. Submit feedback for team members.

Department managers cannot administer the company-wide hierarchy or change organizational roles.

### Employee / Specialist

1. Sign in with the personal account.
2. Review KPIs and relevant activity on the home page.
3. Review assigned tasks and update their status.
4. Submit measurements for KPIs within the permitted scope.
5. Review performance history and received feedback.
6. Change the account password when necessary.

## 7. Architecture and Project Structure

The project uses HTML, CSS, and browser-side JavaScript with a lightweight Node.js server. Data is stored in SQLite.

```text
KPI-TRIANGLE/
├── package.json
├── README.md
├── start.bat
├── start-demo.bat
├── data/
│   ├── demo.db
│   └── kpi.db              # created when the standard app runs
├── public/
│   ├── index.html
│   ├── assets/
│   ├── css/
│   │   ├── tokens.css
│   │   ├── base.css
│   │   ├── components.css
│   │   ├── layout.css
│   │   └── responsive.css
│   ├── fonts/
│   └── js/
│       ├── api.js
│       ├── app.js
│       ├── management.js
│       ├── employee.js
│       ├── charts.js
│       ├── selectors.js
│       └── ui.js
├── server/
│   ├── index.js
│   ├── api.js
│   ├── auth.js
│   ├── db.js
│   ├── kpi.js
│   └── seed.js
└── test/
    ├── app.test.js
    ├── formula.test.js
    ├── frontend.test.js
    ├── organization.test.js
    ├── rbac.test.js
    └── render.test.js
```

### Directory Responsibilities

| Path | Responsibility |
|---|---|
| `public/` | Browser-facing user interface |
| `public/css/` | Design tokens, UI components, layout, and responsive rules |
| `public/js/` | UI behavior, page rendering, charts, and API communication |
| `public/assets/` | Product logo and visual assets |
| `server/` | HTTP server, authentication, API, database, and KPI calculations |
| `data/` | SQLite database files |
| `test/` | Automated tests |
| `package.json` | Runtime requirement and project commands |

## 8. Data Model and API Overview

### 8.1. Main Database Entities

The database contains the following primary entities:

- Organizations and workspaces.
- Organizational units and parent/child relationships.
- Users, roles, and sessions.
- KPIs and historical measurements.
- Tasks, goals, and projects.
- Feedback and activity events.
- Audit records and supporting data tables used by application modules.

Relationships are enforced through SQLite foreign keys and constraints. Incremental migrations are applied when the database is opened.

### 8.2. Important API Routes

Application API routes use the `/api` prefix. Data-changing requests use JSON.

| Route | Purpose |
|---|---|
| `POST /api/register` | Create a workspace and owner account |
| `POST /api/login` | Sign in |
| `POST /api/logout` | Sign out |
| `GET /api/state` | Retrieve workspace data visible to the current user |
| `GET /api/hierarchy` | Retrieve the full organization hierarchy for the owner |
| `GET /api/org-units` | Retrieve organizational units |
| `POST /api/org-units` | Create an organizational unit |
| `PUT /api/org-units/:id` | Update an organizational unit |
| `DELETE /api/org-units/:id` | Delete an empty unit with no child units |
| `POST /api/users` | Create a user within the permitted scope |
| `DELETE /api/users/:id` | Delete a user as the owner |
| `PUT /api/hierarchy/:id` | Update role, organizational unit, and reporting manager |
| `POST /api/kpis` / `PUT /api/kpis/:id` | Create or update a KPI |
| `POST /api/kpis/:id/measurements` | Submit a KPI measurement |
| `POST /api/tasks` / `PUT /api/tasks/:id` | Create or update a task |
| `PATCH /api/tasks/:id` | Update task status |
| `POST /api/goals` / `PUT /api/goals/:id` | Create or update a goal |
| `POST /api/projects` / `PUT /api/projects/:id` | Create or update a project |
| `POST /api/feedback` | Submit feedback |
| `POST /api/password` | Change the current password |
| `PUT /api/org` | Rename the workspace |

Supported resources are deleted with a `DELETE` request to the corresponding resource route. Authorization and data-scope checks are performed by the server; hiding a UI control is not a substitute for API authorization.

## 9. Data Persistence and Backups

- Default database: `data/kpi.db`
- Demo database: `data/demo.db`
- `DB_PATH` selects the database file.
- `PORT` selects the server port.
- Optional `SECURE_COOKIE=1` enables the `Secure` flag on the session cookie; use it for HTTPS deployments.
- SQLite foreign-key enforcement is enabled.
- SQLite WAL mode is enabled for database operation.
- `npm run seed:demo` rebuilds the demo data.
- `start-demo.bat` preserves an existing demo database rather than resetting it on every launch.

### Creating a Backup

1. Stop the server.
2. Back up the `data/` directory.
3. Store the backup in a secure, access-controlled location.
4. To restore, place the backup in the intended database location and start the application.

Keep the standard and demo databases separate. Resetting the demo must not affect `data/kpi.db`.

## 10. Tests and Quality Checks

Run the test suite:

```bash
npm test
```

The existing tests cover parts of the following areas:

- KPI calculations and formulas.
- Composite formula validation and KPI references.
- UI rendering and key interface elements.
- Organizational structure, unit relationships, and API rules.
- Owner, manager, and employee access boundaries.
- Frontend page and component behavior.

Run tests after changes to the API, data model, permissions, or UI. Passing tests do not replace manual browser review or end-to-end testing of real user scenarios.

## 11. Security and Deployment Considerations

The current project is prepared for local use, demonstrations, and controlled development. Security and infrastructure work is required before production deployment or public internet exposure.

Existing security controls include:

- Password hashing using `scrypt`.
- Random session tokens with only the token hash stored in the database.
- Session cookies using `HttpOnly` and `SameSite=Strict`.
- Session expiration checks.
- Process-level login-attempt throttling.
- Request content-type validation and JSON body size limits.
- Server-side authorization and organization-scope checks.
- SQLite foreign-key enforcement.

Items that should be reviewed or completed before production deployment:

- HTTPS and secure reverse-proxy configuration.
- Secret and environment-variable management.
- Strong production password policy and removal of demo accounts.
- A tested backup and restore procedure.
- Operational monitoring, event logging, and alerting.
- Login rate-limit hardening for multi-process deployments.
- Data-retention, privacy, and organization-wide access policies.

**Never keep demo accounts or demo passwords in a production environment.**

## 12. Future Roadmap — Dedicated Intelligent Agent

> **Status: Planned — not implemented in the current release.**
>
> Automated research, intelligent task scoring, automatic task decomposition, autonomous work assignment, and intelligent goal phasing are not active features in this version. This section describes the intended product-level capabilities for a future phase, not current functionality.

A dedicated intelligent agent is planned as an additional coordination layer alongside the existing system. It is intended to help management evaluate and coordinate tasks and goals using business context and information relevant to the company’s field of activity.

### 12.1. Task Evaluation and Prioritization

- Review submitted tasks and provide an assessment of their business importance and expected value.
- Recommend execution priority and rank work by expected impact.
- Provide management-facing explanations for task importance or urgency.
- Help identify work that is most closely connected to organizational goals.

### 12.2. Task Decomposition

- Analyze a parent task and propose actionable subtasks.
- Identify dependencies and relationships between subtasks.
- Identify relevant departments and specialist groups for each workstream.
- Create a clearer execution structure for progress tracking.

### 12.3. Cross-Department Coordination and Assignment Recommendations

- Recommend distributing subtasks across relevant departments and specialist groups.
- Recommend suitable contributors based on their area of expertise and available performance information.
- Consider task importance and employee KPI history when proposing assignments.
- Support a balanced distribution of work across teams and contributors.
- Preserve the relationship between each subtask and its parent task.

### 12.4. Goal Assessment and Phasing

- Review proposed goals for alignment with the business direction.
- Summarize expected benefits, limitations, risks, and value.
- Help clarify a goal and suggest refinement where appropriate.
- Break goals into execution phases, milestones, and trackable activities.
- Connect phases with relevant departments, tasks, and KPIs.

### 12.5. Interaction with Existing Modules

Once implemented and connected, the agent is expected to work alongside the current system:

- Use the existing organizational structure, departments, and workgroups.
- Work with permitted employee, role, and performance information.
- Coordinate with the task, goal, project, and KPI modules.
- Present recommendations and execution status in the management workspace.

### 12.6. Management Control and Transparency

The future capability should allow managers to review recommendations, inspect decision explanations, adjust assignments, and control the agent’s authorization level. Approval requirements or direct execution should be configurable according to the operation and permission level.

**Confidential implementation details:** Proprietary evaluation methods, scoring models, weighting, contributor-selection logic, internal model instructions, research sources, and agent implementation architecture are intentionally excluded from this README.

## 13. Current Limitations

The following capabilities are not implemented in the current release:

- Intelligent agent and AI model integration.
- Automated market or business-domain research.
- Intelligent task scoring and ranking.
- Automatic decomposition of parent tasks into subtasks.
- Automatic assignment of subtasks to departments or employees.
- Intelligent goal evaluation and phasing.
- Active synchronization with external services.
- Actual email or SMS delivery.
- Single Sign-On (SSO).
- In-app backup and restore service.
- Advanced statistical forecasting models.

Current analytics are based on stored data and the system’s existing calculation rules.

## 14. Maintenance and Development Guidelines

- Back up `data/` before changing the database schema.
- Implement database changes as incremental migrations.
- Enforce authorization on the server.
- Keep KPI calculation logic in the server layer.
- Prefer focused changes to the existing CSS and JavaScript modules.
- Run `npm test` after making changes.
- Update this README whenever the implemented product capabilities change.
- Never describe a planned capability as an active feature.

---

---

## Document Status

- **Project:** KPI-TRIANGLE
- **Current application brand:** Nabz — KPI Intelligence
- **Demo workspace:** RedTriangle
- **Document:** Product overview, operating guide, technical guide, and future capability summary
- **Language:** English
- **Agent status:** Planned; not included in the current implementation
- **Confidentiality:** Internal use only

