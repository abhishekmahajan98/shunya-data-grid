import { archive as archive0_2_x } from './0.2.x'
import { archive as archive0_1_x } from './0.1.x'
import type { DocArchive } from '../versions'

/**
 * Saved docs for versions this site no longer runs.
 * Run `pnpm archive-docs <next-version>` from the repo root.
 * The release steps live in `.skills/release-docs/SKILL.md`.
 */
export const archives: DocArchive[] = [archive0_1_x, archive0_2_x]
