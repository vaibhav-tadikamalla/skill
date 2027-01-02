# Deleting a customer

- We never remove the record (see decision 002). We set `deletedAt` to the current time.
- Personal data goes at the same moment, as in `privacy.md`, rule 2. Invoices stay as they are.
- Not possible while an invoice of the customer is unpaid or an order has not been sent yet: `CUSTOMER_BUSY`.
- A deleted customer does not exist for the outside: not found by id, not in lists, searches or exports, and no new orders.
- The e-mail address can be used again at once.
- Goes to the audit log as `customer.deleted`.
