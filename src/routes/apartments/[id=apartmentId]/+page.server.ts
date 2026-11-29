import { getApartment } from '#lib/server/apartments.ts';
import { getDatabase } from '#lib/server/database.ts';
import type { PageServerLoad } from './$types';

// Reads only the stored snapshot, so opening a shared link never calls Google.
export const load: PageServerLoad = async ({ params }) =>
  await getApartment(await getDatabase(), params.id);
