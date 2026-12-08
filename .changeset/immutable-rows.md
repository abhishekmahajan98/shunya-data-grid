---
"@shunyadev/data-grid": minor
---

Edits, pastes, and undo leave your row objects as they are. The grid writes an updated copy of the row, and `onCellValueChanged` receives that copy as `data`. Put it into your state to keep the change; a new `rowData` array replaces the grid's copy. `valueSetter` writes onto the copy.

Rows draw again only when their data, selection, focus, or the columns change, so moving focus, selecting cells, and editing no longer redraw every row.
