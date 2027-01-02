// Who works on a request: decided by code, from the user's words. In doubt the user's own model keeps the work.
const RISK: [RegExp, string][] = [
  [/\b(secur\w+|vulnerab\w+|exploit|xss|csrf|ssrf|injection|sanitiz\w+|auth(entication|ori[sz]ation|n|z)?|oauth\w*|log-?ins?|sign-?in|passwords?|passwd|credentials?|permissions?|privileges?|(access|api|auth|session|bearer|refresh|csrf|jwt) ?(tokens?|keys?)|jwt|secrets?|encrypt\w*|decrypt\w*|crypto\w*|certificates?|private key)\b/i, 'security'],
  [/\b(payments?|pay(ing)?|billing|invoices?|refunds?|checkout|stripe|paypal|credit cards?|payouts?|charg(e|ed|ing) (the |a |our )?(customers?|users?|cards?))\b/i, 'payments'],
  [/\b(delet\w*|remov\w*|drop\w*|purg\w*|wip(e|es|ing)|truncat\w*|eras\w*|overwrit\w*|clean ?up)\b[^.\n]{0,40}\b(data|databases?|tables?|records?|rows?|accounts?|backups?|buckets?|volumes?|customers?|(from )?production)\b/i, 'deleting data'],
  [/\b(migrat(e|es|ing|ions?)|production|deploy\w*|rm -rf|force[- ]push)\b/i, 'work that is hard to undo'],
]
const DO = /\b(add|build|change|chang\w+|correct|create|extend|fix\w*|handle|implement|improve|include|let|make|move|refactor|remove|rename|repair|replace|rewrite|support|turn|update|write)\b/i
const ASK = /^\s*(what|why|how|where|when|which|who|explain|review|compare|describe|summari[sz]e|tell me|is|are|do|does|did|should|could you explain|can you explain|give me an? (overview|summary|opinion))\b/i
const NAMED = /\b(use|with|let|by|ask)\s+(claude\s+)?(opus|sonnet|fable)\b/i

export interface Route { cheap: boolean; why: string }

export function route(text: string, last?: 'cheap' | 'strong'): Route {
  const t = text.slice(0, 20_000)
  if (NAMED.test(t)) return { cheap: false, why: 'you named a model' }
  for (const [r, why] of RISK) if (r.test(t)) return { cheap: false, why }
  // "yes, do that" belongs to the request before it
  if (last && t.trim().length < 60) return { cheap: last === 'cheap', why: 'goes on with the request before' }
  if (ASK.test(t) && !DO.test(t)) return { cheap: false, why: 'a question, nothing to check' }
  return { cheap: true, why: 'work that tests can check' }
}
