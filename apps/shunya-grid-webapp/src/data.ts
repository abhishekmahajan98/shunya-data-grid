import type { ColDef } from '@shunyadev/data-grid'

export type Person = {
  id: string
  name: string
  department: string
  role: string
  years: number
}

export const people: Person[] = [
  { id: '1', name: 'Ada Lovelace', department: 'Engineering', role: 'Lead', years: 8 },
  { id: '2', name: 'Grace Hopper', department: 'Engineering', role: 'Senior', years: 12 },
  { id: '3', name: 'Katherine Johnson', department: 'Research', role: 'Analyst', years: 6 },
  { id: '4', name: 'Margaret Hamilton', department: 'Engineering', role: 'Director', years: 10 },
  { id: '5', name: 'Barbara Liskov', department: 'Research', role: 'Principal', years: 9 },
]

export const columns: ColDef<Person>[] = [
  { field: 'name', headerName: 'Name' },
  { field: 'department', headerName: 'Department' },
  { field: 'role', headerName: 'Role' },
  { field: 'years', headerName: 'Years' },
]

/** Shared column defaults for the feature pages. The snippets include these values. */
export const quiet: Partial<ColDef<Person>> = {
  filter: false,
  resizable: false,
  suppressHeaderMenuButton: true,
  flex: 1,
}

export type Mathematician = {
  id: string
  name: string
  field: string
  origin: string
  /** `YYYY-MM-DD`. A string here, or a plain number in the long scroll demos. */
  born: string | number
  died?: string | null
  age?: number
  knownFor: string
}

/** Drop the leading zeros a year before 1000 needs to stay a date (`0476-01-01`). */
function showDate(value: unknown) {
  if (typeof value !== 'string') return ''
  const [year, month, day] = value.slice(0, 10).split('-')
  if (!year || !month || !day) return ''
  return `${Number(year)}-${month}-${day}`
}

export const mathematicians: Mathematician[] = [
  { id: 'aryabhata', name: 'Aryabhata', field: 'Astronomy', origin: 'India', born: '0476-01-01', died: '0550-01-01', age: 74, knownFor: 'Place-value notation and an estimate of π' },
  { id: 'brahmagupta', name: 'Brahmagupta', field: 'Arithmetic', origin: 'India', born: '0598-01-01', died: '0668-01-01', age: 70, knownFor: 'First written rules for computing with zero' },
  { id: 'khwarizmi', name: 'Al-Khwarizmi', field: 'Algebra', origin: 'Persia', born: '0780-01-01', died: '0850-01-01', age: 70, knownFor: 'Gave algebra and algorithm their names' },
  { id: 'fibonacci', name: 'Fibonacci', field: 'Arithmetic', origin: 'Italy', born: '1170-01-01', died: '1250-01-01', age: 80, knownFor: 'Brought Hindu–Arabic numerals to Europe' },
  { id: 'euler', name: 'Leonhard Euler', field: 'Analysis', origin: 'Switzerland', born: '1707-04-15', died: '1783-09-18', age: 76, knownFor: 'Modern notation for functions' },
  { id: 'gauss', name: 'Carl Friedrich Gauss', field: 'Number theory', origin: 'Germany', born: '1777-04-30', died: '1855-02-23', age: 77, knownFor: 'Disquisitiones Arithmeticae' },
  { id: 'lovelace', name: 'Ada Lovelace', field: 'Computing', origin: 'England', born: '1815-12-10', died: '1852-11-27', age: 36, knownFor: 'First published algorithm for a machine' },
  { id: 'noether', name: 'Emmy Noether', field: 'Algebra', origin: 'Germany', born: '1882-03-23', died: '1935-04-14', age: 53, knownFor: 'Links symmetry to conservation laws' },
  { id: 'ramanujan', name: 'Srinivasa Ramanujan', field: 'Number theory', origin: 'India', born: '1887-12-22', died: '1920-04-26', age: 32, knownFor: 'Partition formulas and infinite series' },
  { id: 'hopper', name: 'Grace Hopper', field: 'Computing', origin: 'United States', born: '1906-12-09', died: '1992-01-01', age: 85, knownFor: 'One of the first compilers' },
  { id: 'turing', name: 'Alan Turing', field: 'Computing', origin: 'England', born: '1912-06-23', died: '1954-06-07', age: 41, knownFor: 'The Turing machine' },
  { id: 'johnson', name: 'Katherine Johnson', field: 'Applied', origin: 'United States', born: '1918-08-26', died: '2020-02-24', age: 101, knownFor: 'Orbital calculations for NASA flights' },
]

