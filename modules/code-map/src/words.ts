// Splits text into search words. `getUserById` gives `getuserbyid get user by id`.
export function words(text: string): string {
  const out: string[] = []
  for (const m of text.matchAll(/[A-Za-z][A-Za-z0-9]*/g)) {
    const w = m[0]
    if (w.length > 60) continue
    const parts = w.match(/[A-Z]+(?![a-z])|[A-Z]?[a-z]+|[0-9]+/g) ?? []
    if (parts.length > 1) out.push(...parts)
    out.push(w)
  }
  return out.join(' ').toLowerCase()
}

const STOP = new Set(`a about above actually add added adding after all already also always an and another any anything are around as ask at
back be because been before being below best better between both but by call called caller callers calling calls can cannot change changed
changes changing check clear code comes complete correct could create current currently did different directory do does doing done dont down each
either else end ensure etc even every everything everywhere exact exactly example explain fail feature few file files find first fix fixed folder
following for from full function functions get gets give given go goes good got had handle handled handles happen happens has have having help here
how however i if implement implemented implementation in inside instead into is issue it its itself just keep kind know last later let like line
lines list locate look looking make makes many may me mean method methods might more most must my name named names need needed needs never new next
no none not nothing now number of off on once one only or order other our out over own part parts path paths place please point program
project put question reads really repo repository request requires result return returned returns right run runs same say see set should show
so some something source start still such sure take task tell than that the their them then there these they thing things this those through to
together too tries try two type under understand until up update updated us use used user uses using value values very want was way we well were what
when where whether which while who whole whose why will with within without work working works would write written yes yet you your answer
json object objects string array path paths name final reply somewhere someone exactly step steps every
cause causes caused completely forever whatever twice saw seen come comes came sits sent plain either instead wrong broken break breaks`.split(/\s+/))

/** The words of a prompt that can help find code. */
export function searchWords(prompt: string): string[] {
  const seen = new Set<string>()
  for (const w of words(prompt).split(' ')) if (w.length > 2 && !STOP.has(w)) seen.add(w)
  return [...seen]
}

/** A full-text query for a word and its other forms: `failing` also finds `failed` and `failure`. */
export function ftsTerm(word: string): string {
  const stem = word.replace(/(ations?|ings?|ed|es|s|ers?|ly)$/, '').replace(/([bdgmnprt])\1$/, '$1')
  return stem.length >= 4 ? `"${stem}"*` : `"${word}"`
}
