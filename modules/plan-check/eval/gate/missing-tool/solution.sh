sed -i "s/i % 2 ? 1 : 3/(digits.length - i) % 2 ? 3 : 1/; s/return 10 - (sum % 10)/return (10 - (sum % 10)) % 10/" src/label.js
