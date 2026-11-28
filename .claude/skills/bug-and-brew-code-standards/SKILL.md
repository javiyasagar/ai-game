---
name: bug-and-brew-code-standards
description: Use for every code change in Bug and Brew FE and always before declaring a task done. Covers the ESLint and Prettier rules that block commits, React hooks rules, the API/constants file conventions, and a mandatory self-review checklist so AI-generated code passes lint and matches the codebase.
---

# Bug and Brew code standards — pass lint, match the codebase

The pre-commit hook (`.husky/pre-commit`) runs **Prettier --check**, **ESLint**, and a
**`console.log` grep** on staged files. Any failure blocks the commit. Write code that passes the
first time.

## ESLint rules that matter (`.eslintrc.js`)

| Rule                                                                                        | What it means for you                                                                                                                                                                       |
| ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `no-unused-vars` (error)                                                                    | Remove unused imports, variables and function args (except args before a used one). Remove imports you stopped using after an edit.                                                         |
| `no-undef` (error)                                                                          | Import everything you use. No implicit globals.                                                                                                                                             |
| `no-console` (error)                                                                        | No `console.log/warn/error`. Use `logError` from `src/utils/logger.js`.                                                                                                                     |
| `react-hooks/rules-of-hooks` (error)                                                        | Hooks only at the top level of components and custom hooks. No hooks in conditions, loops or callbacks.                                                                                     |
| `react-hooks/exhaustive-deps` (error)                                                       | Every value used inside `useEffect`/`useCallback`/`useMemo` goes in the deps array. Wrap fetch functions in `useCallback` and depend on them.                                               |
| `react-hooks/static-components` (error)                                                     | Never declare a component inside another component's body. Move it to module level.                                                                                                         |
| `react-hooks/set-state-in-effect`, `set-state-in-render` (error)                            | Don't call `setState` synchronously in an effect body or during render. Derive the value with `useMemo` or compute it inline. Setting state inside an async `.then()` in an effect is fine. |
| `react-hooks/refs` (error)                                                                  | Don't read or write `ref.current` during render. Only do it in effects and event handlers.                                                                                                  |
| `react-hooks/immutability`, `globals` (error)                                               | Don't mutate props, state, or module-level variables during render. Copy, then set.                                                                                                         |
| `react-hooks/purity` (error)                                                                | No `Math.random()`, `Date.now()` or `new Date()` directly in render. Use `useState(() => …)` or compute in a handler.                                                                       |
| `react-hooks/preserve-manual-memoization`, `use-memo` (error)                               | `useMemo`/`useCallback` deps must list everything used. The callback must return a value for `useMemo`.                                                                                     |
| `react-hooks/incompatible-library` (warn)                                                   | Warnings still fail the done-check. Follow the existing `BaseTable` pattern for tanstack table.                                                                                             |
| `no-empty` (error)                                                                          | No empty blocks, **including empty `catch {}`**. Handle or `logError` it.                                                                                                                   |
| `no-useless-catch`, `no-dupe-keys`, `no-func-assign`, `no-unsafe-optional-chaining` (error) | Self-explanatory. Don't spread or call `a?.b` results without a fallback.                                                                                                                   |
| `react/no-children-prop` (error)                                                            | Pass children as JSX children, not `children=` prop.                                                                                                                                        |
| `react/prop-types`, `react/react-in-jsx-scope`                                              | Off. Don't add PropTypes boilerplate to new code unless the file already uses it.                                                                                                           |

**Never** add `eslint-disable` comments to get around a rule. Fix the code.

## Prettier (`.prettierrc`)

Double quotes, semicolons, 2-space indent, `printWidth: 100`, trailing commas everywhere,
arrow parens always. Format **only the files you changed**:

```bash
npx prettier --write src/Pages/Foo/index.jsx src/Api/fooApi.js
```

Do **not** run Prettier on `src/` or the whole repo. Many legacy files are unformatted and that
would create a huge unrelated diff.

## File conventions

- **Components and pages:** `.jsx`, PascalCase component names, one default-exported page per
  file. Module folders live in `src/Pages/<Module>/`; the list page is `index.jsx`.
- **Sub-components** are declared at module level (outside the parent component), never inside render.
- **API calls and constants:** follow `.claude/skills/bug-and-brew-api-constants/SKILL.md` exactly.
  In short, the endpoint goes in `src/Api/apiRoutes.js` and an `async` function returning
  `response?.data` goes in `src/Api/<module>Api.js`. The page uses `.then` / `.catch` / `.finally`
  with `checkStatusCodeSuccess`. All text, enums and option lists come from `src/Constant/`,
  and you reuse an existing constant before adding one.
- **Validation:** `yup` schemas use regex and messages from `src/Constant/validation.js`
  (`emailRegex`, `phoneRegex`, `panRegex`, `validationMessages`, …). Don't write new regexes
  that already exist there.
- **localStorage:** use `getLocalItem` / `setLocalItem` / `removeLocalItem` from
  `src/Constant/common.jsx` in new code.
- **Dates:** use `moment` or `date-fns` (already used) or helpers in `src/utils/dateUtils.js`.
- **Routes:** register new pages in `src/Routes/` following the neighbouring entries, and add
  the menu item in `src/Layout/SideBar-Layout/Menu` if it needs one.

## Scope discipline

- Change only what the task needs. No drive-by renames, reformatting, or "improvements" in
  untouched code.
- Don't change a shared `BaseComponents` prop name or default. Add a new optional prop instead,
  and update `.claude/skills/bug-and-brew-ui/references/components.md`.
- Don't add npm packages. Don't touch `package.json`, `.eslintrc.js`, `.prettierrc` or
  `.husky/` unless asked.
- Don't create `.ts`/`.tsx` files, Tailwind config, test scaffolding or README files unless asked.

## Self-review checklist (do this before saying "done")

Run:

```bash
npx eslint <every file you changed>
npx prettier --write <every file you changed>
git diff --stat
```

Then confirm each point:

- [ ] ESLint reports **0 errors and 0 warnings** on changed files.
- [ ] No `console.`, no `eslint-disable`, no unused imports.
- [ ] Every button, input, select, modal, table, tooltip and picker is a `BaseComponents` one.
- [ ] No Tailwind classes. Layout uses Bootstrap utilities or existing CSS classes.
- [ ] No hard-coded hex or `white`/`black` for background or text. CSS variables are used.
- [ ] No user-visible string literals in JSX, toasts or comparisons. They come from `src/Constant/`, and no constant was duplicated.
- [ ] API calls use the 3-layer pattern: `apiRoutes.js`, then `<module>Api.js`, then the page with `.then/.catch/.finally` and `checkStatusCodeSuccess`.
- [ ] Loaders and disabled states are set during async work and reset in `.finally`.
- [ ] Every import resolves to a file that exists.
- [ ] The diff touches only files related to the task.

If something could not be verified, such as runtime behaviour or an API you couldn't call,
say so explicitly in your summary.
