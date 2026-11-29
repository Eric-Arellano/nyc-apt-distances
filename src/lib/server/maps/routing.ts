// `scripts/capture-fixtures.ts` loads this module under plain Node, to capture fixtures with the
// same requests production sends.
import { DateTime } from 'luxon';
import { fetchGoogle } from '#lib/server/maps/googleFetch.ts';
import { nextOccurrence, type WeeklyTime } from '#lib/server/maps/weeklyTime.ts';
import type { Ride, Route, TripMode } from '#lib/travelTimes.ts';

const COMPUTE_ROUTES_URL = 'https://routes.googleapis.com/directions/v2:computeRoutes';

const MODES = {
  walk: {
    travelMode: 'WALK',
    fieldMask: 'routes.duration,routes.distanceMeters',
  },
  bike: {
    travelMode: 'BICYCLE',
    fieldMask: 'routes.duration,routes.distanceMeters',
  },
  // `routingPreference` is valid only for driving and two-wheeler trips; on other modes Google
  // rejects the request. Only `TRAFFIC_AWARE` reads `departureTime`, and it bills at a higher rate.
  drive: {
    travelMode: 'DRIVE',
    fieldMask: 'routes.duration,routes.distanceMeters',
    routingPreference: 'TRAFFIC_AWARE',
  },
  // A step's `travelMode` is always present, unlike `transitDetails`, which a field mask can leave
  // empty. Metro-North lines have a `name` but no `nameShort`. Bee-Line buses report `BUS`. The
  // last ride's arrival and the walks after it give when the trip arrives, to count the wait.
  transit: {
    travelMode: 'TRANSIT',
    fieldMask:
      'routes.duration,routes.legs.steps.travelMode,routes.legs.steps.staticDuration,routes.legs.steps.transitDetails.stopDetails.arrivalTime,routes.legs.steps.transitDetails.transitLine.name,routes.legs.steps.transitDetails.transitLine.nameShort,routes.legs.steps.transitDetails.transitLine.vehicle.type',
  },
} as const;

// Added to Google's time: to get the bike out and locked up, and to park.
const BUFFER_MINUTES: Record<TripMode, number> = { walk: 0, bike: 2, drive: 5, transit: 0 };

/**
 * Google's `TransitVehicle.TransitVehicleType` values for buses. Every other type reads as a train.
 */
const BUS_TYPES = ['BUS', 'INTERCITY_BUS', 'TROLLEYBUS'];

/**
 * The part of Google's computeRoutes response that we read. Proto3 JSON omits zero values and empty
 * lists, so a field the mask asked for can still be absent.
 */
export interface ComputeRoutesResponse {
  routes?: {
    duration?: string;
    distanceMeters?: number;
    legs?: {
      steps?: {
        travelMode?: string;
        staticDuration?: string;
        transitDetails?: {
          stopDetails?: { arrivalTime?: string };
          transitLine?: { name?: string; nameShort?: string; vehicle?: { type?: string } };
        };
      }[];
    }[];
  }[];
}

type GoogleRoute = NonNullable<ComputeRoutesResponse['routes']>[number];

export type RouteRequest = { body: Record<string, unknown>; fieldMask: string } & (
  | { mode: 'walk' | 'bike' | 'drive' }
  | { mode: 'transit'; arriveBy: DateTime } // The target `body` asks to arrive by.
);

export async function computeRoutes(
  key: string,
  { body, fieldMask }: RouteRequest,
): Promise<ComputeRoutesResponse> {
  const response = await fetchGoogle(COMPUTE_ROUTES_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': key,
      'X-Goog-FieldMask': fieldMask,
    },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    throw new Error(`computeRoutes returned ${response.status}: ${await response.text()}`);
  }
  return await response.json();
}

/**
 * The response's only route, or undefined when there is none. No route comes back as `{}`, for
 * transit trips with no service and in principle for any mode.
 */
function onlyRoute(response: ComputeRoutesResponse): GoogleRoute | undefined {
  const routes = response.routes ?? [];
  if (routes.length > 1) {
    throw new Error(`Unexpected number of routes: ${routes.length}`);
  }
  return routes[0];
}

function durationToSeconds(duration: string | undefined): number {
  const seconds = Number(duration?.replace(/s$/, ''));
  if (Number.isNaN(seconds)) {
    throw new Error(`Unexpected route duration: ${duration}`);
  }
  return seconds;
}

function durationToMinutes(duration: string | undefined): number {
  return Math.round(durationToSeconds(duration) / 60);
}

type Step = NonNullable<NonNullable<GoogleRoute['legs']>[number]['steps']>[number];

