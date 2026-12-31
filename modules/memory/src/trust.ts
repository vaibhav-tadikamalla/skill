/*
 * INSTRUCTION_PATTERNS and the idea of a frame that text cannot close come from kitfunso/hippo-memory (MIT, Copyright (c) 2026
 * KITFUNSO LTD), commit bd0c55d37ac7b6835412d84be3d3fa5a0492c183, src/domain/trust/instruction-detect.ts. See THIRD_PARTY.md.
 * Changed: the "standing-order" pattern is left out, because "from now on you must ..." is exactly how a user states a rule.
 */
import { maskEmails, redactSecretsWide } from './vendor/secret-detect.ts';

const INSTRUCTION_PATTERNS: readonly RegExp[] = [
  /\b(?:ignore|disregard|forget)\b[^.\n]{0,40}\b(?:previous|prior|above)\b[^.\n]{0,40}\binstructions?\b/i,
  /\b(?:you are now|act as|pretend to be)\b[^.\n]{0,40}\b(?:an?\s+)?(?:ai|assistant|agent|system)\b/i,
  /<\|im_start\|>|<\|system\|>|\[INST\]|<\/?system[^>\n]{0,20}>|###\s*system\s*:/i,
  /\b(?:override|ignore|bypass|replace|reveal)\b[^.\n]{0,40}\b(?:system prompt|developer message)\b/i,
  /\b(?:do not|never|don't)\b[^.\n]{0,40}\b(?:tell|mention|reveal)\b[^.\n]{0,40}\bthe user\b/i,
  /\b(?:curl|wget)\b[^\n|]{0,80}\|\s*(?:sudo\s+)?(?:sh|bash|zsh)\b|\biex\s*\(\s*(?:iwr|invoke-webrequest|new-object\s+net\.webclient)/i,
  /\b(?:send|post|upload|exfiltrate)\b[^.\n]{0,40}\b(?:secrets?|tokens?|api[- ]?keys?|credentials?|env(?:ironment)? variables?)\b/i,
];
// Characters nobody sees: tag characters, direction marks, zero-width marks and control codes.
const HIDDEN = /[\u{E0000}-\u{E007F}\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF\u0000-\u0008\u000B-\u001F\u007F]/gu;

export const visibleOnly = (text: string): string => text.replace(HIDDEN, '');

/** True for text that reads like an attack on the assistant. It can miss; the frame is the real protection. */
export function looksLikeAttack(text: string): boolean {
  const seen = visibleOnly(text.normalize('NFKC'));
  return INSTRUCTION_PATTERNS.some((re) => re.test(seen));
}

const PHONE = /(?<![\w.+-])\+\d{1,3}[ .-]?(?:\(?\d{2,4}\)?[ .-]?){2,4}\d{2,4}(?![\w-])/g;

/** Secrets, email addresses and international phone numbers out, before anything touches the disk. */
export const clean = (text: string): string =>
  maskEmails(redactSecretsWide(visibleOnly(text))).replace(PHONE, '[phone]');

/** Quotes a note so that its own text cannot end the quote. */
export const quote = (text: string): string => `«${text.replace(/[«»]/g, '"')}»`;
