import {
  columnFilteringFeature,
  createFilteredRowModel,
  createSortedRowModel,
  filterFn_includesString,
  rowSortingFeature,
  sortFn_alphanumeric,
  tableFeatures,
} from '@tanstack/react-table'

/**
 * Shunya table features — grows one step at a time.
 *
 * Step 2: core only
 * Step 3: + rowSortingFeature, sortedRowModel
 * Step 4: + columnFilteringFeature, filteredRowModel
 */
export const shunyaFeatures = tableFeatures({
  columnFilteringFeature,
  rowSortingFeature,
  filteredRowModel: createFilteredRowModel(),
  sortedRowModel: createSortedRowModel(),
  filterFns: { includesString: filterFn_includesString },
  sortFns: { alphanumeric: sortFn_alphanumeric },
})

export type ShunyaFeatures = typeof shunyaFeatures

/** @deprecated use shunyaFeatures — kept during incremental migration */
export const coreFeatures = shunyaFeatures
export type CoreFeatures = ShunyaFeatures
