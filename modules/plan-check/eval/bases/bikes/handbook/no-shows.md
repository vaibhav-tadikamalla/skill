# People who do not come

The job `noShows` looks for reservations that nobody picked up. It sets them to `noshow`, which makes the bike free again, and notes what the customer has to pay as `feeCents`.

How long we hold a bike and what it costs not to come is for the owner to decide. So far we hold it for a whole day and take nothing. Both numbers are at the top of `src/jobs/noShows.js`.
