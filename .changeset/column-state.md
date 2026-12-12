---
"@shunyadev/data-grid": minor
---

Column state no longer uses `null` to clear one field, and `defaultState` is gone. Each object passed to `applyColumnState` replaces that column. A resize reports one `onColumnStateChanged` when the drag ends.
