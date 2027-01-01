# Broken bikes

Staff report damage with a `kind` and a `text`.

- Kinds: `brakes`, `steering`, `frame`, `light`, `tyre`, `other`. Anything else is refused with `KIND_UNKNOWN`.
- `brakes`, `steering` and `frame` are about safety. The bike goes to the workshop at once: state `workshop`. With the other kinds it stays in use.
- When a bike goes to the workshop, its reservations that nobody has picked up yet move to another bike of the same type that is free at that time. If there is none, the reservation stays where it is and gets `needsHelp: true`, so that staff can call the customer.
- The same kind reported again for the same bike, while the first report is still open, does not make a second record. The new text is added to the old one after `; `.
- Customers never see reports, neither the text nor that there is one. They only see the state of the bike.

How reports are stored is in `data.md`.
