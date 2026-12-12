import { Pool } from '@neondatabase/serverless';
import { readFile } from 'node:fs/promises';

const STORE_ID = 'mpl';
const filePath = process.env.STORE_FILE ?? 'data/store.json';
const data = JSON.parse(await readFile(filePath, 'utf8'));

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

await pool.query(
`INSERT INTO store (id, value) VALUES ($1, $2)
 ON CONFLICT (id) DO UPDATE SET value = $2, updated_at = now()`,
[STORE_ID, JSON.stringify(data)]
);

console.log(`Imported ${filePath} into the "store" table (id = "${STORE_ID}").`);
await pool.end();
