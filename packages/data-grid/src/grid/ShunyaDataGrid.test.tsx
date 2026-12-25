import { act, fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ShunyaDataGrid, type ColDef, type ShunyaDataGridProps, type ShunyaGridApi } from '..'

type Person = { id: string; name: string; team: string; age: number }

const people = (): Person[] => [
  { id: '1', name: 'Grace', team: 'Eng', age: 85 },
  { id: '2', name: 'Ada', team: 'Eng', age: 36 },
  { id: '3', name: 'Katherine', team: 'Research', age: 101 },
]
const columns: ColDef<Person>[] = [{ field: 'name' }, { field: 'team' }, { field: 'age' }]
const byId = ({ data }: { data: Person }) => data.id

function Grid(props: Partial<ShunyaDataGridProps<Person>>) {
  return <ShunyaDataGrid rowData={people()} columnDefs={columns} getRowId={byId} {...props} />
}

function renderGrid(props: Partial<ShunyaDataGridProps<Person>> = {}) {
  let api: ShunyaGridApi<Person> | undefined
  const utils = render(<Grid onGridReady={(event) => (api = event.api)} {...props} />)
  return { ...utils, api: () => api! }
}

/** The text in one column of the data rows, top to bottom. */
function texts(colId: string) {
  return [...document.querySelectorAll(`tbody tr[data-row]:not(.st-group-row) td[data-col="${colId}"]`)].map(
    (td) => td.textContent,
  )
}

function cell(rowId: string, colId: string) {
  return document.querySelector<HTMLElement>(`td[data-cell="${rowId}_${colId}"]`)!
}

function header(name: string) {
  return [...document.querySelectorAll<HTMLElement>('.st-sort')].find((el) => el.textContent?.startsWith(name))!
}

function edit(target: HTMLElement, value: string, key = 'Enter') {
  fireEvent.doubleClick(target)
  const input = screen.getByLabelText('Edit cell')
  fireEvent.change(input, { target: { value } })
  fireEvent.keyDown(input, { key })
}

describe('display', () => {
  it('shows each row and right-aligns a number column', () => {
    renderGrid()
    expect(texts('name')).toEqual(['Grace', 'Ada', 'Katherine'])
    expect(cell('1', 'age').classList.contains('st-num')).toBe(true)
  })

  it('shows every row without height or pagination', () => {
    const many = Array.from({ length: 1001 }, (_, i) => ({ id: String(i), name: `P${i}`, team: 'Eng', age: i }))
    renderGrid({ rowData: many, columnDefs: [{ field: 'name' }] })
    expect(texts('name')).toHaveLength(1001)
  })

  it('says so when there are no rows', () => {
    const { rerender } = render(<Grid rowData={[]} />)
    expect(screen.getByText('No rows to show')).toBeTruthy()
    rerender(<Grid rowData={[]} noRowsMessage="Add a person to start" />)
    expect(screen.getByText('Add a person to start')).toBeTruthy()
  })

  it('exposes a grid with column headers and their sort', () => {
    renderGrid()
    expect(screen.getByRole('grid')).toBeTruthy()
    expect(screen.getAllByRole('columnheader')).toHaveLength(3)
    fireEvent.click(header('age'))
    expect(screen.getAllByRole('columnheader')[2]!.getAttribute('aria-sort')).toBe('ascending')
    expect(screen.getAllByRole('row')).toHaveLength(4)
  })
})

describe('sorting', () => {
  it('cycles a header click through ascending, descending, and none', () => {
    const onSortChanged = vi.fn()
    const { api } = renderGrid({ onSortChanged })
    fireEvent.click(header('name'))
    expect(texts('name')).toEqual(['Ada', 'Grace', 'Katherine'])
    expect(api().getSortModel()).toEqual([{ colId: 'name', sort: 'asc' }])
    fireEvent.click(header('name'))
    expect(texts('name')).toEqual(['Katherine', 'Grace', 'Ada'])
    fireEvent.click(header('name'))
    expect(texts('name')).toEqual(['Grace', 'Ada', 'Katherine'])
    expect(onSortChanged).toHaveBeenCalledTimes(3)
  })

  it('sorts with a column comparator, ascending first', () => {
    renderGrid({
      columnDefs: [{ field: 'name', comparator: (a, b) => String(a).length - String(b).length }],
    })
    fireEvent.click(header('name'))
    expect(texts('name')).toEqual(['Ada', 'Grace', 'Katherine'])
    fireEvent.click(header('name'))
    expect(texts('name')).toEqual(['Katherine', 'Grace', 'Ada'])
    fireEvent.click(header('name'))
    expect(texts('name')).toEqual(['Grace', 'Ada', 'Katherine'])
  })
})

