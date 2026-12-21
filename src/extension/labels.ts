// Reads what a user would call the clicked element. Never reads what was typed into a field.

/** A <label>'s own text, without the text of any control nested inside it (e.g. <option>s). */
function labelText(label: HTMLLabelElement): string {
  const copy = label.cloneNode(true) as HTMLElement;
  for (const c of copy.querySelectorAll('input, select, textarea, button')) c.remove();
  return (copy.textContent ?? '').replace(/\s+/g, ' ').trim();
}

export function fieldLabel(el: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement): string {
  const labelledBy = el.getAttribute('aria-labelledby');
  return (
    el.getAttribute('aria-label') ||
    (labelledBy && document.getElementById(labelledBy)?.textContent?.trim()) ||
    (el.labels?.[0] && labelText(el.labels[0])) ||
    ('placeholder' in el ? el.placeholder : '') ||
    el.name ||
    ''
  );
}

export function labelFor(el: Element): string {
  if (el instanceof HTMLInputElement) {
    return ['button', 'submit', 'reset'].includes(el.type) ? el.value : fieldLabel(el);
  }
  if (el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement) return fieldLabel(el);
  const text =
    el.getAttribute('aria-label') ||
    // biome-ignore lint/performance/useDomNodeTextContent: we want visible text, like a user reads it
    (el as HTMLElement).innerText ||
    el.textContent ||
    el.getAttribute('title') ||
    el.querySelector('img[alt]')?.getAttribute('alt') ||
    '';
  return text.replace(/\s+/g, ' ').trim().slice(0, 200);
}

const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

/** A ready-made tooltip for form fields, or undefined to use the default "Click “…”". */
export function tooltipFor(el: Element): string | undefined {
  if (el instanceof HTMLSelectElement) {
    const label = fieldLabel(el);
    const chosen = el.selectedOptions[0]?.text.trim();
    if (!label) return chosen ? `Choose “${chosen}”` : undefined;
    return chosen ? `Choose ${lowerFirst(label)}: ${chosen}` : `Choose ${lowerFirst(label)}`;
  }
  if (
    el instanceof HTMLTextAreaElement ||
    (el instanceof HTMLInputElement &&
      !['button', 'submit', 'reset', 'checkbox', 'radio'].includes(el.type))
  ) {
    const label = fieldLabel(el);
    return label ? `Fill in “${label}”` : undefined;
  }
  return undefined;
}
