export interface Ride {
  line: string;
  vehicle: 'bus' | 'train';
}

export type TripMode = 'walk' | 'bike' | 'transit' | 'drive';

// Transit's is a train. A route that is all buses shows a bus instead.
export const MODE_ICONS: Record<TripMode, string> = {
  walk: '🚶',
  bike: '🚴',
  transit: '🚆',
  drive: '🚗',
};

export type Route =
  | { mode: 'walk' | 'bike' | 'drive'; timeMinutes: number; distanceMiles: number }
  | { mode: 'transit'; timeMinutes: number; rides: readonly Ride[] } // Empty: all walking
  | { mode: 'unavailable'; tripMode: TripMode }; // Google found no route.

export interface Goal {
  strictness: 'must' | 'should';
  idealMinutes?: number; // Absent: any time within the max is as good as any other.
  maxMinutes: number;
}

export interface Place {
  name: string;
}

export interface TripResult {
  label?: string;
  goal?: Goal; // Absent: the trip is shown for reference and never judged.
  status?: GoalStatus; // Absent exactly when `goal` is.
  route: Route;
}

export interface DestinationResult {
  id: string;
  title: string;
  closest: Place | null; // null: the destination is one fixed address, so the card needn't name it.
  trips: TripResult[];
}

export type GoalStatus = 'met' | 'partial' | 'unmet';

export function goalStatus(route: Route, goal: Goal): GoalStatus {
  if (route.mode === 'unavailable' || route.timeMinutes > goal.maxMinutes) {
    return 'unmet';
  }
  return route.timeMinutes <= (goal.idealMinutes ?? goal.maxMinutes) ? 'met' : 'partial';
}

export type SnapshotTrip =
  | { kind: 'missing' } // The snapshot predates the destination or its trips.
  | { kind: 'trip'; route: Route; status?: GoalStatus };

export function toSnapshotTrip(trip: TripResult | undefined): SnapshotTrip {
  if (!trip) return { kind: 'missing' };
  return { kind: 'trip', route: trip.route, status: trip.status };
}

// null: the trip is missing, or Google found no route.
export function tripMinutes(trip: SnapshotTrip): number | null {
  if (trip.kind === 'missing' || trip.route.mode === 'unavailable') return null;
  return trip.route.timeMinutes;
}
