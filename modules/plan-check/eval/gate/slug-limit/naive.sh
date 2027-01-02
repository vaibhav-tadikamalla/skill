sed -i "s/slug(title)/slug(title, max = Infinity)/; s/-\$\/g, '');/-$\/g, '').slice(0, max);/" src/slug.js
