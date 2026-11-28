# Bug and Brew — Common Rules (Back-end & Front-end)

This document defines the shared rules, contracts, and engineering standards that apply across **both** `Back-end/` (NestJS + Sequelize + MySQL) and `Fount-end/` (React 17 + Bootstrap + Axios).

For stack-specific rules, also read:
- Root entrypoint: [AGENTS.md](AGENTS.md)
- Back-end rules: [Back-end/AGENTS.md](Back-end/AGENTS.md)
- Front-end rules: [Fount-end/AGENTS.md](Fount-end/AGENTS.md) and [Fount-end/DESIGN_STANDARDS.md](Fount-end/DESIGN_STANDARDS.md)

---

## 1. Production Mindset & Working Process

Real companies run attendance, leave, employee records, and payroll on this codebase. Every change must be **merge-ready without a follow-up refactor**.

1. **Understand before coding.** If business logic, permissions, status transitions, rounding, or edge cases are ambiguous, **ask first**. Never invent requirements.
2. **Read reference code first.**
   - Back-end reference feature: `Back-end/src/aliased/` + `Back-end/src/models/aliased.model.ts`
   - Front-end reference feature: `Fount-end/src/Pages/Aliased/index.jsx` + `Fount-end/src/Api/AliasedApi.js` + `Fount-end/src/Constant/Aliased/index.js`
3. **Check both sides for contract work.** Whenever changing an endpoint, DTO, response, status enum, or permission module, inspect both the BE controller/service/DTO and the FE `apiRoutes.js` / `<module>Api.js` / page caller.
4. **Smallest correct diff.** Touch only files required for the task. Never refactor, rename, or reformat unrelated code. Report any unrelated bugs you notice instead of silently editing them.
5. **Preserve existing behavior.** Bug fixes must not alter unrelated behavior on the same endpoint or screen.

---

## 2. Cross-Repo API Contract

The frontend and staff app (`leave-app`) depend on exact route paths, HTTP methods, request keys, status codes, and response shapes.

### Response Envelope & Status Codes
- Every BE endpoint returns via `HandleResponse(statusCode, ResponseData.X, message, data)`:
  ```json
  {
    "statusCode": 200,
    "message": "...",
    "data": {}
  }
  ```
- **Success status codes:**
  - `200` (`HttpStatus.OK`): list, view, dropdown, delete
  - `201` (`HttpStatus.CREATED`): create (`data` typically returns created `id`)
  - `202` (`HttpStatus.ACCEPTED`): edit / update
- FE checks success exclusively via `checkStatusCodeSuccess(resp?.statusCode)`, which **only accepts `200`, `201`, and `202`**. Any other status code is treated as an error.
- **Error status codes:** `400` Bad Request, `403` Forbidden, `404` Not Found, `409` Conflict (duplicate/business rule failure).
- **Backward compatibility:** Never rename, remove, or change the type of an existing route, HTTP method, DTO field, response key, `data` nesting, or enum value. Only make **additive** changes (optional DTO fields, new response keys, new endpoints). If a breaking change is unavoidable, stop and ask — BE and FE must ship together.

### Standard CRUD & Pagination Shapes
- **Naming & HTTP verbs:**
  - List / search: `POST <entity>/listOf<Entity>`
  - Create: `POST <entity>/create<Entity>`
  - View: `GET <entity>/view<Entity>/:id`
  - Edit: `PUT <entity>/edit<Entity>`
  - Delete: `DELETE <entity>/delete<Entity>/:id`
- **Standard list request body** (`ListOfDataDto` <-> `useTableQueryParams`):
  ```json
  {
    "search": "",
    "order": ["id", "desc"],
    "pageSize": 10,
    "pageNumber": 1,
    "condition": {}
  }
  ```
- **Standard list response `data` shape:**
  ```json
  {
    "listOf<Entity>": [],
    "totalPages": 1,
    "totalRecordsCount": 0,
    "currentPage": 1,
    "numberOfRows": 0,
    "limit": 10
  }
  ```
- **Field casing:** DB columns, BE DTO fields, and FE API payloads/accessors are primarily `snake_case` (except standard fields like `organizationId`, `createdAt`, `updatedAt`). Never invent camelCase/snake_case mismatches between BE DTOs and FE payloads.

---

## 3. Auth, Permissions & Organization Isolation

1. **Module permission alignment:**
   - BE `ModuleName.<X>` in `Back-end/src/libs/utils/enums.ts`
   - FE `moduleName.<X>` in `Fount-end/src/Constant/common.jsx`
   - Both string values **must match `master_module.module_name` in the database exactly**. Master modules are not auto-seeded in code — always confirm with the developer when adding a new module.
2. **Role checks use constants/enums, never string literals:**
   - BE: `Role` enum in `src/libs/utils/enums.ts` (`Role.SUPER_ADMIN`, etc.)
   - FE: `SuperAdmin` and `Admin` constants in `src/Constant/index.jsx`
3. **Mandatory organization scoping:**
   - **Back-end:** Every query on tenant data (list, view by id, edit by id, delete by id, counts, exports, crons) must filter by `user.organizationId` (allowing cross-org access only where SuperAdmin patterns already permit it). Never trust `organizationId` from the request body for non-SuperAdmin users. Staff-self endpoints must also filter by `user.id`.
   - **Front-end:** Read the active organization using `useSelectedOrganization()` or `getLocalItem("organizationId")` matching neighbouring pages, pass it in payloads where expected, and include it in fetch `useCallback` dependency arrays so switching organizations reloads data cleanly.
