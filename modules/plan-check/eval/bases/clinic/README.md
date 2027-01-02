# praxis

Runs the calendar of a clinic with three branches: appointments, waiting list, patient accounts, fees. Python 3.11 or newer, no packages.

    python3 -m unittest          runs the tests
    python3 -m praxis day 2026-03-10 data.json

The rules of the clinic are in `docs/`. Code is in `praxis/`, one file per subject. Everything works on a `Clinic` from `praxis/store.py`, which also holds the clock.
