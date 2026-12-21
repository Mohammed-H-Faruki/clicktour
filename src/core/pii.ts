// Spots text that looks like an email address or phone number, so the editor can offer to blur it.
const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
// 7+ digits with optional +country code, spaces, dots, dashes and parentheses.
const PHONE = /\+?\(?\d[\d\s().-]{6,}\d/g;

/** [start, end) ranges of likely emails and phone numbers in `text`. */
export function findPii(text: string): [number, number][] {
  const out: [number, number][] = [];
  for (const m of text.matchAll(EMAIL)) out.push([m.index, m.index + m[0].length]);
  for (const m of text.matchAll(PHONE)) {
    const digits = m[0].replace(/\D/g, '').length;
    const isDate = /^\d{4}-\d{2}-\d{2}$/.test(m[0].trim());
    if (digits >= 7 && digits <= 15 && !isDate) out.push([m.index, m.index + m[0].length]);
  }
  return out.sort((a, b) => a[0] - b[0]);
}
