# Shunya Grid — Feature Set

North-star document for everything `@shunyadev/data-grid` will support in v1.

**Status key:** `pending` | `in-progress` | `done`

Update the **Status** column as we complete each step.

---

## Summary


| Category          | Count | Steps |
| ----------------- | ----- | ----- |
| Core (always on)  | 2     | 2     |
| Stock features    | 17    | 3–16  |
| Refactor / polish | 3     | 17–19 |
| Out of scope      | 6     | —     |


---

## Core features (always included)

No opt-in required. TanStack core is always active when you call `useTable`.


| ID  | Feature                  | TanStack | Row model                       | TanStack provides                                              | Shunya builds                                        | Step | Status    |
| --- | ------------------------ | -------- | ------------------------------- | -------------------------------------------------------------- | ---------------------------------------------------- | ---- | --------- |
| C1  | **Columns, rows, cells** | Core     | `getCoreRowModel()` (automatic) | `ColumnDef`, column/row/cell objects, `table.FlexRender`       | Column definitions, `<table>` markup, cell rendering | 2    | `done` |
| C2  | **Header groups**        | Core     | —                               | `table.getHeaderGroups()`, header objects with `id`, `colSpan` | `<thead>`, `<tr>`, `<th>` iteration                  | 2    | `done` |




### C1 — What you'll learn in Step 2

- `data` is your raw array; `table.getRowModel().rows` is what you render (may differ after filters/sorts later).
- `columns` describe *behavior*; you still write all HTML.
- `table.getState()` shows internal state (empty at core-only).

---



## Stock features (opt-in, one per step)

Each row is one incremental step. **Prerequisites** must be done first.


| ID  | User-facing name      | TanStack feature          | Row model(s)                                                                            | Prerequisites | TanStack provides (state + APIs)                                                                                 | Shunya builds (UI + CSS)                                 | Step | Status    |
| --- | --------------------- | ------------------------- | --------------------------------------------------------------------------------------- | ------------- | ---------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- | ---- | --------- |
| F01 | **Sorting**           | `rowSortingFeature`       | `createSortedRowModel()`, `sortFns`                                                     | C1, C2        | `sorting` state, `column.getToggleSortingHandler()`, `column.getIsSorted()`, `column.getCanSort()`               | Clickable `<th>`, asc/desc indicator (↑/↓)               | 3    | `done` |
| F02 | **Column filtering**  | `columnFilteringFeature`  | `createFilteredRowModel()`, `filterFns`                                                 | C1, C2        | `columnFilters` state, `column.setFilterValue()`, `column.getFilterValue()`, `column.getCanFilter()`             | Text `<input>` under filterable headers                  | 4    | `done` |
| F03 | **Pagination**        | `rowPaginationFeature`    | `createPaginatedRowModel()`                                                             | C1, C2        | `pagination` state (`pageIndex`, `pageSize`), `table.previousPage()`, `table.nextPage()`, `table.getPageCount()` | Prev/Next buttons, page indicator, page size `<select>`  | 5    | `done` |
| F04 | **Row selection**     | `rowSelectionFeature`     | — (uses core row model)                                                                 | C1, C2        | `rowSelection` state, `row.getIsSelected()`, `row.toggleSelected()`, `table.getIsAllRowsSelected()`              | Opt-in `rowSelection`. Selected rows highlight. Cell selection stays on when set. App reads the api and draws its own checkbox | 6    | `done` |
| F05 | **Column visibility** | `columnVisibilityFeature` | —                                                                                       | C1, C2        | `columnVisibility` state, `column.getIsVisible()`, `column.toggleVisibility()`                                   | Toolbar checkboxes to show/hide columns                  | 7    | `done` |
| F06 | **Global filtering**  | `globalFilteringFeature`  | (uses filtered row model)                                                               | F02           | `globalFilter` state, `table.setGlobalFilter()`, `table.getGlobalFilter()`                                       | Toolbar search `<input>`                                 | 8    | `done` |
| F07 | **Faceting**          | `columnFacetingFeature`   | `createFacetedRowModel()`, `createFacetedUniqueValues()`, `createFacetedMinMaxValues()` | F02           | Unique values, min/max per column for filter UIs                                                                 | Badge showing unique value count next to filters         | 9    | `done` |
| F08 | **Column sizing**     | `columnSizingFeature`     | —                                                                                       | C1, C2        | `columnSizing` state, `column.getSize()`, width info for layout                                                  | `width` / `style` on `<th>` and `<td>`                   | 10   | `done` |
| F09 | **Column resizing**   | `columnResizingFeature`   | —                                                                                       | F08           | `column.getCanResize()`, `header.getResizeHandler()`, resize state                                               | Drag handle on header edge, `col-resize` cursor          | 10   | `done` |
| F10 | **Column pinning**    | `columnPinningFeature`    | —                                                                                       | C1, C2        | `columnPinning` state (`left`, `right` arrays), `column.getIsPinned()`, `column.pin()`                           | Pin left/right buttons, `position: sticky` + z-index CSS | 11   | `done` |
| F11 | **Row pinning**       | `rowPinningFeature`       | —                                                                                       | C1, C2        | `rowPinning` state (`top`, `bottom`), `row.pin()`                                                                | Pin row action in actions column, sticky row CSS         | 11   | `done` |
| F12 | **Column ordering**   | `columnOrderingFeature`   | —                                                                                       | C1, C2        | `columnOrder` state, `column.getIndex()`, reorder APIs                                                           | Up/down buttons on headers                               | 12   | `done` |
| F13 | **Column grouping**   | `columnGroupingFeature`   | `createGroupedRowModel()`                                                               | C1, C2        | `grouping` state, `column.getToggleGroupingHandler()`, `row.getIsGrouped()`                                      | One Group column, chevron, count; source column hides   | 13   | `done` |
| F14 | **Aggregation**       | `rowAggregationFeature`   | (runs with grouped model)                                                               | F13           | `aggregationFns`, `column.getAggregationValue()`, aggregated values on grouped rows                              | Group rows show sum, min, max, count, mean, median, mode, first, last, or a custom function. none leaves the column alone. Header reads sum (Years) unless headerValueGetter replaces it | 13   | `done` |
| F15 | **Row expanding**     | `rowExpandingFeature`     | `createExpandedRowModel()`                                                              | F13           | `expanded` state, `row.getIsExpanded()`, `row.toggleExpanded()`                                                  | Chevron on the group column                              | 14   | `done` |
| F16 | **Cell selection**    | `cellSelectionFeature`    | —                                                                                       | C1, C2        | `cellSelection` state, `cell.getSelectionStartHandler()`, `cell.getIsSelected()`                                 | Click and shift-click. Stays on with row selection. `range: false` selects one cell. Right-click copies. A custom menu replaces the defaults | 15   | `done` |
| F17 | **Cell spanning**     | `cellSpanningFeature`     | —                                                                                       | C1, C2        | `spanRows`, `spanColumns`, `cell.getColSpan()`, `cell.getRowSpan()`, `cell.getIsCovered()`                       | Set span attributes and skip covered cells               | 16   | `later` |


