---
name: bug-and-brew-ui
description: Use whenever creating or changing any UI in Bug and Brew FE, such as a page, form, modal, table, card, button, filter, badge or style. Explains which BaseComponents to reuse, their real props, the CSS-variable theme system, and the standard page/form/table/modal layouts so new screens look identical to existing ones.
---

# Bug and Brew UI — reuse, don't reinvent

Goal: a new screen must be indistinguishable from existing ones, in **both dark and light theme**.

## Step 1 — Find before you build

1. Check `src/BaseComponents/` for the element you need (table below).
2. Find a similar existing page in `src/Pages/` and copy its structure. Good references:
   - List page with table + modals: `src/Pages/Aliased/index.jsx`, `src/Pages/Company/index.jsx`
   - Form page (formik): `src/Pages/role/addRole.jsx`
   - Header + summary cards: `src/Pages/Hr/Payroll/PayrollHistory/index.jsx`
3. Only if nothing fits, build new — inside `src/BaseComponents/<Name>/index.jsx` if it is reusable.

| Need                                                             | Use                                         | Import path (from `src/Pages/<Module>/`)      |
| ---------------------------------------------------------------- | ------------------------------------------- | --------------------------------------------- |
| Any button                                                       | `BaseButton`                                | `../../BaseComponents/BaseButton`             |
| Text / number / email / password / textarea / phone / file input | `BaseInput` (`type=`)                       | `../../BaseComponents/BaseInput`              |
| Single select                                                    | `BaseSelect`                                | `../../BaseComponents/BaseSelect`             |
| Multi select                                                     | `MultiSelect`                               | `../../BaseComponents/BaseSelect/MultiSelect` |
| Date / month / year                                              | `BaseDatePicker`                            | `../../BaseComponents/BaseDatePicker`         |
| Time / duration                                                  | `BaseTimePicker`                            | `../../BaseComponents/BaseTimePicker`         |
| Checkbox                                                         | `BaseCheckbox`                              | `../../BaseComponents/BaseCheckbox`           |
| Radio group                                                      | `BaseRadioGroup`                            | `../../BaseComponents/BaseRadio`              |
| Modal, incl. delete confirmation                                 | `BaseModal`                                 | `../../BaseComponents/BaseModal`              |
| Data table + search + pagination                                 | `TableContainer`                            | `../../BaseComponents/BaseTable`              |
| Standalone pagination                                            | `CustomPagination`                          | `../../BaseComponents/BasePagination`         |
| Row "..." action menu                                            | `ActionDropdown`                            | `../../BaseComponents/BaseActionDropdown`     |
| Tooltip on icon button                                           | `BaseTooltip`                               | `../../BaseComponents/BaseTooltip`            |
| Full-screen loader                                               | `usePageLoader().setLoading(true/false)`    | `../../_helper/loading/LoadingContext`        |
| Back button                                                      | `rendorBackButton(onClick)` or `BackButton` | `../../Constant/common`                       |
| Search box                                                       | `DebouncedInput`                            | `../../Constant/common`                       |
| File drop zone                                                   | `BaseDropzone`                              | `../../BaseComponents/Comman/DropZone`        |
| Payroll status pill                                              | `PayrollStatusBadge`                        | `../../BaseComponents/PayrollStatusBadge`     |

Exact props and examples: [references/components.md](references/components.md). **Read it before
passing props** — our names differ from common libraries (`handleChange`, not `onChange`).

## Step 2 — Style with the system, not ad hoc

- **Layout:** Bootstrap utilities — `d-flex`, `flex-column`, `align-items-center`,
  `justify-content-between`, `flex-wrap`, `gap-2`/`gap-3`, `row`, `col-12 col-md-6`, `mb-3`, `mt-2`.
  **No Tailwind** — it isn't installed, those classes silently do nothing.
- **Colours:** CSS variables only for backgrounds, text and borders:
  - text: `var(--text-primary)`, `var(--text-secondary)`, `var(--text-muted)`
  - surfaces: `var(--glass-bg)` + `1px solid var(--glass-border)`, `var(--card-bg)`, `var(--dropdown-bg)`
  - inputs: `var(--input-bg)`, `var(--input-border)`
  - tables: `var(--table-header-bg)`, `var(--table-row-hover)`, `var(--table-border)`
  - brand / status: `var(--brand-indigo)`, `var(--success)`, `var(--warning)`, `var(--danger)`,
    `var(--status-success-bg)`, `var(--status-warning-bg)`, `var(--status-danger-bg)`,
    `var(--status-indigo-bg)`, `var(--status-neutral-bg)`
  - Never `#fff`, `#000`, `white`, `black`, `#f8f9fa` etc. for backgrounds or text.
- **Radius:** `var(--radius-sm)` 8px, `--radius-md` 12px, `--radius-lg` 16px, `--radius-xl` 20px.
  Cards 16–20, inputs/buttons 12, chips 8.
