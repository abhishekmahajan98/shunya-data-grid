import { useEffect, useRef, type Dispatch, type SetStateAction } from 'react'
import type { RowData } from '@tanstack/react-table'
import type { ShunyaTable } from '../core/features'
import { toRowNode } from '../core/rowNode'
import type { ShunyaGridApi } from '../core/api'
import { AUTO_GROUP_COLUMN_ID, isAutoGroupColumn } from './AutoGroupColumn'
import type { ShunyaDataGridProps } from '../grid/ShunyaDataGrid'

/**
 * Keeps the group columns in step with the grouping, opens groups the first time they appear,
 * and fires `onRowGroupOpened`.
 */
export function useGrouping<TData extends RowData>({
  dataGrid,
  tableRef,
  api,
  groupDisplayType,
  groupedIds,
  setGroupedIds,
  groupedKey,
  autoPinned,
  groupDefaultExpanded,
  isGroupOpenByDefault,
  onRowGroupOpened,
}: Pick<ShunyaDataGridProps<TData>, 'isGroupOpenByDefault' | 'onRowGroupOpened'> & {
  dataGrid: ShunyaTable<TData>
  tableRef: { readonly current: ShunyaTable<TData> }
  api: ShunyaGridApi<TData>
  groupDisplayType: NonNullable<ShunyaDataGridProps<TData>['groupDisplayType']>
  groupedIds: string[]
  setGroupedIds: Dispatch<SetStateAction<string[]>>
  groupedKey: string
  autoPinned: 'left' | 'right' | null | undefined
  groupDefaultExpanded: number
}) {
  const groupingKey = dataGrid.state.grouping.join('\0')
  useEffect(() => {
    setGroupedIds((old) => (old.join('\0') === groupingKey ? old : dataGrid.state.grouping))
    const show = dataGrid.state.grouping.length > 0 && groupDisplayType === 'singleColumn'
    const column = dataGrid.getColumn(AUTO_GROUP_COLUMN_ID)
    if (!column || column.getIsVisible() === show) return
    // enableHiding is false, so toggleVisibility ignores this column.
    dataGrid.setColumnVisibility((old) => ({ ...old, [AUTO_GROUP_COLUMN_ID]: show }))
  }, [groupingKey, dataGrid, groupDisplayType])
  useEffect(() => {
    if (groupDisplayType !== 'multipleColumns' || !autoPinned) return
    const ids = groupedIds.map((id) => `${AUTO_GROUP_COLUMN_ID}:${id}`)
    dataGrid.setColumnPinning((old) => {
      const start = old.start.filter((id) => !isAutoGroupColumn(id))
      const end = old.end.filter((id) => !isAutoGroupColumn(id))
      return autoPinned === 'left' ? { start: [...ids, ...start], end } : { start, end: [...end, ...ids] }
    })
  }, [groupedKey, groupDisplayType, autoPinned, dataGrid])

  // Group rows open by `isGroupOpenByDefault` or `groupDefaultExpanded` the first time they appear.
  const seenGroups = useRef(new Set<string>())
  const defaultOpening = useRef(false)
  const groupedModel = dataGrid.getGroupedRowModel()
  useEffect(() => {
    const open: Record<string, boolean> = {}
    for (const row of groupedModel.flatRows) {
      if (!row.getIsGrouped() || seenGroups.current.has(row.id)) continue
      seenGroups.current.add(row.id)
      const opens = isGroupOpenByDefault
        ? isGroupOpenByDefault({ key: row.groupingValue, level: row.depth, field: row.groupingColumnId, rowNode: toRowNode(row) })
        : groupDefaultExpanded === -1 || row.depth < groupDefaultExpanded
      if (opens) open[row.id] = true
    }
    if (Object.keys(open).length === 0) return
    defaultOpening.current = true
    dataGrid.setExpanded((old) => (old === true ? old : { ...old, ...open }))
  }, [groupedModel, groupDefaultExpanded, isGroupOpenByDefault, dataGrid])

  const expanded = dataGrid.state.expanded
  const lastExpanded = useRef(expanded)
  useEffect(() => {
    const prev = lastExpanded.current
    lastExpanded.current = expanded
    if (defaultOpening.current) {
      defaultOpening.current = false
      return
    }
    if (!onRowGroupOpened || prev === expanded) return
    const isOpen = (state: typeof expanded, id: string) => state === true || state[id] === true
    for (const row of tableRef.current.getGroupedRowModel().flatRows) {
      if (!row.getIsGrouped()) continue
      const now = isOpen(expanded, row.id)
      if (now !== isOpen(prev, row.id)) {
        onRowGroupOpened({ type: 'rowGroupOpened', node: toRowNode(row), expanded: now, api })
      }
    }
  }, [expanded, onRowGroupOpened, api])
}
