# Personal data

Personal data is everything that says who somebody is: name, e-mail, address, and whatever else we add of that kind.

1. A customer can ask what we know. `GET /customers/:id/data` must show every personal field.
2. After three years without an order the night job `anonymise` removes all personal fields.
3. The audit log says *which* fields changed, never the values.
4. The newsletter export goes to an outside company. It holds name and e-mail and nothing else.
5. Invoices keep their own copy of name and address. The tax office wants them for ten years, so nobody touches that copy.
