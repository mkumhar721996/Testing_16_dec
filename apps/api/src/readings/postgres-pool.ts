import { Pool, QueryResult, QueryResultRow } from 'pg';

/** Connects on first query, so the app boots (and /health answers) without a database. */
export function lazyPool(env: Record<string, string | undefined>): Pick<Pool, 'query'> {
  let pool: Pool | undefined;
  return {
    query: (<R extends QueryResultRow>(text: string, values?: unknown[]): Promise<QueryResult<R>> => {
      if (!pool) {
        if (!env.DATABASE_URL) throw new Error('DATABASE_URL is not set');
        pool = new Pool({ connectionString: env.DATABASE_URL });
      }
      return pool.query<R>(text, values);
    }) as Pool['query'],
  };
}
