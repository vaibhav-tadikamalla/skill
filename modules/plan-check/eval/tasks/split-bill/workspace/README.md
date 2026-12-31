# split

`split(cents, weights)` shares an amount between people.

- The shares are whole cents and always add up to the amount.
- Everyone gets the exact share rounded down. The cents left over go, one each, to the people whose exact share lost the most by rounding. On a tie, the earlier person gets it.
- A refund (negative amount) is shared exactly like the same positive amount, with the sign turned.
- If all weights are zero, it throws a RangeError.
