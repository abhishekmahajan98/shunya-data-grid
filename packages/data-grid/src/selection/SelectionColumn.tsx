import type { ColumnDef, Row, RowData } from '@tanstack/react-table'
import type { ShunyaFeatures } from '../core/features'

/** Id of the generated checkbox column. */
export const SELECTION_COLUMN_ID = 'st-selection'

type BoxState = { checked: boolean; mixed: boolean; toggle: () => void }

export type SelectionHandlers<TData extends RowData> = {
  /** `null` draws no header checkbox. */
  header: () => BoxState | null
  toggle: (row: Row<ShunyaFeatures, TData>, shiftKey: boolean) => void
  /** `null` draws no checkbox on this group row. */
  group: (row: Row<ShunyaFeatures, TData>) => BoxState | null
}

function MixedBox({ state, label }: { state: BoxState; label: string }) {
  return (
    <input
      type="checkbox"
      className="st-select-box"
      aria-label={label}
      checked={state.checked}
      readOnly
      ref={(input) => {
        if (input) input.indeterminate = state.mixed
      }}
      onClick={(event) => {
        event.stopPropagation()
        state.toggle()
      }}
      onDoubleClick={(event) => event.stopPropagation()}
    />
  )
}

/** The checkbox column for `rowSelection.checkboxes`. A checkbox press does not reach the row. */
export function createSelectionColumn<TData extends RowData>(handlers: {
  current: SelectionHandlers<TData>
}): ColumnDef<ShunyaFeatures, TData> {
  return {
    id: SELECTION_COLUMN_ID,
    header: () => {
      const state = handlers.current.header()
      return state ? <MixedBox state={state} label="Select all rows" /> : null
    },
    cell: ({ row }) => {
      if (row.getIsGrouped()) {
        const state = handlers.current.group(row)
        return state ? <MixedBox state={state} label="Select group" /> : null
      }
      return (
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
      )
    },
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
