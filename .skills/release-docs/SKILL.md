---
name: release-docs
description: >-
  Publish @shunyadev/data-grid and update Shunya Grid docs after. Use when
  cutting a release, bumping the website dependency, cutting 0.2 or 1.0, or
  saving docs for an older version.
---

# Release the grid, then update the docs

Publish `@shunyadev/data-grid` first. Update the docs only after that version is on npm.

The docs version menu covers every page. It is not a separate version per page. `0.1.x` means every `0.1` patch (`0.1.0`, `0.1.1`, `0.1.2`) shares one set of pages. The current line is labeled `0.1.x latest`. Older lines stay `0.1.x` with no latest tag.

Docs live under `apps/shunya-grid-webapp/src/docs/`.

## How a package release works

1. A change lands on `main` with a file in `.changeset/` that says patch, minor, or major and one sentence about the change.
2. The Release GitHub Action opens a pull request titled **Publish @shunyadev/data-grid@** plus the version, such as **Publish @shunyadev/data-grid@0.1.2**. That PR writes the new version into the package `package.json`, updates `CHANGELOG.md`, sets `SHUNYA_DATA_GRID_VERSION`, and removes the used `.changeset` notes. It leaves the website dependency alone.
3. Merge that pull request.
4. The same Action publishes to npm. npm must already trust this repo’s `release.yml` workflow (Trusted Publisher on the package settings). No laptop `npm publish`.
5. That run opens a GitHub issue titled **Point the docs site at @shunyadev/data-grid@** plus the version. Close it when the site is on that version. If the site is already on it, close the issue and do not open another pull request.

## Every release, after npm has the new version

1. Set `apps/shunya-grid-webapp/package.json` dependency `@shunyadev/data-grid` to that latest version and install it. The live grids on the docs then run the published package.

## Patch (`0.1.1`, `0.1.2`, …)

Bug fixes only. Leave the docs version at `0.1.x`. Do not archive. Do not change `latestVersion`.

## A release that changes how people use the grid (`0.2.0`, `1.0.0`, …)

1. From the repo root, run `npx pnpm@9 archive-docs 0.2.x` (use the new docs line). That copies the current `src/docs/examples.ts` into `src/docs/archives/0.1.x.ts`, registers it, and sets `latestVersion` to `0.2.x`. `examples.ts` stays in place.
2. Edit `src/docs/examples.ts` and the live demos so they match the version just published.
3. Keep the website grid dependency on that published version so the live grids run it.

An archived line shows the saved titles, explanations, and code samples. It does not run a grid.
