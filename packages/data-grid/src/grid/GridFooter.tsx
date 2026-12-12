import type { RowData } from '@tanstack/react-table'
import type { ShunyaTable } from '../core/features'

/** Page controls and the selected cell count. */
export function GridFooter<TData extends RowData>({
  dataGrid,
  showPagePanel,
  selectCells,
}: {
  dataGrid: ShunyaTable<TData>
  showPagePanel: boolean
  selectCells: boolean
}) {
  const { pageIndex } = dataGrid.state.pagination
  return (
    <div className="st-footer">
      {showPagePanel ? (
        <>
          <button
            type="button"
            onClick={() => dataGrid.previousPage()}
            disabled={!dataGrid.getCanPreviousPage()}
            className="st-button"
          >
            Previous
          </button>
          <span>
            Page {pageIndex + 1} of {dataGrid.getPageCount()}
          </span>
          <button
            type="button"
            onClick={() => dataGrid.nextPage()}
            disabled={!dataGrid.getCanNextPage()}
            className="st-button"
          >
            Next
          </button>
        </>
      ) : null}
      {selectCells ? <span>{dataGrid.getSelectedCellCount()} cells selected</span> : null}
    </div>
  )
}
