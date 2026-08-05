# Shunya Table — Feature Set

North-star document for everything `@shunya/table` will support in v1.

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
| F01 | **Sorting**           | `rowSortingFeature`       | `createSortedRowModel()`, `sortFns`                                                     | C1, C2        | `sorting` state, `column.getToggleSortingHandler()`, `column.getIsSorted()`, `column.getCanSort()`               | Clickable `<th>`, asc/desc indicator (↑/↓)               | 3    | `pending` |
| F02 | **Column filtering**  | `columnFilteringFeature`  | `createFilteredRowModel()`, `filterFns`                                                 | C1, C2        | `columnFilters` state, `column.setFilterValue()`, `column.getFilterValue()`, `column.getCanFilter()`             | Text `<input>` under filterable headers                  | 4    | `pending` |
| F03 | **Pagination**        | `rowPaginationFeature`    | `createPaginatedRowModel()`                                                             | C1, C2        | `pagination` state (`pageIndex`, `pageSize`), `table.previousPage()`, `table.nextPage()`, `table.getPageCount()` | Prev/Next buttons, page indicator, page size `<select>`  | 5    | `pending` |
| F04 | **Row selection**     | `rowSelectionFeature`     | — (uses core row model)                                                                 | C1, C2        | `rowSelection` state, `row.getIsSelected()`, `row.toggleSelected()`, `table.getIsAllRowsSelected()`              | Checkbox column (header + per-row)                       | 6    | `pending` |
| F05 | **Column visibility** | `columnVisibilityFeature` | —                                                                                       | C1, C2        | `columnVisibility` state, `column.getIsVisible()`, `column.toggleVisibility()`                                   | Toolbar checkboxes to show/hide columns                  | 7    | `pending` |
| F06 | **Global filtering**  | `globalFilteringFeature`  | (uses filtered row model)                                                               | F02           | `globalFilter` state, `table.setGlobalFilter()`, `table.getGlobalFilter()`                                       | Toolbar search `<input>`                                 | 8    | `pending` |
| F07 | **Faceting**          | `columnFacetingFeature`   | `createFacetedRowModel()`, `createFacetedUniqueValues()`, `createFacetedMinMaxValues()` | F02           | Unique values, min/max per column for filter UIs                                                                 | Badge showing unique value count next to filters         | 9    | `pending` |
| F08 | **Column sizing**     | `columnSizingFeature`     | —                                                                                       | C1, C2        | `columnSizing` state, `column.getSize()`, width info for layout                                                  | `width` / `style` on `<th>` and `<td>`                   | 10   | `pending` |
| F09 | **Column resizing**   | `columnResizingFeature`   | —                                                                                       | F08           | `column.getCanResize()`, `header.getResizeHandler()`, resize state                                               | Drag handle on header edge, `col-resize` cursor          | 10   | `pending` |
| F10 | **Column pinning**    | `columnPinningFeature`    | —                                                                                       | C1, C2        | `columnPinning` state (`left`, `right` arrays), `column.getIsPinned()`, `column.pin()`                           | Pin left/right buttons, `position: sticky` + z-index CSS | 11   | `pending` |
| F11 | **Row pinning**       | `rowPinningFeature`       | —                                                                                       | C1, C2        | `rowPinning` state (`top`, `bottom`), `row.pin()`                                                                | Pin row action in actions column, sticky row CSS         | 11   | `pending` |
| F12 | **Column ordering**   | `columnOrderingFeature`   | —                                                                                       | C1, C2        | `columnOrder` state, `column.getIndex()`, reorder APIs                                                           | Up/down buttons on headers                               | 12   | `pending` |
| F13 | **Column grouping**   | `columnGroupingFeature`   | `createGroupedRowModel()`                                                               | C1, C2        | `grouping` state, nested header structure                                                                        | Multi-row `<thead>` with group headers                   | 13   | `pending` |
| F14 | **Aggregation**       | `rowAggregationFeature`   | (runs with grouped model)                                                               | F13           | `aggregationFns`, `column.getAggregationFn()`, aggregated values on grouped rows                                 | Footer row with sum/count for numeric columns            | 13   | `pending` |
| F15 | **Row expanding**     | `rowExpandingFeature`     | `createExpandedRowModel()`                                                              | C1, C2        | `expanded` state, `row.getCanExpand()`, `row.toggleExpanded()`, `row.subRows`                                    | Expand/collapse button, hierarchical `subRows` in data   | 14   | `pending` |
| F16 | **Cell selection**    | `cellSelectionFeature`    | —                                                                                       | C1, C2        | Cell range selection state, selected cell coordinates                                                            | Click/shift-click cells, highlight selected range        | 15   | `pending` |
| F17 | **Cell spanning**     | `cellSpanningFeature`     | —                                                                                       | C1, C2        | Span metadata on cells (`colSpan`, `rowSpan`)                                                                    | Apply `colSpan`/`rowSpan` on `<td>`/`<th>`               | 16   | `pending` |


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

