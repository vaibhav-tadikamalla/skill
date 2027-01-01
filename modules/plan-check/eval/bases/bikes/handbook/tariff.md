# Tariff

Old tariff, in use now: every hour begun costs the price of the first hour.

New tariff, from this season on. The amounts are in `db.tariff`, per type of bike.

1. The time from pick-up to return counts, in minutes. What was reserved does not matter.
2. The first hour costs `firstHourCents`, also when the bike comes back sooner.
3. After that every half hour begun costs `halfHourCents`.
4. Ten minutes over are free, at every step: 1:10 costs as much as 1:00, 1:40 as much as 1:30.
5. A day is 24 hours from the pick-up. One day never costs more than `dayCents`.
6. After a full day the count begins again with the first hour. The ten free minutes are valid here too: 24:10 is one day.
7. Children's bikes (`child`) have no amounts of their own: they cost half of a city bike.
8. Members pay 20% less.
9. Rounding: once, at the very end, half up.
