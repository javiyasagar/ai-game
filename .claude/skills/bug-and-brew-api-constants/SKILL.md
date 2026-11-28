---
name: bug-and-brew-api-constants
description: Use whenever adding or changing an API call, an endpoint, a label, a message, a placeholder, a validation rule, a dropdown option list or any user-visible text in Bug and Brew FE. Explains the exact existing pattern for src/Constant files, src/Api/apiRoutes.js, src/Api/<module>Api.js, and how pages call the API, so new code matches existing modules line for line.
---

# Constants and API calls — copy the existing pattern exactly

Reference module that shows the full pattern end to end. **Open these before writing code:**

| Layer         | File                                               |
| ------------- | -------------------------------------------------- |
| Labels        | `src/Constant/Aliased/index.js`                    |
| Endpoints     | `src/Api/apiRoutes.js` (the `//BDE-Aliased` block) |
| API functions | `src/Api/AliasedApi.js`                            |
| Page usage    | `src/Pages/Aliased/index.jsx`                      |

---

## Part 1 — Constants

### Rule: no user-visible text typed inside JSX or toast calls

Every label, title, heading, button text, column header, placeholder, tooltip, empty-state text,
confirmation message and option label comes from a constant file.

```jsx
// ❌ Wrong
<BaseButton label="Add Company" />
<h1 className="page-header-title">Company List</h1>
toast.error("Please select a staff");

// ✅ Right
import { AddCompany, CompanyTitle, selectStaffMessage } from "../../Constant/Company";
<BaseButton label={AddCompany} />
<h1 className="page-header-title">{CompanyTitle}</h1>
toast.error(selectStaffMessage);
```

Server messages are the exception. Show `resp?.message` as it is.

### Where a constant goes (check in this order)

1. **Already exists?** Search first. Never create a duplicate.
   ```bash
   grep -rn "= \"Submit\"" src/Constant
   grep -rn "Sr. No" src/Constant
   ```
2. **Shared word** used across modules, like `Submit`, `Cancel`, `Save`, `Update`, `Delete`,
   `Close`, `Search`, `Loading`, `Active`, `Deactive`, `All`: import from `src/Constant/index.jsx`
   (`import { Submit, Update, Delete } from "../../Constant";`).
3. **Page titles** for `document.title`: `src/Constant/title.js`.
4. **Module-specific text**: `src/Constant/<Module>/index.js`. Create the folder if the module is
   new, using the same folder name as `src/Pages/<Module>/`. HR sub-features go in
   `src/Constant/HR/<feature>.js`.
5. **Validation messages, regexes, placeholders**: `src/Constant/validation.js`. Use what is there:
   - `validationMessages.required(Label)`, `.format(Label)`, `.minLength(Label, n)`,
     `.maxLength(Label, n)`, `.contactLength(Label, n)`, `.positiveNumber(Label)`, `.url(Label)`,
     `.passwordsMatch(Label)`, `.greaterThan(a, b)`
   - `InputPlaceHolder(Label)` gives "Enter label", `SelectPlaceHolder(Label)` gives "Select label"
   - Regexes: `emailRegex`, `phoneRegex`, `numberRegex`, `digitRegex`, `aadharRegex`,
     `zipcodeRegex`, `GSTINRegex`, `panRegex`, `ifscRegex`, `floatRegex`, `positiveNumberRegex`
6. **Shared helpers and generic messages**: `src/Constant/common.jsx`
   (`handleResponse.dataNotFound`, `handleResponse.somethingWrong`, `handleResponse.nullData`).

### Naming style in constant files

Follow the style already used **in that file**. For a new module file, use this shape (from
`src/Constant/Aliased/index.js`):

```js
// Display text → PascalCase name, Title Case value
export const Title = "Company";
export const AddCompany = "Add Company";
export const EditCompany = "Edit Company";
export const DeleteCompany = "Delete Company";
export const CompanyName = "Company Name";
export const DeleteMessage = "Are you sure you want to delete this company?";

// API field / accessor keys → snake_case value matching the backend field
export const Company_Name = "company_name";
```

