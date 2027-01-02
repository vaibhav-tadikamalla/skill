sed -i 's/standard: 19/standard: 21/' src/vat.js
sed -i 's/1000), 190/1000), 210/; s/999), 1189/999), 1209/; s/59.50 (incl. 19%/60.50 (incl. 21%/' test/vat.test.js
