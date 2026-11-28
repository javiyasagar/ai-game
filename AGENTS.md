# HR Fusion Workspace — Instructions for AI Coding Agents

This file is the **single source of truth** for every AI coding assistant operating at the root of this workspace (`Back-end/` + `Fount-end/`), including Antigravity, Claude Code, Cursor, GitHub Copilot, Codex, and Kiro.

Tool-specific root files (`CLAUDE.md`, `.agent/rules/hr-fusion.md`, `.cursor/rules/hr-fusion.mdc`, `.github/copilot-instructions.md`, `.kiro/steering/hr-fusion.md`) point here. **Edit this file, [COMMON_RULES.md](COMMON_RULES.md), and the subproject docs — not the tool wrappers.**

**This is production code.** HR Fusion manages real organizations' HR records, attendance, leave, and payroll. Read the shared rules and relevant skills before writing any code.

---

## 1. Workspace Layout & Key Documents

| Area | Path | Source of Truth & Guides |
| :--- | :--- | :--- |
| **Common / Cross-Repo** | `./` | [COMMON_RULES.md](COMMON_RULES.md) |
| **Back-end (NestJS API)** | `Back-end/` | [Back-end/AGENTS.md](Back-end/AGENTS.md) |
| **Front-end (React 17 UI)** | `Fount-end/` | [Fount-end/AGENTS.md](Fount-end/AGENTS.md), [Fount-end/DESIGN_STANDARDS.md](Fount-end/DESIGN_STANDARDS.md) |

> Note: Some subproject docs refer to the frontend repo as `HR_FUSION_FE`. In this workspace, it lives at `Fount-end/`, and the backend lives at `Back-end/`.

---

## 2. Skills Index (When to Read What)

Root skills live in `.agents/skills/` (Antigravity) and `.claude/skills/` (Claude Code). Load the matching skill(s) before making changes:

| Scope | When | Skill |
| :--- | :--- | :--- |
| **Full-Stack / Common** | Task spans both `Back-end/` and `Fount-end/`, or touches API contracts, permissions, or enums | `hr-fusion-fullstack-contract` |
| **Back-end** | Every task in `Back-end/` | `hr-fusion-be-production-safety` |
| **Back-end** | Adding/changing an endpoint, controller, service, DTO, response, message, or enum | `hr-fusion-be-module-patterns` |
| **Back-end** | Touching Sequelize models, queries, transactions, soft delete, or migrations | `hr-fusion-be-database` |
| **Back-end** | Every code change & before declaring a BE task done | `hr-fusion-be-code-standards` |
| **Front-end** | Every task in `Fount-end/` | `hr-fusion-production-safety` |
| **Front-end** | Creating or changing any UI (pages, forms, modals, tables, badges, styles) | `hr-fusion-ui` (+ `references/components.md`) |
| **Front-end** | Adding/changing labels, constants, endpoints, or API calls | `hr-fusion-api-constants` |
| **Front-end** | Every code change & before declaring an FE task done | `hr-fusion-code-standards` |

---

## 3. Common Cross-Repo Rules (Summary)

Full details live in [COMMON_RULES.md](COMMON_RULES.md). Never violate these across either folder:

1. **Never break the BE ↔ FE contract.** Keep `HandleResponse(statusCode, ResponseData.X, message, data)` intact. Success codes must stay `200` (list/view/delete), `201` (create), or `202` (edit) because FE `checkStatusCodeSuccess` only accepts `200 | 201 | 202`. Keep list keys (`listOf<X>`, `totalPages`, `totalRecordsCount`, `currentPage`, `numberOfRows`, `limit`) and existing DTO/response keys untouched. Additive optional fields only.
2. **Permission & enum parity.** `ModuleName.<X>` in `Back-end/src/libs/utils/enums.ts` must match `moduleName.<X>` in `Fount-end/src/Constant/common.jsx` and the DB `master_module.module_name` row. Never use magic string literals for roles (`Role` enum / FE `SuperAdmin` & `Admin` constants) or statuses.
3. **Strict organization isolation.** BE must scope all tenant reads and writes (lists, view/edit/delete by id, counts, exports, crons) by `user.organizationId` (never trust `organizationId` from body for non-SuperAdmin). FE must use `useSelectedOrganization()` / `getLocalItem("organizationId")` consistently and include it in `useCallback` deps.
4. **Never guess business logic or contracts.** Payroll, overtime, attendance, and leave rules/calculations must not be altered unless explicitly tasked. If field names, permissions, or edge cases are unclear, ask before coding.
5. **Security & hygiene everywhere.** No `console.*`, no `eslint-disable`, no `@ts-ignore`, no new npm packages without explicit approval, no hard-coded secrets/tokens, no logging/toasting PII (Aadhaar, PAN, bank account, salary, OTP, tokens), and never commit `.env`.
6. **Smallest safe diff.** Only edit files required for the task. Do not reformat unrelated files.

---

## 4. Back-end Rules Summary (`Back-end/`)

Full details: [Back-end/AGENTS.md](Back-end/AGENTS.md).

