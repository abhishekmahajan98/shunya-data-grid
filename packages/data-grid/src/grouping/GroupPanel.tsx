import type { DragEvent as ReactDragEvent } from 'react'
import type { RowData } from '@tanstack/react-table'
import type { ShunyaTable } from '../core/features'

/** The drag data type for a column dragged from a header or a group chip. */
export const dragKind = 'application/x-st-column'

/** The bar listing the grouped columns. Drop a header to group, drag chips to reorder, × to ungroup. */
export function GroupPanel<TData extends RowData>({ dataGrid }: { dataGrid: ShunyaTable<TData> }) {
  function dropOnPanel(event: ReactDragEvent, beforeId: string | null) {
    const id = event.dataTransfer.getData(dragKind)
    const column = id ? dataGrid.getColumn(id) : undefined
    if (!column || !column.getCanGroup()) return
    event.preventDefault()
    event.stopPropagation()
    const rest = dataGrid.state.grouping.filter((item) => item !== id)
    const at = beforeId ? rest.indexOf(beforeId) : -1
    dataGrid.setGrouping(at < 0 ? [...rest, id] : [...rest.slice(0, at), id, ...rest.slice(at)])
  }

  return (
    <div
      className="st-group-panel"
      aria-label="Row groups"
      onDragOver={(event) => {
        if (event.dataTransfer.types.includes(dragKind)) event.preventDefault()
      }}
      onDrop={(event) => dropOnPanel(event, null)}
    >
      {dataGrid.state.grouping.length === 0 ? (
        <span className="st-group-panel-hint">Drag a column here to group by it</span>
      ) : null}
      {dataGrid.state.grouping.map((id) => {
        const column = dataGrid.getColumn(id)
        const header = column?.columnDef.header
        const label = typeof header === 'string' ? header : id
        return (
          <span
            key={id}
            className="st-group-chip"
            draggable
            onDragStart={(event) => {
              event.dataTransfer.setData(dragKind, id)
              event.dataTransfer.effectAllowed = 'move'
            }}
            onDragOver={(event) => {
              if (event.dataTransfer.types.includes(dragKind)) event.preventDefault()
            }}
            onDrop={(event) => dropOnPanel(event, id)}
          >
            {label}
            <button
              type="button"
              className="st-group-chip-remove"
              aria-label={`Ungroup ${label}`}
              onClick={() => column?.toggleGrouping()}
            >
              ×
            </button>
          </span>
        )
      })}
    </div>
  )
}
