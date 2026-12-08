# Contributing

The grid package is `packages/data-grid`. The website is `apps/shunya-grid-webapp`. Node 18 or newer is required.

## Run the site

From the repo root:

```sh
pnpm install
pnpm dev
```

The site opens at http://localhost:5173.

## Change the package

A change to `@shunyadev/data-grid` needs a changelog note. From the repo root:

```sh
pnpm changeset
```

Pick one:

- **patch** for a bug fix. The docs stay on the same line, such as `0.1.x`.
- **minor** or **major** when people have to change how they use the grid.

Write one sentence about the change. That command saves a file in `.changeset/`. Commit it with your code. The check fails if the package changed and that file is missing. If the change should not be released, run `pnpm exec changeset add --empty` instead.

Open a pull request. You do not publish. After the pull request is merged, GitHub opens a second pull request titled **Publish @shunyadev/data-grid@** plus the version, such as **Publish @shunyadev/data-grid@0.1.2**. Merging that publishes to npm.

A website-only change does not need a changeset.
