---
name: bug-and-brew-production-safety
description: Use for every task in Bug and Brew FE, because this is production code used by real organizations for HR, attendance and payroll. Covers the working process (read first, minimal diff, never guess business logic), safe changes to shared code, routes and permissions, multi-organization data, null-safe rendering, forms, security, performance, dates and money, git workflow, and the final report format.
---

# Production safety — get it right the first time

This app runs in production. Payroll, attendance, leave and salary data belong to real
employees. A wrong field name, a missed permission check or a broken shared component can
affect every organization. Code you write must be **merge-ready without a refactor**.

## 1. Working process (every task)

1. **Understand the task.** If the request is ambiguous about business behaviour, such as who
   can see it, what is calculated, or what happens on reject, **ask before coding**. Don't guess.
2. **Read before writing.** Open the file you will change, plus one similar existing feature.
   Copy that feature's structure, naming and imports.
3. **Never invent backend contracts.** Request payload keys, response field names
   (`resp?.data?.listOfX`), endpoint paths and status values must come from existing code, the
   task, or the developer. If unknown, ask. Don't write `resp.data.items` hoping it's right.
4. **Smallest correct diff.** Touch only what the task needs. No renaming, reordering imports,
   reformatting, or "while I'm here" refactors in lines you weren't asked to change.
5. **Keep existing behaviour.** When fixing a bug, don't change unrelated behaviour on the same
   screen. If you think something else is wrong, mention it in your report instead of changing it.
6. **Verify**, then report (section 12).

## 2. Changing shared code — highest risk

These files are used by many screens:

| File / folder                                                                     | Used by                       |
| --------------------------------------------------------------------------------- | ----------------------------- |
| `src/BaseComponents/*`                                                            | 30+ pages                     |
| `src/Constant/common.jsx`, `src/Constant/index.jsx`, `src/Constant/validation.js` | almost every page             |
| `src/Api/Service.js` (axios instances, 401 handling)                              | every API call                |
| `src/Routes/*` (`Routes.jsx`, `ProtectedRoute.jsx`, `PrivateRoute.jsx`)           | navigation and access control |
| `src/Layout/*`, `src/design-system.css`, `src/App.css`, `src/hr.css`              | the whole app                 |
| `src/Pages/OrganizationContext`, `src/_helper/loading`                            | global state                  |

Before changing any of them:

- **Find every usage first**, for example `grep -rn "BaseSelect" src --include=*.jsx`, and check
  that each one still works.
- **Backward compatible only.** Add new optional props with defaults that keep today's
  behaviour. Never rename, remove or change the meaning of an existing prop, export, constant
  value, CSS class or variable.
- **Never edit an existing constant's value** to fit your screen, because other screens show it
  too. Add a new constant instead.
- **Global CSS:** scope new rules with a specific class. Never restyle a bare element
  (`button`, `table`, `.card`, `.btn`) globally.
- **Don't touch** `Service.js` interceptors, `ProtectedRoute.jsx` access logic, or auth and
  token handling unless the task is specifically about them.
- List every shared file you changed in your report, with the usages you checked.

## 3. Routes, menu and permissions

Adding a page means following the existing three-step registration:

1. **Module name:** add it to `moduleName` in `src/Constant/common.jsx`, if the page belongs to
   a new permission module. Its value must match the backend `module_name` exactly. Ask if unknown.
2. **Route:** add an entry to the `routes` array in `src/Routes/Routes.jsx`:
   ```js
   {
     path: `/myFeature`,
     Component: <MyFeature />,
     module_name: moduleName.MyFeature,
     parent_path: `/parentList`, // only for detail/edit pages under a list
   },
   ```
   HR staff sub-pages wrap in `<HrLayout component={<X />} />` like their neighbours. Heavy pages
   may use `lazy()` + `<Suspense>` as `StaffAttendance` does.
3. **Menu:** add the item in `src/Layout/SideBar-Layout/Menu.jsx` next to related items, using the
   same object shape (`path`, `title`, `type: "link"`, `icon` from react-feather).

Rules:

- Every authenticated page goes through the existing route guards. **Never** bypass
  `ProtectedRoute` / `PrivateRoute` or add a route outside the `routes` array.
- Role checks compare against constants: `SuperAdmin` and `Admin` from `src/Constant/index.jsx`,
  `getLocalItem("role")`. Don't type `"SuperAdmin"` in new code.
- Hiding a button is not security. The backend enforces permissions. Still hide or disable
  actions the user's role can't perform, the same way neighbouring screens do.
- Don't change who can access an existing page unless the task asks for it.

## 4. Multi-organization data

The app serves many organizations. A SuperAdmin can switch between them.

- Get the organization the same way the neighbouring page does: `useSelectedOrganization()`
  (`selectedOrganization`, `selectedOrganizationPayload`) or `getLocalItem("organizationId")`.
- Send the organization id in payloads wherever similar endpoints send it. Never hard-code an id.
- Include the organization value in fetch `useCallback` deps, so data reloads when it changes.
- Never show or mix one organization's data in another's view, for example by caching across a switch.

