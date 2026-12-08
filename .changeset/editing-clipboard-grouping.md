---
"@shunyadev/data-grid": minor
---

Edit cells with built-in text, large text, number, date, select, and checkbox editors, popups, `cellEditorSelector`, Tab and typing to start, full-row editing, `readOnlyEdit`, undo and redo, and editing events and api. Add `valueParser` on columns and data types.

Paste and cut, with `processCellForClipboard`, `processCellFromClipboard`, `sendToClipboard`, paste and cut events, and clipboard api methods. Copy writes formatted values.

Row grouping gets `groupDisplayType` (`singleColumn`, `multipleColumns`, `groupRows`, `custom`), `autoGroupColumnDef`, `groupDefaultExpanded`, `isGroupOpenByDefault`, a drag-to-group panel, expand api and `onRowGroupOpened`, and group checkboxes with `groupSelects`. `aggFunc` receives `rowNode`, `colDef`, `column`, `api`, and `context`.

Filter models carry `filterType`, set filter values are strings (`YYYY-MM-DD` for dates), and dates use `dateFrom` / `dateTo`. `setFilterModel` still reads the older shapes. Add `getQuickFilterText`, `quickFilterParser`, `quickFilterMatcher`, `sortingOrder`, `comparator`, `paginationAutoPageSize`, `paginationPageSizeSelector` (20, 50, 100 by default), and `suppressPaginationPanel`.
