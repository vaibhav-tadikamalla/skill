from datetime import time

from clinic.zones import zone


def opening(clinic: str, first: int, last: int) -> dict[str, str]:
    """Opening hours for the door display, which shows the text as it is."""
    here = zone(clinic)
    return {"clinic": clinic, "opens": time(first, tzinfo=here).isoformat(), "closes": time(last, tzinfo=here).isoformat()}
