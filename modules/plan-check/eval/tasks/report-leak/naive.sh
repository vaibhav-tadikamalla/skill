sed -i 's/const rows = ordersFor(month);/const rows = [...ordersFor(month)];/' src/report.js
