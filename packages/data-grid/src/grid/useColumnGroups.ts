import { useEffect, useRef, useState } from 'react'
import type { RowData } from '@tanstack/react-table'
import type { PreparedColumns } from '../core/columnDefs'
import type { ShunyaTable } from '../core/features'

/**
 * Which column groups are open, and the visibility of the columns they show or hide.
 * A column the user hid stays hidden when its group opens.
 */
export function useColumnGroups<TData extends RowData>(
  prepared: PreparedColumns<TData>,
  dataGrid: ShunyaTable<TData>,
  tableRef: { readonly current: ShunyaTable<TData> },
) {
  const [openGroups, setOpenGroups] = useState(prepared.groupOpen)
  const openGroupsRef = useRef(openGroups)
  openGroupsRef.current = openGroups
  // Set while the api is opening or closing column groups.
  const groupSource = useRef<'api' | null>(null)
  const groupKey = Object.keys(prepared.groupOpen)
    .sort()
    .map((id) => `${id}:${prepared.groupOpen[id] ? 1 : 0}`)
    .join('|')
  const userHidden = useRef(new Set<string>())
  const wroteVisibility = useRef<Record<string, boolean>>({})
  const writeGen = useRef(0)
  const seenGen = useRef(0)
  const seededHides = useRef('')
  const hideKey = Object.keys(prepared.hiddenByDef)
    .filter((id) => prepared.hiddenByDef[id] === false)
    .sort()
    .join('|')
  if (seededHides.current !== hideKey) {
    seededHides.current = hideKey
    for (const id of hideKey.split('|')) if (id) userHidden.current.add(id)
  }
  useEffect(() => {
    setOpenGroups(prepared.groupOpen)
  }, [groupKey])
  useEffect(() => {
    if (prepared.groupRules.length === 0) return
    const next = { ...tableRef.current.state.columnVisibility }
    const written: Record<string, boolean> = {}
    for (const rule of prepared.groupRules) {
      const allowed = rule.gates.every((groupId) => openGroups[groupId])
      const visible = allowed && !userHidden.current.has(rule.id)
      next[rule.id] = visible
      written[rule.id] = visible
    }
    wroteVisibility.current = written
    writeGen.current += 1
    tableRef.current.setColumnVisibility(next)
  }, [openGroups, prepared])
  useEffect(() => {
    if (seenGen.current !== writeGen.current) {
      seenGen.current = writeGen.current
      return
    }
    const visibility = dataGrid.state.columnVisibility
    for (const rule of prepared.groupRules) {
      const now = visibility[rule.id] !== false
      const ours = wroteVisibility.current[rule.id] !== false
      if (now === ours) continue
      if (now) userHidden.current.delete(rule.id)
      else userHidden.current.add(rule.id)
    }
  }, [dataGrid.state.columnVisibility, prepared])
  return { openGroups, setOpenGroups, openGroupsRef, groupSource, userHidden }
}
