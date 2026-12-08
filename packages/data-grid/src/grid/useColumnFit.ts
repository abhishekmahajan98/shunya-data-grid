import { useLayoutEffect, useRef } from 'react'
import type { RowData } from '@tanstack/react-table'
import { shareColumnWidths, type PreparedColumns } from '../core/columnDefs'
import type { ShunyaTable } from '../core/features'
import type { ShunyaDataGridProps } from './ShunyaDataGrid'

type Ref<T> = { current: T }

/**
 * Shares spare width among flex columns, and keeps the header and total tables scrolled with the body.
 * Returns the refs for the body, header, and footer wrappers.
 */
export function useColumnFit<TData extends RowData>({
  dataGrid,
  tableRef,
  prepared,
  flexOff,
  flexSet,
  height,
}: Pick<ShunyaDataGridProps<TData>, 'height'> & {
  dataGrid: ShunyaTable<TData>
  tableRef: Ref<ShunyaTable<TData>>
  prepared: PreparedColumns<TData>
  /** Columns a drag took out of the flex share. */
  flexOff: Ref<Set<string>>
  /** Flex set by `applyColumnState`, ahead of the column defs. */
  flexSet: Ref<Record<string, number>>
}) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const headRef = useRef<HTMLDivElement>(null)
  const footRef = useRef<HTMLDivElement>(null)
  const syncRef = useRef(() => {})
  syncRef.current = () => {
    const body = scrollRef.current
    const head = headRef.current
    if (!body || !head) return
    head.scrollLeft = body.scrollLeft
    head.style.paddingRight = `${body.offsetWidth - body.clientWidth}px`
    const foot = footRef.current
    if (!foot) return
    foot.scrollLeft = body.scrollLeft
    foot.style.paddingRight = `${body.offsetWidth - body.clientWidth}px`
  }
  const flexSignature = Object.entries(prepared.flex)
    .map(([id, flex]) => `${id}:${flex}`)
    .join('|')
  const flexSignatureRef = useRef(flexSignature)
  if (flexSignatureRef.current !== flexSignature) {
    flexSignatureRef.current = flexSignature
    flexOff.current = new Set()
    flexSet.current = {}
  }

  const fitRef = useRef(() => {})
  fitRef.current = () => {
    const viewport = scrollRef.current
    if (!viewport) return
    const current = tableRef.current
    const visible = current.getVisibleLeafColumns()
    const shared = shareColumnWidths(
      visible.map((column) => ({
        id: column.id,
        flex: flexOff.current.has(column.id) ? undefined : (flexSet.current[column.id] ?? prepared.flex[column.id]),
        size: column.getSize(),
        min: column.columnDef.minSize ?? 20,
        max: column.columnDef.maxSize ?? Number.MAX_SAFE_INTEGER,
      })),
      viewport.clientWidth,
    )
    if (!shared) return
    if (visible.every((column) => shared[column.id] === column.getSize())) return
    current.setColumnSizing((old) => ({ ...old, ...shared }))
  }

  useLayoutEffect(() => {
    fitRef.current()
    syncRef.current()
  }, [flexSignature, dataGrid.state.columnSizing, dataGrid.state.columnVisibility, dataGrid.state.columnPinning, height])

  useLayoutEffect(() => {
    const viewport = scrollRef.current
    if (!viewport || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => {
      fitRef.current()
      syncRef.current()
    })
    observer.observe(viewport)
    return () => observer.disconnect()
  }, [])

  return { scrollRef, headRef, footRef, syncRef }
}
