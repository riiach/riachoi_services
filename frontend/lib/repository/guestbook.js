import { prisma } from '@/lib/prisma';

let tableReady;

function ensureTable() {
  // Serialize the first use across serverless instances. Existing rows are left intact.
  tableReady ??= prisma.$transaction(async db => {
    await db.$executeRaw`SELECT pg_advisory_xact_lock(571390118)`;
    await db.$executeRaw`
      CREATE TABLE IF NOT EXISTS guestbook_entries (
        id uuid PRIMARY KEY,
        ordinal bigint GENERATED ALWAYS AS IDENTITY,
        owner_hash text NOT NULL,
        revision bigint NOT NULL,
        entry jsonb
      )
    `;
  }).catch(error => {
    tableReady = undefined;
    throw error;
  });
  return tableReady;
}

export async function readGuestbook(ownerHash) {
  await ensureTable();
  const rows = await prisma.$queryRaw`
    SELECT id, entry, owner_hash = ${ownerHash} AS owned, revision
    FROM guestbook_entries
    WHERE entry IS NOT NULL OR owner_hash = ${ownerHash}
    ORDER BY ordinal
  `;
  return {
    entries: rows.filter(row => row.entry !== null).map(({id, entry, owned}) => ({id, entry, owned})),
    revision: rows.reduce((max, row) => row.owned ? Math.max(max, Number(row.revision)) : max, 0),
  };
}

export async function writeGuestbook(ownerHash, changes) {
  await ensureTable();
  // A deleted entry keeps its revision so a late retry cannot bring it back.
  await prisma.$executeRaw`
    INSERT INTO guestbook_entries (id, owner_hash, revision, entry)
    SELECT (change->>'id')::uuid, ${ownerHash}, (change->>'revision')::bigint,
      NULLIF(change->'entry', 'null'::jsonb)
    FROM jsonb_array_elements(${JSON.stringify(changes)}::jsonb) WITH ORDINALITY AS input(change, position)
    ORDER BY position
    ON CONFLICT (id) DO UPDATE SET revision = EXCLUDED.revision, entry = EXCLUDED.entry
    WHERE guestbook_entries.owner_hash = EXCLUDED.owner_hash AND guestbook_entries.revision < EXCLUDED.revision
  `;
}
