import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, isFormField, shouldRecordClick } from '../src/core/settings';

describe('isFormField', () => {
  it('treats typing and picking controls as fields', () => {
    expect(isFormField('input')).toBe(true);
    expect(isFormField('INPUT', 'email')).toBe(true);
    expect(isFormField('textarea')).toBe(true);
    expect(isFormField('select')).toBe(true);
    expect(isFormField('div', '', true)).toBe(true);
  });

  it('does not treat buttons, toggles or plain elements as fields', () => {
    for (const type of ['submit', 'button', 'checkbox', 'radio', 'file']) {
      expect(isFormField('input', type)).toBe(false);
    }
    expect(isFormField('button')).toBe(false);
    expect(isFormField('a')).toBe(false);
  });
});

describe('shouldRecordClick', () => {
  it('collapses field clicks by default but keeps the submit click', () => {
    expect(DEFAULT_SETTINGS.collapseFields).toBe(true);
    expect(shouldRecordClick(true, DEFAULT_SETTINGS)).toBe(false);
    expect(shouldRecordClick(false, DEFAULT_SETTINGS)).toBe(true);
  });

  it('records every click when collapsing is off', () => {
    expect(shouldRecordClick(true, { collapseFields: false })).toBe(true);
  });
});
