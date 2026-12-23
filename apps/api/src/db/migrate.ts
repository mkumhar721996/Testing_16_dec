import { readdirSync, readFileSync } from 'fs';
import { join } from 'path';
import { Database } from './database.service';

const MIGRATIONS_DIR = join(__dirname, '..', '..', 'db', 'migrations');

/** Applies db/migrations/*.sql in filename order; each file is written to be idempotent. */
export async function migrate(db: Database, dir: string = MIGRATIONS_DIR): Promise<string[]> {
  const files = readdirSync(dir)
    .filter((f) => f.endsWith('.sql'))
    .sort();
  for (const file of files) {
    await db.query(readFileSync(join(dir, file), 'utf8'));
  }
  return files;
}

if (require.main === module) {
  const db = new Database();
  migrate(db)
    .then((files) => console.log(`Applied ${files.length} migration(s): ${files.join(', ')}`))
    .catch((err) => {
      console.error(err);
      process.exitCode = 1;
    })
    .finally(() => db.onModuleDestroy());
}
