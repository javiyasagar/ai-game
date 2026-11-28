---
name: bug-and-brew-fullstack-contract
description: >-
  Use whenever a task spans both Back-end/ and Fount-end/, adds or modifies an API
  endpoint consumed by the frontend, introduces a new permission module or enum,
  or requires coordinated full-stack verification and reporting across Bug and Brew.
---

# Bug and Brew Full-Stack Contract & Cross-Repo Workflow

Use this skill alongside the repo-specific skills whenever work touches both `Back-end/` and `Fount-end/` (referred to in some subproject docs as `BUG_AND_BREW_FE`), or whenever a backend change affects frontend consumers.

## 1. Read Before Writing

Open the matching reference files on **both** sides before editing:

| Layer | Back-end (`Back-end/`) | Front-end (`Fount-end/`) |
| :--- | :--- | :--- |
| Rules | `AGENTS.md`, `COMMON_RULES.md`, `Back-end/AGENTS.md` | `Fount-end/AGENTS.md`, `Fount-end/DESIGN_STANDARDS.md` |
| Reference module | `src/aliased/*` + `src/models/aliased.model.ts` | `src/Pages/Aliased/index.jsx` + `src/Api/AliasedApi.js` + `src/Constant/Aliased/index.js` |
| Permissions / Enums | `src/libs/utils/enums.ts` (`ModuleName`, `Role`, statuses) | `src/Constant/common.jsx` (`moduleName`), `src/Constant/index.jsx` (`SuperAdmin`, `Admin`) |
| Routes / API | Controller `@Controller('<entity>')` + `@Post/@Get/@Put/@Delete` | `src/Api/apiRoutes.js` + `src/Routes/Routes.jsx` + `src/Layout/SideBar-Layout/Menu.jsx` |

---

## 2. End-to-End Contract Alignment Checklist

### A. Routes, Methods & Status Codes
- Keep paths, HTTP methods, and success status codes aligned:
  - List / search: `POST <entity>/listOf<Entity>` -> `HttpStatus.OK` (`200`)
  - Create: `POST <entity>/create<Entity>` -> `HttpStatus.CREATED` (`201`, `data` = new `id`)
  - View: `GET <entity>/view<Entity>/:id` -> `HttpStatus.OK` (`200`)
  - Edit: `PUT <entity>/edit<Entity>` -> `HttpStatus.ACCEPTED` (`202`)
  - Delete: `DELETE <entity>/delete<Entity>/:id` -> `HttpStatus.OK` (`200`)
- BE **must** return `HandleResponse(statusCode, ResponseData.X, message, data)` and use `200 | 201 | 202` for success. FE **must** check `checkStatusCodeSuccess(resp?.statusCode)` (which only treats `200 | 201 | 202` as success).
- Never rename or remove an existing route, DTO property, response key, or enum value. Only make **additive** optional changes unless the developer explicitly approves a coordinated breaking change.

### B. Request & Response Shapes
- **List request** (`ListOfDataDto` <-> `useTableQueryParams`):
  - `{ search, order: [columnName, sortOrder], pageSize, pageNumber, condition }`
- **List response `data` object**:
  - `{ listOf<Entity>, totalPages, totalRecordsCount, currentPage, numberOfRows, limit }`
- **Field naming**: Match `snake_case` DB columns, BE DTO properties, FE `accessorKey` / form field names, and FE payload keys identically.
- **Null safety**: FE must read API data with `?.` and fallbacks (`resp?.data?.listOfX || []`, `handleResponse.nullData` for empty display values).

### C. Permissions, Roles & Organization Scoping
1. **New permission module:**
   - Add `ModuleName.<FEATURE>` in `Back-end/src/libs/utils/enums.ts`.
   - Add `moduleName.<Feature>` in `Fount-end/src/Constant/common.jsx` with the **exact same string value**.
   - Confirm with the developer that the matching `master_module.module_name` row exists (or will be seeded) in MySQL.
2. **Roles:** Use BE `Role` enum and FE `SuperAdmin` / `Admin` constants. Never hard-code `'SuperAdmin'`.
3. **Organization isolation:**
   - BE scopes every tenant query (including `findOne` by `id` for view/edit/delete) by `user.organizationId`, ignoring any `organizationId` sent by non-SuperAdmin clients.
   - FE reads the active organization via `useSelectedOrganization()` or `getLocalItem("organizationId")` (matching neighbouring screens) and includes it in fetch `useCallback` deps.

### D. Dates, Validation & Messages
- **Dates:** Payloads use `"YYYY-MM-DD"` (dates) or `"YYYY-MM"` (months) via `moment`. FE `BaseDatePicker` displays `"DD-MM-YYYY"` by default.
- **Validation parity:** FE `yup` required/format rules (`src/Constant/validation.js`) must match BE `class-validator` DTO rules (`@IsNotEmpty()`, `@IsOptional()`, lengths, regexes).
- **Messages:** BE constructs messages from `Messages` enum (`src/libs/utils/message.ts`); FE displays server `resp?.message` directly in `toast.success` / `toast.error` and keeps UI labels/placeholders in `src/Constant/`.

---

## 3. Verification & Reporting

Run verification in each modified folder:

```bash
# In Back-end/
npx eslint <changed .ts files> --max-warnings=0
npx prettier --write <changed files>
npx tsc --noEmit
npm run build

# In Fount-end/ (only changed files!)
npx eslint <changed files>
npx prettier --write <changed files>
```

End with the unified report from [COMMON_RULES.md](../../../COMMON_RULES.md) covering both `Back-end/` and `Fount-end/`, exact route/payload/response `data` shapes, DB migrations, shared code usages checked, verified checks, unverified runtime/DB/browser items, and risks.