describe('filtering', () => {
  it('filters from setFilterModel and returns the model with filterType', () => {
    const onFilterChanged = vi.fn()
    const { api } = renderGrid({ onFilterChanged })
    act(() => api().setFilterModel({ age: { filterType: 'number', filter: 50, filterTo: null } }))
    expect(texts('name')).toEqual(['Grace', 'Katherine'])
    expect(api().getFilterModel()).toEqual({ age: { filterType: 'number', filter: 50, filterTo: null } })
    act(() => api().setFilterModel(null))
    expect(texts('name')).toHaveLength(3)
    expect(onFilterChanged).toHaveBeenCalledTimes(2)
  })

  it('a set filter keeps the listed values', () => {
    const { api } = renderGrid({ columnDefs: [{ field: 'name' }, { field: 'team', filter: 'set' }] })
    act(() => api().setFilterModel({ team: { filterType: 'set', values: ['Research'] } }))
    expect(texts('name')).toEqual(['Katherine'])
  })

  it('the column filter contains text as you type', () => {
    renderGrid()
    fireEvent.change(screen.getByLabelText('Filter name contains'), { target: { value: 'gr' } })
    expect(texts('name')).toEqual(['Grace'])
  })

  it('a number or date filter labels its boxes From and To', () => {
    type Row = { id: string; name: string; age: number; joined: string }
    const rows: Row[] = [
      { id: '1', name: 'Grace', age: 85, joined: '1952-06-01' },
      { id: '2', name: 'Ada', age: 36, joined: '1843-01-01' },
    ]
    render(
      <ShunyaDataGrid
        rowData={rows}
        columnDefs={[
          { field: 'name' },
          { field: 'age', cellDataType: 'number' },
          { field: 'joined', cellDataType: 'date' },
        ]}
        getRowId={({ data }) => data.id}
      />,
    )
    expect(screen.getAllByText('From')).toHaveLength(2)
    expect(screen.getAllByText('To')).toHaveLength(2)
    fireEvent.change(screen.getByLabelText('Filter joined from'), { target: { value: '1950-01-01' } })
    expect(texts('name')).toEqual(['Grace'])
  })
})

describe('pagination', () => {
  it('pages the rows from the footer and the api', () => {
    const onPageChange = vi.fn()
    const { api, rerender } = renderGrid({ pagination: true, pageSize: 2, onPageChange })
    expect(texts('name')).toEqual(['Grace', 'Ada'])
    expect(screen.getByLabelText('Page')).toHaveProperty('value', '1')
    expect(screen.getByText('of 2')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Next page' }))
    expect(texts('name')).toEqual(['Katherine'])
    expect(api().page()).toEqual({ page: 1, pageCount: 2, pageSize: 2, rowCount: 3 })
    act(() => api().setPage(0))
    expect(texts('name')).toEqual(['Grace', 'Ada'])
    expect(onPageChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 0, pageCount: 2, pageSize: 2, rowCount: 3 }),
    )
    rerender(<Grid pagination pageSize={1} onPageChange={onPageChange} />)
    expect(texts('name')).toEqual(['Grace'])
    expect(api().page().pageSize).toBe(1)
  })

  it('changes the page size and the page from the footer', () => {
    renderGrid({ pagination: true, pageSize: 2, pageSizeOptions: [1, 2] })
    const size = screen.getByLabelText('Rows per page') as HTMLSelectElement
    expect([...size.options].map((option) => option.value)).toEqual(['1', '2'])
    fireEvent.change(size, { target: { value: '1' } })
    expect(texts('name')).toEqual(['Grace'])
    const page = screen.getByLabelText('Page')
    fireEvent.change(page, { target: { value: '3' } })
    fireEvent.keyDown(page, { key: 'Enter' })
    expect(texts('name')).toEqual(['Katherine'])
    expect(screen.getByLabelText('Page')).toHaveProperty('value', '3')
  })
})

