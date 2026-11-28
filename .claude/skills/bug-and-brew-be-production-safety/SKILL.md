---
name: bug-and-brew-be-production-safety
description: Use for every task in Bug and Brew BE, because this is the production API for HR, attendance, leave and payroll of real organizations. Covers the working process (read first, smallest diff, never guess), the frontend API contract, auth and organization isolation, security and personal data, payroll and attendance logic, dates and time zones, performance, files you must not touch, git workflow and the final report.
---

# Production safety — Bug and Brew BE

Real organizations run payroll, attendance and leave on this API. A missing organization
filter leaks one company's salaries to another. A renamed response key breaks the frontend. A
model column without a migration crashes production. Code must be **merge-ready without a refactor**.

## 1. Working process (every task)

1. **Understand the task.** If business behaviour is ambiguous, such as who can do it, what is
   calculated, rounding, or what happens on reject or cancel, **ask before coding**.
2. **Read first.** Open the module you're changing and the reference module `src/aliased/`.
   Find how the frontend calls the endpoint, in `BUG_AND_BREW_FE/src/Api/<module>Api.js` and its page.
3. **Don't guess.** Field names, enum values, status codes, permission module names and
   formulas must come from existing code or the developer.
4. **Smallest correct diff.** No renames, reformatting or "cleanup" outside the task. If you
   spot another bug, report it instead of fixing it silently.
5. **Keep behaviour.** A bug fix must not change unrelated behaviour of the same endpoint.
6. **Verify** with the code-standards checklist, then **report** (section 10).

## 2. The API contract (frontend + staff app depend on it)

- Never rename, remove or change the type of an existing route path, HTTP method, DTO field,
  response key, `data` nesting, enum value or message the client branches on.
- Additive changes only: new optional DTO fields, new response keys, new endpoints.
- Keep success status codes in the 200 / 201 / 202 set. The frontend treats anything else as failure.
- If a breaking change is truly needed, **stop and ask**. It must ship together with a frontend
  change. Say so explicitly in your report.
- When you add or change an endpoint, state the exact route, method, request body and
  response `data` shape in your report, so the frontend can be updated to match.

## 3. Auth, permissions and organization isolation

- Every non-public endpoint: `@checkRoles(ModuleName.X)` + `@UseGuards(JwtGuard, RolesGuard)` + `@ApiBearerAuth()`.
- **Never** remove a guard, weaken `RolesGuard`, change `JwtStrategy`, or add a bypass for a role,
  unless the task is exactly that.
- **Every read and write of tenant data is filtered by `user.organizationId`.** That applies to
  lists, view by id, edit by id, delete by id, counts, reports, exports and crons.
- Verify ownership before update or delete: find with `{ id, organizationId }` first.
- Staff-self endpoints, like the staff app's own leave and attendance, also filter by `user.id`.
  A staff member must never read another staff member's data by changing an id.
- SuperAdmin cross-organization access only works the way the existing module already allows it.
- Role and module checks use enums (`Role.SUPER_ADMIN`, `ModuleName.X`), never string literals.

## 4. Security and personal data

- Secrets and config come only from `process.env` / `ConfigService`: DB, JWT, S3, mail. **Never**
  hard-code them, add fallback secrets (like `|| 'secretKey'`), or commit `.env`.
- Passwords: hash with `bcrypt`, the way `auth-user.service.ts` does. Never return, log or email
  a password hash, OTP or token.
- Personal data like Aadhaar, PAN, bank account, salary, phone, address and documents must not
  appear in logs or error messages, and goes only to authorized roles.
- All input is validated by a DTO. Never pass `dto` straight into a `where` or `update` when it
  could contain fields the user shouldn't set, such as `organizationId`, `role`, `is_deleted`,
  `salary` or `status`. Pick the allowed fields explicitly.
- SQL uses Sequelize operators or `replacements`. No string-built SQL.
- File uploads: reuse `src/libs/helper/multer.ts`. Keep type and size checks, and never trust the
  client file name for storage paths.
