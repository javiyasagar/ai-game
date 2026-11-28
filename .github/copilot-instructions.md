# HR Fusion Workspace — GitHub Copilot Instructions

The full workspace rules live in [AGENTS.md](../AGENTS.md) and [COMMON_RULES.md](../COMMON_RULES.md) at the root, alongside [Back-end/AGENTS.md](../Back-end/AGENTS.md) and [Fount-end/AGENTS.md](../Fount-end/AGENTS.md). Read them, plus the relevant skills:

- Full-stack / contract / permissions: [.agents/skills/hr-fusion-fullstack-contract/SKILL.md](../.agents/skills/hr-fusion-fullstack-contract/SKILL.md)
- Back-end (`Back-end/`):
  - [.agents/skills/hr-fusion-be-production-safety/SKILL.md](../.agents/skills/hr-fusion-be-production-safety/SKILL.md)
  - [.agents/skills/hr-fusion-be-module-patterns/SKILL.md](../.agents/skills/hr-fusion-be-module-patterns/SKILL.md)
  - [.agents/skills/hr-fusion-be-database/SKILL.md](../.agents/skills/hr-fusion-be-database/SKILL.md)
  - [.agents/skills/hr-fusion-be-code-standards/SKILL.md](../.agents/skills/hr-fusion-be-code-standards/SKILL.md)
- Front-end (`Fount-end/`):
  - [.agents/skills/hr-fusion-production-safety/SKILL.md](../.agents/skills/hr-fusion-production-safety/SKILL.md)
  - [.agents/skills/hr-fusion-ui/SKILL.md](../.agents/skills/hr-fusion-ui/SKILL.md) and [components.md](../.agents/skills/hr-fusion-ui/references/components.md)
  - [.agents/skills/hr-fusion-api-constants/SKILL.md](../.agents/skills/hr-fusion-api-constants/SKILL.md)
  - [.agents/skills/hr-fusion-code-standards/SKILL.md](../.agents/skills/hr-fusion-code-standards/SKILL.md)

Hard rules (also apply to inline completions):

- **Common:** Never guess API contracts, permission module names, or payroll/attendance/leave logic. Keep `HandleResponse` (`200`/`201`/`202` success) and `ModuleName` / `moduleName` parity. No `console.*`, no `eslint-disable`, no `@ts-ignore`, no new npm packages, no hard-coded secrets or PII in logs/toasts.
- **Back-end (`Back-end/`):** NestJS 10 + Sequelize + MySQL + TypeScript. Copy `src/aliased/` and `src/models/aliased.model.ts`. Protected endpoints need `@checkRoles(ModuleName.X)`, `@UseGuards(JwtGuard, RolesGuard)`, `@ApiBearerAuth()`, `@ApiOperation`, `@Body('user') user: UserDto`, and validated DTOs with `@ApiProperty`. Scope every query by `user.organizationId`. New columns on existing tables need `src/migrations/migration.service.ts`. Multi-write ops use `this.sequelize.transaction()` and `model.update(..., { where, transaction })` (not `dbService.update`). No `any`; `camelCase` parameters.
- **Front-end (`Fount-end/`):** JavaScript/JSX only (React 17, CRA). No TypeScript, no Tailwind. Reuse `src/BaseComponents/*` (`handleChange`/`handleBlur`/`error`/`touched`; `BaseSelect.handleChange(name, value)`). Bootstrap utilities + CSS variables only. All text/enums/options come from `src/Constant/`. Use the 3-layer API pattern (`apiRoutes.js` -> `<module>Api.js` -> page `.then/.catch/.finally` with `checkStatusCodeSuccess`). Register new pages in `moduleName`, `Routes.jsx`, `Menu.jsx`. Use `?.` fallbacks and no `dangerouslySetInnerHTML`.
- **Verification & Report:** Run `npx eslint`, `npx prettier --write` (changed files only on FE), plus `tsc --noEmit` and `npm run build` on BE. End with files changed, API contract, DB schema, shared code touched, verified/unverified checks, and risks.