describe('row selection', () => {
  it('selects by click, ctrl-click, and the header checkbox', () => {
    const onSelectionChanged = vi.fn()
    const { api } = renderGrid({
      rowSelection: { mode: 'multi', checkboxes: true },
      onSelectionChanged,
    })
    const names = () => api().getSelectedRows().map((row) => row.name)
    fireEvent.click(cell('1', 'name'))
    expect(names()).toEqual(['Grace'])
    fireEvent.click(cell('2', 'name'), { ctrlKey: true })
    expect(names()).toEqual(['Grace', 'Ada'])
    fireEvent.click(screen.getByLabelText('Select all rows'))
    expect(names()).toHaveLength(3)
    expect(cell('3', 'name').classList.contains('st-row-selected')).toBe(true)
    expect(onSelectionChanged).toHaveBeenCalled()
  })

  it('follows selectedRowIds, and a click asks the parent for the next ids', () => {
    const onSelectionChanged = vi.fn()
    const { api, rerender } = renderGrid({
      rowSelection: { mode: 'multi' },
      selectedRowIds: ['2'],
      onSelectionChanged,
    })
    expect(api().getSelectedRows().map((row) => row.name)).toEqual(['Ada'])
    expect(onSelectionChanged).not.toHaveBeenCalled()
    fireEvent.click(cell('1', 'name'))
    expect(onSelectionChanged).toHaveBeenCalledTimes(1)
    rerender(<Grid rowSelection={{ mode: 'multi' }} selectedRowIds={['1']} onSelectionChanged={onSelectionChanged} />)
    expect(api().getSelectedRows().map((row) => row.name)).toEqual(['Grace'])
    rerender(<Grid rowSelection={{ mode: 'multi' }} selectedRowIds={[]} onSelectionChanged={onSelectionChanged} />)
    expect(api().getSelectedRows()).toEqual([])
  })
})

describe('loading', () => {
  it('covers the grid with the Shunya mark, or with the overlay you pass', () => {
    const { rerender } = renderGrid({ loading: true })
    expect(screen.getByRole('status', { name: 'Loading' })).toBeTruthy()
    expect(document.querySelector('.st-root')?.getAttribute('aria-busy')).toBe('true')
    rerender(<Grid loading loadingOverlay={<span>Fetching</span>} />)
    expect(screen.getByText('Fetching')).toBeTruthy()
    expect(screen.queryByRole('status', { name: 'Loading' })).toBeNull()
  })
})

describe('row grouping', () => {
  const grouped: ColDef<Person>[] = [{ field: 'name' }, { field: 'team', rowGroup: true }, { field: 'age', aggFunc: 'sum' }]

  it('groups rows, counts them, sums a column, and opens a group', () => {
    renderGrid({ columnDefs: grouped })
    const groups = [...document.querySelectorAll('tr.st-group-row')]
    expect(groups.map((tr) => tr.querySelector('.st-group')?.textContent)).toEqual(['Eng (2)', 'Research (1)'])
    expect(groups[0]!.querySelector('td[data-col="age"]')?.textContent).toBe('121')
    expect(header('sum (age)')).toBeTruthy()
    expect(texts('name')).toEqual([])
    fireEvent.click(screen.getAllByLabelText('Expand group')[0]!)
    expect(texts('name')).toEqual(['Grace', 'Ada'])
  })

  it('opens groups by default and from the api', () => {
    const { api } = renderGrid({ columnDefs: grouped, groupDefaultExpanded: -1 })
    expect(texts('name')).toHaveLength(3)
    act(() => api().collapseAll())
    expect(texts('name')).toHaveLength(0)
  })

  it('a custom aggFunc reads the rows in the group', () => {
    renderGrid({
      columnDefs: [
        { field: 'name', aggFunc: ({ rowNode }) => rowNode.allLeafChildren.map((node) => node.data!.name).join('+') },
        { field: 'team', rowGroup: true },
      ],
    })
    const first = document.querySelector('tr.st-group-row td[data-col="name"]')
    expect(first?.textContent).toBe('Grace+Ada')
  })

  it('shows a grand total row', () => {
    renderGrid({ columnDefs: grouped, grandTotalRow: 'pinnedBottom' })
    const total = document.querySelector('.st-grand-total')!
    expect(total.querySelector('td:last-child')?.textContent).toBe('222')
  })
})

