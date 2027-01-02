import { euro } from '../lib/html.js';

export const thanksLetter = (customer, rental) => `<p>Hello ${customer.name},</p><p>thank you for riding with us. You paid ${euro(rental.priceCents)}.</p>`;
