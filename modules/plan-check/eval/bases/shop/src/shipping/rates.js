export const FREE_FROM = 10_000;
const FLAT = 590;

export const shippingCents = goodsCents => goodsCents >= FREE_FROM ? 0 : FLAT;