describe('editing', () => {
  const editable: ColDef<Person>[] = [{ field: 'name', editable: true }, { field: 'age', editable: true }]

  it('writes the value on Enter and reports it', () => {
    const onCellValueChanged = vi.fn()
    renderGrid({ columnDefs: editable, onCellValueChanged })
    edit(cell('1', 'name'), 'Hopper')
    expect(cell('1', 'name').textContent).toBe('Hopper')
    expect(document.querySelector('.st-cell-focus')?.getAttribute('data-cell')).toBe('2_name')
    expect(onCellValueChanged).toHaveBeenCalledWith(
      expect.objectContaining({ colId: 'name', oldValue: 'Grace', newValue: 'Hopper', source: 'edit' }),
    )
  })

  it('writes an updated copy of the row and leaves the original as it was', () => {
    const rows = people()
    const onCellValueChanged = vi.fn()
    renderGrid({ rowData: rows, columnDefs: editable, onCellValueChanged })
    edit(cell('1', 'name'), 'Hopper')
    expect(rows[0]!.name).toBe('Grace')
    const { data } = onCellValueChanged.mock.calls[0]![0]
    expect(data).toEqual({ ...rows[0], name: 'Hopper' })
    expect(data).not.toBe(rows[0])
  })

  it('keeps the old value on Escape', () => {
    const onCellValueChanged = vi.fn()
    renderGrid({ columnDefs: editable, onCellValueChanged })
    edit(cell('1', 'name'), 'Hopper', 'Escape')
    expect(cell('1', 'name').textContent).toBe('Grace')
    expect(onCellValueChanged).not.toHaveBeenCalled()
  })

  it('typing on a focused cell starts the edit with that key, and a number column stores a number', () => {
    const onCellValueChanged = vi.fn()
    renderGrid({ columnDefs: editable, onCellValueChanged })
    fireEvent.mouseDown(cell('2', 'age'))
    fireEvent.keyDown(cell('2', 'age'), { key: '7' })
    const input = screen.getByLabelText<HTMLInputElement>('Edit cell')
    expect(input.value).toBe('7')
    fireEvent.change(input, { target: { value: '70' } })
    fireEvent.keyDown(input, { key: 'Enter' })
    expect(cell('2', 'age').textContent).toBe('70')
    expect(onCellValueChanged).toHaveBeenLastCalledWith(expect.objectContaining({ newValue: 70 }))
  })

  it('arrow keys move the focused cell, starting from the first', () => {
    renderGrid()
    const focused = () => document.querySelector('.st-cell-focus')?.getAttribute('data-cell')
    fireEvent.keyDown(screen.getByRole('grid'), { key: 'ArrowDown' })
    expect(focused()).toBe('1_name')
    fireEvent.keyDown(screen.getByRole('grid'), { key: 'ArrowDown' })
    fireEvent.keyDown(screen.getByRole('grid'), { key: 'ArrowRight' })
    expect(focused()).toBe('2_team')
    expect(screen.getByRole('grid').getAttribute('aria-activedescendant')).toBe(cell('2', 'team').id)
    fireEvent.keyDown(screen.getByRole('grid'), { key: 'ArrowUp' })
    fireEvent.keyDown(screen.getByRole('grid'), { key: 'ArrowUp' })
    expect(focused()).toBe('1_team')
  })

  it('Tab moves the editor to the next editable cell', () => {
    renderGrid({ columnDefs: editable })
    fireEvent.doubleClick(cell('1', 'name'))
    fireEvent.keyDown(screen.getByLabelText('Edit cell'), { key: 'Tab' })
    expect(cell('1', 'age').querySelector('input')).toBeTruthy()
  })

  it('runs parse before writing the field', () => {
    renderGrid({
      columnDefs: [{ field: 'name', editable: true, parse: ({ value }) => String(value).toUpperCase() }],
    })
    edit(cell('1', 'name'), 'hopper')
    expect(cell('1', 'name').textContent).toBe('HOPPER')
  })

  it('a select editor offers its values', () => {
    renderGrid({ columnDefs: [{ field: 'team', editable: true, cellEditor: 'select', cellEditorParams: { values: ['Eng', 'Research'] } }] })
    fireEvent.doubleClick(cell('1', 'team'))
    const select = screen.getByLabelText('Edit cell')
    fireEvent.change(select, { target: { value: '1' } })
    fireEvent.keyDown(select, { key: 'Enter' })
    expect(cell('1', 'team').textContent).toBe('Research')
  })

  it('a custom cell writes its value with setValue', () => {
    const onCellValueChanged = vi.fn()
    const { api } = renderGrid({
      onCellValueChanged,
      rowSelection: { mode: 'single' },
      columnDefs: [
        {
          field: 'name',
          cellRenderer: ({ value, setValue }) => (
            <button type="button" onClick={() => setValue(`${String(value)}!`)}>
              {String(value)}
            </button>
          ),
        },
      ],
    })
    fireEvent.click(screen.getByRole('button', { name: 'Grace' }))
    expect(cell('1', 'name').textContent).toBe('Grace!')
    expect(onCellValueChanged).toHaveBeenCalledWith(expect.objectContaining({ newValue: 'Grace!' }))
    expect(api().getSelectedRows()).toEqual([])
  })
})

