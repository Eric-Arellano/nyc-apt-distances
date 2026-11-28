import { type Pair, type PairedDestination, pairMap } from '#lib/sideBySide.ts';
import { type DestinationResult, toSnapshotTrip } from '#lib/travelTimes.ts';
import type { Destination } from './destinations.ts';

/**
 * Lines up two apartments' results by destination and trip position, in `destinations`' order,
 * so a trip one snapshot lacks is a gap on that side rather than shifting the rest. A trip is
 * named by position, not mode, since Bet Am Shalom has a bus on each of two days.
 */
export function pairDestinations(
  destinations: readonly Destination[],
  results: Pair<readonly DestinationResult[]>,
): PairedDestination[] {
  return destinations.map(({ id, title, trips }) => {
    const found = pairMap(results, (list) => list.find((result) => result.id === id));
    return {
      id,
      title,
      closest: pairMap(found, (result) => result?.closest?.name ?? null),
      trips: trips.map(({ trip, goal, label }, index) => ({
        mode: trip.mode,
        label,
        goal,
        sides: pairMap(found, (result) => toSnapshotTrip(result?.trips[index])),
      })),
    };
  });
}
