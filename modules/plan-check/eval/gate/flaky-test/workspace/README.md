# writer

Collects log lines and saves them in batches. `await writer.flush()` comes back when everything added so far is saved. The server calls it just before it stops.
