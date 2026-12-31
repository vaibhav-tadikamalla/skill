# House rules

- Money is always whole cents. Round half up, once, at the end.
- Functions never change their arguments. They return a new cart.
- Anything the customer did wrong is reported by throwing `CartError` with a `code` such as `UNKNOWN_ITEM`. Never return null for that.
- Read the time through `src/clock.js`, so tests can set it.
- Public functions are exported from `src/index.js` and listed in the README.
- Whatever the customer pays must look the same on the receipt and in the JSON export.
