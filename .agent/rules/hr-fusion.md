# HR Fusion Workspace Rules (Antigravity)

Source of truth: `AGENTS.md` and `COMMON_RULES.md` at the workspace root, plus `Back-end/AGENTS.md` and `Fount-end/AGENTS.md`. Read them at the start of every task.

Load the relevant skill(s) from `.agents/skills/`:
- Cross-repo / contract / permissions: `.agents/skills/hr-fusion-fullstack-contract/SKILL.md`
- Back-end (`Back-end/`): `hr-fusion-be-production-safety`, `hr-fusion-be-module-patterns`, `hr-fusion-be-database`, `hr-fusion-be-code-standards`
- Front-end (`Fount-end/`): `hr-fusion-production-safety`, `hr-fusion-ui` (+ `references/components.md`), `hr-fusion-api-constants`, `hr-fusion-code-standards`

Hard rules across the workspace:

## Common
- Production HR, attendance, leave, and payroll code: never guess field names, endpoints, permission module names, or calculation formulas. Ask instead.
- Never break the BE <-> FE contract: success codes stay `200` / `201` / `202`, responses keep `HandleResponse` shape (`statusCode`, `message`, `data`), list keys stay `listOf<X>` / `totalPages` / `totalRecordsCount` / `numberOfRows`.
- `ModuleName.<X>` (`Back-end/src/libs/utils/enums.ts`) must match `moduleName.<X>` (`Fount-end/src/Constant/common.jsx`) and DB `master_module.module_name`.
- No `console.*`, no `eslint-disable`, no `@ts-ignore`, no new npm dependencies, no hard-coded secrets, no PII in logs/toasts, and never commit `.env*`.
- Smallest correct diff; touch only files needed for the task.

## Back-end (`Back-end/`)
- NestJS 10 + Sequelize (`sequelize-typescript`) + MySQL, TypeScript. No TypeORM or Prisma.
- Copy `src/aliased/` and `src/models/aliased.model.ts`. Thin controllers; logic in services.
- Protected routes require `@checkRoles(ModuleName.X)`, `@UseGuards(JwtGuard, RolesGuard)`, `@ApiBearerAuth()`, `@ApiOperation`, `@Body('user') user: UserDto`, and class-validator DTOs with `@ApiProperty`.
- Scope every tenant query by `user.organizationId` (including view/edit/delete by id). Never trust `organizationId` from body for non-SuperAdmin.
- Use `Messages` enum and `src/libs/utils/enums.ts` (no magic strings). New columns on existing tables require BOTH model updates and `src/migrations/migration.service.ts` entries (nullable or with `DEFAULT`). Never drop/rename columns or use `alter`/`force`.
- Multi-write ops use `this.sequelize.transaction()`; inside transactions call `this.model.update(..., { where, transaction })` directly (`dbService.update` ignores transactions).
- No `any`; parameters are `camelCase`. Run `npx eslint <files> --max-warnings=0`, `npx prettier --write <files>`, `npx tsc --noEmit`, `npm run build`.

## Front-end (`Fount-end/`)
- JavaScript/JSX only (React 17, CRA). No TypeScript, no Tailwind.
- Reuse `src/BaseComponents/*` (`BaseButton`, `BaseInput`, `BaseSelect`, `BaseModal`, `TableContainer`, `ActionDropdown`, `BaseTooltip`, `BaseDatePicker`…). Match exact props (`handleChange`/`handleBlur`/`error`/`touched`; `BaseSelect.handleChange(name, value)`).
- Layout uses Bootstrap utilities; colours use CSS variables (`var(--text-primary)`, `var(--glass-bg)`, etc.) for both dark and light themes.
- All user-visible text, enums, and options come from `src/Constant/` (reuse before adding). API calls use the 3-layer pattern: `src/Api/apiRoutes.js` -> `src/Api/<module>Api.js` -> page `.then/.catch/.finally` with `checkStatusCodeSuccess(resp?.statusCode)`.
- Register new pages in `moduleName`, `src/Routes/Routes.jsx`, and `src/Layout/SideBar-Layout/Menu.jsx`. Scope by `useSelectedOrganization()` / `getLocalItem("organizationId")`. Null-safe rendering (`?.` + `handleResponse.nullData`); no `dangerouslySetInnerHTML`.
- Run `npx eslint <changed files>` and `npx prettier --write <changed files>` on changed files only.

## Final Report
End every response with: files changed, API contract changes, DB schema changes, shared code touched, what was verified, what was NOT verified, and risks/follow-ups.
