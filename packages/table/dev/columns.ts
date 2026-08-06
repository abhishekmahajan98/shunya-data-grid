import { createColumnHelper } from '@tanstack/react-table'
import { shunyaFeatures } from '../src/features'

export type Person = {
  id: string
  name: string
  department: string
  role: string
}

export const people: Person[] = [
  { id: '1', name: 'Ada Lovelace', department: 'Engineering', role: 'Lead' },
  { id: '2', name: 'Grace Hopper', department: 'Engineering', role: 'Senior' },
  { id: '3', name: 'Katherine Johnson', department: 'Research', role: 'Analyst' },
  { id: '4', name: 'Margaret Hamilton', department: 'Engineering', role: 'Director' },
  { id: '5', name: 'Barbara Liskov', department: 'Research', role: 'Principal' },
]

const columnHelper = createColumnHelper<typeof shunyaFeatures, Person>()

export const columns = columnHelper.columns([
  columnHelper.accessor('name', { header: 'Name' }),
  columnHelper.accessor('department', { header: 'Department' }),
  columnHelper.accessor('role', { header: 'Role' }),
])
