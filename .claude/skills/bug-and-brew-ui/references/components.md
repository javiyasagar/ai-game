# BaseComponents — real props (verified against source)

If you change a component's props, **update this file in the same change**.
Paths are relative to `src/`. When in doubt, open the component file — it is the truth.

> ⚠️ Callback names are **not** uniform. Text inputs and selects use `handleChange`/`handleBlur`.
> Pickers, MultiSelect, Checkbox and Radio use `onChange`/`onBlur`. Check the table below.

| Component        | Change callback             | Called with                                                     |
| ---------------- | --------------------------- | --------------------------------------------------------------- |
| `BaseInput`      | `handleChange`              | DOM event (phone: `{ target: { name, value } }`)                |
| `BaseSelect`     | `handleChange`              | `(name, value)` — value only, not the option object             |
| `MultiSelect`    | `onChange`                  | react-select selected options array                             |
| `BaseDatePicker` | `onChange` / `onDateChange` | `onChange(formattedString)`, `onDateChange(dateObj, formatted)` |
| `BaseTimePicker` | `onChange`                  | `"HH:mm"` string (`""` when cleared)                            |
| `BaseCheckbox`   | `onChange`                  | DOM event                                                       |
| `BaseRadioGroup` | `onChange`                  | DOM event                                                       |

---

## BaseButton — `BaseComponents/BaseButton`

| Prop                                       | Default     | Notes                                                                              |
| ------------------------------------------ | ----------- | ---------------------------------------------------------------------------------- |
| `label`                                    | —           | Button text (or use `children`)                                                    |
| `color`                                    | `"primary"` | `primary`, `success`, `danger`, `warning`, `secondary`, `cancel`, `light`, `ghost` |
| `type`                                     | `"button"`  | Use `"submit"` inside forms                                                        |
| `loader`                                   | `false`     | Shows spinner and disables                                                         |
| `disabled`                                 | `false`     |                                                                                    |
| `icon`                                     | —           | A react-feather element, e.g. `<Plus size={15} />`                                 |
| `tooltipName`                              | —           | Native title text                                                                  |
| `className`, `style`, `onClick`, `...rest` |             | Forwarded to `<button>`                                                            |

```jsx
<BaseButton label={Save} type="submit" loader={btnLoader} />
<BaseButton label={Cancel} color="cancel" onClick={onClose} />
```

## BaseInput — `BaseComponents/BaseInput` (forwardRef)

Props: `label`, `name`, `type`, `className`, `placeholder`, `handleChange`, `handleBlur`, `value`,
`touched`, `error`, `step`, `maxLength`, `icon`, `disabled`, `accept`, `required`, `max`, `min`, `rows`.

- `type`: `text` (default), `number` (blocks e/E/+/- and non-digits), `email` (blocks spaces),
  `password` (built-in eye toggle), `textarea` (uses `rows`), `phone` (react-phone-input-2),
  `file` (uses `accept`).
- Error shows when `touched && error`. `required` renders the red asterisk.
- There is **no** `onChange`, `errorMessage` or `rightElement` prop.

## BaseSelect — `BaseComponents/BaseSelect`

Props: `id`, `label`, `name`, `className`, `options`, `placeholder`, `handleChange`, `handleBlur`,
`value`, `touched`, `error`, `isDisabled`, `required`, `mb` (wrapper class, default `"mb-3"`), `isLoading`.

- `options`: `[{ label, value }]`, or grouped `[{ label, options: [...] }]`.
- `value` is the **raw value** — the component finds the matching option itself.
- `handleChange(name, value)`, so with formik:
  `handleChange={(field, v) => form.setFieldValue(field, v)}`.
- The menu is portalled to `document.body`, so it is safe inside modals.

## MultiSelect — `BaseComponents/BaseSelect/MultiSelect`

Props: `id`, `name`, `label`, `options`, `value` (array of option objects), `onChange`,
`handleBlur`, `touched`, `error`, `placeholder`, `isDisabled`, `required`.
Reference usage: `Pages/HR_Staff/generalDetails.jsx`.

## BaseDatePicker — `BaseComponents/BaseDatePicker`

Key props: `name`, `label`, `value`, `onChange`, `onDateChange`, `onBlur`, `error`, `touched`,
`placeholder`, `required`, `disabled`, `minDate`, `maxDate`, `showMonthYearPicker`,
`showYearPicker`, `dateFormat`, `dateValueFormat` (default `"DD-MM-YYYY"`), `variant`,
`withPortal`, `className`, `inputClassName`.

```jsx
<BaseDatePicker
  name="closed_date"
  label={closedDate}
  value={form.values.closed_date}
  onChange={(v) => form.setFieldValue("closed_date", v)}
  onBlur={form.handleBlur}
  touched={form.touched.closed_date}
  error={form.errors.closed_date}
/>
```

## BaseTimePicker — `BaseComponents/BaseTimePicker`

Props: `name`, `label`, `value` (`"HH:mm"`), `onChange`, `onBlur`, `error`, `touched`,
`placeholder`, `required`, `disabled`, `timeIntervals` (default 15), `isDuration` (hours + minutes inputs).

## BaseCheckbox — `BaseComponents/BaseCheckbox`