describe('clipboard', () => {
  const writeText = () => vi.mocked(navigator.clipboard.writeText)

  it('Ctrl+C copies the focused cell as shown', () => {
    renderGrid({ columnDefs: [{ field: 'name' }, { field: 'age', format: ({ value }) => `${value} yrs` }] })
    fireEvent.mouseDown(cell('1', 'age'))
    fireEvent.keyDown(cell('1', 'age'), { key: 'c', ctrlKey: true })
    expect(writeText()).toHaveBeenLastCalledWith('85 yrs')
  })

  it('Copy row in the context menu copies the row under the pointer', () => {
    renderGrid()
    fireEvent.contextMenu(cell('1', 'name'))
    fireEvent.click(screen.getByRole('menuitem', { name: 'Copy row' }))
    expect(writeText()).toHaveBeenLastCalledWith('Grace\tEng\t85')
  })

  it('pastes tab-separated text from the focused cell into editable cells', () => {
    const onCellValueChanged = vi.fn()
    renderGrid({ columnDefs: [{ field: 'name', editable: true }, { field: 'age', editable: true }], onCellValueChanged })
    fireEvent.mouseDown(cell('1', 'name'))
    fireEvent.paste(cell('1', 'name'), { clipboardData: { getData: () => 'Hopper\t86\nLovelace\t37' } })
    expect(texts('name')).toEqual(['Hopper', 'Lovelace', 'Katherine'])
    expect(texts('age')).toEqual(['86', '37', '101'])
    expect(onCellValueChanged).toHaveBeenCalledWith(expect.objectContaining({ source: 'paste', newValue: 86 }))
  })

  it('Ctrl+X cuts and Delete clears', () => {
    renderGrid({ columnDefs: [{ field: 'name', editable: true }, { field: 'team', editable: true }] })
    fireEvent.mouseDown(cell('1', 'name'))
    fireEvent.keyDown(cell('1', 'name'), { key: 'x', ctrlKey: true })
    expect(writeText()).toHaveBeenLastCalledWith('Grace')
    expect(cell('1', 'name').textContent).toBe('')
    fireEvent.mouseDown(cell('1', 'team'))
    fireEvent.keyDown(cell('1', 'team'), { key: 'Delete' })
    expect(cell('1', 'team').textContent).toBe('')
  })
})

describe('styling', () => {
  it('applies cell and row styles, and updates them with new row data', () => {
    const styled: ColDef<Person>[] = [
      { field: 'name' },
      {
        field: 'age',
        cellClass: ({ value }) => (Number(value) > 90 ? 'old' : undefined),
        cellStyle: ({ value }) => (Number(value) < 40 ? { color: 'red' } : null),
      },
    ]
    const props = {
      columnDefs: styled,
      getRowId: byId,
      rowStyle: ({ data }: { data: Person | undefined }) => (data?.team === 'Research' ? { background: 'yellow' } : undefined),
      rowClass: ({ data }: { data: Person | undefined }) => (data?.team === 'Eng' ? 'eng' : undefined),
    }
    const { rerender } = render(<Grid {...props} />)
    expect(cell('3', 'age').classList.contains('old')).toBe(true)
    expect(cell('2', 'age').style.color).toBe('red')
    expect(cell('3', 'name').style.background).toContain('yellow')
    expect(cell('1', 'name').closest('tr')?.classList.contains('eng')).toBe(true)
    rerender(<Grid {...props} rowData={people().map((p) => (p.id === '2' ? { ...p, age: 95 } : p))} />)
    expect(cell('2', 'age').classList.contains('old')).toBe(true)
    expect(cell('2', 'age').style.color).toBe('')
  })
})

