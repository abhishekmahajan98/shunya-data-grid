import type { Row, RowData } from '@tanstack/react-table'
import type { ShunyaFeatures } from './features'
import type { RowNode } from './api'

/** Column id first, then a column whose `field` is `colKey`. */
function columnIdFor<TData extends RowData>(row: Row<ShunyaFeatures, TData>, colKey: string) {
  if (row.table.getColumn(colKey)) return colKey
  return row.table.getAllLeafColumns().find((column) => {
    const field = (column.columnDef as { meta?: { colDef?: { field?: string } } }).meta?.colDef?.field
    return field === colKey
  })?.id
}

/** The `RowNode` handed to callbacks. Children and the parent are built when read. */
export function toRowNode<TData extends RowData>(
  row: Row<ShunyaFeatures, TData>,
  onSelect?: () => void,
): RowNode<TData> {
  const group = row.getIsGrouped()
  const index = row.getDisplayIndex()
  return {
    id: row.id,
    data: group ? undefined : row.original,
    rowIndex: index >= 0 ? index : row.index,
    group,
    level: row.depth,
    key: group ? row.groupingValue : undefined,
    field: group ? row.groupingColumnId : undefined,
    get expanded() {
      return row.getIsExpanded()
    },
    setExpanded: (open) => row.toggleExpanded(open),
    get allLeafChildren() {
      return group ? row.getLeafRows().filter((item) => !item.getIsGrouped()).map((item) => toRowNode(item, onSelect)) : []
    },
    get childrenAfterGroup() {
      return row.subRows.map((item) => toRowNode(item, onSelect))
    },
    get parent() {
      const parent = row.getParentRow()
      return parent ? toRowNode(parent, onSelect) : null
    },
    isSelected: () => row.getIsSelected(),
    setSelected: (selected) => {
      onSelect?.()
      row.toggleSelected(selected)
    },
    getValue: (colKey) => {
      const colId = columnIdFor(row, colKey)
      return colId == null ? undefined : row.getValue(colId)
    },
  }
}

/** A node standing for every row, for the grand total. */
export function rootRowNode<TData extends RowData>(rows: readonly Row<ShunyaFeatures, TData>[]): RowNode<TData> {
  return {
    id: 'st-root',
    data: undefined,
    rowIndex: null,
    group: true,
    level: -1,
    key: undefined,
    field: undefined,
    expanded: true,
    setExpanded: () => {},
    get allLeafChildren() {
      return rows
        .flatMap((row) => (row.getIsGrouped() ? row.getLeafRows().filter((item) => !item.getIsGrouped()) : [row]))
        .map((row) => toRowNode(row))
    },
    get childrenAfterGroup() {
      return rows.map((row) => toRowNode(row))
    },
    parent: null,
    isSelected: () => false,
    setSelected: () => {},
    getValue: () => undefined,
  }
}
