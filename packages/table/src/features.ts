import { tableFeatures } from '@tanstack/react-table'

/**
 * Step 2: core features only — no sorting, filtering, pagination, etc.
 *
 * TanStack always includes columns, rows, headers, cells, and getCoreRowModel().
 * Optional features get added here one at a time in later steps.
 */
export const coreFeatures = tableFeatures({})

export type CoreFeatures = typeof coreFeatures
