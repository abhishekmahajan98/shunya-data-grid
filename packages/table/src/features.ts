import {
  columnFilteringFeature,
  createFilteredRowModel,
  createPaginatedRowModel,
  createSortedRowModel,
  filterFn_includesString,
  rowPaginationFeature,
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
 * Step 5: + rowPaginationFeature, paginatedRowModel
 */
export const shunyaFeatures = tableFeatures({
  columnFilteringFeature,
  rowPaginationFeature,
  rowSortingFeature,
  filteredRowModel: createFilteredRowModel(),
  sortedRowModel: createSortedRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  filterFns: { includesString: filterFn_includesString },
  sortFns: { alphanumeric: sortFn_alphanumeric },
})

export type ShunyaFeatures = typeof shunyaFeatures

/** @deprecated use shunyaFeatures — kept during incremental migration */
export const coreFeatures = shunyaFeatures
export type CoreFeatures = ShunyaFeatures