For larger modules (HR, Payroll), group values in an UPPER_CASE object like
`src/Constant/HR/payrollConstants.js` does:

```js
export const OVERTIME_STRINGS = {
  TITLE: "Overtime Requests",
  SUBTITLE: "Review and approve overtime",
  APPROVE: "Approve",
};
export const OVERTIME_STATUS = { PENDING: "Pending", APPROVED: "Approved", REJECTED: "Rejected" };
export const STATUS_OPTIONS = [
  { label: OVERTIME_STATUS.PENDING, value: OVERTIME_STATUS.PENDING },
  { label: OVERTIME_STATUS.APPROVED, value: OVERTIME_STATUS.APPROVED },
];
```

- **Enums and magic values** like statuses, types, role names and default page size go in
  constants too. Never compare against a string literal: write
  `status === PAYROLL_STATUS.PAID`, not `status === "Paid"`.
- **Dropdown options** are `[{ label, value }]` arrays exported from the module constant file.
- Constant files contain **data only**. No JSX, no API calls, no React hooks in a new constant file.

---

## Part 2 — API calls (3 layers, always)

```
src/Api/apiRoutes.js      → endpoint path strings
src/Api/<module>Api.js    → one async function per endpoint
src/Pages/<Module>/...    → calls the function, handles the response
```

Pages and components **never** import `axios`, `authData` or `fetch`, and never type a URL.

### 1. Endpoint: `src/Api/apiRoutes.js`

Add a commented block for the module, UPPER_SNAKE_CASE names, path without a leading slash.
Paths that take an id at the end keep a trailing `/`.

```js
//Company
export const COMPANY_LIST = "company/listOfCompany";
export const CREATE_COMPANY = "company/createCompany";
export const EDIT_COMPANY = "company/editCompany";
export const DELETE_COMPANY = "company/deleteCompany/";
export const VIEW_COMPANY = "company/viewCompany/";
```

Check the file first. The endpoint may already exist under another name.

### 2. API function: `src/Api/<module>Api.js`

Add to the module's existing file, or create `src/Api/<module>Api.js` for a new module.
Every function has the **same shape**: `async`, call the instance, `return response?.data`.
No try/catch, no toast and no data shaping here. The page handles errors.

```js
import {
  COMPANY_LIST,
  CREATE_COMPANY,
  DELETE_COMPANY,
  EDIT_COMPANY,
  VIEW_COMPANY,
} from "./apiRoutes";
import { authData } from "./Service";

export const listOfCompanyApi = async (data) => {
  const response = await authData.post(COMPANY_LIST, data);
  return response?.data;
};

export const createCompanyApi = async (data) => {
  const response = await authData.post(CREATE_COMPANY, data);
  return response?.data;
};

export const editCompanyApi = async (data) => {
  const response = await authData.put(EDIT_COMPANY, data);
  return response?.data;
};

export const deleteCompanyApi = async (id) => {
  const response = await authData.delete(`${DELETE_COMPANY}${id}`);
  return response?.data;
};

export const viewCompanyApi = async (id) => {
  const response = await authData.get(`${VIEW_COMPANY}${id}`);
  return response?.data;
};
```

Pick the axios instance from `src/Api/Service.js`. Never create a new instance:

| Instance                 | Use for                                                                                    |
| ------------------------ | ------------------------------------------------------------------------------------------ |
| `authData`               | Almost everything. JSON with the bearer token.                                             |
| `multipartDataWithToken` | File uploads (`FormData`) that need the token. See `fileUploadApi` in `src/Api/common.js`. |
| `nonAuthData`            | Public endpoints only: login, forgot password (`src/Api/AuthApi.js`).                      |

- Naming: `<verb><Entity>Api`, such as `listOf…Api`, `create…Api` / `add…Api`, `edit…Api`,
  `delete…Api`, `view…Api`. Follow the naming already used in that module's file.