---



## Feature details (reference)



### F01 — Sorting

```ts
// TanStack — register
tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns: { alphanumeric: sortFn_alphanumeric },
})

// TanStack — use in render
header.column.getToggleSortingHandler()
header.column.getIsSorted() // false | 'asc' | 'desc'

// Shunya — we build
<th onClick={header.column.getToggleSortingHandler()}>
  <table.FlexRender header={header} />
  {header.column.getIsSorted() === 'asc' ? ' ↑' : header.column.getIsSorted() === 'desc' ? ' ↓' : ''}
</th>
```



### F02 — Column filtering

```ts
// TanStack — use in render
column.setFilterValue(e.target.value)
column.getFilterValue()

// Shunya — we build
<input value={(column.getFilterValue() ?? '') as string} onChange={e => column.setFilterValue(e.target.value)} />
```



### F03 — Pagination

```ts
// TanStack — use in render
table.getState().pagination.pageIndex
table.getState().pagination.pageSize
table.previousPage() / table.nextPage() / table.setPageSize(n)
table.getCanPreviousPage() / table.getCanNextPage()

// Shunya — we build
<button onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()}>Prev</button>
```



### F04 — Row selection

Off until `rowSelection` is set. `mode: 'singleRow' | 'multiRow'`. Click selection is opt-in (`enableClickSelection`, default false). The grid highlights the row and exposes `getSelectedRows` / `setNodesSelected`. A checkbox column is the app's, via `cellRenderer` and `node.setSelected`. Stable row ids come from `getRowId`, or `row.id` when that prop is omitted. Cell selection stays on when `cellSelection` is also set. `cellSelection={{ range: false }}` selects one cell. Cell text is not selectable. Right-click a cell to copy it or its row, with or without headers. `clipboard.columnSeparator` and `clipboard.rowSeparator` join the values. Pass `contextMenuItems` and that list is the whole menu; include `'copyCell'`, `'copyCellWithHeaders'`, `'copyRow'`, and `'copyRowWithHeaders'` to keep those.

