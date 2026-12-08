---
"@shunyadev/data-grid": minor
---

Style cells and rows conditionally: `cellStyle`, `cellClass`, and `cellClassRules` on columns, and `rowStyle`, `getRowStyle`, `rowClass`, `getRowClass`, and `rowClassRules` on the data grid.

Add `api.refreshCells` (by rows and columns, with `suppressFlash` and `force`), `api.redrawRows`, and `api.flashCells`. `refreshCells` updates the cells on screen without redrawing the grid. `enableCellChangeFlash` on a column flashes changed cells, timed by `cellFlashDuration` and `cellFadeDuration`, colored by the `cellFlashBackgroundColor` theme param. `allowShowChangeAfterFilter` flashes changes a filter causes.