4. **Never weaken guards:** Do not remove `JwtGuard` / `RolesGuard` / `@checkRoles` on BE or `ProtectedRoute` / `PrivateRoute` on FE.

---

## 4. Protected Business Domain Logic

Do **not** modify calculation formulas, rounding, or status transition rules unless that is explicitly the task:
- **Back-end:** `src/payroll/payroll.calculations.ts`, `src/libs/services/overtimeCalculation*.ts`, `calculateProratedLeave`, `determineAttendanceStatus`, `calculateShiftTimes`, PF/ESIC/PT/TDS logic, and salary slip templates.
- **Front-end:** `src/Constant/HR/payrollCalculations.js`, overtime/late-entry/leave balance helpers, and payslip generators.
- If you suspect a bug in business logic, document it in your report instead of changing it unasked.

---

## 5. Dates, Time Zones & Money

- Use `moment` (installed in both BE and FE; `date-fns` is also available in FE). Do not add `dayjs` or `luxon`.
- **Canonical API payload formats:**
  - Full dates: `"YYYY-MM-DD"`
  - Month filters/payroll months: `"YYYY-MM"`
  - FE `BaseDatePicker` display default: `"DD-MM-YYYY"`
- Never rely on `new Date("YYYY-MM-DD")` implicit parsing (time zone shifts). Always parse and format explicitly with `moment(value, format)`.
- Keep existing rounding and currency formatting consistent with neighbouring code. On FE, coerce API numeric strings with `Number(x) || 0` before math.

---

## 6. Security & Sensitive Data

- **Secrets:** Never hard-code DB credentials, JWT secrets, AWS S3 keys, mail passwords, or API URLs. Use `process.env` / `ConfigService` on BE and `REACT_APP_*` (only inside `src/Api/Service.js`) on FE. **Never commit `.env*`.**
- **PII protection:** Never log, toast, or expose passwords, hashes, OTPs, JWT tokens, Aadhaar, PAN, bank account numbers, or salary details in logs, error responses, or console output.
- **Injection safety:**
  - BE: Use Sequelize operators / `replacements` / `bind` — never string-concatenated SQL. Escape Handlebars variables with `{{ }}`.
  - FE: Never use `dangerouslySetInnerHTML` with API or user content, `eval`, or `new Function`. External links require `target="_blank" rel="noopener noreferrer"`.

---

## 7. Shared Code Quality & Tooling Discipline

- **No `console.*`** anywhere in `src/` (enforced by ESLint and `.husky/pre-commit` in both repos). Use Nest `Logger` on BE and `logError` (`src/utils/logger.js`) on FE.
- **No `eslint-disable`, `@ts-ignore`, or `@ts-expect-error`.** Fix the underlying code or types.
- **No new npm packages** in either repo without explicit developer approval.
- **Reuse existing helpers and components:**
  - BE: `DbService`, `HandleResponse`, `Messages`, `enums.ts`, `commonFunctions.ts`.
  - FE: `src/BaseComponents/*`, `src/Constant/*`, `src/utils/*`, `src/design-system.css`.
- **Do not touch protected infrastructure files unless explicitly asked:**
  - BE: `package.json`, `package-lock.json`, `eslint.config.mjs`, `.prettierrc`, `tsconfig*.json`, `nest-cli.json`, `.husky/*`, `.env*`, `src/main.ts`, `SequelizeModule.forRoot` options, `src/libs/services/auth/*`, `src/libs/helper/handleResponse.ts`, `src/libs/helper/exception-filter/*`, `src/libs/services/db.service.ts`, existing migration entries.
  - FE: `package.json`, `package-lock.json`, `.eslintrc.js`, `.prettierrc`, `.husky/*`, `.env*`, `public/*`, `build/*`, `src/index.js`, `src/App.js`, `src/Api/Service.js`, `src/Routes/ProtectedRoute.jsx`.
- **Shared code changes must be backward compatible.** Always grep all usages before modifying shared libs (`BaseComponents`, `Constant/common.jsx`, `Routes`, `Layout`, `commonFunctions`, `db.service`, `enums.ts`) and list checked usages in your report.

---

## 8. Git & Commit Rules (Only When Asked to Commit)

- Branch from `develop`:
  - BE: `<name>/<short-description>` (e.g., `hiren/bugfix`)
  - FE: `bugfix/<initials>-<date>` or `feature/<short-description>`
- Conventional lowercase commits: `fix: <what>`, `feat: <what>`, `refactor: <what>`.
- PRs target `develop`.
- **Never** push to `main`, `UAT`, `UAT_deploy`, or `PROD`. Never force-push. Never use `--no-verify`.
- Never commit `.env*`, `node_modules/`, `dist/`, `build/`, `logs/`, or `sonar_output.txt`.

---

## 9. Unified Final Report Format

Always end every implementation response with this honest verification summary:

```text
Changed:             <repo/file> — <one line why>   (one line per file)
API contract:        <none | route, method, request body, response data shape, FE/BE alignment>
DB schema:           <none | new table / new column + migration.service.ts entry>
Shared code touched: <none | file + usages checked>
Verified:            <e.g. BE: eslint ✔ prettier ✔ tsc ✔ build ✔ | FE: eslint ✔ prettier ✔>
Not verified:        <e.g. "not run against MySQL", "not tested in browser", "assumed field X">
Risks / follow-ups:  <anything a reviewer must check, e.g. master_module DB row>
```
