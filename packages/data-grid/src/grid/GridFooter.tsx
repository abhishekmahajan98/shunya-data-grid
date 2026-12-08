import type { RowData } from '@tanstack/react-table'
import type { ShunyaTable } from '../core/features'

/** Page controls and the selected cell count. */
export function GridFooter<TData extends RowData>({
  dataGrid,
  showPagePanel,
  selectCells,
  pageSizes,
}: {
  dataGrid: ShunyaTable<TData>
  showPagePanel: boolean
  selectCells: boolean
  pageSizes: number[]
}) {
  const { pageIndex, pageSize } = dataGrid.state.pagination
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
            Prev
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
          {pageSizes.length > 0 ? (
            <label className="st-page-size">
              Rows per page
              <select
                value={pageSize}
                onChange={(event) => dataGrid.setPageSize(Number(event.target.value))}
              >
                {pageSizes.map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
        </>
      ) : null}
      {selectCells ? <span>{dataGrid.getSelectedCellCount()} cells selected</span> : null}
    </div>
  )
}
