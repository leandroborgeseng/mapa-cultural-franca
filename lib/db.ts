import postgres from 'postgres';

type Sql = ReturnType<typeof postgres>;
const g = globalThis as unknown as { __sql?: Sql };

export const sql: Sql =
  g.__sql ??
  postgres(process.env.DATABASE_URL || 'postgres://localhost:5432/mapacultural', {
    max: 10,
    idle_timeout: 20,
    onnotice: () => {},
  });

if (process.env.NODE_ENV !== 'production') g.__sql = sql;
