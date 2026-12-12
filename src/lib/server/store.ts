import { readFile, writeFile, mkdir, rename } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { env } from '$env/dynamic/private';
import { Pool } from '@neondatabase/serverless';
import { DEFAULT_SETTINGS, type Note, type Publisher, type Settings } from '$lib/types';

export interface VariantRecord {
key: string;
name: string;
sku: string;
upc: string;
priceCents: number | null;
image: string | null;
}

export interface IssueDetail {
publisher: string | null;
priceCents: number | null;
storyTitles: string[];
variants: VariantRecord[];
fetchedAt: number;
}

export interface IssueRecord {
id: number;
seriesId: number;
seriesName: string;
seriesYear: number | null;
number: string;
storeDate: string | null;
image: string | null;
detail?: IssueDetail;
/** Last time anything referenced or viewed this record; used for pruning. */
touchedAt: number;
}

/** A single issue (main cover or variant) pulled on its own. */
export interface Pull {
issueId: number;
/** null for the main cover. */
variantKey: string | null;
copies: number;
pulledAt: number;
}

export interface Subscription {
seriesId: number;
seriesName: string;
seriesYear: number | null;
publisher: string | null;
copies: number;
subscribedAt: number;
}

/** An issue of a subscribed series that landed on a weekly list. */
export interface SubIssue {
issueId: number;
seriesId: number;
}

export interface StoreData {
version: 1;
settings: Settings;
issues: Record<string, IssueRecord>;
pulls: Pull[];
subscriptions: Subscription[];
subIssues: SubIssue[];
notes: Note[];
publishers: { fetchedAt: number; items: Publisher[] };
lastSubscriptionSync: number;
}

function emptyStore(): StoreData {
return {
version: 1,
settings: { ...DEFAULT_SETTINGS },
issues: {},
pulls: [],
subscriptions: [],
subIssues: [],
notes: [],
publishers: { fetchedAt: 0, items: [] },
lastSubscriptionSync: 0
};
}

const STORE_ID = 'mpl';
const USE_DB = !!env.DATABASE_URL;

let data: StoreData | null = null;
let ready: Promise<void>;
let pool: Pool | null = null;

function dbPool(): Pool {
if (!pool) {
pool = new Pool({ connectionString: env.DATABASE_URL! });
}
return pool;
}

async function loadFromFile(): Promise<StoreData> {
const file = resolve(env.DATA_DIR || 'data', 'store.json');
try {
const loaded = JSON.parse(await readFile(file, 'utf8')) as Partial<StoreData>;
return { ...emptyStore(), ...loaded, settings: { ...DEFAULT_SETTINGS, ...loaded.settings } };
} catch {
return emptyStore();
}
}

async function loadFromDb(): Promise<StoreData> {
const res = await dbPool().query('SELECT value FROM store WHERE id = $1', [STORE_ID]);
const row = res.rows[0];
if (row?.value) {
const loaded = row.value as Partial<StoreData>;
return { ...emptyStore(), ...loaded, settings: { ...DEFAULT_SETTINGS, ...loaded.settings } };
}
return emptyStore();
}

async function initialize(): Promise<void> {
try {
data = USE_DB ? await loadFromDb() : await loadFromFile();
} catch (e) {
console.error('Failed to load store', e);
data = emptyStore();
}
}

ready = initialize();

export async function db(): Promise<StoreData> {
await ready;
if (!data) data = emptyStore();
return data;
}

/** Persists the store. On Vercel this writes a single JSONB database row;
 *  locally it falls back to data/store.json so you can keep developing
 *  without a database. */
export async function save(): Promise<void> {
await ready;
const value = JSON.stringify(data ?? emptyStore());
if (USE_DB) {
await dbPool().query(
`INSERT INTO store (id, value) VALUES ($1, $2)
 ON CONFLICT (id) DO UPDATE SET value = $2, updated_at = now()`,
[STORE_ID, value]
);
} else {
const file = resolve(env.DATA_DIR || 'data', 'store.json');
await mkdir(dirname(file), { recursive: true });
const tmp = `${file}.tmp`;
await writeFile(tmp, value, 'utf8');
await rename(tmp, file);
}
}
