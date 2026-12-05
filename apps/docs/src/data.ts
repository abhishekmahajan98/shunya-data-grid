import type { ColDef } from '@shunya/table'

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

/** Keeps a feature page to that feature. Omitted from the snippets on purpose. */
export const quiet: Partial<ColDef<Person>> = {
  filter: false,
  resizable: false,
  suppressHeaderMenuButton: true,
  width: 150,
}

export type Mathematician = {
  id: string
  name: string
  field: string
  origin: string
  born: number
  knownFor: string
}

export const mathematicians: Mathematician[] = [
  { id: 'aryabhata', name: 'Aryabhata', field: 'Astronomy', origin: 'India', born: 476, knownFor: 'Place-value notation and an estimate of π' },
  { id: 'brahmagupta', name: 'Brahmagupta', field: 'Arithmetic', origin: 'India', born: 598, knownFor: 'First written rules for computing with zero' },
  { id: 'khwarizmi', name: 'Al-Khwarizmi', field: 'Algebra', origin: 'Persia', born: 780, knownFor: 'Gave algebra and algorithm their names' },
  { id: 'fibonacci', name: 'Fibonacci', field: 'Arithmetic', origin: 'Italy', born: 1170, knownFor: 'Brought Hindu–Arabic numerals to Europe' },
  { id: 'euler', name: 'Leonhard Euler', field: 'Analysis', origin: 'Switzerland', born: 1707, knownFor: 'Modern notation for functions' },
  { id: 'gauss', name: 'Carl Friedrich Gauss', field: 'Number theory', origin: 'Germany', born: 1777, knownFor: 'Disquisitiones Arithmeticae' },
  { id: 'lovelace', name: 'Ada Lovelace', field: 'Computing', origin: 'England', born: 1815, knownFor: 'First published algorithm for a machine' },
  { id: 'noether', name: 'Emmy Noether', field: 'Algebra', origin: 'Germany', born: 1882, knownFor: 'Links symmetry to conservation laws' },
  { id: 'ramanujan', name: 'Srinivasa Ramanujan', field: 'Number theory', origin: 'India', born: 1887, knownFor: 'Partition formulas and infinite series' },
  { id: 'hopper', name: 'Grace Hopper', field: 'Computing', origin: 'United States', born: 1906, knownFor: 'One of the first compilers' },
  { id: 'turing', name: 'Alan Turing', field: 'Computing', origin: 'England', born: 1912, knownFor: 'The Turing machine' },
  { id: 'johnson', name: 'Katherine Johnson', field: 'Applied', origin: 'United States', born: 1918, knownFor: 'Orbital calculations for NASA flights' },
]

export const mathematicianColumns: ColDef<Mathematician>[] = [
  { field: 'name', headerName: 'Name', pinned: 'left', width: 200 },
  { field: 'field', headerName: 'Field', width: 140 },
  { field: 'origin', headerName: 'Origin', width: 130 },
  { field: 'born', headerName: 'Born', width: 110 },
  { field: 'knownFor', headerName: 'Known for', width: 310 },
]