Props: `id` (**required**), `label` (**required**), `name`, `checked`, `indeterminate`, `onChange`,
`className`, `checkboxClassName`, `labelClassName`, `badge`, `badgeClassName`, `disabled`, `required`.

## BaseRadioGroup — `BaseComponents/BaseRadio`

Props: `name`, `options` (`[{ id, label, value }]`), `selectedValue`, `onChange`, `handleBlur`,
`touched`, `error`, `disabled`, `inline`, `className`.

## BaseModal — `BaseComponents/BaseModal`

| Prop                                           | Notes                                                                 |
| ---------------------------------------------- | --------------------------------------------------------------------- |
| `isOpen`                                       | Show/hide                                                             |
| `toggler`                                      | Called on Escape, backdrop and the X button. Block it while saving.   |
| `title`                                        | String or node                                                        |
| `children`                                     | Body (scrolls; header and footer stay fixed)                          |
| `submit`                                       | Submit button handler                                                 |
| `submitText` / `closeText`                     | Footer button labels                                                  |
| `loader` / `disabled`                          | Submit button state                                                   |
| `close` / `onSecondaryClick`                   | Override the footer close/secondary handler (falls back to `toggler`) |
| `hideClose` / `hideSubmit` / `hasSubmitButton` | Footer control                                                        |
| `size`                                         | `sm` 400px, default 560px, `lg` 720px, `xl` 900px                     |
| `bodyClass` / `dialogClass`                    | Extra classes                                                         |

It already locks body scroll, closes on Escape and portals to the body. Don't re-implement these.

## TableContainer — `BaseComponents/BaseTable` (default export)

Props: `columns`, `data`, `isGlobalFilter`, `SearchPlaceholder`, `customPageSize`,
`setCustomPageSize`, `currentPage`, `setCurrentPage`, `totalPages`, `totalRecords`, `fetchData`,
`fetchSortingData`, `onSearch`, `manualPagination`, `manualFiltering`, `theadClass`, `tableClass`,
`trClass`, `thClass`, `divClass`, `shouldLineBreak`, `getRowProps`, `alwaysRenderCell`.

```jsx
const columns = useMemo(
  () => [
    {
      header: SrNo,
      accessorKey: "serial_number",
      enableColumnFilter: false,
      cell: (cell) => (currentPage - 1) * customPageSize + cell.row.index + 1,
    },
    { id: "name", header: NameLabel, accessorKey: "name", enableColumnFilter: false },
    {
      id: "action",
      header: Actions,
      enableSorting: false,
      enableColumnFilter: false,
      cell: ({ row }) => <ActionDropdown /* ... */ />,
    },
  ],
  [currentPage, customPageSize],
);
```

Reference usage: `Pages/Aliased/index.jsx`.

## ActionDropdown — `BaseComponents/BaseActionDropdown` (default export)

Props: `isOpen`, `onToggle`, `onClose`, `actions = [{ label, icon, color, onClick, disabled }]`.
`icon` is the component itself (`Edit2`), not an element (`<Edit2 />`).

```jsx
<ActionDropdown
  isOpen={openActionId === row.original.id}
  onToggle={() => setOpenActionId(isOpen ? null : row.original.id)}
  onClose={() => setOpenActionId(null)}
  actions={[
    { label: EditLabel, icon: Edit2, color: "#f59e0b", onClick: () => openEdit(row.original) },
    {
      label: DeleteLabel,
      icon: Trash2,
      color: "#f43f5e",
      onClick: () => askDelete(row.original.id),
    },
  ]}
/>
```

## BaseTooltip — `BaseComponents/BaseTooltip`

Props: `label` (or `text`), `color` (default `var(--brand-indigo)`), `position`
(`top` | `bottom` | `left` | `right`), `maxWidth` (280), `disabled`, `children`.

## CustomPagination — `BaseComponents/BasePagination` (default export)

Props: `pageSize`, `totalRecords`, `currentPage`, `totalPages`, `onPageChange`, `onNextPage`,
`onPreviousPage`, `onPageSizeChange`, `searchQuery`, `onSearchChange`, `defaultPageSize`, `children`.

## BaseCard — `BaseComponents/BaseCard`

A searchable checklist card. Props: `title`, `searchPlaceholder`, `searchValue`, `onSearchChange`,
`items`, `searchItems`, `renderItem`, `checkAllLabel`, `onCheckAllChange`, `selectAllChecked`,
`onItemCheckChange`, `noDataIcon`, `noDataMessage`, `children`.

## Others

- `BaseDropzone` (`BaseComponents/Comman/DropZone`): `label`, `handleChangeStatus`. Images only, 1 MB max.
- `PayrollStatusBadge`: `status`, `size` (`sm` | `md` | `lg`).
- `BackButton`: `onClick`. Or use `rendorBackButton(onClick)` from `Constant/common`.
- `ThemeToggle`: `size`. It toggles the `dark` / `light` classes on `<html>`.
- `BaseLoader`: full-screen loader. Pages should call `usePageLoader().setLoading(bool)`
  rather than render it directly.
- Helpers in `Constant/common.jsx`: `checkStatusCodeSuccess`, `getLocalItem`, `setLocalItem`,
  `removeLocalItem`, `DebouncedInput`, `rendorBackButton`, `handleResponse`, `RequiredSign`.
