## What changed

<!-- One line per file or area across Back-end/ and/or Fount-end/. Link the task or ticket. -->

## API contract

<!-- "None", or list each new or changed route: method, path, request body, response data shape, and FE/BE alignment. -->

## Database

<!-- "None", or new tables, and new columns with their migration.service.ts entry. -->

## Checklist (see AGENTS.md & COMMON_RULES.md)

### Common
- [ ] API contract is backward compatible (`HandleResponse`, `200`/`201`/`202` success, `listOf<X>` pagination keys).
- [ ] `ModuleName.<X>` (BE) and `moduleName.<X>` (FE) match `master_module.module_name` if a module was added.
- [ ] Organization scoping enforced on BE (`user.organizationId`) and respected on FE (`useSelectedOrganization()` / `getLocalItem("organizationId")`).
- [ ] Payroll, overtime, leave, and attendance formulas are unchanged, or the change is intentional and documented.
- [ ] No secrets or PII in code, logs, or toasts. No `console.*`, `eslint-disable`, or `@ts-ignore`.
- [ ] Only files related to this task are changed.

### Back-end (`Back-end/`, if touched)
- [ ] Follows `src/aliased/` module shape: thin controller, service logic, class-validator DTO with `@ApiProperty`.
- [ ] Every protected route has `@checkRoles`, `JwtGuard` + `RolesGuard`, `@ApiBearerAuth()`, and `@ApiOperation`.
- [ ] Messages come from `Messages` and fixed values from `enums.ts`.
- [ ] Multi-write operations use `this.sequelize.transaction()` without `dbService.update` inside it.
- [ ] `eslint --max-warnings=0`, `prettier`, `tsc --noEmit`, and `npm run build` pass.

### Front-end (`Fount-end/`, if touched)
- [ ] Uses `src/BaseComponents/*`. No raw button, input, select, table, or modal; no Tailwind or TypeScript.
- [ ] CSS variables and Bootstrap utilities only (checked in dark and light themes).
- [ ] All text, enums, and options come from `src/Constant/` with no duplicate constants.
- [ ] API calls follow `apiRoutes.js` -> `<module>Api.js` -> page with `checkStatusCodeSuccess`.
- [ ] Null-safe rendering (`?.` + fallbacks) and shared code backward compatibility verified.
- [ ] `npx eslint` and `npx prettier --write` passed on changed files only.

## Not verified / risks

<!-- Be explicit: not run against MySQL, not tested in browser, assumed field names, shared code impact. -->

## AI-assisted?

- [ ] Yes. Tool used: <!-- Antigravity / Claude / Cursor / Copilot / Codex / Kiro -->