- Handlebars templates: use `{{ }}` (escaped) for user data, never `{{{ }}}`, unless the existing
  template already does it for trusted HTML.
- Error responses must not leak stack traces, SQL or internal paths. Let `AllExceptionFilter`
  handle thrown errors.

## 5. Payroll, attendance, leave and overtime

- **Don't change formulas or rules** in `src/payroll/payroll.calculations.ts`,
  `src/libs/services/overtimeCalculation*.ts`, leave balance and proration
  (`calculateProratedLeave`), attendance status (`determineAttendanceStatus`), late rules,
  PF / ESIC / PT / TDS, or salary slip templates, unless that is the task. Report suspected bugs instead.
- When asked to change them: keep rounding consistent with existing code, handle zero and
  missing values, and list before and after results for a few sample inputs in your report.
- Approved or paid payroll and processed attendance must not be silently changed. Follow the
  module's existing status checks (`PayrollRunStatus`, `LeaveStatus`, `OvertimeRequestStatus`…).
- Status transitions are validated, for example only `PENDING` can be approved or rejected. Use
  the existing messages like `Messages.REQUEST_NOT_PENDING`.

## 6. Dates and time

- Use `moment`, the way the module already does. Store and compare dates in the existing
  column format: `DATE` as `'YYYY-MM-DD'`, months as `'YYYY-MM'`.
- Month ranges use `startOf('month')` / `endOf('month')`. Watch for the last day of the month,
  leap years and shifts that cross midnight. See `calculateShiftTimes`.
- Don't introduce a new time zone handling approach. Follow the module's existing code.

## 7. Performance and stability

- Paginate lists (`dbService.paginate`). Never return unbounded tables.
- No DB queries inside loops. Batch with `Op.in`.
- The DB pool is small (4 by default). Avoid huge `Promise.all` query fan-outs and long transactions.
- Heavy work like PDF generation (playwright, pdf-lib), Excel exports or bulk mail must stay
  bounded. Don't hold a transaction open while doing it.
- External calls (S3, mail) must handle failure without leaving half-written data.
  Write to the DB after a successful upload, or clean up on failure.
- The body limit is 200 MB. Don't rely on it for normal endpoints. Validate array sizes in DTOs where sensible.

## 8. Files you must not change unless asked

`package.json`, `package-lock.json`, `eslint.config.mjs`, `.prettierrc`, `tsconfig*.json`,
`nest-cli.json`, `.husky/*`, `.env*`, `src/main.ts`, `SequelizeModule.forRoot` options in
`src/app.module.ts` (adding a model or module to its lists is fine),
`src/libs/services/auth/*`, `src/libs/helper/handleResponse.ts`,
`src/libs/helper/exception-filter/*`, `src/libs/services/db.service.ts`, and existing migration
entries. Also don't commit `logs/`, `dist/` or regenerated `sonar_output.txt`.

Never add an ORM, validation library, logger or framework. If a shared lib file truly needs a
change, keep it backward compatible, grep all usages, and list them in your report.

## 9. Git workflow (only when the developer asks you to commit)

- Branch from `develop` as `<name>/<short-description>`, for example `hiren/bugfix`.
- Conventional lowercase commit messages: `fix: …`, `feat: …`, `refactor: …`.
- PRs target `develop`. **Never push to `main`, `UAT_deploy` or `PROD`.** Never force-push,
  and never use `--no-verify`.

## 10. Final report (always end with this)

```
Changed:            <file> — <one line why>       (one per file)
API contract:       <none | new/changed route, method, request body, response data shape>
DB schema:          <none | new table / new column + migration.service.ts entry>
Shared code touched:<none | file + usages checked>
Verified:           eslint ✔  prettier ✔  tsc ✔  build ✔  <manual checks>
Not verified:       <e.g. "not run against a DB", "frontend not updated">
Risks / follow-ups: <anything a reviewer must look at>
```

Be honest. If you didn't run something or assumed a field name, say so.
