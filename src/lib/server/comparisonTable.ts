import type { ColumnGroup, TimeColumn } from '#lib/comparisonTable.ts';
import {
  type DestinationResult,
  MODE_ICONS,
  type SnapshotTrip,
  toSnapshotTrip,
} from '#lib/travelTimes.ts';
import { DESTINATIONS, type Destination } from './destinations.ts';

export function toColumnGroups(destinations: readonly Destination[]): ColumnGroup[] {
  return destinations.flatMap(({ id, title, shortTitle, trips }) => {
    const columns = trips.flatMap(({ trip, label: tripLabel, column }, tripIndex) => {
      if (column === false) return [];
      const label = column?.label;
      return [
        {
          key: [id, trip.mode, label?.toLowerCase()].filter(Boolean).join('-'),
          destinationId: id,
          tripIndex,
          icon: column?.icon ?? MODE_ICONS[trip.mode],
          label,
          title: `${title}: ${[trip.mode, tripLabel].filter(Boolean).join(', ')}`,
        },
      ];
    });
    return columns.length === 0 ? [] : [{ title, shortTitle, columns }];
  });
}

export const TABLE_GROUPS = toColumnGroups(DESTINATIONS);

// `trips` lines up with the destination's trips by position, as its fingerprint matched.
export function timeCell(
  results: readonly DestinationResult[],
  { destinationId, tripIndex }: TimeColumn,
): SnapshotTrip {
  return toSnapshotTrip(results.find(({ id }) => id === destinationId)?.trips[tripIndex]);
}
