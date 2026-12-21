// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { labelFor, tooltipFor } from '../src/extension/labels';

const $ = (s: string) => document.querySelector(s) as Element;

describe('labels for form fields', () => {
  beforeEach(() => {
    document.body.innerHTML = `
      <label>Stage <select id="stage"><option>Lead</option><option selected>Qualified</option><option>Won</option></select></label>
      <label for="co">Company</label><input id="co" value="secret typed text">
      <input id="ph" placeholder="Search deals">
      <select id="bare" aria-label="Owner"><option>Jane</option></select>
      <span id="lbl">Notes</span><textarea id="notes" aria-labelledby="lbl"></textarea>
      <select id="nolabel"><option>One</option></select>
      <button id="save"><span>Save</span>
        deal</button>
      <input id="sub" type="submit" value="Create">`;
  });

  it('uses the label without the option list for a select', () => {
    expect(labelFor($('#stage'))).toBe('Stage');
    expect(tooltipFor($('#stage'))).toBe('Choose stage: Qualified');
  });

  it('falls back to aria-label, then the chosen option', () => {
    expect(tooltipFor($('#bare'))).toBe('Choose owner: Jane');
    expect(tooltipFor($('#nolabel'))).toBe('Choose “One”');
  });

  it('names text fields by label, aria-labelledby or placeholder, never by their value', () => {
    expect(tooltipFor($('#co'))).toBe('Fill in “Company”');
    expect(tooltipFor($('#notes'))).toBe('Fill in “Notes”');
    expect(tooltipFor($('#ph'))).toBe('Fill in “Search deals”');
    expect(tooltipFor($('#co'))).not.toContain('secret');
  });

  it('leaves buttons to the default tooltip, with tidy text', () => {
    expect(tooltipFor($('#save'))).toBeUndefined();
    expect(labelFor($('#save'))).toBe('Save deal');
    expect(labelFor($('#sub'))).toBe('Create');
  });
});
