import { createTableHook } from '@tanstack/react-table'
import { shunyaFeatures } from './features'

/** The table hook the grid builds on, with every Shunya feature already registered. */
export const { useAppTable: useShunyaDataGrid } =
  createTableHook({
      features: shunyaFeatures,
      enableRowSelection: false,
    groupedColumnMode: 'remove',
    // Only a grouped row opens. Nested child rows are not supported.
    getRowCanExpand: (row) => row.getIsGrouped(),
    paginateExpandedRows: false,
    globalFilterFn: 'includesString',
    // First click sorts ascending for every type. TanStack starts non-strings descending.
    sortDescFirst: false,
    columnResizeMode: 'onChange',
    defaultColumn: { size: 220 },
  })
