# Prices

All prices contain VAT.

**Quantity discount.** From 10 pieces of one product 5%, from 50 pieces 10%. Per line, rounded half up.

**Goods value.** The sum of all lines after quantity discount.

**Shipping.** 590 cents. Free when the customer pays 100 EUR or more for the goods.

**Coupons** (planned). One per order, given as `coupon` when the order is placed. They live in `db.coupons`, see `test/data.js` for the shape.

- A coupon takes a percentage off the goods value, after the quantity discount. Products with `fixedPrice: true` (books, by law) are left out of that, but they do count for the minimum.
- `minimum` is compared with the goods value before the coupon.
- `lastDay` is the last day on which it works.
- What the customer still has to pay for the reduced goods is rounded half up. The coupon amount is the rest. Do not round the coupon amount itself.
- The order keeps `coupon` (the code) and `couponCents`. `goodsCents` stays the value before the coupon. `totalCents` is what the customer pays.
- Refused with `COUPON_UNKNOWN`, `COUPON_EXPIRED` or `COUPON_MINIMUM`. Nothing may be reserved or saved then.
- Codes are typed by hand: capital letters and spaces around them make no difference.
- The invoice shows the coupon as its own line, with a minus.
