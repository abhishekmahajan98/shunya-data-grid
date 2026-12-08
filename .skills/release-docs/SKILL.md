---
name: release-docs
description: >-
  Update Shunya Grid docs after a package release. Use when publishing
  @shunyadev/data-grid, bumping the website dependency, cutting 0.2 or 1.0,
  or saving docs for an older version.
---

# Release the grid, then update the docs

Publish `@shunyadev/data-grid` first. Update the docs only after that version is on npm.

The docs version menu covers every page. It is not a separate version per page. `0.1.x` means every `0.1` patch (`0.1.0`, `0.1.1`, `0.1.2`) shares one set of pages. The current line is labeled `0.1.x latest`. Older lines stay `0.1.x` with no latest tag.

Docs live under `apps/shunya-grid-webapp/src/docs/`.

## Every release

1. Publish the package.
2. Set `apps/shunya-grid-webapp/package.json` dependency `@shunyadev/data-grid` to that latest version and install it. The live grids on the docs then run the published package.

## Patch (`0.1.1`, `0.1.2`, …)

Bug fixes only. Leave the docs version at `0.1.x`. Do not archive. Do not change `latestVersion`.

## A release that changes how people use the grid (`0.2.0`, `1.0.0`, …)

1. From the repo root, run `npx pnpm@9 archive-docs 0.2.x` (use the new docs line). That copies the current `src/docs/examples.ts` into `src/docs/archives/0.1.x.ts`, registers it, and sets `latestVersion` to `0.2.x`. `examples.ts` stays in place.
2. Edit `src/docs/examples.ts` and the live demos so they match the version just published.
3. Keep the website grid dependency on that published version so the live grids run it.

An archived line shows the saved titles, explanations, and code samples. It does not run a grid.
