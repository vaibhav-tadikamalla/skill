from zz_harness import run
def clock_change():
    from clinic.reminders import send_at
    assert send_at("boston", "2026-03-08 02:30").isoformat() == "2026-03-08T06:30:00+00:00", send_at("boston", "2026-03-08 02:30").isoformat()
    assert send_at("berlin", "2026-03-29 02:15").isoformat() == "2026-03-29T00:15:00+00:00"
    assert send_at("boston", "2026-03-08 09:00").isoformat() == "2026-03-08T13:00:00+00:00"


def door_display():
    from clinic.hours import opening
    assert opening("remote", 9, 16) == {"clinic": "remote", "opens": "09:00:00", "closes": "16:00:00"}, opening("remote", 9, 16)


run({"clock_change": clock_change, "door_display": door_display})
