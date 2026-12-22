import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Pool } from 'pg';

/** Applies every migrations/NNNN_*.sql file in order; the files are idempotent. */
async function migrate(): Promise<void> {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error('DATABASE_URL is not set');
  const dir = join(__dirname, '..', '..', 'migrations');
  const files = readdirSync(dir)
    .filter((file) => /^\d{4}_.*\.sql$/.test(file))
    .sort();
  const pool = new Pool({ connectionString });
  try {
    for (const file of files) {
      await pool.query(readFileSync(join(dir, file), 'utf8'));
      console.log(`applied ${file}`);
    }
  } finally {
    await pool.end();
  }
}

void migrate();
