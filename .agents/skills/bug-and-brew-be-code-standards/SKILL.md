---
name: bug-and-brew-be-code-standards
description: Use for every code change in Bug and Brew BE and always before declaring a task done. Explains the strict whole-repo pre-commit hook (ESLint with zero warnings, any and console.log greps, Prettier on everything, tsc, build), the typescript-eslint and naming-convention rules, TypeScript typing rules, and a mandatory self-review checklist.
---

# Bug and Brew BE code standards — pass the hook the first time

## The pre-commit hook checks the WHOLE repo

`.husky/pre-commit` blocks the commit if any of these fail. They run on **all tracked files**,
not just your staged ones:

| Check                                       | What it means for you                                                      |
| ------------------------------------------- | -------------------------------------------------------------------------- |
| `eslint <all ts/js files> --max-warnings=0` | **Warnings count as errors.** An unused variable (warn) blocks the commit. |
| `grep "console.log" ./src`                  | No `console.log` anywhere in `src`, including comments.                    |
| `grep '[:<]\s*any\b' ./src`                 | No `: any` / `<any>` type annotations.                                     |
| `prettier --check .`                        | Every file, including `.md` and `.json`, must be Prettier-formatted.       |
| `tsc --noEmit`                              | No type errors anywhere.                                                   |
| `npm run build`                             | Nest build must succeed.                                                   |

If you break one file, nobody on the team can commit. Run the checks before you finish.

## ESLint rules (`eslint.config.mjs`)

| Rule                                                          | What to do                                                                                                                                                                                                                                                                                                                                                                            |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@typescript-eslint/no-explicit-any` (error)                  | Never write `any`. Use a real type, an interface in `src/libs/utils/interface.ts` / `modelInterface.ts`, a model type (`Aliased`), `Record<string, unknown>`, or `unknown` + narrowing. Catch blocks: `catch (error: unknown)` and then `error instanceof Error ? error.message : String(error)`.                                                                                     |
| `no-console` (error)                                          | Use Nest `Logger` (`Logger.log`, `Logger.error`, or `private readonly logger = new Logger(X.name)`).                                                                                                                                                                                                                                                                                  |
| `@typescript-eslint/no-unused-vars` (warn, but blocks commit) | Remove unused imports and variables. Prefix intentionally unused params with `_`.                                                                                                                                                                                                                                                                                                     |
| `naming-convention` (error)                                   | Variables: camelCase, UPPER_CASE or snake_case. Functions: camelCase or PascalCase. **Parameters: camelCase only**, so `user`, `dto`, `staffId` and never `staff_id` as a function parameter. Destructured fields like `const { aliased_name } = dto` are fine. Private and protected members: camelCase, PascalCase or UPPER_CASE. Classes, interfaces, enums and types: PascalCase. |
| `recommended-type-checked`                                    | `await` every promise or mark it with `void`, which is `no-floating-promises`. Don't pass async functions where a sync callback is expected (`no-misused-promises`). Only `async` functions that actually `await` (`require-await`). Don't `await` non-promises. Don't stringify objects in template literals (`no-base-to-string`).                                                  |
| `eslint-disable`, `@ts-ignore`, `@ts-expect-error`            | **Never add them** to get past a rule. Fix the type.                                                                                                                                                                                                                                                                                                                                  |

## Prettier (`.prettierrc`)

Single quotes, trailing commas everywhere, and defaults otherwise: 80-column print width, 2-space
indent, semicolons. Format what you changed:

```bash
npx prettier --write src/aliased/aliased.service.ts src/aliased/dto/aliased.dto.ts
```

## TypeScript

- Every service method has an explicit return type, usually `Promise<StatusRO>`.
- Type injected models as `typeof ModelName`, and results as `ModelName` / `ModelName[]`.
- New shared shapes go in `src/libs/utils/interface.ts` (or `modelInterface.ts`). Feature-only
  types go next to the feature.
- `strictNullChecks` is off, so the compiler won't catch null bugs. **Guard nulls yourself**
  with `?.` and explicit checks, especially on `findOne` results and `include`d associations.
- No `as unknown as X` double casts to silence errors.

## Files and naming

- Feature folder and files are kebab-case: `leave-app/leave-app.service.ts`.
- Classes: `LeaveAppService`, `LeaveAppController`, `AddLeaveDto`, `EditLeaveDto`, `ListOfLeaveDto`.
- Methods: camelCase verb + entity, such as `createAliased`, `listOfAliased`, `viewAliased`,
  `editAliased`, `deleteAliased`.
- One feature module per folder. Don't put a new feature's endpoints into an unrelated controller.

## Tests

Existing `*.spec.ts` files are mostly generated stubs, and tests are commented out in the hook.

- Don't delete or break existing spec files. If you change a constructor, update the spec's
  `providers` so `npm test` still compiles.
- For new pure calculation helpers, such as payroll, overtime, leave or time math, add a focused
  `*.spec.ts` when the developer asks for tests or the logic is complex.

## Self-review checklist (before saying "done")

```bash
npx eslint <changed .ts files> --max-warnings=0
npx prettier --write <changed files>
npx tsc --noEmit
npm run build
git diff --stat
```

- [ ] ESLint: 0 errors, **0 warnings** on changed files.
- [ ] No `any`, `console.*`, `eslint-disable` or `@ts-ignore`.
- [ ] `tsc --noEmit` and `npm run build` pass.
- [ ] Every endpoint has guards, `@checkRoles`, Swagger decorators and a validated DTO.
- [ ] Responses use `HandleResponse`. Messages come from `Messages`, and fixed values from enums.
- [ ] Every query is scoped by organization, including view, edit and delete by id.
- [ ] Multi-write operations use a transaction, with no `dbService.update` inside it.
- [ ] A new column on an existing table has an entry in `migration.service.ts`.
- [ ] No existing route, DTO field, response key or enum value was renamed or removed.
- [ ] The diff only touches files related to the task.