- **Ready-made classes** in `src/design-system.css`: `.glass`, `.card`, `.page-header-title`,
  `.page-header-subtitle`, `.gradient-text`, `.animate-fade-in`, `.animate-slide-up`,
  `.animate-slide-down`, `.animate-scale-in`, `.stagger`, `.ds-spinner`, `.btn-cancel`,
  `.form-label`, `.invalid-feedback`.
- **Before adding a CSS rule**, search `design-system.css`, `App.css` and `hr.css` for an existing
  one. New global CSS goes in `design-system.css` and must work under both `html.dark` and `html.light`.
- Status and action colours: follow the tables in `DESIGN_STANDARDS.md`
  (View = indigo, Edit = amber, Delete = rose, Active = green, Pending = amber, Rejected = rose).

## Step 3 — Standard layouts

**Page shell**

```jsx
return (
  <div className="animate-fade-in d-flex flex-column gap-3">
    <div className="animate-slide-down d-flex align-items-center justify-content-between flex-wrap gap-3">
      <div>
        <h1 className="page-header-title">{MODULE_LABELS.TITLE}</h1>
        <p className="page-header-subtitle">{MODULE_LABELS.SUBTITLE}</p>
      </div>
      <BaseButton label={AddLabel} icon={<Plus size={15} />} onClick={openAdd} />
    </div>

    <div className="card animate-slide-up">
      <div className="card-body">{/* table / form */}</div>
    </div>
  </div>
);
```

**Form (formik + yup + BaseInput / BaseSelect)**

```jsx
const form = useFormik({
  initialValues: { name: "", type: "" },
  validationSchema: yup.object({
    name: yup.string().trim().required(/* message from src/Constant/validation.js */),
    type: yup.string().required(/* message */),
  }),
  onSubmit: (values) => save(values),
});

<div className="row">
  <div className="col-12 col-md-6">
    <BaseInput
      name="name"
      label={NameLabel}
      placeholder={InputPlaceHolder(NameLabel)}
      value={form.values.name}
      handleChange={form.handleChange}
      handleBlur={form.handleBlur}
      touched={form.touched.name}
      error={form.errors.name}
      required
    />
  </div>
  <div className="col-12 col-md-6">
    <BaseSelect
      name="type"
      label={TypeLabel}
      options={typeOptions} // [{ label, value }]
      placeholder={SelectPlaceHolder(TypeLabel)}
      value={form.values.type}
      handleChange={(field, value) => form.setFieldValue(field, value)}
      handleBlur={form.handleBlur}
      touched={form.touched.type}
      error={form.errors.type}
      required
    />
  </div>
</div>;
```

Use the existing `validationMessages` in `src/Constant/validation.js` — open it to see its shape.
The required asterisk comes from the `required` prop. Never append `" *"` to a label.

**Add/Edit modal + delete confirmation** (copy `src/Pages/Aliased/index.jsx`)

```jsx
<BaseModal
  isOpen={showModal}
  toggler={() => { if (!btnLoader) setShowModal(false); }}
  title={isEdit ? EditLabel : AddLabel}
  submitText={isEdit ? Update : Submit}
  submit={form.handleSubmit}
  loader={btnLoader}
  disabled={btnLoader}
>
  {/* BaseInput / BaseSelect fields */}
</BaseModal>

<BaseModal
  isOpen={showDelete}
  toggler={closeDelete}
  title={DeleteLabel}
  submitText={Delete}
  submit={confirmDelete}
  loader={btnLoader}
>
  {areYouSureLabel}
</BaseModal>
```

Do **not** use sweetalert2 or `window.confirm` for confirmations.

**Table:** define `columns` with `useMemo` (`header`, `accessorKey`, `cell`, `enableSorting`,
`enableColumnFilter`). Row actions go through `ActionDropdown` with
`actions={[{ label, icon, color, onClick }]}`. Server pagination uses `manualPagination` +
`fetchData`. Copy `src/Pages/Aliased/index.jsx`.

## Step 4 — Accessibility & UX

- Icon-only buttons: wrap in `BaseTooltip` and give an `aria-label`.
- Decorative icons: `aria-hidden="true"`.
- Every input has a `label` (or `aria-label`).
- Show loading: `loader` on the submit `BaseButton` / `BaseModal`, `setLoading` for page fetches.
- Empty state: use the table's built-in empty state or `handleResponse.dataNotFound`.
- Check the screen at mobile width: use `col-12 col-md-*` and `flex-wrap`.

## Red flags — stop and fix if your diff contains

- `className="flex ..."`, `text-sm`, `rounded-xl`, `px-4` (Tailwind)
- `<button className="btn`, `<input className="form-control"`, `<select`, `<table` written inside a page
- `import Select from "react-select"`, `Modal` from reactstrap, or `Swal` inside a page
- `style={{ background: "#fff" }}`, `color: "black"`
- a string literal shown to the user inside JSX
- a new copy of a component that already exists in `src/BaseComponents/`
