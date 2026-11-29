import { describe, expect, test } from 'vitest';
import { goalStatus, toSnapshotTrip, tripMinutes } from './travelTimes.ts';

describe('goalStatus', () => {
  function walk(timeMinutes: number) {
    return { mode: 'walk', timeMinutes, distanceMiles: 1 } as const;
  }

  describe('with an ideal', () => {
    const goal = { strictness: 'must', idealMinutes: 5, maxMinutes: 10 } as const;

    test('is met up to the ideal', () => {
      expect(goalStatus(walk(4), goal)).toEqual('met');
      expect(goalStatus(walk(5), goal)).toEqual('met');
    });

    test('is partial past the ideal up to the max', () => {
      expect(goalStatus(walk(6), goal)).toEqual('partial');
      expect(goalStatus(walk(10), goal)).toEqual('partial');
    });

    test('is unmet past the max', () => {
      expect(goalStatus(walk(11), goal)).toEqual('unmet');
    });
  });

  describe('with only a max', () => {
    const goal = { strictness: 'should', maxMinutes: 10 } as const;

    test('is met up to the max', () => {
      expect(goalStatus(walk(10), goal)).toEqual('met');
    });

    test('is unmet past the max', () => {
      expect(goalStatus(walk(11), goal)).toEqual('unmet');
    });
  });

  test('is unmet when Google found no route', () => {
    expect(
      goalStatus(
        { mode: 'unavailable', tripMode: 'walk' },
        { strictness: 'should', maxMinutes: 99 },
      ),
    ).toEqual('unmet');
  });
});

describe('toSnapshotTrip', () => {
  const route = { mode: 'walk', timeMinutes: 12, distanceMiles: 0.8 } as const;

  test('keeps the route and its status', () => {
    expect(toSnapshotTrip({ route, status: 'met' })).toEqual({
      kind: 'trip',
      route,
      status: 'met',
    });
  });

  test('leaves a trip with no goal unjudged', () => {
    expect(toSnapshotTrip({ route })).toEqual({ kind: 'trip', route });
  });

  test('is missing for a trip the snapshot lacks', () => {
    expect(toSnapshotTrip(undefined)).toEqual({ kind: 'missing' });
  });
});

describe('tripMinutes', () => {
  test('reads a route’s time', () => {
    const route = { mode: 'walk', timeMinutes: 12, distanceMiles: 0.8 } as const;
    expect(tripMinutes({ kind: 'trip', route })).toBe(12);
  });

  test('has none for no route or a missing trip', () => {
    const route = { mode: 'unavailable', tripMode: 'transit' } as const;
    expect(tripMinutes({ kind: 'trip', route, status: 'unmet' })).toBeNull();
    expect(tripMinutes({ kind: 'missing' })).toBeNull();
  });
});
