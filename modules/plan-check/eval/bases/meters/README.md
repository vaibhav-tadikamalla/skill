# heatbill

Meter readings and heating bills for blocks of flats. Python 3.11 or newer, no packages.

    python3 -m unittest                            runs the tests
    python3 -m heatbill overview house.json 2026   prints the year of a house

How the company does things is in `manual/`. The code is in `heatbill/`. Every function works on a `House` from `heatbill/store.py`.
