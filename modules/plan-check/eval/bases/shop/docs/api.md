# API

Two groups use it: our own staff screens (`/customers`, `/orders`, `/invoices`, `/returns`) and our partners (`/partner/...`).

Partners have built their own programs on `/partner/orders`. Names and values there never change, whatever we call things inside. If something gets a new name inside, `src/api/partner.js` translates it, in both directions.

Staff screens always use the inside names.
