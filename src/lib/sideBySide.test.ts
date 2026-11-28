import { describe, expect, test } from 'vitest';
import type { ApartmentId } from './server/db/schema/public/Apartment.ts';
import { amountLower, compareSearch } from './sideBySide.ts';

describe('amountLower', () => {
  test.each([
    [10, 16, 6],
    [16, 10, undefined],
    [10, 10, undefined],
    [null, 10, undefined],
    [10, null, undefined],
  ])('%j against %j', (value, other, expected) => {
    expect(amountLower(value, other)).toBe(expected);
  });
});

describe('compareSearch', () => {
  test.each([
    [[1, 2], '?a=1&b=2'],
    [[1, undefined], '?a=1'],
    [[undefined, 2], '?b=2'],
    [[undefined, undefined], ''],
  ] as const)('%j', (ids, expected) => {
    expect(compareSearch(ids as [ApartmentId | undefined, ApartmentId | undefined])).toBe(expected);
  });
});