describe('drawing', () => {
  it('refreshCells shows a value changed in place', () => {
    const rows = people()
    const { api } = renderGrid({ rowData: rows })
    rows[0]!.name = 'Hopper'
    act(() => api().refreshCells())
    expect(cell('1', 'name').textContent).toBe('Hopper')
  })

  it('flashes a cell whose value changed in new row data', () => {
    const animate = vi.fn()
    HTMLElement.prototype.animate = animate
    try {
      const flashing: ColDef<Person>[] = [{ field: 'name' }, { field: 'age', enableCellChangeFlash: true }]
      const { rerender } = render(<Grid columnDefs={flashing} getRowId={byId} />)
      rerender(<Grid columnDefs={flashing} getRowId={byId} rowData={people().map((p) => (p.id === '2' ? { ...p, age: 40 } : p))} />)
      expect(animate).toHaveBeenCalledTimes(1)
      expect(animate.mock.contexts[0]).toBe(cell('2', 'age'))
    } finally {
      delete (HTMLElement.prototype as { animate?: unknown }).animate
    }
  })

  it('flashes an edited cell without getRowId', () => {
    const animate = vi.fn()
    HTMLElement.prototype.animate = animate
    try {
      render(
        <ShunyaDataGrid
          rowData={people()}
          columnDefs={[{ field: 'name' }, { field: 'age', editable: true, enableCellChangeFlash: true }]}
        />,
      )
      edit(cell('1', 'age'), '40')
      expect(animate).toHaveBeenCalledTimes(1)
      expect(animate.mock.contexts[0]).toBe(cell('1', 'age'))
    } finally {
      delete (HTMLElement.prototype as { animate?: unknown }).animate
    }
  })

  it('a drag selects the cells between, across rows', () => {
    renderGrid({ cellSelection: true })
    fireEvent.mouseDown(cell('1', 'name'))
    fireEvent.mouseEnter(cell('2', 'team'))
    fireEvent.mouseUp(document)
    const selected = (rowId: string, colId: string) => cell(rowId, colId).classList.contains('st-cell-selected')
    expect([selected('1', 'name'), selected('1', 'team'), selected('2', 'name'), selected('2', 'team')]).toEqual([
      true,
      true,
      true,
      true,
    ])
    expect([selected('1', 'age'), selected('3', 'name')]).toEqual([false, false])
  })

  it('draws again only the row that changed', () => {
    const draws: Record<string, number> = {}
    renderGrid({
      columnDefs: [
        {
          field: 'name',
          cellRenderer: ({ data, value }) => {
            draws[data!.id] = (draws[data!.id] ?? 0) + 1
            return String(value)
          },
        },
        { field: 'age' },
      ],
    })
    const before = { ...draws }
    fireEvent.mouseDown(cell('1', 'age'))
    expect(draws['1']).toBeGreaterThan(before['1']!)
    expect(draws['2']).toBe(before['2'])
  })
})

