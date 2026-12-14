---
"@shunyadev/data-grid": minor
---

Arrow keys move the focused cell, and Tab reaches the grid. The grid has the `grid` role, with `row`, `columnheader` (with `aria-sort`), and `gridcell` roles and `aria-activedescendant` on the focused cell. A grid with no rows shows `No rows to show`, or your `noRowsMessage`. A grid without `height` or pagination now shows every row; it stopped at 1,000 before.
