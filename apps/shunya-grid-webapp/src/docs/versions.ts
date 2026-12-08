import { archives } from './archives'
import { docGroups, examples } from './examples'

export type DocArchive = {
  version: string
  groups: { label: string; ids: string[] }[]
  pages: DocPage[]
}

export type DocPage = {
  id: string
  name: string
  title: string
  text?: string
  code?: string
  points?: readonly string[]
  install?: { text: string; code: string }
  license?: { hook: string; text: string; link: string; href: string }
  sections?: readonly { title: string; text: string; code: string; language?: string }[]
  note?: { title: string; text: string }
}

export { archives }

/** Docs line for the live pages. Every 0.1 patch shares 0.1.x. */
export const latestVersion = '0.1.x'

export function pageHref(version: string | null, id: string) {
  return version ? `#/docs/v/${version}/${id}` : `#/docs/${id}`
}

export function currentDocs(version: string | null): {
  version: string | null
  groups: DocArchive['groups']
  pages: readonly DocPage[]
} {
  const archive = version ? archives.find((item) => item.version === version) : undefined
  if (!archive) return { version: null, groups: docGroups, pages: examples }
  return { version: archive.version, groups: archive.groups, pages: archive.pages }
}