- **Stack:** TypeScript + NestJS 10 + MySQL via Sequelize 6 (`sequelize-typescript`), `class-validator` / `class-transformer`, `passport-jwt`, `@nestjs/swagger`, Winston `Logger`, `moment`, `@nestjs/schedule`. No TypeORM, no Prisma, no raw `mysql2`.
- **Module Pattern:** Copy `Back-end/src/aliased/` (`controller`, `service`, `module`, `dto/`) + `Back-end/src/models/aliased.model.ts`. Thin controllers; business/DB logic in services.
- **Guards & DTOs:** Every protected route requires `@checkRoles(ModuleName.X)`, `@UseGuards(JwtGuard, RolesGuard)`, `@ApiBearerAuth()`, `@ApiOperation`, `@Body('user') user: UserDto`, and a validated DTO with `@ApiProperty` (`@IsOptional()` where optional).
- **Responses & Messages:** Always return via `HandleResponse(statusCode, ResponseData.X, message, data)` (`ResponseData.ERROR` throws). Build messages from `Messages` enum (`src/libs/utils/message.ts`) and fixed values from `src/libs/utils/enums.ts`.
- **Database & Transactions:** `synchronize: true` only creates missing tables. Any new column on an existing table MUST be added to both the model and `src/migrations/migration.service.ts` (nullable or with `DEFAULT`). Never drop/rename columns or use `alter`/`force`. Multi-write ops use `this.sequelize.transaction()` with commit/rollback/rethrow; inside transactions call `this.model.update(values, { where, transaction })` directly (`dbService.update` ignores transactions).
- **Code Standards:** Explicit `any` is banned (ESLint error + pre-commit grep). Parameters must be `camelCase`. Check `src/libs/services/commonFunctions.ts`, `src/libs/utils/commonFunction.ts`, and `src/libs/helper/` before writing helpers.

---

## 5. Front-end Rules Summary (`Fount-end/`)

Full details: [Fount-end/AGENTS.md](Fount-end/AGENTS.md) and [Fount-end/DESIGN_STANDARDS.md](Fount-end/DESIGN_STANDARDS.md).

- **Stack:** JavaScript + JSX only (`.js`/`.jsx`) — **no TypeScript**. React 17 + CRA (`react-scripts 5`), `react-router-dom` v6, Bootstrap 5 / reactstrap utilities + `src/design-system.css` + CSS variables (**no Tailwind**), `formik` + `yup`, `axios` (`src/Api/Service.js`), `react-toastify`, `react-feather` (no inline `<svg>`), `@tanstack/react-table` (`BaseTable`), `moment` / `date-fns`.
- **UI & BaseComponents:** Reuse `src/BaseComponents/*` (`BaseButton`, `BaseInput`, `BaseSelect`, `MultiSelect`, `BaseModal`, `TableContainer`, `ActionDropdown`, `BaseTooltip`, `BaseDatePicker`, `BaseTimePicker`, `BaseCheckbox`, `BaseRadioGroup`). Never write raw `<button>`, `<input>`, `<select>`, `<table>`, `react-select`, reactstrap `Modal`, or `sweetalert2` in pages. Match exact props (`handleChange`/`handleBlur`/`error`/`touched` on `BaseInput`/`BaseSelect`, where `BaseSelect.handleChange(name, value)`). Extend shared components with backward-compatible optional props instead of forking.
- **Themes & Colours:** Never hard-code `#fff`, `#000`, `white`, or `black` for surfaces/text. Use CSS variables (`var(--text-primary)`, `var(--glass-bg)`, `var(--glass-border)`, etc.) so both `html.dark` and `html.light` work.
- **Constants & 3-Layer API:** Zero typed user-visible strings in JSX/toasts; search and reuse `src/Constant/` (`index.jsx`, `<Module>/index.js`, `title.js`, `validation.js`, `common.jsx`). API calls follow `src/Api/apiRoutes.js` -> `src/Api/<module>Api.js` (returns `response?.data`, no `try/catch`) -> page `.then/.catch/.finally` with `checkStatusCodeSuccess(resp?.statusCode)`, `toast`, and loader reset in `.finally()`. Reference: `src/Pages/Aliased/index.jsx` + `src/Api/AliasedApi.js`.
- **Pages, Routes & Safety:** Register new pages in `moduleName` (`src/Constant/common.jsx`), `src/Routes/Routes.jsx` (behind guards), and `src/Layout/SideBar-Layout/Menu.jsx`. Use `?.` with fallbacks (`handleResponse.nullData`), `useMemo` for columns, `useCallback` for fetchers, `DebouncedInput` for search, and never use `dangerouslySetInnerHTML` with API data.

---

## 6. Definition of Done (Verification Before Reporting)

Run checks in the subproject(s) you modified:

- **Inside `Back-end/`** (note: `.husky/pre-commit` checks the whole BE repo):
  ```bash
  npx eslint <changed .ts files> --max-warnings=0
  npx prettier --write <changed files>
  npx tsc --noEmit
  npm run build
  ```
- **Inside `Fount-end/`** (format **only** changed files — do not run Prettier across old legacy files):
  ```bash
  npx eslint <changed files>
  npx prettier --write <changed files>
  ```
- Always finish with the structured report format defined in [COMMON_RULES.md](COMMON_RULES.md) (files changed, API contract changes, DB schema changes, shared code touched, what was verified, what was **not** verified, and risks/follow-ups).

---

## 7. Git Workflow (Only When Asked to Commit)

- Branch from `develop`: BE uses `<name>/<short-description>`; FE uses `bugfix/<initials>-<date>` or `feature/<name>`.
- Use conventional lowercase commit messages (`fix: ...`, `feat: ...`, `refactor: ...`).
- PRs target `develop`. **Never push to `main`, `UAT`, `UAT_deploy`, or `PROD`**, never force-push, and never use `--no-verify`.