### F15 — Row expanding

Only a grouped row can expand. Nested child rows are not supported.

---



## Refactor and polish


| ID  | Name                 | TanStack                                        | Shunya                                                                      | Step | Status    |
| --- | -------------------- | ----------------------------------------------- | --------------------------------------------------------------------------- | ---- | --------- |
| R1  | **Factory refactor** | `createTableHook`, `createColumnHelper` binding | `create-shunya-data-grid.ts`, `useShunyaDataGrid`, `createShunyaColumnHelper`      | 17   | `done` |
| R2  | **Theming**          | —                                               | `styles.css` with `--st-*` CSS variables, inserted by the grid              | 18   | `done` |
| R3  | **Demo app**         | —                                               | `apps/demo` Vite app, rich sample data, all features exercised              | 19   | `pending` |


---



## Out of scope (v1)

Not in the step plan. May revisit later.


| ID  | Feature                          | Why out of scope             | Alternative                                               |
| --- | -------------------------------- | ---------------------------- | --------------------------------------------------------- |
| X1  | **Column virtualization**        | Rows are windowed when `height` is set | Columns still all render |
| X2  | **Server-side processing**       | Adds fetch/query complexity  | `manualSorting`, `manualFiltering`, etc. + TanStack Query |
| X3  | **Cell editors**                 | Not a TanStack stock feature | Custom cell components + local edit state                 |
| X4  | **CSV / Excel export**           | Application concern          | Consumer implements or separate util                      |
| X5  | **Keyboard navigation**          | Significant a11y/UX work     | Future step                                               |
| X6  | **Drag-and-drop column reorder** | Extra dependency             | Button-based reorder in F12                               |


---



## Feature dependency graph

```
C1, C2 (core)
  ├── F01 sorting
  ├── F02 column filtering ──┬── F06 global filtering
  │                        └── F07 faceting
  ├── F03 pagination
  ├── F04 row selection
  ├── F05 column visibility
  ├── F08 sizing ── F09 resizing
  ├── F10 column pinning
  ├── F11 row pinning
  ├── F12 column ordering
  ├── F13 grouping ── F14 aggregation
  ├── F15 expanding
  ├── F16 cell selection
  └── F17 cell spanning
```

---



## Public API (target, Step 19)

```tsx
import { ShunyaDataGrid, type ColDef } from '@shunyadev/data-grid'

const columnDefs: ColDef<Person>[] = [
  { field: 'name', headerName: 'Name' },
]

<ShunyaDataGrid
  rowData={people}
  columnDefs={columnDefs}
  rowSelection={{ mode: 'multiRow', enableClickSelection: true }}
  onSelectionChanged={({ api }) => {
    api.getSelectedRows()
  }}
  onRowClicked={({ data }) => {}}
  onRowDoubleClicked={({ data }) => {}}
/>
```

The playground renders `ShunyaDataGrid`. Step 19 still moves that playground to `apps/demo`.

---



## Step checklist

Use this as a progress tracker:

- [x] **Step 0** — Docs (`FEATURES.md`, `METHODOLOGY.md`)
- [x] **Step 1** — Package scaffold
- [x] **Step 2** — Core data grid (C1, C2)
- [x] **Step 3** — F01 Sorting
- [x] **Step 4** — F02 Column filtering
- [x] **Step 5** — F03 Pagination
- [x] **Step 6** — F04 Row selection
- [x] **Step 7** — F05 Column visibility
- [x] **Step 8** — F06 Global filtering
- [x] **Step 9** — F07 Faceting
- [x] **Step 10** — F08, F09 Sizing + resizing
- [x] **Step 11** — F10, F11 Column + row pinning
- [x] **Step 12** — F12 Column ordering
- [x] **Step 13** — F13, F14 Grouping + aggregation
- [x] **Step 14** — F15 Row expanding
- [x] **Step 15** — F16 Cell selection
- [ ] **Step 16** — F17 Cell spanning (removed, add later)
- [x] **Step 17** — R1 Factory refactor
- [x] **Step 18** — R2 CSS tokens
- [ ] **Step 19** — R3 Demo app