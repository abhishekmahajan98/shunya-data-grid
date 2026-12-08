import { useMemo, useRef } from 'react'
import type { Row, RowData } from '@tanstack/react-table'
import { columnMeta, textOf, type CellRuntime } from '../core/columnDefs'
import type { ShunyaFeatures } from '../core/features'
import { toRowNode } from '../core/rowNode'
import { isInternalColumn } from './gridHelpers'
import type { ShunyaDataGridProps } from './ShunyaDataGrid'

/** The quick filter's row test, built once. It reads the latest options on each call. */
export function useQuickFilter<TData extends RowData>(
  {
    quickFilterParser,
    quickFilterMatcher,
    includeHiddenColumnsInQuickFilter,
    context,
  }: Pick<
    ShunyaDataGridProps<TData>,
    'quickFilterParser' | 'quickFilterMatcher' | 'includeHiddenColumnsInQuickFilter' | 'context'
  >,
  cellRuntime: { readonly current: CellRuntime<TData> },
) {
  const quickRef = useRef({ quickFilterParser, quickFilterMatcher, includeHiddenColumnsInQuickFilter, context })
  quickRef.current = { quickFilterParser, quickFilterMatcher, includeHiddenColumnsInQuickFilter, context }
  // Called once per column for each row. The row's answer is kept, so later columns reuse it.
  const quickFilterFn = useMemo(() => {
    let lastRow: unknown = null
    let lastRun: unknown = null
    let lastResult = false
    const fn = (row: Row<ShunyaFeatures, TData>, _columnId: string, run: { parts: string[] }) => {
      if (row === lastRow && run === lastRun) return lastResult
      lastRow = row
      lastRun = run
      const { quickFilterMatcher: matcher, includeHiddenColumnsInQuickFilter: hidden } = quickRef.current
      const current = row.table
      const texts: string[] = []
      for (const column of current.getAllFlatColumns()) {
        if (column.columns.length > 0) continue
        if (isInternalColumn(column.id) || !column.accessorFn || column.columnDef.enableGlobalFilter === false) continue
        if (!hidden && !column.getIsVisible() && !column.getIsGrouped()) continue
        const meta = columnMeta<TData>(column)
        const value = row.getValue(column.id)
        const own = meta?.colDef.getQuickFilterText
        texts.push(
          own
            ? own({
                value,
                data: row.original,
                node: toRowNode(row),
                colDef: meta!.colDef,
                column: { id: column.id, ...(meta!.colDef.field != null ? { field: meta!.colDef.field } : {}) },
                api: cellRuntime.current.api,
                context: quickRef.current.context,
              })
            : textOf(value),
        )
      }
      const rowText = texts.join('\n').toLowerCase()
      lastResult = matcher ? matcher(run.parts, rowText) : run.parts.every((part) => rowText.includes(part))
      return lastResult
    }
    return Object.assign(fn, {
      resolveFilterValue: (text: unknown) => {
        const lower = String(text ?? '').toLowerCase()
        const parser = quickRef.current.quickFilterParser
        return { parts: parser ? parser(lower) : lower.split(/\s+/).filter(Boolean) }
      },
    })
  }, [])
  return quickFilterFn
}
