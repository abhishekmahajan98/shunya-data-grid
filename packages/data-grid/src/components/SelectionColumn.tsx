import type { ColumnDef, Row, RowData } from '@tanstack/react-table'
import type { ShunyaFeatures } from '../features'

/** Id of the generated checkbox column. */
export const SELECTION_COLUMN_ID = 'st-selection'

export type SelectionHandlers<TData extends RowData> = {
  /** `null` draws no header checkbox. */
  header: () => { checked: boolean; mixed: boolean; toggle: () => void } | null
  toggle: (row: Row<ShunyaFeatures, TData>, shiftKey: boolean) => void
}

/** The checkbox column for `rowSelection.checkboxes`. A checkbox press does not reach the row. */
export function createSelectionColumn<TData extends RowData>(handlers: {
  current: SelectionHandlers<TData>
}): ColumnDef<ShunyaFeatures, TData> {
  return {
    id: SELECTION_COLUMN_ID,
    header: () => {
      const state = handlers.current.header()
      if (!state) return null
      return (
        <input
          type="checkbox"
          className="st-select-box"
          aria-label="Select all rows"
          checked={state.checked}
          readOnly
          ref={(input) => {
            if (input) input.indeterminate = state.mixed
          }}
          onClick={state.toggle}
        />
      )
    },
    cell: ({ row }) =>
      row.getIsGrouped() ? null : (
        <input
          type="checkbox"
          className="st-select-box"
          aria-label="Select row"
          checked={row.getIsSelected()}
          disabled={!row.getCanSelect()}
          readOnly
          onClick={(event) => {
            event.stopPropagation()
            handlers.current.toggle(row, event.shiftKey)
          }}
          onDoubleClick={(event) => event.stopPropagation()}
        />
      ),
    enableSorting: false,
    enableColumnFilter: false,
    enableGlobalFilter: false,
    enableGrouping: false,
    enableHiding: false,
    enablePinning: false,
    enableResizing: false,
    enableCellSelection: false,
    size: 44,
    minSize: 44,
  }
}
