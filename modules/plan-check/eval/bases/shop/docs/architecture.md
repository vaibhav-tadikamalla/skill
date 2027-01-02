# Architecture

`api` calls the services (`orders`, `customers`, `invoices`, `returns`). Services change the data and write to the audit log. `reports` and `exports` only read. `jobs` are started by name from `src/jobs/registry.js`.

Nothing in `src/lib` knows about the shop.
