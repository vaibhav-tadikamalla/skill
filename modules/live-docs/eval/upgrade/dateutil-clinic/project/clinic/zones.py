from dateutil import tz

CLINICS = {"boston": "America/New_York", "berlin": "Europe/Berlin", "remote": "UTC"}


def zone(clinic: str):
    return tz.gettz(CLINICS[clinic])
