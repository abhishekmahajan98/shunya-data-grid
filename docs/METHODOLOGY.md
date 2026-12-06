# Shunya Grid — Methodology

How we build `@shunyadev/data-grid` incrementally, and how TanStack Table fits in.

---

## What we're building

**Shunya Grid** is an npm library from Shunya that wraps [TanStack Table v9](https://tanstack.com/table/latest) with a minimal, opinionated UI, built on a headless engine we control.

**TanStack Table** is not a table component. It is a **headless engine**: state, logic, and APIs. No HTML, no CSS, no buttons.

**Shunya Grid** is the **product layer** on top: markup, controls, styles, and a public API consumers actually use.

---

## The three layers

Always ask: *which layer does this change belong to?*

```
┌─────────────────────────────────────────────────────────┐
│  Layer 3 — Shunya UI                                    │
│  <table>, <input>, checkboxes, toolbar, CSS, ShunyaDataGrid│
├─────────────────────────────────────────────────────────┤
│  Layer 2 — Shunya config                                  │
│  features.ts, defaults, getRowId, createTableHook       │
├─────────────────────────────────────────────────────────┤
│  Layer 1 — TanStack (@tanstack/react-table)             │
│  State, APIs, row models, column/row/cell objects       │
└─────────────────────────────────────────────────────────┘
```

| Layer | Owner | Responsibility | Example |
|-------|-------|----------------|---------|
| **L1** | TanStack | Table state, data pipeline, instance APIs | `column.getToggleSortingHandler()` |
| **L2** | Shunya | Which features are on, shared defaults | `tableFeatures({ rowSortingFeature, ... })` |
| **L3** | Shunya | Everything the user sees and interacts with | `<th onClick={handler}>Name ↑</th>` |

**Rule of thumb:** No DOM → probably TanStack. Visible or clickable → probably Shunya.

---

## Step rhythm

Every implementation step follows the same loop:

```
Explain  →  Implement  →  Verify  →  Next
(teach)     (1 slice)    (you)      (only when ready)
```

### 1. Explain (before code)

- What TanStack feature / row model we're adding
- What state and APIs TanStack exposes
- What UI Shunya must build
- How to verify it worked

### 2. Implement (smallest diff)

- Usually 1–3 files changed
- One feature (or one tightly coupled pair) per step
- No jumping ahead to polish or demo app

### 3. Verify (you)

- Run the dev page or typecheck
- Interact in browser / inspect `console.log(table.getState())`
- Ask questions — we stay on the step until it clicks

### 4. Next (only when you say so)

- Update `docs/FEATURES.md` status to `done`
- Move to the next step

---

## TanStack v9 concepts (glossary)

### Table instance

The object returned by `useTable({ features, columns, data })`. It is **not** a DOM element. It holds state and exposes APIs like `getRowModel()` and `getHeaderGroups()`.

You iterate its output to render your own HTML.

### Column definition (`ColumnDef`)

A config object describing one column: how to read data (`accessorKey` / `accessorFn`), what to show in the header (`header`), how to render a cell (`cell`), and per-column options (`enableSorting`, `filterFn`, etc.).

Shunya consumers define columns; TanStack parses them into column objects.

### Feature (`*Feature`)

An opt-in plugin in v9. Each feature adds:

- **State** — e.g. `sorting: [{ id: 'name', desc: false }]`
- **Options** — e.g. `enableMultiSort: true`
- **APIs** — e.g. `column.getToggleSortingHandler()`

Features are registered in `tableFeatures({ rowSortingFeature, ... })`. If you don't register a feature, its APIs don't exist on the table (TypeScript enforces this).

**Core** features (columns, rows, headers, cells) are always included. Everything else is opt-in.

### Row model

A **data transformation pipeline**. TanStack takes your raw `data` array and produces the `rows` you should render — possibly filtered, sorted, grouped, paginated, etc.

| Row model factory | What it does |
|-------------------|--------------|
| Core (automatic) | 1:1 mapping: `data` → rows |
| `createFilteredRowModel()` | Applies column/global filters |
| `createSortedRowModel()` | Applies sort order |
| `createPaginatedRowModel()` | Slices to current page |
| `createGroupedRowModel()` | Groups rows by column values |
| `createExpandedRowModel()` | Flattens visible sub-rows |
| `createFacetedRowModel()` | Computes facet metadata for filters |

**Important:** A feature provides **state and APIs**. A row model performs **client-side processing**. You can enable sorting state without `createSortedRowModel()` if the server sorts data (`manualSorting: true`).

Pipeline order (when all enabled):

```
core → filtered → grouped → sorted → expanded → paginated → getRowModel()
```

### `tableFeatures()`

v9 requires every table to declare its feature set explicitly:

```ts
const features = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
})
```

We grow this object one feature at a time. We intentionally avoid `stockFeatures` during learning — it registers everything at once and hides what each piece does.

### `FlexRender`

TanStack helper that renders whatever you put in a `header` or `cell` column def — plain string, JSX, or component. Shunya uses this instead of calling cell renderers manually.

### `createTableHook` (deferred to Step 17)

TanStack's factory for app-wide table setup: shared features, defaults, and optional component registries. We use raw `useTable` first so the mechanics are visible; we refactor to `createTableHook` once the config is large enough to warrant it.

---

## What TanStack gives vs what Shunya builds

| Concern | TanStack | Shunya |
|---------|----------|--------|
| Sort logic | Sort state, toggle handler, sorted row model | Clickable header, ↑↓ indicator |
| Filter logic | Filter state, filter functions, filtered row model | `<input>` under header |
| Pagination logic | Page index, page size, navigation APIs | Prev/Next buttons, page size `<select>` |
| Row selection logic | Selected row IDs in state | Checkbox column |
| Column visibility logic | Hidden column IDs in state | Toggle checkboxes in toolbar |
| Pinning logic | Left/right pin state per column | Pin buttons + `position: sticky` CSS |
| Resizing logic | Column width state, drag handlers | Resize handle on header edge |
| Rendering | Row/cell/header **objects** to iterate | `<table>`, `<tr>`, `<td>`, `<th>` |
| Styling | Nothing | CSS (deferred to Step 18) |
| Data fetching | Nothing | Consumer's responsibility |
| Virtualization | Nothing (use `@tanstack/react-virtual`) | Out of scope for v1 |

---

## Repo growth by step

| Step | What appears |
|------|--------------|
| 0 | `docs/` only |
| 1 | `packages/data-grid` scaffold, TypeScript |
| 2 | `packages/data-grid/dev/` — minimal Vite page for verification |
| 3–16 | `features.ts` grows; UI controls added one at a time |
| 17 | `create-shunya-data-grid.ts` factory refactor |
| 18 | `styles.css` with CSS variables |
| 19 | `apps/demo/` — full playground |

---

## Out of scope for v1

Documented in [FEATURES.md](./FEATURES.md). Summary:

- **TanStack Virtual** — separate package for row/column virtualization
- **Server-side modes** — `manualSorting`, `manualFiltering`, etc. (client-side only for now)
- **Cell editors** — inline edit UX (not a TanStack stock feature)
- **Export** — CSV/Excel
- **Keyboard navigation** — spreadsheet-style nav
- **Drag-and-drop** — column reorder via DnD library (we use buttons in Step 12)

---

## References

- [TanStack Table overview](https://tanstack.com/table/latest/docs/overview)
- [Features guide](https://tanstack.com/table/latest/docs/guide/features)
- [Row models guide](https://tanstack.com/table/latest/docs/guide/row-models)
- [Client vs server guide](https://tanstack.com/table/latest/docs/guide/client-side-vs-server-side)
- [React quick start](https://tanstack.com/table/latest/docs/framework/react/quick-start)