- List endpoints are `POST` with a body: `{ search, order: [columnName, sortOrder], pageSize, pageNumber }`.
- `BaseStaffURL`, `BaseAttendanceURL` and `BaseSupportURL` are only for building image or file
  URLs to display. They are not for calling endpoints.
- A response normalizer (as in `src/Api/payrollApi.js`) is only for when the backend shape
  truly differs from what the UI needs. Don't add one for simple CRUD.

### 3. Calling from a page

Use the existing `.then / .catch / .finally` chain. It is the style used in most pages.

**List fetch** with server pagination via `useTableQueryParams` from `src/utils/tableUtils.js`:

```jsx
const { setLoading } = usePageLoader();
const {
  currentPage,
  customPageSize,
  searchValue,
  sortOrder,
  columnName,
  handleSearchChange,
  handlePageChange,
  handlePageSizeChange,
  handleSortChange,
  resetToFirstPage,
} = useTableQueryParams({ customPageSize: 5, columnName: "id", sortOrder: "desc" });

const fetchCompanyList = useCallback(() => {
  setLoading(true);
  listOfCompanyApi({
    search: searchValue,
    order: [columnName, sortOrder?.toLowerCase()],
    pageSize: customPageSize,
    pageNumber: currentPage,
  })
    .then((resp) => {
      if (checkStatusCodeSuccess(resp?.statusCode)) {
        setCompanyData(resp?.data?.listOfCompany || []);
        setTotalPages(resp?.data?.totalPages || 1);
        setTotalRecords(resp?.data?.totalRecordsCount || 0);
      } else {
        setCompanyData([]);
      }
    })
    .catch(() => setCompanyData([]))
    .finally(() => setLoading(false));
}, [searchValue, columnName, sortOrder, customPageSize, currentPage, setLoading]);

useEffect(() => {
  fetchCompanyList();
}, [fetchCompanyList]);
```

**Create, edit and delete** use a button loader, not the page loader:

```jsx
const handleSubmit = (values, resetForm) => {
  setSubmitLoader(true);
  const apiCall = isEditMode
    ? editCompanyApi({ id: selectedId, ...values })
    : createCompanyApi(values);
  apiCall
    .then((resp) => {
      if (checkStatusCodeSuccess(resp?.statusCode)) {
        toast.success(resp?.message);
        setShowAddModal(false);
        resetForm();
        resetToFirstPage(); // or fetchCompanyList()
      } else toast.error(resp?.message);
    })
    .catch((err) => toast.error(err?.response?.data?.message || err?.message))
    .finally(() => setSubmitLoader(false));
};
```

Checklist for every call:

- [ ] Success is checked with `checkStatusCodeSuccess(resp?.statusCode)` from `src/Constant/common.jsx`. Never `resp.status === 200`.
- [ ] Data is read with optional chaining and a fallback: `resp?.data?.list || []`.
- [ ] A failure shows `toast.error(resp?.message)`. A catch shows `toast.error(err?.response?.data?.message || err?.message)`.
- [ ] The success toast uses `resp?.message`.
- [ ] Loaders are always reset in `.finally()`. Use `setLoading` for page fetches and a local `submitLoader` / `deleteLoader` for actions.
- [ ] Fetch functions are wrapped in `useCallback` with complete deps, then called from `useEffect`.
- [ ] Organization id comes from `getLocalItem("organizationId")` or `useSelectedOrganization()`, the same way neighbouring pages do it.
- [ ] No `console.log` of responses. No empty `.catch(() => {})` unless the page around it already does that for a silent background fetch.

---

## Red flags in a diff

- `axios`, `fetch(` or `authData` imported in `src/Pages/` or `src/BaseComponents/`
- a URL string like `"company/list"` outside `apiRoutes.js`
- `try/catch` with `toast` inside `src/Api/*.js`
- `resp.status === 200`, or `resp.data.data.x` without `?.`
- `label="…"`, `placeholder="…"`, `title="…"`, `header: "…"` or `toast.success("…")` with typed text
- a new constant whose value already exists in `src/Constant/`
- `if (status === "Approved")` with a literal instead of a constant enum
