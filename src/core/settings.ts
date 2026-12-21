export interface Settings {
  /** Skip clicks into text fields and dropdowns; the next click's screenshot shows the filled form. */
  collapseFields: boolean;
}

export const DEFAULT_SETTINGS: Settings = { collapseFields: true };

const NON_FIELD_INPUTS = [
  'button',
  'submit',
  'reset',
  'image',
  'checkbox',
  'radio',
  'file',
  'color',
  'range',
];

/** True for elements you type into or pick from: text inputs, textareas, selects, contenteditable. */
export function isFormField(tag: string, type = '', contentEditable = false): boolean {
  const t = tag.toUpperCase();
  if (t === 'TEXTAREA' || t === 'SELECT' || contentEditable) return true;
  return t === 'INPUT' && !NON_FIELD_INPUTS.includes(type.toLowerCase());
}

export const shouldRecordClick = (field: boolean, settings: Settings) =>
  !(field && settings.collapseFields);