export type Product = {
  id: string
  sku: string
  name: string
  price: number
  stock: number
  margin: number
  inStock: boolean
  launched: string
  featured: 'true' | 'false'
  owner: { name: string }
}

export const products: Product[] = [
  { id: 'p1', sku: '1042', name: 'Desk lamp', price: 49, stock: 120, margin: 0.42, inStock: true, launched: '2024-03-12', featured: 'true', owner: { name: 'Ada' } },
  { id: 'p2', sku: '0815', name: 'Standing desk', price: 640, stock: 0, margin: 0.31, inStock: false, launched: '2023-11-02', featured: 'false', owner: { name: 'Grace' } },
  { id: 'p3', sku: '2210', name: 'Monitor arm', price: 129.5, stock: 34, margin: 0.38, inStock: true, launched: '2025-01-20', featured: 'true', owner: { name: 'Katherine' } },
  { id: 'p4', sku: '1377', name: 'Keyboard', price: 89.99, stock: 58, margin: 0.47, inStock: true, launched: '2024-08-05', featured: 'false', owner: { name: 'Ada' } },
  { id: 'p5', sku: '0560', name: 'Office chair', price: 410, stock: 0, margin: 0.29, inStock: false, launched: '2022-06-18', featured: 'false', owner: { name: 'Barbara' } },
  { id: 'p6', sku: '3001', name: 'Cable tray', price: 19, stock: 300, margin: 0.55, inStock: true, launched: '2025-04-30', featured: 'true', owner: { name: 'Grace' } },
]

export const mathematicianColumns: ColDef<Mathematician>[] = [
  { field: 'name', headerName: 'Name', pinned: 'left', flex: 1.4, minWidth: 160 },
  { field: 'field', headerName: 'Field', flex: 1, minWidth: 120 },
  { field: 'origin', headerName: 'Origin', flex: 1, minWidth: 110 },
  { field: 'born', headerName: 'Born', flex: 1.1, minWidth: 156, cellDataType: 'dateString', valueFormatter: ({ value }) => showDate(value) },
  { field: 'died', headerName: 'Died', flex: 1.1, minWidth: 156, cellDataType: 'dateString', valueFormatter: ({ value }) => showDate(value) },
  { field: 'age', headerName: 'Age', flex: 0.7, minWidth: 112, maxWidth: 140, headerAlign: 'left', cellAlign: 'left' },
  { field: 'knownFor', headerName: 'Known for', flex: 2.2, minWidth: 200 },
]

/** Phone hero. Narrower minimums and no pin, so the grid can scroll sideways. */
export const compactMathematicianColumns: ColDef<Mathematician>[] = [
  { field: 'name', headerName: 'Name', flex: 1.2, minWidth: 140 },
  { field: 'field', headerName: 'Field', flex: 1, minWidth: 120 },
  { field: 'origin', headerName: 'Origin', flex: 1, minWidth: 112 },
  { field: 'born', headerName: 'Born', flex: 1.1, minWidth: 148, cellDataType: 'dateString', valueFormatter: ({ value }) => showDate(value) },
  { field: 'died', headerName: 'Died', flex: 1.1, minWidth: 148, cellDataType: 'dateString', valueFormatter: ({ value }) => showDate(value) },
  { field: 'age', headerName: 'Age', flex: 0.7, minWidth: 112, maxWidth: 140, headerAlign: 'left', cellAlign: 'left' },
  { field: 'knownFor', headerName: 'Known for', flex: 1.6, minWidth: 180 },
]