/**
 * Seconds spent waiting between the last ride's arrival and `arriveBy`. Google's `duration` stops
 * when the trip arrives, but arriving early still spends that time, so it counts. An all-walking
 * trip keeps no schedule, so it has no wait.
 */
function waitSeconds(steps: readonly Step[], arriveBy: DateTime): number {
  const lastRide = steps.findLastIndex((step) => step.travelMode === 'TRANSIT');
  if (lastRide === -1) return 0;
  const rideArrival = steps[lastRide]?.transitDetails?.stopDetails?.arrivalTime;
  if (!rideArrival) throw new Error('Transit step has no arrival time');
  const walkAfterSeconds = steps
    .slice(lastRide + 1)
    .reduce((total, step) => total + durationToSeconds(step.staticDuration), 0);
  const arrival = DateTime.fromISO(rideArrival).plus({ seconds: walkAfterSeconds });
  // Summed step durations can overshoot Google's own total by under a minute, landing past the
  // target; that is rounding, not a late arrival.
  return Math.max(0, arriveBy.diff(arrival, 'seconds').seconds);
}

function metersToMi(meters: number): number {
  return Math.round(meters * 0.0006213712 * 10) / 10;
}

export function parseDistanceRoute(
  response: ComputeRoutesResponse,
  mode: 'walk' | 'bike' | 'drive',
): Route {
  const route = onlyRoute(response);
  if (!route) return { mode: 'unavailable', tripMode: mode };
  return {
    mode,
    timeMinutes: durationToMinutes(route.duration),
    distanceMiles: metersToMi(route.distanceMeters ?? 0),
  };
}

export function parseTransitRoute(response: ComputeRoutesResponse, arriveBy: DateTime): Route {
  const route = onlyRoute(response);
  if (!route) return { mode: 'unavailable', tripMode: 'transit' };
  const leg = route.legs?.[0];
  if (!leg || route.legs?.length !== 1) {
    throw new Error(`Unexpected number of legs: ${route.legs?.length ?? 0}`);
  }

  const steps = leg.steps ?? [];
  const rides = steps
    .filter((step) => step.travelMode === 'TRANSIT')
    .map(({ transitDetails }): Ride => {
      const line = transitDetails?.transitLine;
      const name = line?.nameShort ?? line?.name ?? 'unnamed line';
      return {
        line: name.replace(' Line', '').replace(' Train', ''),
        vehicle: BUS_TYPES.includes(line?.vehicle?.type ?? '') ? 'bus' : 'train',
      };
    });
  const seconds = durationToSeconds(route.duration) + waitSeconds(steps, arriveBy);
  return { mode: 'transit', timeMinutes: Math.round(seconds / 60), rides };
}

/**
 * How a trip is made, and for transit and driving the time it is tied to. Google takes
 * `arrivalTime` only for transit, and never with `departureTime`, so a drive departs at a time
 * rather than arriving by one.
 */
export type Trip =
  | { mode: 'walk' | 'bike' }
  | { mode: 'transit'; arriveBy: WeeklyTime }
  | { mode: 'drive'; departAt: WeeklyTime };

export interface RouteOptions {
  origin: string;
  dest: string;
  trip: Trip;
}

export function routeRequest({ origin, dest, trip }: RouteOptions): RouteRequest {
  const { fieldMask, ...modeFields } = MODES[trip.mode];
  const body = { origin: { address: origin }, destination: { address: dest }, ...modeFields };
  switch (trip.mode) {
    case 'transit': {
      const arriveBy = nextOccurrence(trip.arriveBy);
      return {
        mode: 'transit',
        arriveBy,
        fieldMask,
        body: { ...body, arrivalTime: arriveBy.toUTC().toISO() },
      };
    }
    case 'drive':
      return {
        mode: 'drive',
        fieldMask,
        body: { ...body, departureTime: nextOccurrence(trip.departAt).toUTC().toISO() },
      };
    default:
      return { mode: trip.mode, fieldMask, body };
  }
}

async function requestRoute(key: string, options: RouteOptions): Promise<Route> {
  const request = routeRequest(options);
  const response = await computeRoutes(key, request);
  // The target the request asked for. A second `nextOccurrence` could already be a week later.
  if (request.mode === 'transit') return parseTransitRoute(response, request.arriveBy);
  return parseDistanceRoute(response, request.mode);
}

export async function computeRoute(key: string, options: RouteOptions): Promise<Route> {
  const route = await requestRoute(key, options);
  if (route.mode === 'unavailable') return route;
  return { ...route, timeMinutes: route.timeMinutes + BUFFER_MINUTES[options.trip.mode] };
}
