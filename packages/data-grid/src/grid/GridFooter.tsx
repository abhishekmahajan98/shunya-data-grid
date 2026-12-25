import { useEffect, useState } from 'react'
import type { RowData } from '@tanstack/react-table'
import type { ShunyaTable } from '../core/features'

const DEFAULT_PAGE_SIZES = [10, 20, 50, 100]

function PageIcon({ back }: { back?: boolean }) {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
      <path
        d={back ? 'M10 3.5 5.5 8 10 12.5' : 'M6 3.5 10.5 8 6 12.5'}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/** Page controls and the selected cell count. */
export function GridFooter<TData extends RowData>({
  dataGrid,
  showPagePanel,
  selectCells,
  inert,
  pageSizeOptions,
}: {
  dataGrid: ShunyaTable<TData>
  showPagePanel: boolean
  selectCells: boolean
  inert?: boolean
  pageSizeOptions?: readonly number[]
}) {
  const { pageIndex, pageSize } = dataGrid.state.pagination
  const pageCount = dataGrid.getPageCount()
  const [draft, setDraft] = useState(String(pageIndex + 1))
  useEffect(() => {
    setDraft(String(pageIndex + 1))
  }, [pageIndex])

  const sizes = [
    ...new Set([...(pageSizeOptions ?? DEFAULT_PAGE_SIZES).filter((size) => Number.isInteger(size) && size > 0), pageSize]),
  ].sort((a, b) => a - b)

  function commitPage() {
    const next = Number(draft)
    if (!Number.isFinite(next)) {
      setDraft(String(pageIndex + 1))
      return
    }
    const page = Math.min(Math.max(1, Math.floor(next)), Math.max(1, pageCount))
    dataGrid.setPageIndex(page - 1)
    setDraft(String(page))
  }

  return (
    <div className="st-footer" inert={inert || undefined}>
      {showPagePanel ? (
        <div className="st-page">
          <label className="st-page-size">
            <select
              aria-label="Rows per page"
              className="st-page-select"
              value={pageSize}
              onChange={(event) => dataGrid.setPageSize(Number(event.target.value))}
            >
              {sizes.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
            rows
          </label>
          <div className="st-page-nav">
            <button
              type="button"
              aria-label="Previous page"
              onClick={() => dataGrid.previousPage()}
              disabled={!dataGrid.getCanPreviousPage()}
              className="st-menu-button"
            >
              <PageIcon back />
            </button>
            <input
              aria-label="Page"
              className="st-page-input"
              inputMode="numeric"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onBlur={commitPage}
              onKeyDown={(event) => {
                if (event.key === 'Enter') commitPage()
              }}
            />
            <span>of {pageCount}</span>
            <button
              type="button"
              aria-label="Next page"
              onClick={() => dataGrid.nextPage()}
              disabled={!dataGrid.getCanNextPage()}
              className="st-menu-button"
            >
              <PageIcon />
            </button>
          </div>
        </div>
      ) : null}
      {selectCells ? <span>{dataGrid.getSelectedCellCount()} cells selected</span> : null}
    </div>
  )
}
