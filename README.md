# Shunya Grid

Shunya Grid is a React data grid, built on TanStack Table. `rowData` is an array of objects, and each column `field` is a key on those objects. The grid inserts its own styles. Sorting, filtering, and resizing are on unless a column turns them off.

The package is [`@shunyadev/data-grid`](https://www.npmjs.com/package/@shunyadev/data-grid).

## Install

React 18 or newer is required.

```sh
pnpm add @shunyadev/data-grid
npm install @shunyadev/data-grid
```

Basic usage is in [`packages/data-grid/README.md`](packages/data-grid/README.md). The docs site is [shunya-data-grid.abhishek-mahajan314.workers.dev](https://shunya-data-grid.abhishek-mahajan314.workers.dev/).

## Work on it

This repo holds the grid (`packages/data-grid`) and the docs site (`apps/shunya-grid-webapp`). Node 18 or newer is required.

```sh
pnpm install
pnpm dev
```

The site opens at http://localhost:5173. Each docs page has a live grid.

See [CONTRIBUTING.md](CONTRIBUTING.md) before you open a pull request. A change to the package needs a changelog note. You do not publish. Merging the pull request titled **Publish @shunyadev/data-grid@** plus the version publishes to npm.

## License

[MIT](LICENSE)
