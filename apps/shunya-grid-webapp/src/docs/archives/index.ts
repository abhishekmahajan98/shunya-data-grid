import type { DocArchive } from '../versions'

/**
 * Saved docs for versions this site no longer runs.
 * Empty until the first release that changes how people use the grid.
 * Run `pnpm archive-docs <next-version>` from the repo root.
 * The release steps live in `.skills/release-docs/SKILL.md`.
 */
export const archives: DocArchive[] = []
