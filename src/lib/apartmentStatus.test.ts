import { sql } from 'kysely';
import { describe, expect, test } from 'vitest';
import { createTestDatabase } from '#tests/db.ts';
import { STATUSES, splitInPlay } from './apartmentStatus.ts';

describe('STATUSES', () => {
  // The picker lists them in this order, and the database sorts them in its own.
  test('follows the order of the database enum', async () => {
    const db = await createTestDatabase();
    const { rows } = await sql<{ status: string }>`
      select unnest(enum_range(null::apartment_status)) as status
    `.execute(db);
    await db.destroy();

    expect(STATUSES).toEqual(rows.map(({ status }) => status));
  });
});

describe('splitInPlay', () => {
  test('sets "not for us" apart, keeping the order', () => {
    const items = [
      { id: 1, status: 'visited' },
      { id: 2, status: 'not_for_us' },
      { id: 3, status: 'interested' },
    ] as const;

    expect(splitInPlay(items)).toEqual({
      inPlay: [items[0], items[2]],
      notForUs: [items[1]],
    });
  });
});
