import { useEffect, useRef } from 'react'
import type { RowData } from '@tanstack/react-table'
import type { PreparedColumns } from '../core/columnDefs'
import type { ShunyaTable } from '../core/features'
import type { ColumnState, ShunyaGridApi } from '../core/api'
import type { ShunyaDataGridProps } from './ShunyaDataGrid'

type Ref<T> = { current: T }

/** Fires `onColumnStateChanged` after any column change, with what changed and where it came from. */
export function useColumnStateEvents<TData extends RowData>({
  api,
  dataGrid,
  prepared,
  openGroups,
  groupSource,
  columnSource,
  markColumnsFromApi,
  onColumnStateChanged,
}: Pick<ShunyaDataGridProps<TData>, 'onColumnStateChanged'> & {
  api: ShunyaGridApi<TData>
  dataGrid: ShunyaTable<TData>
  prepared: PreparedColumns<TData>
  openGroups: Record<string, boolean>
  groupSource: Ref<'api' | null>
  /** Set while an api call is changing columns. */
  columnSource: Ref<'api' | null>
  markColumnsFromApi: () => void
}) {
  useEffect(() => {
    if (groupSource.current !== 'api') return
    groupSource.current = null
    // The columns this group shows or hides change next, from the api too.
    markColumnsFromApi()
  }, [openGroups])

  const onColumnStateChangedRef = useRef(onColumnStateChanged)
  onColumnStateChangedRef.current = onColumnStateChanged
  const lastColumns = useRef<ColumnState[] | null>(null)
  const lastResizing = useRef<false | string>(false)
  const resizing = dataGrid.state.columnResizing.isResizingColumn
  // The column event comes from comparing getColumnState before and after a render.
  // A drag updates width on every pixel. Wait until the drag ends, then report that one change.
  useEffect(() => {
    if (resizing) {
      lastResizing.current = resizing
      return
    }
    const next = api.getColumnState()
    const prev = lastColumns.current
    const wasResizing = lastResizing.current
    const fromApi = columnSource.current === 'api'
    lastColumns.current = next
    lastResizing.current = false
    columnSource.current = null
    if (!prev) return
    const before = new Map(prev.map((state, index) => [state.colId, { state, index }]))
    let widthOnly = true
    const columns = next.filter((now, index) => {
      const old = before.get(now.colId)
      if (!old) return false
      const keys = (Object.keys(now) as (keyof ColumnState)[]).filter((key) => !Object.is(old.state[key], now[key]))
      const dropped = (Object.keys(old.state) as (keyof ColumnState)[]).filter((key) => !(key in now))
      if (old.index !== index || keys.some((key) => key !== 'width') || dropped.some((key) => key !== 'width')) widthOnly = false
      return old.index !== index || keys.length > 0 || dropped.length > 0
    })
    if (columns.length === 0) return
    onColumnStateChangedRef.current?.({
      type: 'columnStateChanged',
      columns,
      state: next,
      source: wasResizing ? 'ui' : fromApi ? 'api' : widthOnly ? 'flex' : 'ui',
      api,
    })
  }, [
    api,
    prepared,
    resizing,
    dataGrid.state.columnSizing,
    dataGrid.state.columnOrder,
    dataGrid.state.columnVisibility,
    dataGrid.state.columnPinning,
    dataGrid.state.grouping,
    dataGrid.state.sorting,
  ])
}
