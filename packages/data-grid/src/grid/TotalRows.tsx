import type { RefObject } from 'react'
import type { Row, RowData } from '@tanstack/react-table'
import type { ShunyaFeatures, ShunyaTable } from '../core/features'
import { AUTO_GROUP_COLUMN_ID } from '../grouping/AutoGroupColumn'
import { ColumnCols } from './GridHeader'
import { alignClass, numClass, pinClass, pinOffset } from './gridHelpers'

type TotalProps<TData extends RowData> = {
  dataGrid: ShunyaTable<TData>
  totalValueGetter: ((params: { level: number; value: unknown }) => string) | undefined
}

/** One total cell per visible column: a group's totals, or the grand total. */
export function TotalCells<TData extends RowData>({
  dataGrid,
  source,
  totalValueGetter,
}: TotalProps<TData> & { source: 'grand' | Row<ShunyaFeatures, TData> }) {
  function totalLabel(level: number, value: unknown) {
    return totalValueGetter ? totalValueGetter({ level, value }) : 'Total'
  }

  return dataGrid.getVisibleLeafColumns().map((column) => {
    const pinned = column.getIsPinned()
    let text = ''
    if (column.id === AUTO_GROUP_COLUMN_ID) {
      text = source === 'grand' ? totalLabel(-1, undefined) : totalLabel(source.depth, source.groupingValue)
    } else if (source === 'grand') {
      const fn = column.columnDef.aggregationFn
      if (fn != null && fn !== 'auto') {
        const value = column.getAggregationValue()
        text = value == null ? '' : String(value)
      }
    } else {
      const value = source.getValue(column.id)
      text = value == null ? '' : String(value)
    }
    return (
      <td
        key={column.id}
        role="gridcell"
        className={['st-tf', pinClass(pinned), numClass(column), alignClass(column, 'cellAlign')].filter(Boolean).join(' ')}
        style={{
          width: column.getSize(),
          ...(pinned === 'start'
            ? pinOffset(column.getStart('start'))
            : pinned === 'end'
              ? pinOffset(column.getAfter('end'))
              : null),
        }}
      >
        {column.id === AUTO_GROUP_COLUMN_ID && source !== 'grand' ? (
          <div style={{ paddingLeft: source.depth * 16 }}>{text}</div>
        ) : (
          text
        )}
      </td>
    )
  })
}

/** The grand total row, in its own table above or below the scrolling rows. */
export function GrandTotal<TData extends RowData>({
  footRef,
  width,
  top,
  ...props
}: TotalProps<TData> & { footRef: RefObject<HTMLDivElement | null>; width: number; top: boolean }) {
  return (
    <div className="st-foot" ref={footRef}>
      <table className="st-data-grid" style={{ width }} role="presentation">
        <ColumnCols dataGrid={props.dataGrid} />
        <tbody role="rowgroup">
          <tr role="row" className={top ? 'st-grand-total st-grand-total-top' : 'st-grand-total'}>
            <TotalCells {...props} source="grand" />
          </tr>
        </tbody>
      </table>
    </div>
  )
}
