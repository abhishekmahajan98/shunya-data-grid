import {
  aggregationFn_count,
  aggregationFn_sum,
  cellSelectionFeature,
  columnFacetingFeature,
  columnFilteringFeature,
  columnGroupingFeature,
  columnOrderingFeature,
  columnPinningFeature,
  columnResizingFeature,
  columnSizingFeature,
  columnVisibilityFeature,
  createExpandedRowModel,
  createFacetedMinMaxValues,
  createFacetedRowModel,
  createFacetedUniqueValues,
  createFilteredRowModel,
  createGroupedRowModel,
  createPaginatedRowModel,
  createSortedRowModel,
  filterFn_includesString,
  globalFilteringFeature,
  rowAggregationFeature,
  rowExpandingFeature,
  rowPaginationFeature,
  rowPinningFeature,
  rowSelectionFeature,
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
 * Step 6: + rowSelectionFeature
 * Step 7: + columnVisibilityFeature
 * Step 8: + globalFilteringFeature
 * Step 9: + columnFacetingFeature and faceted row models
 * Step 10: + columnSizingFeature, columnResizingFeature
 * Step 11: + columnPinningFeature, rowPinningFeature
 * Step 12: + columnOrderingFeature
 * Step 13: + columnGroupingFeature, rowAggregationFeature
 * Step 14: + rowExpandingFeature
 * Step 15: + cellSelectionFeature
 */
export const shunyaFeatures = tableFeatures({
  cellSelectionFeature,
  columnFacetingFeature,
  columnFilteringFeature,
  columnGroupingFeature,
  columnOrderingFeature,
  columnPinningFeature,
  columnResizingFeature,
  columnSizingFeature,
  columnVisibilityFeature,
  globalFilteringFeature,
  rowAggregationFeature,
  rowExpandingFeature,
  rowPaginationFeature,
  rowPinningFeature,
  rowSelectionFeature,
  rowSortingFeature,
  facetedRowModel: createFacetedRowModel(),
  facetedUniqueValues: createFacetedUniqueValues(),
  facetedMinMaxValues: createFacetedMinMaxValues(),
  filteredRowModel: createFilteredRowModel(),
  groupedRowModel: createGroupedRowModel(),
  sortedRowModel: createSortedRowModel(),
  expandedRowModel: createExpandedRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  filterFns: { includesString: filterFn_includesString },
  sortFns: { alphanumeric: sortFn_alphanumeric },
  aggregationFns: { count: aggregationFn_count, sum: aggregationFn_sum },
})

export type ShunyaFeatures = typeof shunyaFeatures

/** @deprecated use shunyaFeatures — kept during incremental migration */
export const coreFeatures = shunyaFeatures
export type CoreFeatures = ShunyaFeatures
