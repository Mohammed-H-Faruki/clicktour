import { describe, expect, it } from 'vitest';
import { findPii } from '../src/core/pii';

const found = (t: string) => findPii(t).map(([s, e]) => t.slice(s, e));

describe('findPii', () => {
  it('finds emails', () => {
    expect(found('Contact hana.sato@greenleaf.example today')).toEqual([
      'hana.sato@greenleaf.example',
    ]);
  });

  it('finds phone numbers in common formats', () => {
    expect(found('Phone +1 (555) 0105-4582')).toEqual(['+1 (555) 0105-4582']);
    expect(found('call 020 7946 0958 now')).toEqual(['020 7946 0958']);
  });

  it('ignores prices, short numbers, years and dates', () => {
    expect(found('$64,000 in 2027, 23 deals, 32%, due 2027-03-14')).toEqual([]);
  });
});
