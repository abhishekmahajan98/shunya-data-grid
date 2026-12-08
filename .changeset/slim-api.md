---
"@shunyadev/data-grid": minor
---

Remove features from 0.1 that few grids need, to keep the grid small:

- `grandTotalRow` takes `'pinnedTop'` or `'pinnedBottom'`. The scrolling `'top'` and `'bottom'` positions are gone.
- `alwaysShowGrandTotalRow` is gone. The grand total shows while there are rows.
- `groupSuppressBlankHeader` is gone. A group with a total row leaves its own row blank.
- `useShunyaDataGrid`, `createShunyaColumnHelper`, `shunyaFeatures`, and `coreFeatures` are no longer exported. Use `ShunyaDataGrid`.

`onRowClicked`, `onRowDoubleClicked`, and context menu actions now report the row's display index as `rowIndex`.
