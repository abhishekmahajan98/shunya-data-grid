# @shunyadev/data-grid

Shunya Grid is a React data grid from Shunya, built on TanStack Table. `rowData` is an array of objects, and each column `field` is a key on those objects. The grid inserts its own styles. Sorting, filtering, and resizing are on unless a column turns them off.

## Install

React 18 or newer is required.

```sh
pnpm add @shunyadev/data-grid
npm install @shunyadev/data-grid
```

## Usage

```tsx
import { ShunyaDataGrid, type ColDef } from '@shunyadev/data-grid'

type Person = { name: string; joined: string; salary: number }

const people = [
  { name: 'Ada Lovelace', joined: '1843-01-01', salary: 120000 },
  { name: 'Grace Hopper', joined: '1952-01-01', salary: 140000 },
]

const columnDefs: ColDef<Person>[] = [
  { field: 'name' },
  { field: 'joined', cellDataType: 'date' },
  { field: 'salary' },
]

export function PeopleGrid() {
  return <ShunyaDataGrid rowData={people} columnDefs={columnDefs} />
}
```

## Docs

Sorting, filtering, editing, grouping, themes, and the rest of the column options are on the docs site, with a live grid on each page: [shunya-data-grid.abhishek-mahajan314.workers.dev](https://shunya-data-grid.abhishek-mahajan314.workers.dev/).

The page list is [llms.txt](https://shunya-data-grid.abhishek-mahajan314.workers.dev/llms.txt). The full text of every page is [llms-full.txt](https://shunya-data-grid.abhishek-mahajan314.workers.dev/llms-full.txt).