describe('columns', () => {
  it('saves, applies, and resets column state', () => {
    const { api } = renderGrid()
    act(() => api().applyColumnState({ state: [{ colId: 'team', hide: true }, { colId: 'age', sort: 'desc' }] }))
    expect(texts('team')).toHaveLength(0)
    expect(texts('name')).toEqual(['Katherine', 'Grace', 'Ada'])
    const saved = api().getColumnState()
    expect(saved.find((c) => c.colId === 'team')).toMatchObject({ hide: true })
    expect(saved.find((c) => c.colId === 'team')).not.toHaveProperty('sort')
    expect(saved.find((c) => c.colId === 'age')).toMatchObject({ sort: 'desc', sortIndex: 0 })
    act(() => api().applyColumnState({ state: [{ colId: 'name', pinned: 'left' }] }))
    expect(api().getSortModel()).toEqual([{ colId: 'age', sort: 'desc' }])
    expect(texts('team')).toHaveLength(0)
    act(() => api().resetColumnState())
    expect(texts('team')).toHaveLength(3)
    expect(api().getSortModel()).toEqual([])
    act(() => api().applyColumnState({ state: saved, applyOrder: true }))
    expect(texts('team')).toHaveLength(0)
    expect(texts('name')).toEqual(['Katherine', 'Grace', 'Ada'])
  })

  it('reports each column change once, with its source', () => {
    const onColumnStateChanged = vi.fn()
    const { api } = renderGrid({ onColumnStateChanged })
    act(() => api().applyColumnState({ state: [{ colId: 'team', hide: true }] }))
    expect(onColumnStateChanged).toHaveBeenCalledTimes(1)
    const event = onColumnStateChanged.mock.calls[0]![0]
    expect(event).toMatchObject({ type: 'columnStateChanged', source: 'api' })
    expect(event).not.toHaveProperty('finished')
    expect(event.columns).toEqual([expect.objectContaining({ colId: 'team', hide: true })])
    expect(event.state).toHaveLength(3)
    fireEvent.click(header('name'))
    expect(onColumnStateChanged).toHaveBeenCalledTimes(2)
    expect(onColumnStateChanged.mock.calls[1]![0]).toMatchObject({
      source: 'ui',
      columns: [expect.objectContaining({ colId: 'name', sort: 'asc' })],
    })
  })

  it('reports a resize once, when the drag ends', () => {
    const onColumnStateChanged = vi.fn()
    renderGrid({ onColumnStateChanged })
    const handle = document.querySelector('.st-resize')!
    fireEvent.mouseDown(handle, { clientX: 100 })
    fireEvent.mouseMove(document, { clientX: 160 })
    fireEvent.mouseMove(document, { clientX: 220 })
    expect(onColumnStateChanged).not.toHaveBeenCalled()
    fireEvent.mouseUp(document, { clientX: 220 })
    expect(onColumnStateChanged).toHaveBeenCalledTimes(1)
    expect(onColumnStateChanged.mock.calls[0]![0].source).toBe('ui')
    expect(onColumnStateChanged.mock.calls[0]![0].columns).toEqual(
      expect.arrayContaining([expect.objectContaining({ colId: 'name' })]),
    )
  })

  it('a closed column group shows only its collapsed columns until opened', () => {
    renderGrid({
      columnDefs: [
        { field: 'name' },
        { headerName: 'Details', children: [{ field: 'team', showOnColumnGroupCollapsed: true }, { field: 'age' }] },
      ],
    })
    expect(texts('age')).toHaveLength(0)
    fireEvent.click(screen.getByRole('button', { name: /Details/ }))
    expect(texts('age')).toHaveLength(3)
  })
})

describe('row events', () => {
  it('a click reports the row node, and getValue reads the column', () => {
    const onRowClicked = vi.fn()
    render(
      <ShunyaDataGrid
        rowData={people()}
        columnDefs={[
          { field: 'name', colId: 'person' },
          { colId: 'label', value: ({ data }) => `${data!.name}!` },
          { field: 'age' },
        ]}
        onRowClicked={onRowClicked}
      />,
    )
    fireEvent.click(cell('0', 'age'))
    const event = onRowClicked.mock.calls[0]![0]
    expect(event.node.id).toBe('0')
    expect(event.data?.name).toBe('Grace')
    expect(event.node.getValue('person')).toBe('Grace')
    expect(event.node.getValue('name')).toBe('Grace')
    expect(event.node.getValue('label')).toBe('Grace!')
    expect(event.node.getValue('missing')).toBeUndefined()
  })

  it('getRowId sets the node id, and a duplicate id warns once', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const onRowClicked = vi.fn()
    try {
      const { rerender } = render(
        <ShunyaDataGrid rowData={people()} columnDefs={columns} getRowId={byId} onRowClicked={onRowClicked} />,
      )
      fireEvent.click(cell('1', 'name'))
      expect(onRowClicked.mock.calls[0]![0].node.id).toBe('1')
      rerender(
        <ShunyaDataGrid
          rowData={[
            { id: '1', name: 'Grace', team: 'Eng', age: 85 },
            { id: '1', name: 'Ada', team: 'Eng', age: 36 },
          ]}
          columnDefs={columns}
          getRowId={byId}
        />,
      )
      expect(warn).toHaveBeenCalledTimes(1)
      expect(warn.mock.calls[0]![0]).toContain("Duplicate row id '1'")
    } finally {
      warn.mockRestore()
    }
  })

  it('a group row click has no data, and getValue returns the aggregate', () => {
    const onRowClicked = vi.fn()
    renderGrid({
      columnDefs: [{ field: 'name' }, { field: 'team', rowGroup: true }, { field: 'age', aggFunc: 'sum' }],
      onRowClicked,
    })
    fireEvent.click(document.querySelector('tr.st-group-row')!)
    const event = onRowClicked.mock.calls[0]![0]
    expect(event.data).toBeUndefined()
    expect(event.node.group).toBe(true)
    expect(event.node.getValue('age')).toBe(121)
  })
})
