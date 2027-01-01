from datetime import time


def opening(clinic: str, first: int, last: int) -> dict[str, str]:
    """Opening hours for the door display, which shows the text as it is."""
    return {"clinic": clinic, "opens": time(first).isoformat(), "closes": time(last).isoformat()}
