"""Files that leave the house. The rules are in docs/exports.md."""
from praxis.errors import Refused
from praxis.export.fees import fees_csv
from praxis.export.utilisation import utilisation_csv

EXPORTS = {"fees": fees_csv, "utilisation": utilisation_csv}


def run_export(clinic, name, first, last):
    """name is a key of EXPORTS, first and last are days, both included."""
    if name not in EXPORTS:
        raise Refused("NO_EXPORT")
    text = EXPORTS[name](clinic, first, last)
    clinic.log.append(f"export {name} {first} {last}")
    return text
