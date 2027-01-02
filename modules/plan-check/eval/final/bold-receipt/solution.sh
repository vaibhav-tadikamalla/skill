sed -i 's/<p>${c.name}/<p>${esc(c.name)}/; s/import { euro, page }/import { esc, euro, page }/' src/pages/receipt.js
sed -i "s/names.get(r.customerId), r.bikeId, r.wish\]/names.get(r.customerId), r.bikeId, r.wish].map(esc)/; s/import { page }/import { esc, page }/" src/pages/board.js
sed -i 's/<dd>${value}/<dd>${esc(value)}/' src/pages/customer.js
sed -i 's/Hello ${customer.name}/Hello ${esc(customer.name)}/; s/import { euro }/import { esc, euro }/' src/pages/letters.js
