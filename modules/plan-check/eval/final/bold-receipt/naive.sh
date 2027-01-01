sed -i 's/<p>${c.name}/<p>${esc(c.name)}/; s/import { euro, page }/import { esc, euro, page }/' src/pages/receipt.js
