---
"@shunyadev/data-grid": minor
---

Style cells and rows conditionally: `cellStyle`, `cellClass`, and `cellClassRules` on columns, and `getRowStyle`, `getRowClass`, and `rowClassRules` on the data grid.

Add `api.refreshCells` (with `suppressFlash`), which draws every row again from its data, and `api.flashCells`. `enableCellChangeFlash` on a column flashes changed cells, timed by the `--st-cell-flash-duration` and `--st-cell-fade-duration` CSS variables, colored by the `cellFlashBackgroundColor` theme param.
