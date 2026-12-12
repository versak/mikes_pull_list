import type { RequestHandler } from './$types';
import { api } from '$lib/server/http';
import { db, save } from '$lib/server/store';
import { listPublishers } from '$lib/server/metron';

const TTL_MS = 7 * 86_400_000;

export const GET: RequestHandler = api(async () => {
const store = await db();
if (!store.publishers.items.length || Date.now() - store.publishers.fetchedAt > TTL_MS) {
store.publishers = { fetchedAt: Date.now(), items: await listPublishers() };
await save();
}
return store.publishers.items;
});