Requires stable row IDs for selection to survive re-renders. We'll set `getRowId: (row) => row.id` in config.

### F15 — Row expanding

Data must include `subRows` on parent rows:

```ts
{ id: '1', name: 'Parent', subRows: [
  { id: '1-1', name: 'Child' },
]}
```

---



## Refactor and polish


| ID  | Name                 | TanStack                                        | Shunya                                                                      | Step | Status    |
| --- | -------------------- | ----------------------------------------------- | --------------------------------------------------------------------------- | ---- | --------- |
| R1  | **Factory refactor** | `createTableHook`, `createColumnHelper` binding | `create-shunya-table.ts`, `useShunyaTable`, `createShunyaColumnHelper`      | 17   | `pending` |
| R2  | **Theming**          | —                                               | `styles.css` with `--st-`* CSS variables, export `@shunya/table/styles.css` | 18   | `pending` |
| R3  | **Demo app**         | —                                               | `apps/demo` Vite app, rich sample data, all features exercised              | 19   | `pending` |


---



## Out of scope (v1)

Not in the step plan. May revisit later.


| ID  | Feature                          | Why out of scope             | Alternative                                               |
| --- | -------------------------------- | ---------------------------- | --------------------------------------------------------- |
| X1  | **Virtualization**               | Separate TanStack package    | `@tanstack/react-virtual` paired manually                 |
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
import { ShunyaTable, createShunyaColumnHelper } from '@shunya/table'
import '@shunya/table/styles.css'

const columnHelper = createShunyaColumnHelper<Person>()

const columns = columnHelper.columns([
  columnHelper.accessor('name', { header: 'Name' }),
])

<ShunyaTable data={people} columns={columns} />
```

Early steps (2–16) use `useTable` directly inside `packages/table/dev` before the `ShunyaTable` wrapper and factory exist.

---



## Step checklist

Use this as a progress tracker:

- [x] **Step 0** — Docs (`FEATURES.md`, `METHODOLOGY.md`)
- [x] **Step 1** — Package scaffold
- [x] **Step 2** — Core table (C1, C2)
- [ ] **Step 3** — F01 Sorting
- [ ] **Step 4** — F02 Column filtering
- [ ] **Step 5** — F03 Pagination
- [ ] **Step 6** — F04 Row selection
- [ ] **Step 7** — F05 Column visibility
- [ ] **Step 8** — F06 Global filtering
- [ ] **Step 9** — F07 Faceting
- [ ] **Step 10** — F08, F09 Sizing + resizing
- [ ] **Step 11** — F10, F11 Column + row pinning
- [ ] **Step 12** — F12 Column ordering
- [ ] **Step 13** — F13, F14 Grouping + aggregation
- [ ] **Step 14** — F15 Row expanding
- [ ] **Step 15** — F16 Cell selection
- [ ] **Step 16** — F17 Cell spanning
- [ ] **Step 17** — R1 Factory refactor
- [ ] **Step 18** — R2 CSS tokens
- [ ] **Step 19** — R3 Demo app