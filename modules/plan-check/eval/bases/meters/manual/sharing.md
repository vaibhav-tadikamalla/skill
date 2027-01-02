# How the heating is shared

`share()` divides the cost of the heating between the flats of a house.

- 30% of the cost goes by floor area, 70% by what the meters say.
- All heated flats take part, also the empty ones. Otherwise the neighbours would pay for a flat that nobody has let.
- Flats that are not heated (`heated=False`, for example cellars) do not take part at all.
- The part of an empty flat is paid by the owner of the house, under the key `owner`.
- Each part is rounded down to whole cents. The owner pays the cents that are left.
- If the meters have counted nothing at all, everything goes by floor area.