## 5. Null-safe rendering (API data is never trusted)

- Always use optional chaining with a fallback: `resp?.data?.list || []`, `row?.staff?.name || handleResponse.nullData`.
- Never call `.map`, `.filter`, `.length` or `Object.keys` on a value that could be undefined.
- Missing display values show `handleResponse.nullData` (`"-"`), never `undefined`, `null` or `NaN`.
- Before `JSON.parse(getLocalItem(...))`, guard against null or invalid JSON (`|| "[]"` or try/catch with a fallback).
- Empty lists show the empty state, never a blank area or a crash.
- Handle loading, empty, error and success states for every data area.

## 6. Forms and actions

- Disable the submit button and show `loader` while saving. Prevent double submit.
- Trim text before validation (`yup.string().trim()`).
- Edit mode pre-fills from fetched data. Reset the form and clear the selected id when a modal closes.
- Destructive actions like delete, reject, deactivate, approve payroll or mark paid require a
  `BaseModal` confirmation.
- After a successful create, edit or delete, refresh the list (`resetToFirstPage()` or refetch)
  and close the modal.
- Keep the user's input if the save fails. Don't reset on error.
- Frontend validation must mirror the backend's required fields. Don't make a required field
  optional or the reverse without being asked.

## 7. Money, payroll, attendance and dates

- **Don't change calculation logic** in `src/Constant/HR/payrollCalculations.js`, overtime,
  late-entry or leave balance logic, or the payslip generator, unless the task is exactly that.
  Report suspected bugs instead.
- Display money with the formatter the module already uses. Don't introduce a new rounding or
  currency format.
- Convert API numeric strings with `Number(x) || 0` before arithmetic.
- Dates: follow the format the neighbouring code sends. Common ones are `"YYYY-MM-DD"` for full
  dates and `"YYYY-MM"` for months in payloads, and `"DD-MM-YYYY"` for display, which is the
  `BaseDatePicker` default. Use `moment` or `date-fns`, which are already installed.
- Be careful with time zones and month boundaries. Don't use `new Date("2024-01-05")` parsing
  tricks. Use moment with an explicit format.

## 8. Security

- Never hard-code tokens, passwords, API keys or URLs. Base URLs come from `REACT_APP_*`
  env vars, read only in `src/Api/Service.js`. **Never commit `.env`.**
- Never log or toast tokens, passwords or personal data like Aadhaar, PAN or bank numbers.
- Read the token with `getLocalItem("token")` only where existing code does. Don't store new
  sensitive data in localStorage.
- **No `dangerouslySetInnerHTML`** with API or user content. No HTML sanitizer is installed. If
  a task truly needs it, stop and ask.
- No `eval`, `new Function`, or building URLs or HTML from unescaped user input.
- External links use `target="_blank" rel="noopener noreferrer"`.
- File uploads: keep the existing type and size checks, like `BaseDropzone` and `fileUploadApi`.

## 9. Performance and stability

- `useMemo` for table `columns` and derived lists. `useCallback` for fetch functions and handlers passed down.
- Search inputs use `DebouncedInput` or the table's built-in debounce. Never fire an API call on every keystroke.
- Effects must not loop. Check that no dependency is recreated every render, like an inline object or array.
- Clean up timers, intervals and event listeners in the effect's return.
- Don't fetch the same data twice on mount. Don't fetch inside render.
- Ignore stale responses when quick filter changes can overlap, if the page already has a pattern for it.
- Large new screens can be `lazy()`-loaded from `Routes.jsx`.

## 10. Files you must not create or change unless asked

`package.json`, `package-lock.json`, `.eslintrc.js`, `.prettierrc`, `.husky/*`, `.env*`,
`public/*`, `build/*`, `src/index.js`, `src/App.js`, `src/Api/Service.js`, `src/Routes/ProtectedRoute.jsx`.
Also never add TypeScript, Tailwind, test frameworks, new state libraries or new UI libraries.

## 11. Git workflow (only when the developer asks you to commit)

- Branch from `develop`. Naming in use: `bugfix/<initials>-<date>` (for example
  `bugfix/as-1-aug`) or `bugfix/<short-description>`. Use `feature/<short-description>` for new features.
- Commit messages use conventional style, lowercase: `fix: <what>` or `feat: <what>`. One logical change per commit.
- PRs target `develop`. **Never push to `UAT` or `PROD`** and never force-push shared branches.
- Never use `--no-verify`. The pre-commit hook must pass.
- Never commit `.env`, `build/`, `node_modules/`, or debug and test leftovers.

## 12. Final report (always end with this)

```
Changed:   <file> — <one line why>   (one line per file)
Shared code touched: <none | file + usages checked>
Verified:  eslint ✔  prettier ✔  <manual checks done>
Not verified: <e.g. "API response shape for X assumed from Y page", "not run in browser">
Risks / follow-ups: <anything the reviewer should look at>
```

Be honest. If you didn't run it or couldn't confirm a field name, say so.
