# What a year costs

The old way, in use now: a fixed price for the year plus one price for every kWh.

From now on. The numbers are in `house.tariff`.

1. Only the days on which the flat was let to the tenant in that year count. The day of moving in counts, the day of moving out does not.
2. The base price `base_cents` is for a whole year. For fewer days it is the same part of it: days divided by the days of that year (365 or 366).
3. Tenants with fewer than 14 days in the year pay no base price.
4. The first `low_kwh` kWh of a year cost `low_cents` each, all others `high_cents` each. For fewer days the limit gets smaller in the same way as the base price, rounded down to whole kWh. This is also so for tenants with fewer than 14 days.
5. VAT of 7% comes on top of everything.
6. Rounding: only the final amount, half up.
