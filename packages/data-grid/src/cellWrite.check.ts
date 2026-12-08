import assert from 'node:assert/strict'
import { applyCellWrite, chooseRenderer, type CellProbe, type ColDef } from './columnDefs'

type Row = { id: string; department: string }

const node: CellProbe<Row>['node'] = {
  id: '1',
  data: { id: '1', department: 'Engineering' },
  rowIndex: 0,
  isSelected: () => false,
  setSelected: () => {},
}

const probe = (def: ColDef<Row>): CellProbe<Row> => ({
  value: 'Engineering',
  data: node.data,
  node,
  colDef: def,
  api: undefined,
  context: 'app',
})

const badge: ColDef<Row>['cellRenderer'] = () => null
const def: ColDef<Row> = {
  field: 'department',
  cellRenderer: 'badge',
  cellRendererParams: { tone: 'quiet' },
  cellRendererSelector: ({ data }) => (data?.id === '1' ? { component: badge, params: { tone: 'loud' } } : undefined),
}

const chosen = chooseRenderer(def, probe(def), { badge: () => null })
assert.equal(chosen?.render, badge)
assert.deepEqual(chosen?.extra, { tone: 'loud' })

const missing = chooseRenderer({ cellRenderer: 'nope' }, probe({}), {})
assert.equal(missing, undefined)

const row = { id: '1', department: 'Engineering' }
const kept = applyCellWrite({
  data: row,
  field: 'department',
  oldValue: 'Engineering',
  newValue: 'Research',
  colDef: { field: 'department' },
})
assert.equal(kept.changed, true)
assert.equal(row.department, 'Research')

const rejected = applyCellWrite({
  data: row,
  field: 'department',
  oldValue: 'Research',
  newValue: 'Sales',
  colDef: { valueSetter: () => false },
})
assert.equal(rejected.changed, false)
assert.equal(row.department, 'Research')

const custom = { id: '1', department: 'Research' }
const wrote = applyCellWrite({
  data: custom,
  field: 'department',
  oldValue: 'Research',
  newValue: 'Lab',
  colDef: {
    valueSetter: ({ data, newValue }) => {
      if (data) data.department = `_${String(newValue)}`
      return true
    },
  },
})
assert.equal(wrote.changed, true)
assert.equal(custom.department, '_Lab')
